// Posts a captured lead to Getnos Desk.
// Returns true on success, false on any failure (never throws).
//
// Use this in a bundled project (React, Vue, Vite, Next). For a plain
// HTML page with no build step, use desk-autoform.js instead.
//
// THE KEY IS ORIGIN LOCKED. Desk answers 403 "Origin not allowed" for any
// origin outside the allowlist for this key.
//   Verified allowed:  http://localhost:5173, http://localhost:3000
//   Live domain:       NOT YET VERIFIED. Test it before you deploy.
// Check any origin in one line before shipping:
//
//   curl -s -X POST https://deskbackend.getnos.io/v1/lead \
//     -H "Content-Type: application/json" \
//     -H "Authorization: Bearer <KEY>" \
//     -H "Origin: https://your-live-domain.com" \
//     -d '{"form":"contact","name":"test","email":"t@example.com"}'
//
// SECURITY: this key ships in the public bundle and is readable with
// devtools. The origin lock is what keeps that survivable.

const DESK_URL = "https://deskbackend.getnos.io/v1/lead";
const DESK_API_KEY = "lh_sYyoEuOOXhD_8rbSsrTVwvtht0OoKIxJxKKiIG4CeFE";
const LEAD_SOURCE = "landing-page"; // change per campaign

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function attempt(body) {
  const res = await fetch(DESK_URL, {
    method: "POST",
    keepalive: true, // completes even if the page navigates away
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DESK_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  // duplicate:true means Desk already holds this lead. That is a success.
  if (data.duplicate) return { ok: true, data };

  // Desk can answer 200 while reporting a failure in the body, so testing
  // res.ok alone would let a rejected lead through as a success.
  if (res.ok && data.status !== "error") return { ok: true, data };

  return {
    ok: false,
    status: res.status,
    message: data.message || `Desk responded ${res.status}`,
    // 401 Invalid API key and 403 Origin not allowed are configuration
    // problems. Retrying them fails identically, so do not.
    retryable: res.status === 429 || res.status >= 500,
  };
}

export async function postLead(payload) {
  const body = {
    form: "contact",
    source: LEAD_SOURCE,
    // Flat fields, one Sheet column each. Never pack answers into "message".
    ...payload,
    honeypot: payload?.honeypot ?? "",
  };

  let result;
  try {
    result = await attempt(body);
  } catch (error) {
    result = { ok: false, status: 0, message: error?.message || "Network error", retryable: true };
  }

  if (!result.ok && result.retryable) {
    console.warn("Lead submission: transient failure, retrying once.", result.message);
    await sleep(1200);
    try {
      result = await attempt(body);
    } catch (error) {
      result = { ok: false, status: 0, message: error?.message || "Network error", retryable: true };
    }
  }

  if (!result.ok) {
    console.error(`Lead submission failed. HTTP ${result.status}: ${result.message}`);
    if (result.status === 403) {
      console.error(
        `Origin ${window.location.origin} is not on the allowlist for this Desk key. ` +
        `Add it in Desk. No code change will fix this.`
      );
    }
    return false;
  }

  return true;
}
