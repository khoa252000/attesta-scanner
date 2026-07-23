// Shared lead/scan sink: forwards a row to the no-code webhook (Google Apps Script →
// Google Sheet) set in LEADS_WEBHOOK_URL. No DB. Failures are logged, never thrown —
// a down sink must never break a scan or a lead submission.

export interface SinkRow {
  /** "scan" = a store URL was submitted; "lead" = an email was captured. */
  type: "scan" | "lead";
  /** Empty for scan rows; the captured address for lead rows. */
  email: string;
  /** Exact text the merchant typed in the input box. */
  url: string;
  /** Normalized hostname actually scanned. */
  store: string;
  totalFindings: number | null;
  /** Distinct flagged terms, comma-joined. */
  terms: string;
  /** "category (count); ..." breakdown. */
  categories: string;
  /** ISO timestamp. */
  at: string;
}

/** Mask an email for logging: first 3 chars + "***@" + domain. Never log the full address. */
export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at < 0) return email ? "***" : "";
  return `${email.slice(0, 3)}***@${email.slice(at + 1)}`;
}

/**
 * Forward a row to the sink. Awaits the POST (so it completes in the serverless
 * function's lifetime) but swallows all errors — the caller's response is unaffected.
 */
export async function sendToSink(row: SinkRow): Promise<void> {
  const logSafe = { ...row, email: maskEmail(row.email) };

  const sink = process.env.LEADS_WEBHOOK_URL;
  if (!sink) {
    // No sink configured (local/dev). Log (masked) so nothing is lost silently.
    console.log(`[sink] (no LEADS_WEBHOOK_URL) ${row.type}`, JSON.stringify(logSafe));
    return;
  }

  try {
    const res = await fetch(sink, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      console.error(`[sink] ${row.type} returned`, res.status, JSON.stringify(logSafe));
    }
  } catch (e) {
    console.error(`[sink] ${row.type} failed:`, e, JSON.stringify(logSafe));
  }
}
