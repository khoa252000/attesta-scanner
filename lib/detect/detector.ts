import type { TaxonomyRule } from "../taxonomy/types";
import { rulesForLanguages } from "../taxonomy/ecgt";
import {
  canonicalTerm,
  collapseWhitespace,
  looksLikeHtml,
  straightenQuotes,
  stripHtml,
} from "./normalize";

export interface Match {
  matchedText: string; // exact surface form found (from the source text)
  matchStart: number; // offset in the analysed plain text
  matchEnd: number;
  snippet: string; // context window around the match
  rule: TaxonomyRule;
  /** Template safe-rewrite of the whole field, or null when flag-only. */
  suggestedRewrite: string | null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface CompiledTaxonomy {
  regex: RegExp;
  byTerm: Map<string, TaxonomyRule>;
}

const cache = new Map<string, CompiledTaxonomy>();

/** Build one alternation regex from all rule terms (longest-first, boundary-aware). */
function compile(rules: TaxonomyRule[]): CompiledTaxonomy {
  const key = rules.map((r) => r.id).join("|");
  const cached = cache.get(key);
  if (cached) return cached;

  const byTerm = new Map<string, TaxonomyRule>();
  const terms: string[] = [];
  for (const rule of rules) {
    for (const t of rule.terms) {
      const canon = canonicalTerm(t);
      if (!byTerm.has(canon)) {
        byTerm.set(canon, rule);
        terms.push(canon);
      }
    }
  }
  // Longest first so "eco-friendly" wins over "eco".
  terms.sort((a, b) => b.length - a.length);
  // Hyphen counts as a boundary char so "eco" won't match inside "eco-friendly",
  // and "green" won't match inside "greenhouse" / "evergreen".
  const alternation = terms.map(escapeRegExp).join("|");
  const regex = new RegExp(`(?<![\\w-])(${alternation})(?![\\w-])`, "gi");
  const compiled = { regex, byTerm };
  cache.set(key, compiled);
  return compiled;
}

// --- Precision heuristic: skip colour-name false positives -------------------
// High-ambiguity terms like "green" fire HIGH inside colour/shade names ("sage green",
// "lime green", "pastel green") which are NOT environmental claims. Live test on
// colourpop.com: 13/13 "green" findings were colour names — that destroys merchant trust.
// This is a PRECISION heuristic (recall-safe: only skips when a colour/shade/material cue
// is immediately adjacent). Genuine env uses ("green product", "green packaging", "goes
// green") are kept because their neighbours aren't colour cues.
// NOTE: the SAME bug exists in the shared attesta detection engine (attesta/app/lib) —
// flagged here only; do NOT edit attesta from this project.
const AMBIGUOUS_COLOUR_TERMS = new Set(["green", "natural"]);
const COLOUR_CUES = new Set([
  "sage", "lime", "olive", "forest", "mint", "dark", "light", "pastel", "neon",
  "emerald", "bottle", "army", "hunter", "sea", "apple", "pale", "bright", "deep",
  "kelly", "leaf", "jade", "teal", "moss", "pine", "grass", "avocado", "khaki",
]);

/** True when an ambiguous term (e.g. "green") is being used as a colour/shade name. */
function looksLikeColourName(text: string, start: number, end: number, matched: string): boolean {
  if (!AMBIGUOUS_COLOUR_TERMS.has(matched.toLowerCase())) return false;
  const before = text.slice(Math.max(0, start - 24), start);
  const after = text.slice(end, end + 24);
  const prevWord = (before.match(/([A-Za-z]+)[\s-]*$/) || [])[1]?.toLowerCase();
  const nextWord = (after.match(/^[\s-]*([A-Za-z]+)/) || [])[1]?.toLowerCase();
  if (prevWord && COLOUR_CUES.has(prevWord)) return true; // "<shade> green"
  if (nextWord && COLOUR_CUES.has(nextWord)) return true; // "green <shade>"
  // A hex colour code adjacent → clearly a colour/swatch context.
  if (/#[0-9a-f]{3,8}\b/i.test(before) || /#[0-9a-f]{3,8}\b/i.test(after)) return true;
  return false;
}

const SNIPPET_PAD = 45;

function makeSnippet(text: string, start: number, end: number): string {
  const from = Math.max(0, start - SNIPPET_PAD);
  const to = Math.min(text.length, end + SNIPPET_PAD);
  let s = text.slice(from, to);
  if (from > 0) s = "…" + s;
  if (to < text.length) s = s + "…";
  return collapseWhitespace(s);
}

/**
 * Produce a template safe-rewrite of `fieldText` by removing the matched claim.
 *  - strip-term:  drop the banned adjective, keep the noun ("eco-friendly bottle" → "bottle")
 *  - strip-claim: drop the whole phrase (offset-neutrality has no safe short form)
 *  - flag-only:   returns null (never auto-rewrite)
 */
export function buildRewrite(fieldText: string, matchedText: string, rule: TaxonomyRule): string | null {
  if (!rule.autoRewriteEligible || rule.rewriteStrategy === "flag-only") return null;
  return removeClaim(fieldText, matchedText);
}

/**
 * Remove one matched claim from `fieldText` and tidy the result. Works on plain text
 * AND on raw HTML (only the term span + an adjacent connector is removed, markup is kept),
 * so the apply path can write it back to Shopify without losing formatting.
 *
 * TODO(legal-review, not fixed yet — only matters once Groups B/C/E/F ship or for HTML
 * polish): (1) the connector-stripping regex below can misfire around a FUTURE flag-only
 * term left in the text next to a stripped auto-applicable one (e.g. wrong connector
 * removed when two claims share a conjunction); (2) stripping a term can leave a dangling
 * empty HTML tag (e.g. `<strong></strong>`) when the term was the tag's only content.
 * Add regression tests for both once those groups are auto-rewritable.
 */
export function removeClaim(fieldText: string, matchedText: string): string {
  const escaped = escapeRegExp(matchedText);
  // Remove the matched span (+ a trailing/leading connector) case-insensitively, once.
  let out = fieldText.replace(
    new RegExp(`\\s*(?:\\band\\b|&|,|–|—|-)?\\s*${escaped}\\b`, "i"),
    "",
  );
  // If nothing changed (e.g. matched form differs), fall back to a plain removal.
  if (out === fieldText) {
    out = fieldText.replace(new RegExp(escaped, "i"), "");
  }

  out = out
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1") // no space before punctuation
    .replace(/([.,;:–—-])\s*\1/g, "$1") // collapse duplicated separators
    .replace(/^[\s,.;:–—-]+/, "") // no leading junk
    .replace(/[\s,–—-]+$/, "") // no trailing junk
    .trim();

  // Re-capitalize first letter if the field started as a sentence.
  if (out && /^[a-z]/.test(out) && /^[A-Z]/.test(fieldText.trim())) {
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  return out;
}

/** Detect banned claims in a single field value. */
export function detectInField(rawValue: string, rules: TaxonomyRule[]): Match[] {
  if (!rawValue) return [];
  const source = looksLikeHtml(rawValue) ? stripHtml(rawValue) : rawValue;
  const text = straightenQuotes(source);
  if (!text.trim()) return [];

  const { regex, byTerm } = compile(rules);
  regex.lastIndex = 0;
  const matches: Match[] = [];
  const seenSpans = new Set<string>();

  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const matchedText = m[1];
    const start = m.index;
    const end = start + matchedText.length;
    const spanKey = `${start}:${end}`;
    if (seenSpans.has(spanKey)) continue;
    seenSpans.add(spanKey);

    const rule = byTerm.get(canonicalTerm(matchedText));
    if (!rule) continue;

    // Skip colour-name false positives ("sage green", "lime green", …).
    if (looksLikeColourName(text, start, end, matchedText)) continue;

    matches.push({
      matchedText,
      matchStart: start,
      matchEnd: end,
      snippet: makeSnippet(text, start, end),
      rule,
      suggestedRewrite: buildRewrite(text, matchedText, rule),
    });
  }
  return matches;
}

/** Convenience: detect using the taxonomy for the given languages. */
export function detect(rawValue: string, langs: string[] = ["en"]): Match[] {
  return detectInField(rawValue, rulesForLanguages(langs));
}
