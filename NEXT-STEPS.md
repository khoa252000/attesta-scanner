# Attesta Scanner — Handoff / Next Steps (as of 2026-07-22)

## Where things stand

- **LIVE:** https://attesta-scanner.vercel.app (Vercel free tier, Next.js). Build green, team-reviewed
  (growth copy, legal, security, qa) — all blockers fixed. Prod smoke-tested: `/api/scan` works on
  Vercel (pelacase.com → 9 findings), `/api/lead` returns ok.
- **Lead sink:** Google Apps Script web app → your Google Sheet.
  `LEADS_WEBHOOK_URL` = `https://script.google.com/macros/s/AKfycbxizd3_...FW_Z5-m3/exec`
  (set in `.env.local` for local + must be set in Vercel env for prod).
  Sheet columns: Timestamp · Email · Store URL (exact typed input) · Findings · Terms · Categories.
- **UI:** results show 5 findings then a **"Load more" (+5)** button; email capture = get the full
  report + fix guide + deadline reminder (no bait-and-switch lock).
- **Engine fixes also ported to the MAIN app** `../attesta` (160 tests green): colour-name guard for
  "green"/"natural" + `<script>/<style>` stripping. "green" stays HIGH (legal-confirmed).
- Local dev: `npm run dev` → http://localhost:3000

## TODO tonight (in order)

1. ✅ **DONE (2026-07-23):** prod env verified — `LEADS_WEBHOOK_URL` set on Vercel, PROD-TEST row landed in the Sheet, leads flow.
2. ✅ **DONE (2026-07-23):** `/privacy` fully filled — Controller = Auren (Attesta), HCMC Vietnam,
   contact dangkhoa2520ss@gmail.com; processors Google + Vercel; SCCs; 24-mo retention; VN-based
   operator note for supervisory authority. No PLACEHOLDER left, typecheck clean.
   ⏳ Still need to **redeploy**: `npx vercel --prod`. (Pending human lawyer review before heavy traffic.)
2b. ✅ **DONE (2026-07-23):** scan-event logging added — `lib/sink.ts` (`sendToSink`) now writes a
   `type:"scan"` row (blank email) to the Sheet on every scan, plus the existing `type:"lead"` row on
   email submit. Apps Script updated to "Cách B" (tab `Leads`, cols Timestamp/Type/Email/Store URL/
   Store/Findings/Terms/Categories). Verified working. Funnel = scan rows vs lead rows.

3. **Enable Vercel Analytics** (Vercel dashboard → Analytics → Enable, free) to count views/scans.
4. **Do one real end-to-end test:** on the live URL, scan a real eco store → submit email → confirm a
   row lands in the Sheet with the real email + full URL + Terms + Categories.
5. **SEED** the scanner into channels (give-first, not spammy) — templates below. Link:
   `https://attesta-scanner.vercel.app`
6. **MEASURE** views → scans → emails for 2–4 weeks.
   🚦 **Gate ~mid-Aug:** real pull (people scan AND leave emails, no paid ads) → proceed to submit the
   full Shopify app (P1). Crickets → stop; total spend stayed ~$0.

## Seed templates (EN, give-first)

**Reddit (r/shopify, r/ecommerce):**
> I built a free tool to check if your store breaks the new EU "green claims" law (enforced Sep 27).
> Directive 2024/825 restricts vague terms like "eco-friendly"/"green"/"carbon-neutral" unless proven
> (fines up to 4% of turnover). Free scanner reads your public pages, flags risky claims, no install:
> [link]. Not legal advice — feedback on false positives welcome.

**Facebook EU seller group:**
> Selling "eco/sustainable" in the EU? New law (27 Sep) restricts unproven green claims. Free checker:
> paste your store URL, see flagged claims in ~1 min — [link]. No signup to scan.

**Cold DM to an eco brand (public IG/email, personalised):**
> Hi [brand] — ran your store through a free EU Green Claims checker (new law 27 Sep, fines up to 4%
> turnover). Found a few phrases like "[eco-friendly]" that may need rephrasing. Free report, no
> strings: [link] — not legal advice, just a heads-up before the deadline.

**Indie Hackers / LinkedIn:**
> EU's new anti-greenwashing law hits Shopify merchants 27 Sep. Built a free scanner that flags risky
> "green" claims on any store in ~1 min: [link]. Curious if merchants care yet — feedback welcome.

## Key commands / files

- Redeploy prod: `npx vercel --prod`
- Local: `npm run dev`
- Env (Vercel): `npx vercel env add LEADS_WEBHOOK_URL production`
- Files: `app/page.tsx` (UI), `app/api/scan/route.ts`, `app/api/lead/route.ts`, `lib/scrape.ts`
  (SSRF), `lib/detect/` + `lib/taxonomy/` (engine, copied from ../attesta), `app/privacy/page.tsx`.
- Full context: `../attesta/docs/status/2026-07-22-timeline.md`, `../attesta/docs/DECISIONS.md` (2026-07-22 entries).
