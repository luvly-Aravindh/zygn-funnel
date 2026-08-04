# Zygn Funnel. React + Vite + Tailwind, PHP lead API

The editorial advertorial, the studio audit (qualify / disqualify), the embedded
TidyCal booking, and the booked confirmation, rebuilt as a React multi-page app.
A PHP endpoint captures every lead.

**Nothing about the design or copy changed.** Each page keeps its original,
pixel-locked markup, CSS, and logic inside a React component, so it renders
byte-for-byte the same as the HTML versions. Tailwind is configured with the
brand tokens (and its reset is turned off) so it is available without altering a
single pixel.

---

## The three pages

| Route | File | What it is |
|---|---|---|
| `/` (index.html) | `src/editorial/` | News-style advertorial. CTAs open the audit. |
| `/audit.html` | `src/audit/` | Name + email, nine questions, then qualify (TidyCal calendar) / too small (ebook) / not a fit. |
| `/thanks.html` | `src/thanks/` | "You're booked" confirmation, confetti, frame-buster. |

The pages are full, separate pages (a Vite multi-page build), exactly like the
original three HTML files. The editorial CTA goes to `audit.html`, the audit's
"continue" goes to `thanks.html`, all by relative links.

---

## Project layout

```
zygn-funnel/
  index.html  audit.html  thanks.html     # page entries (fonts + Meta Pixel + mount)
  vite.config.js  tailwind.config.js  postcss.config.js
  api/
    lead.php                              # lead capture API (the audit POSTs here)
  src/
    styles/  tailwind.css                 # @tailwind directives
    styles/  editorial.css audit.css thanks.css   # the original page CSS, untouched
    editorial/  Editorial.jsx main.jsx app.js markup.html
    audit/      Audit.jsx     main.jsx app.js markup.html
    thanks/     ThankYou.jsx  main.jsx app.js markup.html
  dist/                                   # production build (ready to upload)
```

Each component injects its original markup and runs its original JS once on
mount. `markup.html` is the page body, `app.js` is the page logic, the matching
CSS in `src/styles` is the look.

---

## Run it

```bash
npm install
npm run dev        # http://localhost:5173  (front end only, see note below)
npm run build      # outputs to dist/
npm run preview    # serves the built dist/
```

> The Vite dev server cannot execute PHP, so the lead POST will 404 in `npm run
> dev`. That is harmless (the call is fire-and-forget). To test the **whole**
> thing locally including the API, use a PHP server:

```bash
npm run build
mkdir deploy && cp -r dist/* deploy/ && cp -r api deploy/
php -S localhost:8000 -t deploy
# open http://localhost:8000/
```

---

## Deploy

Any PHP-capable host (Apache or Nginx + PHP-FPM).

1. `npm run build`.
2. Upload the **contents of `dist/`** and the **`api/` folder** to the web root,
   so `index.html`, `audit.html`, `thanks.html`, `assets/`, and `api/lead.php`
   all sit together. The pages call `api/lead.php` by relative path, so this
   layout just works.
3. In your **TidyCal** booking settings, set the post-booking redirect to the
   hosted `thanks.html` URL. The confirmation page has a frame-buster that breaks
   it out of the calendar iframe. The "I have picked my time, continue" button is
   the manual fallback.

---

## Leads and automation

The audit POSTs a JSON lead to `api/lead.php` at four moments, tagged by `segment`:

| segment | when | do this |
|---|---|---|
| `started` | name + email submitted on the opening screen | store the lead |
| `qualified` | studio booked the demo path | notify sales / push to CRM |
| `too_small` | team under 5 and fewer than 3 projects | email **The Lean Studio Playbook** |
| `not_fit` | wrong industry or outside India | nurture or ignore |

`lead.php` validates the email and appends each record to `api/leads.jsonl`
(name, email, segment, all nine answers, score, timestamp, IP). Swap the file
storage for a database insert, a `mail()` send, or a CRM/webhook forward at the
marked block. The ebook send for `too_small` has a commented stub ready.

---

## Where to change things

In `src/audit/app.js` (top of the file):

```js
window.TIDYCAL_URL  = "https://tidycal.com/marketingptgtech/30min-free-zygn-demo";
window.LEAD_WEBHOOK = "api/lead.php";          // the PHP API the audit posts to
window.EBOOK_TITLE  = "The Lean Studio Playbook";
window.THANKYOU_URL = "thanks.html";           // where a booked studio lands
```

In `src/editorial/app.js`: `window.AUDIT_URL = "audit.html"` (the CTA target).

---

## Meta Pixel

Pixel `1240909010835286` is in each page's `<head>` and fires `PageView`. The app
logic fires `AuditClick` (editorial CTA), `Lead` (audit name + email),
`AuditComplete` with the segment (audit result), and `Schedule` (confirmation).
