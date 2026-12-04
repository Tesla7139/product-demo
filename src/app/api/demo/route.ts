import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileP = promisify(execFile);

export const runtime = "nodejs";
export const maxDuration = 60; // sequential Jina fallbacks (Cloudflare bypass) can take a while

type DemoProductOut = {
  id: string;
  title: string;
  variant: string;
  price: number;
  qty: number;
  image: string | null;
  variants: { title: string; price: number }[];
};

type Branding = {
  brandName: string | null;
  brandColor: string | null;
  logo: string | null;
  currency: string | null;
  products: DemoProductOut[];
  /** The store's add-ons (accessories, straps, extras…) for upsell slots; empty when it has none. */
  upsells: DemoProductOut[];
};

// --- simple in-memory cache (per server instance) ---
const cache = new Map<string, { data: Branding; at: number; ttl: number }>();
const TTL = 1000 * 60 * 30; // 30 min — a good scrape
const FAIL_TTL = 1000 * 60 * 2; // 2 min — a blocked scrape, so a retry can recover

const FETCH_TIMEOUT = 4500;
// Jina drives a real headless browser, so a cold read of a WAF-protected store
// routinely takes 20s+ — far beyond the direct-fetch budget. Cold reads aborting
// early is what sent protected stores to the sample catalog.
const JINA_TIMEOUT = 30000;
// Phase 2 can make three of those calls back to back, which at 30s each would
// overrun maxDuration and kill the response outright. They share one budget
// instead: each call gets whatever is left, so the phase always lands in time.
const JINA_PHASE_BUDGET = 45000;
const MAX_BYTES = 600_000; // cap HTML we read
// products.json carries full body_html per product, so a 30-product page can run
// well past the HTML cap — truncated JSON fails to parse and drops the catalog.
const MAX_JSON_BYTES = 3_000_000;
// Fetch more than we show: stores list newest first, and fresh listings often
// have no photos yet, so we need spares to fill the 8 slots with imaged products.
const FETCH_LIMIT = 30;
// Products the demo wants, all with different titles (cart + cross-sell row), and how
// many catalogue pages we'll read to find them. Some stores list each size/colour as
// its own product under one title (jaipur.watch's first 30 are only 4 watches).
const TARGET_PRODUCTS = 8;
const MAX_PAGES = 5;

// Many stores (Cloudflare/WAF) block generic bot User-Agents — even for the
// public /products.json — so present as a real browser to read public data.
const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
};

/** Reject obviously-internal / non-public hosts (basic SSRF guard). */
function isBlockedHost(host: string) {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (!h.includes(".")) return true; // must look like a real domain
  // raw IP literals -> block private / reserved ranges
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
    const p = h.split(".").map(Number);
    if (p[0] === 10) return true;
    if (p[0] === 127) return true;
    if (p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true; // link-local / cloud metadata
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    return false;
  }
  if (h.includes(":")) return true; // IPv6 literal -> block to be safe
  return false;
}

