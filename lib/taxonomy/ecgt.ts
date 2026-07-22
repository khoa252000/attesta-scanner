import type { TaxonomyRule } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// ECGT banned-term taxonomy — EN, DE, FR. MVP covers the two per-se blacklist
// groups that are cleanly rule-detectable: A (generic) + D (offset-neutrality).
//
// ⚠️ Annex I point numbers (4a for A, 4c for D) were cross-verified 2026-07-17
// against the official EUR-Lex EN/DE/FR text (recitals 9 + 12 + the Art. 1(4)
// Annex I amendment list) — see VERIFIED_A / VERIFIED_D below and
// docs/legal/ecgt-taxonomy.md for the full method + residual-risk note. Any rule
// WITHOUT a `citationVerification` (e.g. A_COMMON) is still unverified — do not
// present its Annex point number as certain, and do not add one.
//
// ⚠️ Multi-language: add other EU languages ONLY from official EUR-Lex translations
// (eli/dir/2024/825/oj/<lang>), never machine-translated. DE/FR term lists below are
// sourced this way; do not add further languages without repeating the same method.
// ─────────────────────────────────────────────────────────────────────────────

const CITE_A =
  "Generic environmental claim — Annex I UCPD, point 4a (as inserted by Directive (EU) 2024/825, Art. 1(4); recital 9). Banned unless recognised excellent environmental performance is proven.";
const CITE_D =
  "Offsetting-based neutrality claim — Annex I UCPD, point 4c (as inserted by Directive (EU) 2024/825, Art. 1(4); recital 12). Banned where based on carbon offsetting.";

// Verification record shared by the A/D rules across languages. Confirmed 2026-07-17 by
// the legal-advisor agent via multiple independent EUR-Lex fetches of the EN/DE/FR
// consolidated text of Directive (EU) 2024/825 (recitals 9 + 12, and the Annex I amendment
// list in Art. 1(4)), cross-checked against each other for consistency. This is AI-assisted
// primary-source verification, NOT a substitute for a qualified lawyer reading the official
// Official Journal PDF — recommended before relying on the exact Annex point number in any
// merchant-facing legal representation or before App Store launch.
const VERIFIED_A = {
  verifiedBy:
    "legal-advisor agent — EUR-Lex cross-check EN/DE/FR (recital 9 + Annex I Art. 1(4) list); human/lawyer re-check recommended before launch",
  verifiedDate: "2026-07-17",
  annexPoint: "4a",
  sourceUrl: "https://eur-lex.europa.eu/eli/dir/2024/825/oj",
};
const VERIFIED_D = {
  verifiedBy:
    "legal-advisor agent — EUR-Lex cross-check EN/DE/FR (recital 12 + Annex I Art. 1(4) list); human/lawyer re-check recommended before launch",
  verifiedDate: "2026-07-17",
  annexPoint: "4c",
  sourceUrl: "https://eur-lex.europa.eu/eli/dir/2024/825/oj",
};

// Group A — generic terms named VERBATIM in recital 9 of Directive (EU) 2024/825 (confirmed
// 2026-07-17 by direct EUR-Lex fetch, see VERIFIED_A). "green" was previously mis-placed in
// A_COMMON below (MEDIUM) even though it IS one of the recital's own listed examples — moved
// here to HIGH to match the verbatim source. HIGH.
const A_NAMED: string[] = [
  "environmentally friendly",
  "eco-friendly",
  "eco friendly",
  "ecofriendly",
  "green",
  "nature's friend",
  "natures friend",
  "ecological",
  "environmentally correct",
  "climate friendly",
  "climate-friendly",
  "gentle on the environment",
  "carbon friendly",
  "carbon-friendly",
  "energy efficient",
  "energy-efficient",
  "biodegradable",
  "biobased",
  "bio-based",
];

// Group A — common green buzzwords in the same spirit but NOT verbatim in the recital text
// (no citationVerification — see doc). MEDIUM (higher false-positive risk; merchant reviews).
const A_COMMON: string[] = [
  "environmentally friendly product",
  "eco",
  "eco-conscious",
  "eco conscious",
  "planet-friendly",
  "planet friendly",
  "earth-friendly",
  "earth friendly",
  "sustainable",
  "sustainably made",
];

