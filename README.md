# Attesta Scanner — free EU Green Claims storefront scanner

A **$0 demand-validation landing page** for Attesta (see `../attesta/docs/status/2026-07-22-timeline.md`,
P0). It reuses Attesta's rule-based detection engine (`lib/detect` + `lib/taxonomy`, copied verbatim
from `attesta/app/lib/`) on a merchant's **public storefront HTML** — no Shopify install, no auth.

**The only job of this page:** get EU Shopify merchants to (1) scan their store and (2) leave an email.
The scan is the hook; the email is the signal we measure.

## Stack
- Next.js (App Router), React, TypeScript — deploys free on Vercel.
- No Tailwind: native CSS in `app/globals.css` (zero build-config risk). One accent, light+dark, restrained motion.
- Icons: `@phosphor-icons/react`. Analytics: `@vercel/analytics`.

## Layout
```
app/
  layout.tsx        SEO metadata + Vercel Analytics
  page.tsx          the landing page (scan → results → email capture)
  globals.css       design system
  api/scan/route.ts fetch public pages + run the detector
  api/lead/route.ts email capture → forwards to LEADS_WEBHOOK_URL
lib/
  detect/           copied from attesta (pure detection engine)
  taxonomy/         copied from attesta (ECGT term rules, groups A + D, EN)
  scrape.ts         public-storefront fetch + SSRF guard + link discovery
```

## Local dev
```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run build      # production build
```

## Deploy to Vercel (free)
1. Push this folder to a Git repo (or `vercel` CLI from here).
2. Import the project on vercel.com → framework auto-detected (Next.js).
3. Set env var **`LEADS_WEBHOOK_URL`** (Project → Settings → Environment Variables) to a free no-code
   sink so captured emails go somewhere:
   - **Formspree** (`https://formspree.io/f/XXXX`), or
   - a **Google Apps Script** web app that appends a row to a Sheet, or a Zapier/Make catch-hook.
   Without it, leads are only written to the function logs — set it before seeding traffic.
4. (Optional) A custom domain is NOT needed to validate — the free `*.vercel.app` subdomain works.
   Buy a domain only once demand is proven (see the cost doc).
5. Vercel Web Analytics: enable in the dashboard (free) to see pageviews. Scan/email counts come from
   the `LEADS_WEBHOOK_URL` sink + your analytics.

## What "success" looks like (the P0 gate, ~mid Aug)
Measure over 2–4 weeks of seeding (Shopify EU groups, r/shopify, eco brands):
- **Views → scans → emails.** The drop-off between each is the insight.
- A real pull signal = people scan AND leave emails **without paid ads**.
- Crickets → stop; you spent $0. Pull → proceed to submit the full app (P1).

## Notes / limits (validation MVP, deliberately minimal)
- Scans homepage + up to 4 internal `/products|collections|pages/` URLs (Vercel function budget).
- English taxonomy only (DE/FR is gated in the main app pending lawyer sign-off).
- SSRF guard resolves DNS + validates every A/AAAA record (rejects loopback/private/link-local/
  CGNAT/reserved and their IPv6 equivalents incl. IPv4-mapped), pins the connection to the validated
  IP via an `undici` agent (DNS-rebind-safe), and re-validates every redirect hop (manual, max 3).
- `/api/scan` is rate-limited to ~6 requests/min per IP (`x-forwarded-for`) with an in-memory Map.
  This is **best-effort per warm serverless instance only** (resets on cold start, not shared across
  instances). For real protection, upgrade to a shared store — Upstash `@upstash/ratelimit`.
- "Unlock full report" gates the *remaining* samples behind the email — the email is what we're validating.
- **Not legal advice** — the disclaimer is shown on results + footer (hard product rule). Never assert
  "you are in violation"; always "may / could / worth reviewing".