function normalizeUrl(raw: string): URL | null {
  try {
    const trimmed = raw.trim().replace(/^https?:\/\//i, "");
    const url = new URL(`https://${trimmed}`);
    if (url.protocol !== "https:") return null;
    if (isBlockedHost(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

/** True when a response body is a Cloudflare/WAF challenge instead of real content. */
function isChallenge(text: string): boolean {
  // Cloudflare challenges, and Akamai-style "Access Denied" block pages (lids.com)
  return /Just a moment|challenge-platform|cf-browser-verification|Attention Required|<title>\s*Access Denied\s*<\/title>|You don't have permission to access/i.test(
    text.slice(0, 2500)
  );
}

/** Read a capped amount of the body (whole for JSON; up to </head> for HTML). */
async function readCapped(res: Response, htmlHead: boolean): Promise<string | null> {
  if (!res.ok || !res.body) return null;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let out = "";
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    out += decoder.decode(value, { stream: true });
    if (total > (htmlHead ? MAX_BYTES : MAX_JSON_BYTES) || (htmlHead && /<\/head>/i.test(out))) break;
  }
  reader.cancel().catch(() => {});
  return out;
}

/** One log line per outbound read, so a store that comes back empty shows which step it blocked. */
function trace(step: string, url: string, outcome: string) {
  console.log(`[demo] ${step} ${url} -> ${outcome}`);
}

async function tryFetch(url: string, accept: string, htmlHead: boolean): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { ...BROWSER_HEADERS, Accept: accept },
    });
    const text = await readCapped(res, htmlHead);
    const challenged = !!text && isChallenge(text);
    trace("fetch", url, `${res.status} ${text?.length ?? 0}B${challenged ? " challenge" : ""} cf-mitigated=${res.headers.get("cf-mitigated") ?? "-"}`);
    if (challenged) return null; // let curl handle it
    return text;
  } catch (e) {
    trace("fetch", url, `error ${(e as Error).name}: ${(e as Error).message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fallback via the system `curl` — many Shopify stores sit behind Cloudflare,
 * which fingerprints and blocks Node/undici (returns a "Just a moment" 403) but
 * lets curl through, so we can still read the public /products.json + branding.
 */
async function curlFetch(url: string, accept: string): Promise<string | null> {
  try {
    const { stdout } = await execFileP(
      "curl",
      [
        "-sL",
        "--max-redirs", "5",
        "--max-time", String(Math.ceil(FETCH_TIMEOUT / 1000) + 4),
        "-A", BROWSER_HEADERS["User-Agent"],
        "-H", `Accept: ${accept}`,
        "-H", `Accept-Language: ${BROWSER_HEADERS["Accept-Language"]}`,
        url,
      ],
      { maxBuffer: MAX_JSON_BYTES + 200_000, timeout: FETCH_TIMEOUT + 6000 }
    );
    const challenged = !!stdout && isChallenge(stdout);
    trace("curl", url, `${stdout?.length ?? 0}B${challenged ? " challenge" : ""}`);
    if (!stdout || challenged) return null;
    return stdout;
  } catch (e) {
    trace("curl", url, `error ${(e as Error).message.split("\n")[0]}`);
    return null;
  }
}

/**
 * Fallback via Jina AI Reader (r.jina.ai) — a public reader that fetches with a
 * real headless browser, so it bypasses Cloudflare from ANY server (works on
 * Vercel where `curl` isn't available / the datacenter IP is blocked).
 * `format: "html"` returns raw HTML (for branding); default returns text/markdown
 * (the JSON body is embedded, so callers extract it).
 */
// Optional Jina API key — unauthenticated r.jina.ai is rate-limited per IP, which
// Vercel's shared datacenter IPs hit quickly (causing WAF-protected stores to fall
// back to the sample). A free key (jina.ai/reader) raises the limit dramatically.
const JINA_KEY = process.env.JINA_API_KEY;

async function jinaFetch(url: string, format?: "html", deadline?: number): Promise<string | null> {
  // Whatever is left of the phase budget, capped at one call's worth. Too little
  // left to finish a read is not worth spending, so bail rather than stall.
  const budget = deadline ? Math.min(JINA_TIMEOUT, deadline - Date.now()) : JINA_TIMEOUT;
  if (budget < 3000) { trace("jina", url, `skipped, ${budget}ms budget left`); return null; }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budget);
  const started = Date.now();
  try {
    const read = async (withKey: boolean) => {
      const headers: Record<string, string> = { "User-Agent": BROWSER_HEADERS["User-Agent"] };
      if (format) headers["X-Return-Format"] = format;
      if (withKey) headers["Authorization"] = `Bearer ${JINA_KEY}`;
      const res = await fetch(`https://r.jina.ai/${url}`, { signal: controller.signal, headers });
      const text = await res.text();
      const challenged = !!text && isChallenge(text);
      trace("jina", url, `${res.status} ${text.length}B in ${Date.now() - started}ms key=${withKey ? "yes" : "no"}${challenged ? " challenge" : ""}${res.ok ? "" : ` body=${text.slice(0, 200).replace(/\s+/g, " ")}`}`);
      return { res, text, challenged };
    };
    let { res, text, challenged } = await read(!!JINA_KEY);
    // 402 = the key's balance ran out: the keyless free tier (lower rate limit) still reads pages
    if (res.status === 402 && JINA_KEY) ({ res, text, challenged } = await read(false));
    if (!res.ok) return null;
    if (!text || challenged) return null;
    return text;
  } catch (e) {
    trace("jina", url, `error ${(e as Error).name} after ${Date.now() - started}ms`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Pull the JSON object out of a raw/wrapped response (Jina embeds it in markdown). */
function extractJson(raw: string): string {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  return start >= 0 && end > start ? raw.slice(start, end + 1) : raw;
}

function safeJson(raw: string | null): unknown | null {
  if (!raw) return null;
  try {
    return JSON.parse(extractJson(raw));
  } catch {
    return null;
  }
}

/** Fast path only (Node + curl) — no Jina, so these can safely run concurrently. */
async function directText(url: string, htmlHead = true): Promise<string | null> {
  return (
    (await tryFetch(url, "text/html,application/xhtml+xml", htmlHead)) ??
    (await curlFetch(url, "text/html,application/xhtml+xml"))
  );
}

async function directJson(url: string): Promise<unknown | null> {
  return safeJson(
    (await tryFetch(url, "application/json", false)) ?? (await curlFetch(url, "application/json"))
  );
}

function rawProducts(json: unknown): unknown[] {
  return json && typeof json === "object" && Array.isArray((json as { products?: unknown }).products)
    ? (json as { products: unknown[] }).products
    : [];
}

/**
 * When the first page of a Shopify feed holds fewer than TARGET_PRODUCTS distinct
 * titles (repeat listings of one item), read the following pages until there are
 * enough, the feed runs out, or MAX_PAGES. Direct fetches only: Jina is rate-limited.
 */
async function topUpPages(feedUrl: string, first: unknown): Promise<unknown> {
  let all = rawProducts(first);
  let lastLen = all.length;
  for (let page = 2; page <= MAX_PAGES; page++) {
    if (lastLen < FETCH_LIMIT) break; // short page = end of the feed
    if (parseProducts({ products: all }).length >= TARGET_PRODUCTS) break;
    const next = rawProducts(await directJson(`${feedUrl}&page=${page}`));
    trace("page", feedUrl, `page ${page}: ${next.length} products`);
    if (next.length === 0) break;
    all = all.concat(next);
    lastLen = next.length;
  }
  return { products: all };
}

// Collections that hold add-ons rather than the store's main products, matched on
// whole words of the handle: "accessories", "watch-straps", "add-ons", "extras"…
const ADDON_COLLECTION = /(^|-)(accessor(y|ies)|add-?ons?|addons?|extras?|straps?|refills?)(-|$)/i;
const MAX_ADDON_COLLECTIONS = 2;
// Add-ons returned for the upsell engine, which keeps those priced well under the order
// (pickUpsells) — so return plenty to choose from.
const MAX_ADDONS = 20;

/**
 * Upsell products: what's in the store's add-on collections (jaipur.watch: clocks,
 * watch rolls and keychains in "accessories", leather straps in "straps"), so the
 * upsell slots offer something to go with the order instead of another main item.
 * Interleaves up to two collections for variety. Empty when the store has none.
 */
async function addonProducts(origin: string, collectionsJson: unknown): Promise<DemoProductOut[]> {
  const list =
    collectionsJson && typeof collectionsJson === "object" && Array.isArray((collectionsJson as { collections?: unknown }).collections)
      ? (collectionsJson as { collections: { handle?: string; products_count?: number }[] }).collections
      : [];
  const handles = list
    .filter((c) => c.handle && ADDON_COLLECTION.test(c.handle) && c.products_count !== 0)
    .map((c) => c.handle as string)
    .slice(0, MAX_ADDON_COLLECTIONS);
  if (handles.length === 0) return [];
  const groups = await Promise.all(
    handles.map(async (h) => parseProducts(await directJson(`${origin}/collections/${h}/products.json?limit=${FETCH_LIMIT}`), MAX_ADDONS))
  );
  trace("addons", origin, handles.map((h, i) => `${h}: ${groups[i].length}`).join(", "));
  const seen = new Set<string>();
  const out: DemoProductOut[] = [];
  for (let i = 0; out.length < MAX_ADDONS && groups.some((g) => i < g.length); i++) {
    for (const g of groups) {
      const p = g[i];
      if (!p || p.price <= 0) continue;
      const k = p.title.trim().toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(p);
    }
  }
  return out.slice(0, MAX_ADDONS);
}

/** Jina-only (headless browser proxy) — used sequentially as a last resort. */
async function jinaJson(url: string, deadline?: number): Promise<unknown | null> {
  return safeJson(await jinaFetch(url, undefined, deadline));
}

type ShopifyProduct = {
  id?: number | string;
  handle?: string;
  title?: string;
  vendor?: string;
  variants?: { title?: string; price?: string | number }[];
  images?: { src?: string }[];
};

/** Brand name from a products.json vendor field — fallback when the homepage is unreadable. */
function vendorFrom(json: unknown): string | null {
  const arr =
    json && typeof json === "object" && Array.isArray((json as { products?: unknown }).products)
      ? (json as { products: ShopifyProduct[] }).products
      : [];
  const v = arr.find((p) => p.vendor && p.vendor.trim())?.vendor?.trim();
  return v || null;
}

function parseProducts(json: unknown, limit = TARGET_PRODUCTS): DemoProductOut[] {
  const arr =
    json && typeof json === "object" && Array.isArray((json as { products?: unknown }).products)
      ? ((json as { products: ShopifyProduct[] }).products)
      : [];
  // A product without a photo renders as a blank card, so put imaged ones first
  // (stable sort keeps the store's own order within each group).
  const ranked = [...arr].sort(
    (a, b) => Number(!a.images?.[0]?.src) - Number(!b.images?.[0]?.src)
  );
  // one entry per title before the cap — otherwise repeated listings of the same item
  // fill all 8 slots and the demo's cart + cross-sell row run out of distinct products
  const seen = new Set<string>();
  const distinct = ranked.filter((p) => {
    const k = String(p.title ?? "").trim().toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return distinct
    .slice(0, limit)
    .map((p) => {
      const v = p.variants?.[0];
      const variant = v?.title && v.title !== "Default Title" ? v.title : "";
      const price = Math.round(Number(v?.price ?? 0)) || 0;
      const image = p.images?.[0]?.src ?? null;
      const variants = (p.variants ?? [])
        .map((vv) => ({
          title: vv?.title && vv.title !== "Default Title" ? vv.title : "Default",
          price: Math.round(Number(vv?.price ?? 0)) || price,
        }))
        .filter((vv) => vv.title !== "Default" || (p.variants ?? []).length === 1);
      return {
        id: String(p.id ?? p.handle ?? Math.random()),
        title: String(p.title ?? "Product"),
        variant,
        price,
        qty: 1,
        image,
        variants,
      };
    })
    .filter((p) => p.title && p.title !== "Product");
}

// --- JSON-LD / schema.org product parsing --------------------------------
// Non-Shopify stores (WooCommerce, BigCommerce, custom) don't expose
// /products.json, but many embed schema.org Product / ItemList markup in
// <script type="application/ld+json"> on the homepage. Parse that as a fallback
// so the demo shows real products for those stores too.

/** Collect every JSON-LD node in the HTML, flattening arrays and @graph containers. */
function collectJsonLdNodes(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    if (!raw) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue; // ignore malformed block
    }
    const nodes = Array.isArray(parsed) ? parsed : [parsed];
    for (const n of nodes) {
      if (!n || typeof n !== "object") continue;
      const node = n as Record<string, unknown>;
      const graph = node["@graph"];
      if (Array.isArray(graph)) {
        for (const g of graph) if (g && typeof g === "object") out.push(g as Record<string, unknown>);
      } else {
        out.push(node);
      }
    }
  }
  return out;
}

function typeMatches(t: unknown, name: string): boolean {
  const target = name.toLowerCase();
  if (typeof t === "string") return t.toLowerCase().endsWith(target);
  if (Array.isArray(t)) return t.some((x) => typeof x === "string" && x.toLowerCase().endsWith(target));
  return false;
}

function jsonLdImage(node: Record<string, unknown>, base: URL): string | null {
  const img = node.image;
  let raw: string | null = null;
  if (typeof img === "string") raw = img;
  else if (Array.isArray(img) && img.length) {
    raw = typeof img[0] === "string" ? img[0] : ((img[0] as Record<string, unknown>)?.url as string) ?? null;
  } else if (img && typeof img === "object") {
    raw = ((img as Record<string, unknown>).url as string) ?? null;
  }
  return absolutize(raw, base);
}

function jsonLdPrice(node: Record<string, unknown>): number {
  const offers = node.offers;
  const offer = Array.isArray(offers) ? offers[0] : offers;
  if (offer && typeof offer === "object") {
    const o = offer as Record<string, unknown>;
    const p = o.price ?? o.lowPrice ?? (o.priceSpecification as Record<string, unknown> | undefined)?.price;
    return Math.round(Number(p)) || 0;
  }
  return 0;
}

function jsonLdToProduct(node: Record<string, unknown>, base: URL): DemoProductOut | null {
  const name = typeof node.name === "string" ? decodeHtml(node.name.trim()) : "";
  if (!name) return null;
  const id =
    (typeof node.sku === "string" && node.sku) ||
    (typeof node.url === "string" && node.url) ||
    name;
  return {
    id: String(id),
    title: name,
    variant: "",
    price: jsonLdPrice(node),
    qty: 1,
    image: jsonLdImage(node, base),
    variants: [],
  };
}

function parseJsonLdProducts(html: string, base: URL): DemoProductOut[] {
  const nodes = collectJsonLdNodes(html);
  const products: DemoProductOut[] = [];
  for (const node of nodes) {
    const t = node["@type"];
    if (typeMatches(t, "Product")) {
      const p = jsonLdToProduct(node, base);
      if (p) products.push(p);
    } else if (typeMatches(t, "ItemList")) {
      const items = node.itemListElement;
      if (!Array.isArray(items)) continue;
      for (const it of items) {
        if (!it || typeof it !== "object") continue;
        const item = ((it as Record<string, unknown>).item ?? it) as Record<string, unknown>;
        if (typeMatches(item["@type"], "Product")) {
          const p = jsonLdToProduct(item, base);
          if (p) products.push(p);
        }
      }
    }
  }
  // dedupe by title, cap at 8
  const seen = new Set<string>();
  return products
    .filter((p) => {
      const k = p.title.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 8);
}

function metaContent(html: string, patterns: RegExp[]): string | null {
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decodeHtml(m[1].trim());
  }
  return null;
}

function decodeHtml(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function absolutize(href: string | null, base: URL): string | null {
  if (!href) return null;
  try {
    return new URL(href, base).toString();
  } catch {
    return null;
  }
}

/**
 * Upgrade a logo/image URL to a crisp, larger version. Shopify (and many other
 * CDNs) accept a `width`/`height` query param — favicons/apple-touch-icons come
 * back tiny (e.g. 180×180), which looks pixelated/blurry when shown large. Bump
 * the width and drop height/crop so it scales up sharp with the aspect preserved.
 */
function upscaleImage(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.searchParams.has("width") || u.searchParams.has("height")) {
      u.searchParams.set("width", "600");
      u.searchParams.delete("height");
      u.searchParams.delete("crop");
      return u.toString();
    }
    return url;
  } catch {
    return url;
  }
}

// Site metadata sometimes yields a useless "brand" (a page title like "Home",
// or literally "Me") — fall back to the domain name in those cases.
const GENERIC_NAMES = new Set(["me", "home", "shop", "store", "index", "welcome", "page", "cart"]);
// Error / placeholder / challenge page titles that must NEVER become the "brand" —
// stores occasionally serve these (or the fetch briefly caught an error/maintenance
// page), and we'd rather fall back to the domain name than show "Something went wrong".
const BAD_TITLE_RE =
  /^(something went wrong|error|oops|internal server error|page not found|not found|404|403|500|access denied|forbidden|unauthorized|just a moment|attention required|checking your browser|service unavailable|temporarily unavailable|site (temporarily )?unavailable|under (construction|maintenance)|maintenance|coming soon|website expired|domain (for sale|expired|parked)|bad gateway|gateway timeout)\b/i;
// Bot-check / anti-scraping interstitials (Google reCAPTCHA, Amazon "Robot Check",
// etc.) leak into the <title>/og:site_name as e.g. "Flipkart reCAPTCHA" — reject if
// these appear ANYWHERE in the name, then fall back to the clean domain name.
const CHALLENGE_RE =
  /recaptcha|captcha|are you (a )?(human|robot)|robot check|attention required|access denied|just a moment|verify you are (a )?human|unusual traffic|enable (javascript|cookies)/i;
function isUsableName(s: string | null | undefined): s is string {
  if (!s) return false;
  const t = s.trim();
  if (t.length < 2) return false;
  if (GENERIC_NAMES.has(t.toLowerCase())) return false;
  if (BAD_TITLE_RE.test(t)) return false;
  if (CHALLENGE_RE.test(t)) return false;
  return true;
}

// Brand names are short. A long descriptive <title> (e.g. "Post-Surgery Bras for
// Your Unique Body Type at AnaOno") is not a brand — reject it so we fall back to
// the domain name instead of a stray title fragment.
function isBrandLike(s: string): boolean {
  const t = s.trim();
  return t.length <= 30 && t.split(/\s+/).length <= 4;
}

function parseBranding(html: string, base: URL): Omit<Branding, "products" | "currency" | "upsells"> {
  // Prefer og:site_name (a clean brand). Otherwise take the first segment of the
  // <title>, but only split on separators surrounded by whitespace or a pipe/dash —
  // NOT a bare hyphen, so "Post-Surgery Bras … at AnaOno" doesn't become "Post".
  const ogName = metaContent(html, [
    /<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i,
  ]);
  const titleName = metaContent(html, [/<title[^>]*>([^<]+)<\/title>/i])
    ?.split(/\s*[|–—]\s*|\s+-\s+/)[0]
    ?.trim();
  const domainName = base.hostname.replace(/^www\./, "").split(".")[0];
  const siteName = isUsableName(ogName)
    ? ogName
    : isUsableName(titleName) && isBrandLike(titleName)
      ? titleName
      : domainName;

  const themeColor = metaContent(html, [
    /<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']theme-color["']/i,
  ]);
  const brandColor = themeColor && /^#?[0-9a-f]{3,8}$/i.test(themeColor.replace("#", ""))
    ? themeColor.startsWith("#")
      ? themeColor
      : `#${themeColor}`
    : null;

  const iconHref =
    metaContent(html, [
      /<link[^>]+rel=["']apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/i,
      /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']apple-touch-icon[^"']*["']/i,
    ]) ||
    metaContent(html, [/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i]) ||
    metaContent(html, [
      /<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i,
      /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut )?icon["']/i,
    ]);

  return {
    brandName: siteName ? capitalize(siteName) : null,
    brandColor,
    logo: upscaleImage(absolutize(iconHref, base)),
  };
}

function capitalize(s: string) {
  return s.length ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function parseCurrency(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const c = (json as Record<string, unknown>).currency;
  if (typeof c === "string" && /^[A-Z]{3}$/.test(c)) return c;
  return null;
}

export async function POST(req: Request) {
  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const url = normalizeUrl(body.url || "");
  if (!url) {
    return NextResponse.json({ error: "Invalid or blocked URL" }, { status: 400 });
  }

  const key = url.hostname;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < hit.ttl) {
    trace("cache", key, `hit, ${hit.data.products.length} products`);
    return NextResponse.json(hit.data);
  }

  const productsUrl = `${url.origin}/products.json?limit=${FETCH_LIMIT}`;
  const collectionsUrl = `${url.origin}/collections/all/products.json?limit=${FETCH_LIMIT}`;

  // Phase 1 — fast path (Node + curl), concurrent, NO Jina. Handles every store
  // that isn't behind a Node-blocking WAF, with zero rate-limited requests.
  const [directHtml, directPj, cartJson, collectionsJson] = await Promise.all([
    directText(url.toString(), false),
    directJson(productsUrl),
    directJson(`${url.origin}/cart.js`),
    directJson(`${url.origin}/collections.json?limit=250`),
  ]);
  let html = directHtml;
  let productsJson = directPj;

  let products = parseProducts(productsJson);
  let feedUrl = productsUrl;
  // Secondary Shopify path (still fast/direct) — some stores 404 /products.json.
  if (products.length === 0) {
    const alt = await directJson(collectionsUrl);
    products = parseProducts(alt);
    if (products.length > 0) { productsJson = alt; feedUrl = collectionsUrl; }
  }
  // Too few distinct products on page 1 — read further pages of the same feed.
  // Add-ons for the upsell slots (direct Shopify reads only), fetched alongside any page top-up.
  const [toppedUp, upsells] = await Promise.all([
    products.length > 0 && products.length < TARGET_PRODUCTS ? topUpPages(feedUrl, productsJson) : null,
    products.length > 0 ? addonProducts(url.origin, collectionsJson) : Promise.resolve([]),
  ]);
  if (toppedUp) {
    productsJson = toppedUp;
    products = parseProducts(productsJson);
  }

  // Phase 2 — Jina fallback (WAF-protected stores). Sequential + products FIRST so
  // the important call isn't starved by a concurrent branding call under rate limits.
  const jinaDeadline = Date.now() + JINA_PHASE_BUDGET;
  if (products.length === 0) {
    productsJson = await jinaJson(productsUrl, jinaDeadline);
    products = parseProducts(productsJson);
  }
  if (products.length === 0) {
    const alt = await jinaJson(collectionsUrl, jinaDeadline);
    products = parseProducts(alt);
    if (products.length > 0) productsJson = alt;
  }
  if (!html) {
    html = await jinaFetch(url.toString(), "html", jinaDeadline);
  }
  // Non-Shopify stores — pull schema.org/JSON-LD products from the homepage.
  if (products.length === 0 && html) {
    products = parseJsonLdProducts(html, url);
  }

  const currency = parseCurrency(cartJson);

  // Never hard-fail: even when a store blocks us entirely (no readable homepage and
  // no products — e.g. Flipkart/Amazon-style bot walls), we still return the brand
  // name (from the domain) + a favicon fallback below, and the client fills in the
  // sample catalog. The demo should always render a branded preview, never an error.
  const branding = html
    ? parseBranding(html, url)
    : {
        // No homepage: use the domain. A Shopify vendor is often the supplier
        // rather than the store (shobitam.com ships vendor "Ethnic Bay"), so it
        // is only worth reaching for when the host gives us nothing.
        brandName:
          capitalize(url.hostname.replace(/^www\./, "").split(".")[0]) || vendorFrom(productsJson),
        brandColor: null,
        logo: null,
      };

  // Always have a logo: when we couldn't extract the apple-touch-icon (e.g. a
  // Cloudflare/bot-protected store whose homepage HTML we couldn't read), fall back
  // to Google's favicon service — it resolves the real favicon for far more hosts
  // than DuckDuckGo (which 404s to a gray-chevron placeholder for big sites like
  // flipkart.com), so the browser bar shows the brand icon, never a broken glyph.
  if (!branding.logo) {
    branding.logo = `https://www.google.com/s2/favicons?domain=${url.hostname.replace(/^www\./, "")}&sz=256`;
  }

  const data: Branding = { ...branding, currency, products, upsells };
  // A catalog is what makes a result worth keeping: branding alone means the scrape
  // was blocked, and pinning that for 30 min made every retry return the failure.
  cache.set(key, { data, at: Date.now(), ttl: products.length > 0 ? TTL : FAIL_TTL });
  return NextResponse.json(data);
}
