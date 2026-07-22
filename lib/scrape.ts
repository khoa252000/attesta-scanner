// Public-storefront scraping helpers for the free scanner. No auth — reads the
// merchant's PUBLIC pages over HTTP, the same way EcoClaim/Senken-style web scanners do.
// This is deliberately minimal (validation MVP), not a production crawler.
//
// SSRF defense (the real one): for every host we are about to connect to — the initial
// URL AND every redirect hop — we resolve DNS ourselves, reject if ANY resolved address
// is not a normal public unicast address, and PIN the connection to the validated IP so a
// DNS rebind between check and connect can't swap it. The string pre-checks in
// normalizeStoreUrl are only a cheap first filter, not the defense.

import dns from "dns";
import ipaddr from "ipaddr.js";
import * as undici from "undici";

const FETCH_TIMEOUT_MS = 6000;
const MAX_BYTES = 1_500_000; // cap page size so one huge page can't blow the function budget
const MAX_REDIRECTS = 3;

/** Normalize user input to a fetchable https URL, or throw a user-facing error. */
export function normalizeStoreUrl(input: string): URL {
  const raw = (input || "").trim();
  if (!raw) throw new Error("Please enter your store URL.");
  let candidate = raw;
  if (!/^https?:\/\//i.test(candidate)) candidate = "https://" + candidate;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  url.protocol = "https:";
  assertPublicHost(url.hostname);
  return url;
}

/**
 * Cheap first-filter string check: reject localhost / private / link-local / hostname-without-dot.
 * This is NOT the real SSRF defense — that's the DNS+IP validation in resolveAndValidate().
 */
export function assertPublicHost(hostname: string): void {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "::1" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    !h.includes(".") // bare hostnames aren't public stores
  ) {
    throw new Error("Please enter a public store URL.");
  }
  // IPv4 private / loopback / link-local ranges (fast reject before we even hit DNS)
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31)
    ) {
      throw new Error("Please enter a public store URL.");
    }
  }
}

/** True only for a normal, routable public unicast address. Handles IPv4-mapped IPv6. */
function isPublicUnicast(addr: string): boolean {
  let parsed: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    parsed = ipaddr.parse(addr);
  } catch {
    return false;
  }
  // IPv4-mapped IPv6 (::ffff:0:0/96) — unwrap to the embedded v4 and re-check.
  if (parsed.kind() === "ipv6") {
    const v6 = parsed as ipaddr.IPv6;
    if (v6.range() === "ipv4Mapped") {
      return isPublicUnicast(v6.toIPv4Address().toString());
    }
    return v6.range() === "unicast";
  }
  return (parsed as ipaddr.IPv4).range() === "unicast";
}

interface ResolvedHost {
  /** A validated public IP to pin the connection to. */
  ip: string;
  /** 4 or 6, for the pinned lookup callback. */
  family: 4 | 6;
}

/**
 * Resolve a hostname's A/AAAA records and validate EVERY address. If any resolved
 * address is not public unicast, reject. Returns a single validated IP to pin to.
 * Throws on failure — callers catch and treat as "unreachable".
 */
async function resolveAndValidate(hostname: string): Promise<ResolvedHost> {
  const addrs = await dns.promises.lookup(hostname, { all: true });
  if (!addrs.length) throw new Error("no addresses");
  for (const a of addrs) {
    if (!isPublicUnicast(a.address)) {
      throw new Error("blocked non-public address");
    }
  }
  const first = addrs[0];
  return { ip: first.address, family: first.family === 6 ? 6 : 4 };
}

/**
 * Build an undici Agent whose custom lookup always returns the already-validated IP,
 * so a DNS rebind between our check and the actual connect cannot swap the target.
 */
function pinnedAgent(resolved: ResolvedHost): undici.Agent {
  return new undici.Agent({
    connect: {
      lookup: (
        _hostname: string,
        options: { all?: boolean } | undefined,
        callback: (
          err: NodeJS.ErrnoException | null,
          address: string | { address: string; family: number }[],
          family?: number,
        ) => void,
      ) => {
        if (options && options.all) {
          callback(null, [{ address: resolved.ip, family: resolved.family }]);
        } else {
          callback(null, resolved.ip, resolved.family);
        }
      },
    },
  });
}

/**
 * Fetch a URL as text with a hard timeout, a size cap, DNS+IP SSRF validation, IP pinning,
 * and manual redirect handling (each hop re-validated). Returns "" on any failure or blocked host.
 */
export async function fetchHtml(url: string): Promise<string> {
  try {
    return await fetchHtmlInner(url);
  } catch {
    return "";
  }
}

async function fetchHtmlInner(startUrl: string): Promise<string> {
  let current: URL;
  try {
    current = new URL(startUrl);
  } catch {
    return "";
  }

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (current.protocol !== "https:" && current.protocol !== "http:") return "";

    // Cheap string filter, then the real defense: resolve + validate every IP, then pin.
    try {
      assertPublicHost(current.hostname);
    } catch {
      return "";
    }
    const resolved = await resolveAndValidate(current.hostname);
    const agent = pinnedAgent(resolved);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      // undici.request does NOT auto-follow redirects, so every hop is re-validated below.
      const res = await undici.request(current.toString(), {
        dispatcher: agent,
        method: "GET",
        signal: controller.signal,
        headers: {
          // Identify honestly; some storefronts block empty UAs.
          "user-agent":
            "AttestaScanner/0.1 (+https://attesta.example; EU Green Claims check)",
          accept: "text/html,application/xhtml+xml",
        },
      });

      // Manual redirect handling: re-run the full resolve-validate-pin step per hop.
      if (res.statusCode >= 300 && res.statusCode < 400) {
        const loc = res.headers["location"];
        const locStr = Array.isArray(loc) ? loc[0] : loc;
        // Drain the redirect body so the socket can be released.
        try {
          await res.body.dump();
        } catch {
          /* ignore */
        }
        if (!locStr || hop === MAX_REDIRECTS) return "";
        let next: URL;
        try {
          next = new URL(locStr, current);
        } catch {
          return "";
        }
        current = next;
        continue;
      }

      const ct = String(res.headers["content-type"] || "");
      if (res.statusCode < 200 || res.statusCode >= 300 || !ct.includes("html")) {
        try {
          await res.body.dump();
        } catch {
          /* ignore */
        }
        return "";
      }

      // Read with a hard byte cap so one huge page can't blow the budget.
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of res.body) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buf.byteLength;
        if (size > MAX_BYTES) {
          chunks.push(buf.subarray(0, buf.byteLength - (size - MAX_BYTES)));
          try {
            res.body.destroy();
          } catch {
            /* ignore */
          }
          break;
        }
        chunks.push(buf);
      }
      return new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
    } finally {
      clearTimeout(timer);
      // Free the pinned agent's sockets.
      try {
        await agent.close();
      } catch {
        /* ignore */
      }
    }
  }
  return "";
}

/**
 * Find up to `limit` internal storefront pages worth scanning (products/collections/pages),
 * where green claims usually live. Same-origin only.
 */
export function extractStorefrontLinks(html: string, base: URL, limit: number): string[] {
  const out = new Set<string>();
  const re = /href\s*=\s*["']([^"'#]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null && out.size < limit * 4) {
    const href = m[1];
    let abs: URL;
    try {
      abs = new URL(href, base);
    } catch {
      continue;
    }
    if (abs.hostname !== base.hostname) continue;
    if (!/\/(products|collections|pages)\//i.test(abs.pathname)) continue;
    abs.hash = "";
    abs.search = "";
    out.add(abs.toString());
    if (out.size >= limit) break;
  }
  return Array.from(out).slice(0, limit);
}