// Group D — carbon/climate neutrality via offsetting. HIGH. Whole claim stripped
// (there is no safe short rewrite — the neutrality assertion itself is the problem).
const D_OFFSET: string[] = [
  "climate neutral",
  "climate-neutral",
  "co2 neutral",
  "co2-neutral",
  "carbon neutral",
  "carbon-neutral",
  "carbon positive",
  "climate positive",
  "climate net zero",
  "net zero",
  "net-zero",
  "climate compensated",
  "carbon compensated",
  "co2 compensated",
  "reduced climate impact",
  "limited co2 footprint",
];

export const TAXONOMY_EN: TaxonomyRule[] = [
  {
    id: "A.named.en",
    category: "GENERIC_UNSUBSTANTIATED",
    severity: "HIGH",
    lang: "en",
    terms: A_NAMED,
    citation: CITE_A,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-term",
    explanation:
      "This is a generic environmental claim explicitly named in the directive. It may mislead consumers unless you can prove recognised excellent environmental performance (e.g. an EU Ecolabel or third-party certified scheme).",
    citationVerification: VERIFIED_A,
  },
  {
    id: "A.common.en",
    category: "GENERIC_UNSUBSTANTIATED",
    severity: "MEDIUM",
    lang: "en",
    terms: A_COMMON,
    citation: CITE_A,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-term",
    explanation:
      "This is a vague, generic green claim. Consider replacing it with a specific, verifiable property (e.g. the exact recycled content or certification) rather than a broad label.",
    // NOT verified against the official text: these buzzwords are "in the same spirit" but
    // are not the literal recital-9 examples, so no citationVerification here (see doc).
  },
  {
    id: "D.offset.en",
    category: "OFFSET_NEUTRALITY_CLAIM",
    severity: "HIGH",
    lang: "en",
    terms: D_OFFSET,
    citation: CITE_D,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-claim",
    explanation:
      "Claiming a neutral/positive climate impact that relies on carbon offsetting is banned, because it suggests the product itself has no/positive emissions. State actual, verified emission reductions instead — never an offset-based neutrality claim.",
    citationVerification: VERIFIED_D,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// German (DE) — Group A + D only (the two P0 auto-rewritable per-se blacklist
// groups). Terms sourced VERBATIM from the official EUR-Lex German consolidated
// text of Directive (EU) 2024/825, recitals 9 and 12 (eli/dir/2024/825/oj, DE),
// fetched + cross-checked 2026-07-17. See docs/legal/ecgt-taxonomy.md §3 for the
// full verification log, including the noted 6-vs-7-term discrepancy in recital 12.
// No buzzword/"common" list is added for DE — only the official recital wording,
// to avoid inventing untranslated equivalents (hard boundary: no machine translation).
// ─────────────────────────────────────────────────────────────────────────────

// Group A (DE) — recital 9, 12 terms, verbatim.
const A_NAMED_DE: string[] = [
  "umweltfreundlich",
  "umweltschonend",
  "grün",
  "naturfreundlich",
  "ökologisch",
  "umweltgerecht",
  "klimafreundlich",
  "umweltverträglich",
  "co2-freundlich",
  "co2 freundlich",
  "energieeffizient",
  "biologisch abbaubar",
  "biobasiert",
];

// Group D (DE) — recital 12. Official DE text lists only 6 examples (verified 3x); it does
// NOT contain a term corresponding to EN "climate net zero" / FR "zéro net pour le climat".
// Deliberately left out rather than invented — see doc gap note.
const D_OFFSET_DE: string[] = [
  "klimaneutral",
  "zertifiziert co2-neutral",
  "zertifiziert co2 neutral",
  "co2-positiv",
  "co2 positiv",
  "mit klimaausgleich",
  "klimaschonend",
  "mit reduziertem co2-fußabdruck",
  "mit reduziertem co2 fussabdruck",
];

export const TAXONOMY_DE: TaxonomyRule[] = [
  {
    id: "A.named.de",
    category: "GENERIC_UNSUBSTANTIATED",
    severity: "HIGH",
    lang: "de",
    terms: A_NAMED_DE,
    citation: CITE_A,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-term",
    explanation:
      "Dies ist eine allgemeine Umweltaussage, die in der Richtlinie ausdrücklich genannt wird. Sie kann irreführend sein, sofern keine anerkannte hervorragende Umweltleistung nachgewiesen werden kann (z. B. EU-Ecolabel oder unabhängiges Zertifizierungssystem). Not legal advice — please review.",
    citationVerification: VERIFIED_A,
  },
  {
    id: "D.offset.de",
    category: "OFFSET_NEUTRALITY_CLAIM",
    severity: "HIGH",
    lang: "de",
    terms: D_OFFSET_DE,
    citation: CITE_D,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-claim",
    explanation:
      "Eine auf Kompensation (Offsetting) beruhende Neutralitäts-/Positiv-Aussage zum Klima ist verboten, da sie suggeriert, das Produkt selbst habe keine/positive Emissionen. Verwenden Sie stattdessen tatsächliche, nachgewiesene Emissionsminderungen. Not legal advice — please review.",
    citationVerification: VERIFIED_D,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// French (FR) — Group A + D only, same method as DE above. Terms sourced VERBATIM
// from the official EUR-Lex French consolidated text of Directive (EU) 2024/825,
// recitals 9 and 12, fetched + cross-checked 2026-07-17.
// ─────────────────────────────────────────────────────────────────────────────

// Group A (FR) — recital 9, 12 terms, verbatim (guillemets stripped, apostrophes straightened).
const A_NAMED_FR: string[] = [
  "respectueux de l'environnement",
  "respectueux de la nature",
  "vert",
  "ami de la nature",
  "écologique",
  "bon pour l'environnement",
  "bon pour le climat",
  "favorable à l'environnement",
  "à faible intensité de carbone",
  "économe en énergie",
  "biodégradable",
  "biosourcé",
];

// Group D (FR) — recital 12, 7 terms, verbatim.
const D_OFFSET_FR: string[] = [
  "neutre pour le climat",
  "certifié neutre en co2",
  "bilan carbone positif",
  "zéro net pour le climat",
  "climatiquement compensé",
  "impact réduit sur le climat",
  "empreinte co2 limitée",
];

export const TAXONOMY_FR: TaxonomyRule[] = [
  {
    id: "A.named.fr",
    category: "GENERIC_UNSUBSTANTIATED",
    severity: "HIGH",
    lang: "fr",
    terms: A_NAMED_FR,
    citation: CITE_A,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-term",
    explanation:
      "Il s'agit d'une allégation environnementale générique explicitement citée par la directive. Elle peut induire en erreur, sauf si une performance environnementale excellente reconnue peut être démontrée (par ex. label écologique de l'UE ou certification indépendante). Ceci n'est pas un conseil juridique — merci de vérifier.",
    citationVerification: VERIFIED_A,
  },
  {
    id: "D.offset.fr",
    category: "OFFSET_NEUTRALITY_CLAIM",
    severity: "HIGH",
    lang: "fr",
    terms: D_OFFSET_FR,
    citation: CITE_D,
    autoRewriteEligible: true,
    rewriteStrategy: "strip-claim",
    explanation:
      "Une allégation de neutralité/impact positif sur le climat fondée sur la compensation carbone est interdite, car elle suggère que le produit lui-même n'a pas d'émissions ou en a un impact positif. Indiquez plutôt des réductions d'émissions réelles et vérifiées. Ceci n'est pas un conseil juridique — merci de vérifier.",
    citationVerification: VERIFIED_D,
  },
];

// All languages, keyed by lang code. Add EU translations here (official sources only).
export const TAXONOMY: Record<string, TaxonomyRule[]> = {
  en: TAXONOMY_EN,
  de: TAXONOMY_DE,
  fr: TAXONOMY_FR,
};

export function rulesForLanguages(langs: string[]): TaxonomyRule[] {
  const out: TaxonomyRule[] = [];
  for (const l of langs) {
    const rules = TAXONOMY[l.trim().toLowerCase()];
    if (rules) out.push(...rules);
  }
  return out.length ? out : TAXONOMY_EN;
}

export const SUPPORTED_LANGUAGES = Object.keys(TAXONOMY);
