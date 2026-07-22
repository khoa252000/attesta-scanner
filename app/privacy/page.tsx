import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Attesta Scanner",
  description:
    "How the free Attesta Green Claims Scanner handles the email address and store URL you submit.",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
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
        <section className="hero" style={{ paddingBottom: 24 }}>
          <div className="wrap" style={{ maxWidth: 760 }}>
            <h1 style={{ fontSize: "clamp(28px, 4vw, 40px)", maxWidth: "none" }}>Privacy Policy</h1>
            <p className="sub" style={{ marginBottom: 0 }}>
              How the free Attesta Green Claims Scanner handles the information you give it.
            </p>
          </div>
        </section>

        <div className="wrap" style={{ maxWidth: 760, paddingBottom: 56 }}>
          <p className="disclaimer" style={{ marginBottom: 28 }}>
            <strong>This is a template pending legal review.</strong> It describes our current,
            good-faith intentions for this landing page. Sections marked{" "}
            <code>[PLACEHOLDER: …]</code> must be completed by the operator (and reviewed by a
            lawyer) before this page is relied upon.
          </p>

          <p>
            This page (the &ldquo;free Green Claims Scanner&rdquo;) lets you scan your public
            storefront and, optionally, submit your email to receive a report. Attesta is the{" "}
            <strong>data controller</strong> for the personal data collected through this form and
            is responsible for how it is used. This policy explains what we collect, why, and the
            rights you have under the EU General Data Protection Regulation (GDPR).
          </p>

          <h2 style={{ marginTop: 36 }}>1. Who we are (data controller)</h2>
          <p>
            <strong>Controller:</strong> [PLACEHOLDER: legal entity / trading name]
            <br />
            <strong>Address:</strong> [PLACEHOLDER: registered postal address]
            <br />
            <strong>Contact for privacy matters:</strong>{" "}
            [PLACEHOLDER: privacy contact email, e.g. privacy@attesta.example]
          </p>

          <h2 style={{ marginTop: 36 }}>2. What we collect</h2>
          <ul>
            <li>
              <strong>Your email address</strong> — only if you choose to submit it to receive your
              report.
            </li>
            <li>
              <strong>The store URL you submit</strong> for scanning, and the number of findings
              from that scan.
            </li>
            <li>
              <strong>Basic, privacy-friendly analytics</strong> (aggregate page views and events)
              via our hosting/analytics provider. We do not build advertising profiles.
            </li>
          </ul>
          <p>
            The scan itself reads only the <strong>public</strong> pages of the store URL you
            provide. We do not access any store admin, customer, or order data.
          </p>

          <h2 style={{ marginTop: 36 }}>3. Why we use it (purpose)</h2>
          <ul>
            <li>To send you the scan report you requested.</li>
            <li>
              To send occasional updates about EU green-claims compliance and the Attesta product,
              until you unsubscribe.
            </li>
            <li>To understand, in aggregate, how the page is used so we can improve it.</li>
          </ul>

          <h2 style={{ marginTop: 36 }}>4. Legal basis</h2>
          <p>
            We rely on your <strong>consent</strong> (GDPR Art. 6(1)(a)), given when you tick the
            box and submit your email. You can withdraw consent at any time (see &ldquo;Your
            rights&rdquo; below); withdrawal does not affect processing carried out before you
            withdrew.
          </p>

          <h2 style={{ marginTop: 36 }}>5. Who processes the data (processors)</h2>
          <p>
            We keep our stack minimal and use trusted third parties who process data on our behalf:
          </p>
          <ul>
            <li>
              <strong>Email/lead sink</strong> — the service that receives and stores submitted
              leads (e.g. Formspree, or a Google Apps Script / Google Sheets endpoint).{" "}
              [PLACEHOLDER: name the actual provider in use]
            </li>
            <li>
              <strong>Hosting &amp; analytics</strong> — Vercel (hosting and Vercel Web Analytics).
            </li>
          </ul>
          <p>
            Where a processor transfers data outside the EU/EEA, such transfers are covered by
            appropriate safeguards (e.g. Standard Contractual Clauses).{" "}
            [PLACEHOLDER: confirm transfer mechanism once providers are finalised]
          </p>

          <h2 style={{ marginTop: 36 }}>6. How long we keep it (retention)</h2>
          <p>
            We keep your email only as long as needed for the purposes above or until you ask us to
            erase it or unsubscribe. Retention period: [PLACEHOLDER: e.g. 24 months, then deleted].
          </p>

          <h2 style={{ marginTop: 36 }}>7. Your rights</h2>
          <p>Under the GDPR you have the right to:</p>
          <ul>
            <li>access the personal data we hold about you;</li>
            <li>rectify inaccurate data;</li>
            <li>erasure (&ldquo;right to be forgotten&rdquo;);</li>
            <li>object to processing, and withdraw consent at any time;</li>
            <li>data portability (receive your data in a portable format).</li>
          </ul>
          <p>
            To exercise any of these, email{" "}
            [PLACEHOLDER: privacy contact email]. Every marketing email also includes a one-click
            unsubscribe link.
          </p>

          <h2 style={{ marginTop: 36 }}>8. Complaints</h2>
          <p>
            You have the right to lodge a complaint with an EU supervisory authority (data
            protection authority), in particular in the EU country where you live or work.{" "}
            [PLACEHOLDER: name our lead supervisory authority, if applicable]
          </p>

          <p className="disclaimer" style={{ marginTop: 36 }}>
            This policy is a template provided for transparency and is <strong>pending legal
            review</strong>. It is not legal advice. Last updated: [PLACEHOLDER: date].
          </p>
        </div>
      </main>

      <footer className="site-footer">
        <div className="wrap" style={{ flexDirection: "column", gap: 16 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px 18px",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <span>© {new Date().getFullYear()} Attesta · EU Green Claims compliance for Shopify.</span>
            <a href="/">← Back to the scanner</a>
          </div>
        </div>
      </footer>
    </>
  );
}
