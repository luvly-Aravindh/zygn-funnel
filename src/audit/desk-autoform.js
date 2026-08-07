/* =====================================================================
   GETNOS DESK AUTOFORM
   Wires any existing HTML form to Desk without rewriting the markup.
   No build step. No framework. Works with whatever fields you already have.

   USAGE
   -----
   1. Add the attribute to your form tag:

        <form data-desk-form>

   2. Load this script once, before </body>:

        <script src="desk-autoform.js"></script>

   That is the whole install. Every input with a name attribute is captured
   and becomes its own column.

   OPTIONAL ATTRIBUTES
   -------------------
   On the <form>:
     data-desk-form="webinar-may"   campaign label written to every lead
     data-redirect="/thank-you"     where to go on success
     data-success="Thanks!"         message shown when there is no redirect

   On any <input>:
     required                       standard HTML, blocks submit when empty
     data-business-email            rejects gmail, yahoo, outlook, disposables
     data-digits="10"               digits only, exactly this many
     data-url                       validates a website and adds https://
     data-honeypot                  treat as a bot trap, never sent as data

   HOW VALUES ARE CLEANED
   ----------------------
     text        trimmed
     email       trimmed and lowercased
     data-digits stripped to digits, a pasted +91 or leading 0 unwrapped
     data-url    given an https:// scheme if missing
     select      sends the option LABEL, not the value, so the Sheet reads
                 "Under 1 lakh" instead of "opt_a"
     radio       the checked option's label
     checkbox    single -> Yes / No, group -> comma separated labels

   THE KEY IS ORIGIN LOCKED. Desk answers 403 for any origin not on the
   allowlist. A 403 is a Desk setting, not a code bug. Check before you
   deploy, because it will pass on localhost and fail on the live domain.
   ===================================================================== */

