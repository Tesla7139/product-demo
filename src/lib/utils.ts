import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Drop products that are really the same item — store feeds return each colour/
 * variant as a separate entry (e.g. "Gully Number 001 – Baaz" and "… – Aaroh"),
 * which would show the same product twice in the cart/upsell. Keys on the BASE
 * name (the part before a " – "/" - "/" | "/": " variant suffix). Keeps the first
 * occurrence, preserves order.
 */
export function dedupeByTitle<T extends { title?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((p) => {
    const full = (p.title || "").toLowerCase().trim();
    const base = full.split(/\s+[–—|-]\s+|:\s+/)[0].trim() || full;
    if (!base || seen.has(base)) return false;
    seen.add(base);
    return true;
  });
}

/**
 * Drop only EXACT-title repeats — keeps colour/size variants as separate entries.
 * Use for cross-sell/upsell grids where variety (more products) is wanted.
 */
export function dedupeExactTitle<T extends { title?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((p) => {
    const t = (p.title || "").toLowerCase().trim();
    if (!t || seen.has(t)) return false;
    seen.add(t);
    return true;
  });
}

/** Most an upsell may cost, as a share of the order's value — an easy add-on, not a second big purchase. */
export const UPSELL_PRICE_SHARE = 0.25;
/** How many of the cheapest items to offer when nothing fits under the cap. */
const CHEAPEST_FALLBACK = 3;

/**
 * Products to offer in upsell slots. Prefers the store's add-ons (accessories,
 * straps, extras…) over its main catalogue, and keeps only items priced at most
 * UPSELL_PRICE_SHARE of the order (a ₹45,000 watch → add-ons up to ₹11,250), in
 * the store's order. When nothing fits under the cap, offers the cheapest few.
 * Never repeats an item already in the order.
 */
export function pickUpsells<T extends { title?: string; price?: number }>(
  addons: T[] | undefined,
  inOrder: { title?: string; price?: number; qty?: number }[],
  catalogue: T[]
): T[] {
  const taken = new Set(inOrder.map((p) => (p.title || "").toLowerCase().trim()));
  const clean = (list: T[]) =>
    dedupeExactTitle(list.filter((p) => (p.price ?? 0) > 0 && !taken.has((p.title || "").toLowerCase().trim())));
  const cap = inOrder.reduce((s, p) => s + (p.price ?? 0) * (p.qty ?? 1), 0) * UPSELL_PRICE_SHARE;
  const capped = (list: T[]) => {
    const fit = list.filter((p) => (p.price ?? 0) <= cap);
    return fit.length ? fit : [...list].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)).slice(0, CHEAPEST_FALLBACK);
  };
  const own = clean(addons ?? []);
  if (own.length) return capped(own);
  return capped(clean(catalogue));
}

/**
 * A brand color safe to use as a button/fill background on a white surface.
 * If the store's brand is missing or too light (would be white-on-white),
 * fall back to a dark, readable color.
 */
export function readableBrand(color?: string | null): string {
  const fallback = "#1652f0";
  if (!color) return fallback;
  const h = color.trim().replace(/^#/, "");
  const hex = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return color; // non-hex (rgb/named) — leave as-is
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.75 ? "#0f172a" : color; // too light on white → dark slate
}
