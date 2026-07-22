import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Minimal, dependency-free email sanity check (validation MVP — real deliverability
// is verified later, not here).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mask an email for logging: first 3 chars + "***@" + domain. Never log the full address. */
function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at < 0) return "***";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  return `${local.slice(0, 3)}***@${domain}`;
}

interface LeadBody {
  email?: string;
  url?: string; // EXACT text the merchant typed in the input box
  store?: string; // normalized hostname actually scanned
  totalFindings?: number;
  terms?: string; // distinct flagged terms, comma-joined
  categories?: string; // "category (count); ..." breakdown
  consent?: boolean;
}

export async function POST(request: Request) {
  let body: LeadBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = (body.email ?? "").trim();
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  }
  if (!body.consent) {
    return NextResponse.json(
      { error: "Please tick the consent box so we can email your report." },
      { status: 400 },
    );
  }

  const lead = {
    email,
    url: (body.url ?? "").slice(0, 800), // exact input — allow room for long URLs w/ query params
    store: (body.store ?? "").slice(0, 200),
    totalFindings: Number.isFinite(body.totalFindings) ? body.totalFindings : null,
    terms: (body.terms ?? "").slice(0, 1000),
    categories: (body.categories ?? "").slice(0, 500),
    at: new Date().toISOString(),
  };

  // Masked view for logs — never log the raw email address.
  const logSafe = {
    email: maskEmail(lead.email),
    url: lead.url,
    store: lead.store,
    totalFindings: lead.totalFindings,
    terms: lead.terms,
    categories: lead.categories,
    at: lead.at,
  };

  // Forward to a no-code sink (Formspree / Google Apps Script / Zapier) so we don't run a DB.
  const sink = process.env.LEADS_WEBHOOK_URL;
  if (sink) {
    try {
      const res = await fetch(sink, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(lead),
      });
      if (!res.ok) {
        // Don't lose the lead silently — log (masked) so it can be recovered from function logs.
        console.error("[lead] sink returned", res.status, JSON.stringify(logSafe));
      }
    } catch (e) {
      console.error("[lead] sink failed:", e, JSON.stringify(logSafe));
    }
  } else {
    // No sink configured (local/dev). Log (masked) so the lead isn't lost.
    console.log("[lead] (no LEADS_WEBHOOK_URL set)", JSON.stringify(logSafe));
  }

  return NextResponse.json({ ok: true });
}
