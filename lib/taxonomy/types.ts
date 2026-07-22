// ECGT taxonomy types. Source of truth: docs/legal/ecgt-taxonomy.md (legal-advisor).
// Directive (EU) 2024/825 amends UCPD 2005/29/EC (Annex I per-se blacklist + Art. 6/7).

export type Category =
  | "GENERIC_UNSUBSTANTIATED" // (A) generic green claim w/o proof of excellent performance
  | "OFFSET_NEUTRALITY_CLAIM" // (D) carbon/climate-neutral based on offsetting
  | "SELF_CERTIFIED_BADGE" // (B) self-made sustainability label
  | "SCOPE_OVERREACH" // (C) claim true for part, presented as whole
  | "UNVERIFIED_FUTURE_CLAIM" // (E) aspirational claim w/o verified plan
  | "LEGAL_MINIMUM_AS_FEATURE"; // (F) legal requirement presented as a feature

export type Severity = "HIGH" | "MEDIUM" | "LOW";

// How the safe-rewrite (rule/template, $0 AI) transforms a matched claim.
//  - "strip-term": remove just the banned adjective, keep the factual noun phrase
//    ("eco-friendly water bottle" -> "water bottle")
//  - "strip-claim": remove the whole offending phrase (offset-neutrality has no safe short form)
//  - "flag-only": never auto-rewrite; requires merchant review (context-dependent groups)
export type RewriteStrategy = "strip-term" | "strip-claim" | "flag-only";

export interface TaxonomyRule {
  /** Stable id, e.g. "A.eco-friendly.en" */
  id: string;
  category: Category;
  severity: Severity;
  /** ISO language code of the terms (official EUR-Lex translation only, never machine-translated). */
  lang: string;
  /**
   * Surface forms to match, lowercased. Matching is normalized + word-boundary aware
   * (see detect/normalize.ts). Include common hyphen/space variants.
   */
  terms: string[];
  /** Legal citation shown to the merchant (never asserted as a definitive ruling). */
  citation: string;
  /** Per-se blacklist groups (A, D) are auto-rewritable; context groups (C, E, F) are flag-only. */
  autoRewriteEligible: boolean;
  rewriteStrategy: RewriteStrategy;
  /** Plain-language explanation for the finding detail (not legal advice). */
  explanation: string;
  /**
   * Optional verification record for the legal citation. ONLY set once a human/agent has
   * actually checked the term list + Annex I point number against the official EUR-Lex
   * source (never on a hunch). Absence of this field means "unverified — do not present
   * the Annex point number as certain". See docs/legal/ecgt-taxonomy.md for the method log.
   */
  citationVerification?: {
    /** Who/what performed the verification, e.g. "legal-advisor agent (EUR-Lex cross-check EN/DE/FR)". */
    verifiedBy: string;
    /** ISO date of verification. */
    verifiedDate: string;
    /** Annex I point number confirmed (e.g. "4a"), only if actually read from the source. */
    annexPoint?: string;
    /** Primary source URL(s) consulted. */
    sourceUrl: string;
  };
}