(function () {
  "use strict";

  var DESK_URL = "https://deskbackend.getnos.io/v1/lead";
  var DESK_API_KEY = "lh_sYyoEuOOXhD_8rbSsrTVwvtht0OoKIxJxKKiIG4CeFE";
  var DEFAULT_SOURCE = "landing-page";

  var IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);

  /* ---------- validation helpers ---------- */

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var URL_RE = /^(https?:\/\/)?(www\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}([/?#][^\s]*)?$/i;

  var FREE_FAMILIES = [
    "gmail.", "googlemail.", "yahoo.", "ymail.", "rocketmail.",
    "hotmail.", "outlook.", "live.", "msn.", "aol.", "icloud.",
    "me.com", "mac.com", "proton.", "protonmail.", "gmx.", "yandex.",
    "mail.ru", "rediffmail.", "rediff.", "zoho.com"
  ];
  var DISPOSABLE = [
    "mailinator", "10minutemail", "guerrillamail", "sharklasers", "yopmail",
    "temp-mail", "tempmail", "throwaway", "trashmail", "getnada", "maildrop"
  ];

  function isFreeEmail(email) {
    var parts = String(email).split("@");
    if (parts.length < 2) return false;
    var d = parts[1].toLowerCase();
    for (var i = 0; i < FREE_FAMILIES.length; i++) {
      var f = FREE_FAMILIES[i];
      if (d === f.replace(/\.$/, "") || d.indexOf(f) === 0) return true;
    }
    for (var j = 0; j < DISPOSABLE.length; j++) {
      if (d.indexOf(DISPOSABLE[j]) !== -1) return true;
    }
    return false;
  }

  /* Digits only, then unwrap a pasted +91 or a leading 0. Does NOT
     truncate: an over-length typo must be rejected, not quietly cut down
     into something that looks valid. */
  function phoneDigits(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (d.length > 10 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.indexOf("0") === 0) d = d.slice(1);
    return d;
  }

  function normalizeUrl(raw) {
    var v = String(raw || "").trim();
    if (!v) return "";
    return /^https?:\/\//i.test(v) ? v : "https://" + v;
  }

  function labelFor(input) {
    if (input.id) {
      var l = document.querySelector('label[for="' + input.id.replace(/"/g, '\\"') + '"]');
      if (l) return l.textContent.replace(/\*/g, "").trim();
    }
    var wrap = input.closest("label");
    if (wrap) return wrap.textContent.replace(/\*/g, "").trim();
    var box = input.closest("div, p, fieldset");
    if (box) {
      var lb = box.querySelector("label");
      if (lb) return lb.textContent.replace(/\*/g, "").trim();
    }
    return input.name;
  }

  /* ---------- field reading ---------- */

  function readField(form, input) {
    var name = input.name;

    if (input.type === "radio") {
      var picked = form.querySelector('input[type="radio"][name="' + name + '"]:checked');
      return picked ? (labelFor(picked) || picked.value) : "";
    }

    if (input.type === "checkbox") {
      var group = form.querySelectorAll('input[type="checkbox"][name="' + name + '"]');
      if (group.length === 1) return input.checked ? "Yes" : "No";
      var on = [];
      for (var i = 0; i < group.length; i++) {
        if (group[i].checked) on.push(labelFor(group[i]) || group[i].value);
      }
      return on.join(", ");
    }

    if (input.tagName === "SELECT") {
      var opt = input.options[input.selectedIndex];
      if (!opt || !input.value) return "";
      // Send the label so the Sheet reads "Under 1 lakh", not "opt_a".
      return (opt.textContent || input.value).trim();
    }

    return input.value;
  }

  function cleanValue(input, raw) {
    if (input.hasAttribute("data-digits")) return phoneDigits(raw);
    if (input.hasAttribute("data-url")) return normalizeUrl(raw);
    if (input.type === "email") return String(raw).trim().toLowerCase();
    return String(raw).trim();
  }

  function validateInput(input, raw) {
    var value = String(raw == null ? "" : raw).trim();
    var label = labelFor(input) || input.name;

    if (input.required && !value) return label + " is required.";
    if (!value) return "";

    if (input.type === "email") {
      if (!EMAIL_RE.test(value)) return "Enter a valid email address.";
      if (input.hasAttribute("data-business-email") && isFreeEmail(value)) {
        return "Please use your business email, not a personal inbox.";
      }
    }

    if (input.hasAttribute("data-digits")) {
      var want = parseInt(input.getAttribute("data-digits"), 10) || 10;
      var got = phoneDigits(value);
      if (got.length !== want) return "Phone number must be exactly " + want + " digits.";
    }

    if (input.hasAttribute("data-url") && !URL_RE.test(value)) {
      return "Enter a valid website, for example acme.com.";
    }

    if (input.type === "number") {
      if (isNaN(Number(value))) return "Enter a number.";
      if (input.min !== "" && Number(value) < Number(input.min)) {
        return "Must be at least " + input.min + ".";
      }
    }

    return "";
  }

  /* ---------- error display ---------- */

  function clearErrors(form) {
    var old = form.querySelectorAll("[data-desk-error]");
    for (var i = 0; i < old.length; i++) old[i].remove();
    var marked = form.querySelectorAll("[data-desk-invalid]");
    for (var j = 0; j < marked.length; j++) {
      marked[j].removeAttribute("data-desk-invalid");
      marked[j].removeAttribute("aria-invalid");
      marked[j].style.borderColor = "";
    }
  }

  function showError(input, message) {
    input.setAttribute("data-desk-invalid", "");
    input.setAttribute("aria-invalid", "true");
    input.style.borderColor = "#ef4444";

    var p = document.createElement("p");
    p.setAttribute("data-desk-error", "");
    p.textContent = message;
    p.style.cssText = "color:#dc2626;font-size:12px;margin:6px 0 0;font-weight:600;line-height:1.4;";
    (input.parentNode || input).appendChild(p);
  }

  function showStatus(form, message, ok) {
    var existing = form.querySelector("[data-desk-status]");
    if (existing) existing.remove();
    var div = document.createElement("div");
    div.setAttribute("data-desk-status", "");
    div.setAttribute("role", "status");
    div.setAttribute("aria-live", "polite");
    div.textContent = message;
    div.style.cssText =
      "margin-top:14px;padding:12px 14px;border-radius:10px;font-size:14px;line-height:1.5;font-weight:600;" +
      (ok
        ? "background:#dcfce7;color:#166534;border:1px solid #bbf7d0;"
        : "background:#fee2e2;color:#991b1b;border:1px solid #fecaca;");
    form.appendChild(div);
  }

  /* ---------- Desk transport ---------- */

  function sleep(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  function attempt(body) {
    return fetch(DESK_URL, {
      method: "POST",
      keepalive: true, // completes even if the page navigates away
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + DESK_API_KEY
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { message: text }; }

        if (data.duplicate) return { ok: true, data: data };
        // Desk can answer 200 while reporting a failure in the body, so
        // testing res.ok alone would let a rejected lead through.
        if (res.ok && data.status !== "error") return { ok: true, data: data };

        return {
          ok: false,
          status: res.status,
          message: data.message || ("Desk responded " + res.status),
          // 401 and 403 are configuration problems. A retry fails identically.
          retryable: res.status === 429 || res.status >= 500
        };
      });
    });
  }

  function postLead(payload) {
    var body = { form: "contact" };
    for (var k in payload) if (Object.prototype.hasOwnProperty.call(payload, k)) body[k] = payload[k];

    return attempt(body)
      .catch(function (e) {
        return { ok: false, status: 0, message: e.message || "Network error", retryable: true };
      })
      .then(function (result) {
        if (result.ok || !result.retryable) return result;
        console.warn("Desk: transient failure, retrying once.", result.message);
        return sleep(1200).then(function () {
          return attempt(body).catch(function (e) {
            return { ok: false, status: 0, message: e.message || "Network error", retryable: true };
          });
        });
      })
      .then(function (result) {
        if (!result.ok) {
          console.error("Desk: LEAD NOT SAVED. HTTP " + result.status + ": " + result.message);
          if (result.status === 403) {
            console.error(
              "Origin " + window.location.origin + " is not on the allowlist for this Desk key. " +
              "Add it in Desk. No code change will fix this."
            );
          }
        }
        return result;
      });
  }

  /* ---------- wiring ---------- */

  function wire(form) {
    if (form.hasAttribute("data-desk-wired")) return;
    form.setAttribute("data-desk-wired", "");
    form.setAttribute("novalidate", "");

    var busy = false;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;

      clearErrors(form);

      var source = form.getAttribute("data-desk-form") || DEFAULT_SOURCE;
      var redirect = form.getAttribute("data-redirect") || "";
      var successMsg = form.getAttribute("data-success") ||
        "Thanks. We have received your details and will be in touch shortly.";

      var nodes = form.querySelectorAll("input[name], select[name], textarea[name]");
      var payload = { source: source, honeypot: "" };
      var seen = {};
      var firstBad = null;
      var honeypotTripped = false;

      for (var i = 0; i < nodes.length; i++) {
        var input = nodes[i];
        if (input.disabled || input.type === "submit" || input.type === "button") continue;

        if (input.hasAttribute("data-honeypot")) {
          if (String(input.value).trim()) honeypotTripped = true;
          continue;
        }

        // Radio and checkbox groups share a name. Read each group once.
        if (seen[input.name]) continue;
        seen[input.name] = true;

        var raw = readField(form, input);
        var msg = validateInput(input, raw);
        if (msg) {
          showError(input, msg);
          if (!firstBad) firstBad = input;
          continue;
        }
        payload[input.name] = cleanValue(input, raw);
      }

      // A bot fills every input it finds. Look successful, send nothing.
      if (honeypotTripped) {
        if (redirect) { window.location.href = redirect; return; }
        showStatus(form, successMsg, true);
        return;
      }

      if (firstBad) {
        firstBad.focus();
        if (firstBad.scrollIntoView) {
          firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }

      busy = true;
      var btn = form.querySelector('[type="submit"]');
      var btnText = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Submitting..."; }

      postLead(payload).then(function (result) {
        // On localhost, stop and show the real failure so a 401 or 403
        // cannot hide behind a success screen. Live, always complete:
        // a Desk outage should not cost the visitor their next step.
        if (!result.ok && IS_LOCAL) {
          showStatus(
            form,
            "Lead was NOT saved. HTTP " + result.status + ": " + result.message +
            ". This notice only appears on localhost.",
            false
          );
          busy = false;
          if (btn) { btn.disabled = false; btn.textContent = btnText; }
          return;
        }

        if (redirect) { window.location.href = redirect; return; }

        showStatus(form, successMsg, true);
        form.reset();
        busy = false;
        if (btn) { btn.disabled = false; btn.textContent = btnText; }
      });
    });
  }

  function init() {
    var forms = document.querySelectorAll("form[data-desk-form]");
    for (var i = 0; i < forms.length; i++) wire(forms[i]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Exposed so a framework can call it after rendering a form later.
  window.DeskAutoform = { init: init, postLead: postLead };
})();
