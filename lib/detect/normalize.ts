// Text normalization helpers for detection. Pure, no I/O.

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

/** Strip HTML tags + decode the common entities → plain visible text. */
export function stripHtml(input: string): string {
  if (!input) return "";
  // First remove elements whose CONTENTS are not visible page text — otherwise inline
  // JS/CSS leaks into snippets as garbage (real repro: raw JS fused into a merchant quote).
  let text = input.replace(
    /<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,
    " ",
  );
  text = text.replace(/<[^>]*>/g, " ");
  for (const [ent, ch] of Object.entries(ENTITIES)) {
    text = text.split(ent).join(ch);
  }
  text = text.replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
  return collapseWhitespace(text);
}

/** Collapse any run of whitespace to a single space and trim. */
export function collapseWhitespace(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** Straighten curly quotes/apostrophes so matching is quote-insensitive. */
export function straightenQuotes(s: string): string {
  return s
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"');
}

/** Looks like it contains HTML markup. */
export function looksLikeHtml(s: string): boolean {
  return /<[a-z!/][^>]*>/i.test(s);
}

/** Canonical form of a matched term for taxonomy lookup. */
export function canonicalTerm(s: string): string {
  return collapseWhitespace(straightenQuotes(s).toLowerCase());
}
