import { NextResponse } from "next/server";
import { sendToSink } from "@/lib/sink";

export const runtime = "nodejs";

// Minimal, dependency-free email sanity check (validation MVP — real deliverability
// is verified later, not here).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  // Forward to the no-code sink (Google Apps Script → Google Sheet). Masking + error
  // handling live in the shared helper; a down sink logs but never fails the request.
  await sendToSink({
    type: "lead",
    email,
    url: (body.url ?? "").slice(0, 800), // exact input — allow room for long URLs w/ query params
    store: (body.store ?? "").slice(0, 200),
    totalFindings: Number.isFinite(body.totalFindings) ? (body.totalFindings as number) : null,
    terms: (body.terms ?? "").slice(0, 1000),
    categories: (body.categories ?? "").slice(0, 500),
    at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}
