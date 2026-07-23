import { NextResponse } from "next/server";
import { detect } from "@/lib/detect/detector";
import { stripHtml } from "@/lib/detect/normalize";
import type { Category } from "@/lib/taxonomy/types";
import {
  extractStorefrontLinks,
  fetchHtml,
  normalizeStoreUrl,
} from "@/lib/scrape";
import { sendToSink } from "@/lib/sink";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_PAGES = 5; // homepage + up to 4 product/collection/page URLs
// Cap high enough that most stores' findings are ALL returned as samples, so the
// "unlock full report" teaser count == what actually renders after the email gate.
const MAX_SAMPLES = 50;

// --- Rate limiting (best-effort, per warm serverless instance) ---------------
// Fixed-window per-IP limiter backed by an in-memory Map. NOTE: this is only
// best-effort — it resets on cold starts and is NOT shared across instances.
// The production upgrade is a shared store like Upstash (@upstash/ratelimit).
const RATE_LIMIT = 6; // requests
const RATE_WINDOW_MS = 60_000; // per minute
const rlBuckets = new Map<string, { count: number; resetAt: number }>();

function clientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for") || "";
  const first = xff.split(",")[0]?.trim();
  return first || "unknown";
}

/** Returns true if this IP is over its per-window quota. */
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const b = rlBuckets.get(ip);
  if (!b || now >= b.resetAt) {
    rlBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    // Opportunistic cleanup so the Map doesn't grow unbounded on a warm instance.
    if (rlBuckets.size > 5000) {
      for (const [k, v] of rlBuckets) if (now >= v.resetAt) rlBuckets.delete(k);
    }
    return false;
  }
  b.count++;
  return b.count > RATE_LIMIT;
}

const CATEGORY_LABEL: Record<Category, string> = {
  GENERIC_UNSUBSTANTIATED: "Vague / unsubstantiated green claim",
  OFFSET_NEUTRALITY_CLAIM: "Offset-based carbon/climate-neutral claim",
  SELF_CERTIFIED_BADGE: "Self-made sustainability label",
  SCOPE_OVERREACH: "Partial claim presented as whole",
  UNVERIFIED_FUTURE_CLAIM: "Aspirational claim without a verified plan",
  LEGAL_MINIMUM_AS_FEATURE: "Legal minimum presented as a feature",
};

interface Sample {
  matchedText: string;
  category: string;
  severity: string;
  snippet: string;
  citation: string;
  explanation: string;
  pageUrl: string;
}

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "Too many scans, please wait a minute." },
      { status: 429 },
    );
  }

  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let store: URL;
  try {
    store = normalizeStoreUrl(body.url ?? "");
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid URL." },
      { status: 400 },
    );
  }

  // 1. Homepage first (also the source of internal links to scan). One quick retry:
  // an empty first read is often transient (e.g. Cloudflare bot-mitigation against
  // cloud IPs), not a bad URL — so we don't blame the merchant's URL below.
  let homeHtml = await fetchHtml(store.toString());
  if (!homeHtml) {
    await new Promise((r) => setTimeout(r, 500));
    homeHtml = await fetchHtml(store.toString());
  }
  if (!homeHtml) {
    return NextResponse.json(
      {
        error:
          "We couldn't fully read that store — it may be blocking automated requests, or be briefly unreachable. Try again in a moment.",
      },
      { status: 502 },
    );
  }

  const links = extractStorefrontLinks(homeHtml, store, MAX_PAGES - 1);
  const otherHtml = await Promise.all(links.map((l) => fetchHtml(l)));

  const pages: { url: string; html: string }[] = [
    { url: store.toString(), html: homeHtml },
    ...links.map((url, i) => ({ url, html: otherHtml[i] })),
  ].filter((p) => p.html);

  // 2. Run the rule-based detector (English taxonomy) over each page's visible text.
  let total = 0;
  const bySeverity: Record<string, number> = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  const byCategory: Record<string, number> = {};
  const samples: Sample[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    const text = stripHtml(page.html);
    const matches = detect(text, ["en"]);
    for (const mt of matches) {
      total++;
      bySeverity[mt.rule.severity] = (bySeverity[mt.rule.severity] ?? 0) + 1;
      const catLabel = CATEGORY_LABEL[mt.rule.category] ?? mt.rule.category;
      byCategory[catLabel] = (byCategory[catLabel] ?? 0) + 1;

      const dedupeKey = `${mt.matchedText.toLowerCase()}::${mt.snippet}`;
      if (samples.length < MAX_SAMPLES && !seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        samples.push({
          matchedText: mt.matchedText,
          category: catLabel,
          severity: mt.rule.severity,
          snippet: mt.snippet,
          citation: mt.rule.citation,
          explanation: mt.rule.explanation,
          pageUrl: page.url,
        });
      }
    }
  }

  // Record the scan itself as a funnel signal (blank email — an email row is only
  // written later, if the merchant submits one via /api/lead). Awaited so it runs
  // inside the function lifetime, but never throws: a down sink must not fail a scan.
  await sendToSink({
    type: "scan",
    email: "",
    url: (body.url ?? "").slice(0, 800),
    store: store.hostname,
    totalFindings: total,
    terms: Array.from(new Set(samples.map((s) => s.matchedText.toLowerCase()))).join(", "),
    categories: Object.entries(byCategory)
      .map(([k, v]) => `${k} (${v})`)
      .join("; "),
    at: new Date().toISOString(),
  });

  return NextResponse.json({
    store: store.hostname,
    pagesScanned: pages.length,
    totalFindings: total,
    bySeverity,
    byCategory,
    samples,
  });
}
