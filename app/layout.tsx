import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Free EU Green Claims Scanner — is your 'eco-friendly' claim illegal? | Attesta",
  description:
    "Scan your Shopify store against the EU's Green Transition Directive (Directive (EU) 2024/825, amending the Unfair Commercial Practices Directive) — vague terms like 'eco-friendly', 'green', 'carbon-neutral'. Free, no install. Applies from 27 Sep 2026.",
  keywords: [
    "EU Green Claims Directive",
    "greenwashing compliance Shopify",
    "ECGT",
    "eco-friendly claim illegal EU",
    "green claims checker",
    "Directive 2024/825",
  ],
  openGraph: {
    title: "Is your 'eco-friendly' claim about to become illegal?",
    description:
      "Free scan of your store against the EU's Green Transition Directive (Directive (EU) 2024/825, amending the Unfair Commercial Practices Directive). Applies from 27 Sep 2026.",
    type: "website",
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
    shortcut: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e0d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
