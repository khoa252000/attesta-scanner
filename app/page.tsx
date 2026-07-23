"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Scales,
  LockKey,
  Timer,
  MagnifyingGlass,
  CheckCircle,
  ArrowRight,
} from "@phosphor-icons/react";

interface Sample {
  matchedText: string;
  category: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  snippet: string;
  citation: string;
  explanation: string;
  pageUrl: string;
}
interface ScanResult {
  store: string;
  pagesScanned: number;
  totalFindings: number;
  bySeverity: Record<string, number>;
  byCategory: Record<string, number>;
  samples: Sample[];
}

const DEADLINE = Date.UTC(2026, 8, 27); // 27 Sep 2026
const INITIAL_VISIBLE = 5; // findings shown before "Load more"
const LOAD_STEP = 5; // findings revealed per "Load more" click

export default function Page() {
  const [url, setUrl] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [emailError, setEmailError] = useState("");

  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  useEffect(() => {
    const d = Math.ceil((DEADLINE - Date.now()) / 86_400_000);
    setDaysLeft(d > 0 ? d : 0);
  }, []);

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || scanning) return;
    setScanning(true);
    setScanError("");
    setResult(null);
    setSubmitted(false);
    setVisibleCount(INITIAL_VISIBLE);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanError(data.error ?? "Something went wrong. Please try again.");
      } else {
        setResult(data as ScanResult);
        document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch {
      setScanError("Couldn't reach the scanner. Check your connection and try again.");
    } finally {
      setScanning(false);
    }
  }

  async function handleLead(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setEmailError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError("Please enter a valid email.");
      return;
    }
    if (!consent) {
      setEmailError("Please tick the box so we can email your report.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          url: url.trim(), // the EXACT text the merchant typed in the input box
          store: result?.store ?? "", // normalized hostname actually scanned
          totalFindings: result?.totalFindings ?? null,
          // Which claims were flagged (distinct terms) + category breakdown — richer than a bare count.
          terms: result
            ? Array.from(new Set(result.samples.map((s) => s.matchedText.toLowerCase()))).join(", ")
            : "",
          categories: result
            ? Object.entries(result.byCategory)
                .map(([k, v]) => `${k} (${v})`)
                .join("; ")
            : "",
          consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) setEmailError(data.error ?? "Something went wrong. Please try again.");
      else setSubmitted(true);
    } catch {
      setEmailError("Couldn't submit right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const clean = result && result.totalFindings === 0;
  const flagged = result && result.totalFindings > 0;

  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <div className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-logo" src="/icon-64.png" alt="Attesta" width={26} height={26} />
            <span>Attesta</span>
          </div>
          <span className="header-note">EU Green Claims compliance for Shopify</span>
        </div>
      </header>

      <main>
        {/* ---------- hero + scan ---------- */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">
                <Timer size={15} weight="bold" />
                Directive (EU) 2024/825 · applies 27 Sep 2026
              </span>
              <h1>
                Is your <span className="accent">&ldquo;eco-friendly&rdquo;</span> claim about to
                become illegal?
              </h1>
              <p className="sub">
                A new EU law restricts vague terms like &ldquo;eco-friendly&rdquo;,
                &ldquo;green&rdquo; and &ldquo;carbon-neutral&rdquo; unless you can prove them — with
                national penalties up to <strong>4% of annual turnover</strong>. Paste your store URL
                to check your public pages in under a minute.
              </p>

              <form className="scan-form" onSubmit={handleScan}>
                <input
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  placeholder="yourstore.myshopify.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  aria-label="Your store URL"
                  disabled={scanning}
                />
                <button className="btn btn-primary" type="submit" disabled={scanning}>
                  {scanning ? (
                    <>
                      <span className="spinner" /> Scanning…
                    </>
                  ) : (
                    <>
                      <MagnifyingGlass size={18} weight="bold" /> Scan my store — free
                    </>
                  )}
                </button>
              </form>
              <p className="form-note">
                <ShieldCheck size={16} weight="fill" />
                No install. No login. No credit card. We only read your public pages.
              </p>
              <p className="form-note-legal">
                Results are an automated first-pass check, not legal advice — see full disclaimer
                below.
              </p>

              {scanError && <div className="inline-error">{scanError}</div>}
            </div>

            {/* Static example so visitors see the value before they scan. */}
            <aside className="hero-demo" aria-hidden="true">
              <div className="demo-card">
                <span className="demo-label">Example result</span>
                <div className="finding high">
                  <div className="finding-top">
                    <span className="finding-term">&ldquo;eco-friendly&rdquo;</span>
                    <span className="sev-pill high">high-risk</span>
                  </div>
                  <p className="finding-snippet">
                    Our <mark>eco-friendly</mark> packaging is better for the planet.
                  </p>
                  <p className="finding-meta">
                    <span className="cite">Directive (EU) 2024/825, Art. 2</span> · Vague
                    environmental claim with no proof — restricted unless substantiated.
                  </p>
                </div>
                <div className="demo-fix">
                  <span className="fix-label">
                    <CheckCircle size={15} weight="fill" /> Suggested rewrite
                  </span>
                  Packaging made from 80% recycled cardboard, certified by [scheme].
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* ---------- results / skeleton ---------- */}
        <div className="wrap" id="results">
          {scanning && (
            <div className="skeleton" aria-hidden>
              <div className="skeleton-line" style={{ width: "40%", height: 28 }} />
              <div className="skeleton-line" style={{ width: "70%" }} />
              <div className="skeleton-line" style={{ width: "90%" }} />
              <div className="skeleton-line" style={{ width: "60%" }} />
            </div>
          )}

          {flagged && result && (
            <div className="results">
              <div className="result-head">
                <span className="result-count flagged">{result.totalFindings}</span>
                <span className="result-sub">
                  claim{result.totalFindings === 1 ? "" : "s"} on <strong>{result.store}</strong> may
                  not hold up under the EU&rsquo;s new Green Transition rules (Directive (EU)
                  2024/825) ({result.pagesScanned} page
                  {result.pagesScanned === 1 ? "" : "s"} scanned).
                </span>
              </div>

              <p className="disclaimer" style={{ marginTop: 0, marginBottom: 20 }}>
                This isn&rsquo;t a legal verdict — it&rsquo;s a first-pass check against the terms
                and practices the Directive flags as high-risk, so you know what to look at before a
                regulator or competitor does.
              </p>

              <div className="sev-row">
                {(["HIGH", "MEDIUM", "LOW"] as const).map((s) =>
                  result.bySeverity[s] ? (
                    <span key={s} className={`sev-pill ${s.toLowerCase()}`}>
                      {result.bySeverity[s]} {s.toLowerCase()}-risk
                    </span>
                  ) : null,
                )}
              </div>

              {result.samples.slice(0, visibleCount).map((f, i) => (
                <Finding key={i} f={f} />
              ))}

              {visibleCount < result.samples.length && (
                <button
                  className="btn btn-secondary btn-block"
                  type="button"
                  onClick={() => setVisibleCount((v) => v + LOAD_STEP)}
                >
                  Load more — showing {visibleCount} of {result.samples.length}
                </button>
              )}

              {visibleCount >= result.samples.length &&
                result.totalFindings > result.samples.length && (
                  <p className="finding-meta" style={{ margin: "6px 2px 0" }}>
                    + {result.totalFindings - result.samples.length} more found across your pages —
                    the full list and a step-by-step fix for each come in your emailed report.
                  </p>
                )}

              <EmailCapture
                clean={false}
                email={email}
                setEmail={setEmail}
                consent={consent}
                setConsent={setConsent}
                submitting={submitting}
                submitted={submitted}
                emailError={emailError}
                onSubmit={handleLead}
              />
            </div>
          )}

          {clean && result && (
            <div className="results">
              <div className="result-head">
                <span className="result-count clean">0</span>
                <span className="result-sub">
                  flagged on <strong>{result.store}</strong> today — get alerted if a future edit
                  reintroduces risk before the 27 Sep 2026 deadline.
                </span>
              </div>
              <p className="disclaimer" style={{ marginTop: 0, marginBottom: 20 }}>
                We checked the English-language claims on your public pages, and they look clean
                against the terms and practices the Directive flags as high-risk today. That&rsquo;s
                genuinely good news — but a new product description or seasonal banner can reintroduce
                risk. This is a first-pass check, not legal advice.
              </p>
              <EmailCapture
                clean
                email={email}
                setEmail={setEmail}
                consent={consent}
                setConsent={setConsent}
                submitting={submitting}
                submitted={submitted}
                emailError={emailError}
                onSubmit={handleLead}
              />
            </div>
          )}
        </div>

        {/* ---------- trust bar ---------- */}
        {!result && (
          <section className="band">
            <div className="wrap">
              <div className="trust">
                <div className="t">
                  <h4>
                    <Scales size={18} weight="regular" style={{ verticalAlign: "-3px", marginRight: 7 }} />
                    Grounded in the actual law
                  </h4>
                  <p>
                    Every rule comes straight from Directive (EU) 2024/825 (EUR-Lex), not a guess.
                  </p>
                </div>
                <div className="t">
                  <h4>
                    <Timer size={18} weight="regular" style={{ verticalAlign: "-3px", marginRight: 7 }} />
                    The deadline is real
                  </h4>
                  <p>
                    Enforcement begins 27 September 2026{daysLeft != null ? ` — about ${daysLeft} days away.` : "."}
                  </p>
                </div>
                <div className="t">
                  <h4>
                    <LockKey size={18} weight="regular" style={{ verticalAlign: "-3px", marginRight: 7 }} />
                    Privacy-first
                  </h4>
                  <p>
                    We scan your public storefront only. No customer data, no order data — nothing you
                    don&rsquo;t already show the world.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ---------- what we check ---------- */}
        <section className="band">
          <div className="wrap">
            <h2>What the scan checks</h2>
            <div className="grid3">
              <div className="point">
                <p className="num">01</p>
                <h4>Risky claims, named</h4>
                <p>
                  We match your pages against the terms and practices the EU Directive itself flags
                  as high-risk — vague claims like &ldquo;eco-friendly&rdquo; and offset-based
                  &ldquo;carbon-neutral&rdquo;.
                </p>
              </div>
              <div className="point">
                <p className="num">02</p>
                <h4>Plain-English fixes</h4>
                <p>
                  For each flagged claim, the full report suggests a clearer, defensible rewrite you
                  can paste straight in — no legal jargon, no guesswork about what&rsquo;s allowed.
                </p>
              </div>
              <div className="point">
                <p className="num">03</p>
                <h4>Before the deadline</h4>
                <p>
                  Enforcement lands 27 Sep 2026. Find and fix risky wording now — on your own terms,
                  not after a customer complaint or a competitor reports you to a regulator.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap" style={{ flexDirection: "column", gap: 16 }}>
          <p className="disclaimer" style={{ width: "100%" }}>
            <strong>Attesta is a compliance tool, not a law firm.</strong> Scan results are an
            automated first-pass check against Directive (EU) 2024/825&rsquo;s published wording
            — they help you spot claims worth reviewing, but they are not legal advice and don&rsquo;t
            guarantee compliance. For anything high-stakes, talk to a lawyer.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px", justifyContent: "space-between", width: "100%" }}>
            <span>© {new Date().getFullYear()} Attesta · EU Green Claims compliance for Shopify — full app coming soon.</span>
            <a href="/privacy">Privacy Policy</a>
          </div>
        </div>
      </footer>
    </>
  );
}

function Finding({ f }: { f: Sample }) {
  return (
    <div className={`finding ${f.severity.toLowerCase()}`}>
      <div className="finding-top">
        <span className="finding-term">&ldquo;{f.matchedText}&rdquo;</span>
        <span className="finding-cat">{f.category}</span>
      </div>
      <p className="finding-snippet">{highlight(f.snippet, f.matchedText)}</p>
      <p className="finding-meta">
        <span className="cite">{f.citation}</span> · {f.explanation}
      </p>
    </div>
  );
}

function EmailCapture(props: {
  clean: boolean;
  email: string;
  setEmail: (v: string) => void;
  consent: boolean;
  setConsent: (v: boolean) => void;
  submitting: boolean;
  submitted: boolean;
  emailError: string;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const { clean, email, setEmail, consent, setConsent, submitting, submitted, emailError, onSubmit } = props;

  if (submitted) {
    return (
      <div className="capture">
        <div className="capture-done">
          <CheckCircle size={22} weight="fill" />
          {clean
            ? "You're on the list — we'll follow up by email before the 27 Sep 2026 deadline."
            : "You're on the list — we'll follow up by email with your full report and fix guide."}
        </div>
      </div>
    );
  }

  return (
    <div className="capture">
      <h3>{clean ? "Send me a pre-deadline re-check" : "Unlock your full report"}</h3>
      <p>
        Enter your email and we&rsquo;ll send you your{" "}
        <strong>{clean ? "free re-check reminder" : "full scan report"}</strong>, a{" "}
        <strong>step-by-step fix guide</strong> for each claim, and a{" "}
        <strong>reminder before 27 Sep 2026</strong> so you&rsquo;re not scrambling at the deadline.
      </p>
      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            placeholder="you@yourstore.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
          />
        </div>
        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            disabled={submitting}
          />
          <span>
            Email me this report and occasional Green Claims compliance updates. No spam, unsubscribe
            anytime. See our <a href="/privacy">Privacy Policy</a>.
          </span>
        </label>
        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner" /> Sending…
            </>
          ) : (
            <>
              {clean ? "Send my re-check reminder" : "Send my full report"}
              <ArrowRight size={18} weight="bold" />
            </>
          )}
        </button>
        {emailError && <div className="inline-error">{emailError}</div>}
      </form>
    </div>
  );
}

/** Highlight the matched term inside its snippet (case-insensitive, first occurrence). */
function highlight(snippet: string, term: string) {
  const idx = snippet.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return snippet;
  return (
    <>
      {snippet.slice(0, idx)}
      <mark>{snippet.slice(idx, idx + term.length)}</mark>
      {snippet.slice(idx + term.length)}
    </>
  );
}
