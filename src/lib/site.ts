/**
 * Central site configuration: nav, footer, integrations, and the MOCK demo data.
 * All copy here is original (written for CP: Order Editing & Upsell) — nothing
 * is lifted from the reference site or the Shopify listing verbatim.
 */
import type { LucideIcon } from "lucide-react";
import {
  Pencil,
  MapPin,
  XCircle,
  TrendingUp,
  RefreshCw,
  SlidersHorizontal,
  Store,
  Boxes,
  Truck,
  Users,
  GitBranch,
  Mail,
  Package,
} from "lucide-react";
import { reviews } from "./reviews";

/** Exact review text from the Shopify App Store export (reviews.ts), by store name. */
function reviewText(storeName: string): string | null {
  const r = reviews.find((rv) => rv.name === storeName);
  return r ? r.content.replace(/\s*\n\s*/g, " ").trim() : null;
}

export const site = {
  name: "Clickpost", // brand wordmark (logo slot left intentionally empty in UI)
  product: "Order Editing & Upsell",
  tagline: "Let shoppers fix their own orders.",
  phone: "+1 (000) 000-0000", // TODO: replace with real number
  email: "hello@clickpost.ai", // TODO: confirm
};

// ---- Navigation. Flat links with a single dropdown (matches reference). ----
export type NavLink = { label: string; href: string; desc?: string };
export type NavItem = { label: string; href: string; items?: NavLink[] };

export const mainNav: NavItem[] = [
  { label: "Product Tour", href: "/#demo" },
  {
    label: "Customer Love",
    href: "/reviews",
    items: [
      { label: "Reviews", href: "/reviews", desc: "52 five-star merchant reviews" },
    ],
  },
];

// ---- Integrations (shown on the dedicated /integrations page) ----
export type Integration = {
  name: string;
  icon: LucideIcon;
  category: string;
  desc: string;
};

export const integrations: Integration[] = [
  {
    name: "Klaviyo",
    icon: Mail,
    category: "Tech",
    desc: "Klaviyo and Order Editing sync customer events for personalized email automation.",
  },
  {
    name: "Gorgias",
    icon: Users,
    category: "Tech",
    desc: "Gorgias integration displays order editing info directly in your support tickets.",
  },
  {
    name: "Zendesk",
    icon: Users,
    category: "Tech",
    desc: "Zendesk integration provides order context within your support platform.",
  },
  {
    name: "AfterSell",
    icon: TrendingUp,
    category: "Tech",
    desc: "AfterSell and Order Editing combine post-purchase upsells with order modifications.",
  },
  {
    name: "AfterShip",
    icon: Truck,
    category: "Tech",
    desc: "AfterShip syncs tracking updates and flags deliveries with issues.",
  },
  {
    name: "Loop Returns",
    icon: RefreshCw,
    category: "Tech",
    desc: "Loop Returns integration lets customers exchange items directly.",
  },
  {
    name: "Rebuy",
    icon: Store,
    category: "Tech",
    desc: "Rebuy powers smart product recommendations in the post-purchase editor.",
  },
  {
    name: "Recharge",
    icon: SlidersHorizontal,
    category: "Tech",
    desc: "Recharge allows customers to edit subscription orders seamlessly.",
  },
  {
    name: "SAP ERP",
    icon: SlidersHorizontal,
    category: "ERP",
    desc: "SAP integration pushes order corrections to your enterprise resource planning system.",
  },
  {
    name: "ShipStation",
    icon: Truck,
    category: "Shipping",
    desc: "ShipStation syncs fulfillment statuses and shipping label adjustments.",
  },
  {
    name: "Shopify Flow",
    icon: GitBranch,
    category: "iPaaS",
    desc: "Trigger workflows automatically when an order is edited or cancelled.",
  },
  {
    name: "Unicommerce",
    icon: Truck,
    category: "WMS",
    desc: "Keep the warehouse in sync so it always ships the corrected order.",
  },
  {
    name: "Easycom",
    icon: Package,
    category: "3PL",
    desc: "Push edited orders straight into your fulfillment pipeline.",
  },
];

// Names only, for any compact contexts
export const integrationNames: string[] = integrations.map((i) => i.name);

// ---- Customer logos (social proof, shown in the hero marquee) ----
// HOW TO ADD REAL LOGOS:
//   1. Drop each logo file into  public/customers/  (SVG preferred; PNG ok).
//   2. Add an entry below: { src: "/customers/<filename>", name: "<Brand>" }.
// Until at least one entry exists, blank placeholder marks are shown instead.
export type CustomerLogo = {
  src?: string; // logo image; when omitted the brand renders as a styled wordmark
  name: string;
  reviewer: string;
  role: string;
  review: string | null; // tap-to-open review (null until the real one is supplied)
  date?: string; // when the review was left (Shopify App Store export)
  badge?: string; // optional pill under the logo, e.g. "9-figure brand"
};

// International brands featured in the hero ribbon — each with a real review
// from the Shopify App Store export (reviews.csv).
export const customerLogos: CustomerLogo[] = [
  {
    src: "/customers/curlwarehouse.png",
    name: "Curl Warehouse",
    reviewer: "Curl Warehouse Team",
    role: "E-commerce",
    review:
      "This has reduced the number of emails we receive to update orders. It's easy to use and set up, and the developers have been very receptive to changes.",
    date: "Nov 21, 2023",
  },
  {
    src: "/customers/mateina.png",
    name: "Mateina",
    reviewer: "Mateina Team",
    role: "E-commerce",
    review:
      "One of the best order editing apps available that actually works! I've tested about a dozen, and this was by far one of the best. Amazing team and support.",
    date: "Mar 12, 2024",
  },
  {
    src: "/customers/renuebyscience.svg",
    name: "Renue By Science",
    reviewer: "Renue By Science Team",
    role: "E-commerce",
    review:
      "The team at Clickpost are exceptional developers and great people. They listen to feedback and have built genuinely useful tools for Shopify stores.",
    date: "Jan 8, 2024",
  },
  {
    src: "/customers/doonails.svg",
    name: "Doonails",
    reviewer: "Doonails Team",
    role: "E-commerce",
    review: "Really helped us quickly to fix all issues.",
    date: "Feb 3, 2024",
  },
  {
    src: "/customers/modomu.png",
    name: "Modomu",
    reviewer: "Modomu Team",
    role: "E-commerce",
    review:
      "Really happy with Clickpost so far. We added it mainly for order edits but ended up using the upsell part too, which brought in a bit of extra revenue.",
    date: "Apr 5, 2024",
  },
  {
    src: "/customers/hautesauce.png",
    name: "Haute Sauce",
    reviewer: "Haute Sauce Team",
    role: "E-commerce",
    review:
      "Installed Clickpost recently and it works great. Customers can edit their orders and even add extra items, which is a nice bonus.",
    date: "May 17, 2024",
  },
  // More brands from the Shopify App Store export. Real brand logos (transparent
  // PNGs pulled from each store; V-Guard's black-bg logo was keyed to a
  // transparent silhouette) render like the others. Review text is the EXACT
  // content from reviews.ts (pulled by store name, no rewording).
  {
    src: "/customers/westside.png",
    name: "Westside Global",
    reviewer: "Westside Global Team",
    role: "E-commerce",
    review: reviewText("Westside Global"),
    date: "Feb 13, 2026",
  },
  {
    src: "/customers/myborosil.png",
    name: "MyBorosil",
    reviewer: "MyBorosil Team",
    role: "E-commerce",
    review: reviewText("MyBorosil"),
    date: "Oct 14, 2025",
  },
  {
    src: "/customers/wellbeingnutrition.png",
    name: "Wellbeing Nutrition",
    reviewer: "Wellbeing Nutrition Team",
    role: "E-commerce",
    review: reviewText("Wellbeing Nutrition"),
    date: "Sep 17, 2025",
  },
  {
    src: "/customers/marsbyghc.png",
    name: "Mars By GHC",
    reviewer: "Mars By GHC Team",
    role: "E-commerce",
    review: reviewText("Mars By GHC"),
    date: "Jan 8, 2026",
  },
  {
    src: "/customers/vanillapura.png",
    name: "VanillaPura",
    reviewer: "VanillaPura Team",
    role: "E-commerce",
    review: reviewText("VanillaPura"),
    date: "Aug 27, 2025",
  },
  {
    src: "/customers/gharsoaps.png",
    name: "GHAR SOAPS",
    reviewer: "GHAR SOAPS Team",
    role: "E-commerce",
    review: reviewText("GHAR SOAPS"),
    date: "Feb 14, 2026",
  },
  {
    // wordmark keyed out of the store's header logo (white lettering cut into a green pill)
    src: "/customers/vegogarden-wordmark.png",
    name: "Vego Garden",
    reviewer: "Vego Garden Team",
    role: "E-commerce",
    review: null, // no review in the App Store export yet
  },
  {
    // white background keyed out of the store's horizontal logo
    src: "/customers/stonestreetcoffee.png",
    name: "Stone Street Coffee",
    reviewer: "Stone Street Coffee Team",
    role: "E-commerce",
    review:
      "Great app! We've used it for 30 days and results are impressive. Pays for itself between time saved in customer service and the upsells. Highly recommend.",
    date: "Oct 7, 2026",
  },
];

// Brands kept out of the brand strip and review carousel: mostly India-based
// merchants (tagged in OE-DEMO-IN), since this US/EU site shows US + global brands.
// They stay in `customerLogos` so review cards keep their logos.
const NOT_IN_STRIP: ReadonlySet<string> = new Set([
  "Modomu",
  "Haute Sauce",
  "Westside Global",
  "MyBorosil",
  "Wellbeing Nutrition",
  "GHAR SOAPS",
]);
export const stripLogos: CustomerLogo[] = customerLogos.filter((c) => !NOT_IN_STRIP.has(c.name));

// Credibility info for featured brands — a revenue-tier pill + a country shown
// alongside the date. Rendered on the brand strip, review carousel, and Wall of
// Love. Keyed by exact brand name.
export type BrandInfo = { tier?: string; country?: string };
export const brandInfo: Record<string, BrandInfo> = {
  "Doonails": { tier: "$100M+ brand", country: "Germany" },
  "Curl Warehouse": { tier: "7-figure brand", country: "Canada" },
  "VanillaPura": { tier: "7-figure brand", country: "Utah, USA" },
  "GHAR SOAPS": { tier: "8-figure brand", country: "UAE" },
  "MIRAGGIO": { tier: "8-figure brand" },
  "Mateina": { tier: "Andrew Huberman's favourite", country: "Canada" },
  "Mars By GHC": { tier: "7-figure brand" },
  "Renue By Science": { country: "USA" },
  "Vego Garden": { country: "USA" },
  "Stone Street Coffee": { country: "USA" },
};

// number of blank placeholder marks to show while `customerLogos` is empty
export const customerLogoCount = 8;

// Extra brand logos for the /reviews "Wall of love" cards ONLY (kept out of the
// brand strip so it stays curated). Keyed by the exact store name in reviews.ts;
// each was fetched from that brand's own site and verified.
export const extraReviewLogos: Record<string, string> = {
  "V-Guard Industries Limited": "/customers/vguard.png",
  "PairieTales": "/customers/pairietales.png",
  "litemed": "/customers/litemed.png",
  "Muffynn": "/customers/muffynn.png",
  "lovelang": "/customers/lovelang.png",
  "buysohi": "/customers/buysohi.png",
  "GHAR SOAPS": "/customers/gharsoaps.png",
  "Bacca Bucci": "/customers/baccabucci.png",
  "World of Asaya": "/customers/worldofasaya.png",
  "Miniwesst": "/customers/miniwesst.png",
  "Bonhomie": "/customers/bonhomie.png",
  "French Accent": "/customers/frenchaccent.png",
  "Tuco Kids": "/customers/tucokids.png",
  "Starquik": "/customers/starquik.png",
  "VanillaPura": "/customers/vanillapura.png",
  "Recode Studios": "/customers/recodestudios.png",
  "URturms": "/customers/urturms.png",
  "RIJAC": "/customers/rijac.png",
  "Sammvaad": "/customers/sammvaad.png",
  "Italian Colony": "/customers/italiancolony.png",
  "Sudathi": "/customers/sudathi.png",
};

// ---- Feature showcase rows (mapped to the product's own screenshots) ----
export type Feature = {
  eyebrow: string;
  title: string;
  blurb: string;
  bullets: string[];
  icon: LucideIcon;
};

export const features: Feature[] = [
  {
    eyebrow: "Editing",
    title: "Self-service order edits",
    blurb: "Shoppers fix orders on the thank-you and order-status page — no ticket needed.",
    bullets: ["Swap items & variants", "Adjust quantities", "Update contact details"],
    icon: Pencil,
  },
  {
    eyebrow: "Address",
    title: "Address validation, built in",
    blurb: "Catch undeliverable addresses before fulfillment with Maps-powered checks.",
    bullets: ["Live address suggestions", "Flag risky deliveries", "Fewer failed shipments"],
    icon: MapPin,
  },
  {
    eyebrow: "Cancellations",
    title: "Instant cancellations & refunds",
    blurb: "Let customers cancel within your window — refunds and store credit run automatically.",
    bullets: ["Automated refunds", "Store-credit option", "Configurable windows"],
    icon: XCircle,
  },
  {
    eyebrow: "Upsell",
    title: "Post-purchase upsells",
    blurb: "Recommend the right add-on right after checkout and lift average order value.",
    bullets: ["One-tap add-on", "Smart recommendations", "No re-checkout friction"],
    icon: TrendingUp,
  },
  {
    eyebrow: "Sync",
    title: "Stays in sync with fulfillment",
    blurb: "Every edit syncs to your 3PL / WMS so the warehouse always ships the right thing.",
    bullets: ["3PL / WMS sync", "Real-time updates", "No double handling"],
    icon: RefreshCw,
  },
  {
    eyebrow: "Control",
    title: "Full control & audit trail",
    blurb: "Set editing windows, bulk-manage orders, and review a complete log of every change.",
    bullets: ["Editing windows", "Bulk editing", "Complete edit log"],
    icon: SlidersHorizontal,
  },
];

// ---- "Who we serve" segments ----
export const segments = [
  {
    icon: Store,
    title: "D2C & Shopify brands",
    blurb: "Give shoppers control and cut your support load from day one.",
  },
  {
    icon: Boxes,
    title: "High-volume merchants",
    blurb: "Automate thousands of edits a month without growing the support team.",
  },
  {
    icon: Truck,
    title: "Brands using 3PL / WMS",
    blurb: "Edits flow straight to fulfillment, so the warehouse ships what was ordered.",
  },
];

// ---- Metrics (placeholder/illustrative figures) ----
export const metrics = [
  { value: 42, suffix: "%", label: "Fewer support tickets", prefix: "" },
  { value: 18, suffix: "%", label: "Higher average order value", prefix: "+" },
  { value: 5.0, suffix: "★", label: "Rated on Shopify (52 reviews)", prefix: "", decimals: 1 },
];

// ---- Pricing tiers ----
export const pricing = [
  {
    name: "Starter",
    price: "Free",
    detail: "0–500 orders/mo",
    features: ["25 free edits / month", "Then $1 / edit", "Core editing & cancellations"],
    cta: "Start free",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "$49",
    detail: "per month · 500–5,000 orders/mo",
    features: ["Unlimited edits", "Post-purchase upsells", "Address validation"],
    cta: "Start 14-day trial",
    highlighted: true,
  },
  {
    name: "Scale",
    price: "$129",
    detail: "per month · 5,000–20,000 orders/mo",
    features: ["Everything in Growth", "Dedicated account manager", "Priority support"],
    cta: "Start 14-day trial",
    highlighted: false,
  },
];

// ---- FAQ (original copy) ----
export const faqs = [
  {
    q: "How fast can I go live?",
    a: "Install from the Shopify App Store, enable the app embed, and set your editing window. Most stores are live in minutes — no developer required.",
  },
  {
    q: "What can shoppers edit themselves?",
    a: "Items, variants, quantities, shipping address, and contact details — plus self-service cancellations with automated refunds or store credit, all within the window you define.",
  },
  {
    q: "Does it work with my 3PL or WMS?",
    a: "Yes. Edits sync to your fulfillment stack in real time so the warehouse always ships the correct, updated order.",
  },
  {
    q: "How do post-purchase upsells work?",
    a: "After checkout, the app surfaces a relevant add-on that the shopper can accept in one tap — no re-entering payment — which lifts average order value.",
  },
  {
    q: "How much does it cost?",
    a: "Start free for up to 500 orders/month. Paid plans begin at $49/month with a 14-day free trial. See the pricing section above for details.",
  },
];

// ---- Footer ----
export const footerColumns = [
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "https://www.clickpost.ai/privacy-policy" },
      { label: "Cookie Policy", href: "https://www.clickpost.ai/cookie-policy" },
      { label: "Compliance Statement", href: "https://www.clickpost.ai/gdpr-compliance-statement" },
      { label: "Terms & Conditions", href: "https://www.clickpost.ai/terms-and-conditions" },
      { label: "Security Profile", href: "https://app.sprinto.com/trust-center/view/88f7aa29-f137-4d49-b596-69c89d260e85" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "https://www.clickpost.ai/about-us" },
      { label: "Infosec", href: "https://trust.clickpost.ai/" },
      { label: "Careers", href: "https://www.clickpost.ai/careers" },
    ],
  },
];

// ============================================================
//  MOCK DEMO DATA  — used by LiveDemoGenerator (build mode: mock)
//  Single data seam: useDemoData() currently returns this; a real
//  /api/demo (Shopify products.json + OG branding) drops in later.
// ============================================================
export type DemoProduct = {
  id: string;
  title: string;
  variant: string;
  price: number;
  qty: number;
  image?: string | null;
  variants?: { title: string; price: number }[];
};

export type DemoStore = {
  brandName: string;
  brandColor: string;
  logo?: string | null; // absolute URL to the store's logo/favicon (when personalized)
  currency?: string | null; // ISO 4217 code, e.g. "INR", "USD", "GBP"
  products: DemoProduct[];
  /** The store's add-ons (accessories, straps…) — preferred for upsell slots when present. */
  upsells?: DemoProduct[];
  /** How many main products the sample order holds (default 2). */
  orderSize?: number;
  /** Which products the sample order holds: the store's first ones (default) or its priciest. */
  orderPick?: "first" | "priciest";
};

// Stores whose sample order or upsells differ from the default (the first 2 main
// products; every add-on) — keyed by hostname without "www.". jaipur.watch: the
// shopper bought one costly watch, and the upsells are wearable accessories
// (straps, bracelets, watch roll…), not the table clocks in its accessories collection.
type OrderRule = { size?: number; pick?: "first" | "priciest"; skipUpsells?: RegExp };
const ORDER_RULES_BY_HOST: Record<string, OrderRule> = {
  "jaipur.watch": { size: 1, pick: "priciest", skipUpsells: /\b(clocks?|timepieces?)\b/i },
  "lids.com": { size: 1, pick: "priciest" },
};
/** A store URL's hostname, lower-cased and without "www.". */
export function hostOf(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
}
export function orderRuleFor(url: string): OrderRule {
  return ORDER_RULES_BY_HOST[hostOf(url)] ?? {};
}

// Real products for stores whose site can't be read (bot walls, non-Shopify), used
// when /api/demo comes back without a catalogue. Keyed by hostname without "www.";
// titles and prices as listed on the store, images from its own CDN.
const FANATICS_IMG = "https://images.footballfanatics.com";
// With brandName set, the demo uses this entry directly and skips the scrape.
export const STATIC_CATALOGS: Record<
  string,
  { brandName?: string; logo?: string; currency?: string; products: DemoProduct[]; upsells?: DemoProduct[] }
> = {
  // lids.com: Fanatics platform behind Akamai — blocks direct reads and Jina alike
  "lids.com": {
    brandName: "Lids",
    logo: "https://www.lids.com/content/assets/appleicon180x180-1727379056997.png",
    currency: "USD",
    products: [
      {
        id: "lids-204143562",
        title: "Manchester City x C.P. Company Puma Fourth 2026/27 Authentic Jersey - Orange",
        variant: "",
        price: 180,
        qty: 1,
        image: `${FANATICS_IMG}/manchester-city/mens-puma-orange-manchester-city-x-cp-company-fourth-2026/27-authentic-jersey_ss5_p-204143562+u-iplvzvdknfe9a3yqyn6e+v-8h38pcvkvvddexpfkizp.jpg?_hv=2&w=600`,
      },
      {
        id: "lids-204143561",
        title: "Manchester City x C.P. Company Puma Fourth 2026/27 Replica Jersey - Orange",
        variant: "",
        price: 120,
        qty: 1,
        image: `${FANATICS_IMG}/manchester-city/mens-puma-orange-manchester-city-x-cp-company-fourth-2026/27-replica-jersey_ss5_p-204143561+u-v7kpcxheaidjnen3hyh3+v-xycmae6tnuucyh1du4fh.jpg?_hv=2&w=600`,
      },
      {
        id: "lids-205195802",
        title: "Virginia Cavaliers Nike Cavman Basketball Fleece Hoodie - Navy",
        variant: "",
        price: 90,
        qty: 1,
        image: `${FANATICS_IMG}/virginia-cavaliers/mens-nike-navy-virginia-cavaliers-cavman-basketball-fleece-hoodie_ss5_p-205195802+u-jgq611kfukxpq9bzrsu2+v-x0dmvdvpji2gh2qhum1w.jpg?_hv=2&w=600`,
      },
      {
        id: "lids-205249261",
        title: "Kentucky Wildcats Nike Untouchable Hoops Denim Collection Hoodie - White",
        variant: "",
        price: 89.99,
        qty: 1,
        image: `${FANATICS_IMG}/kentucky-wildcats/mens-nike-white-kentucky-wildcats-untouchable-hoops-denim-collection-hoodie_ss5_p-205249261+u-cb4hwyaeejqxxnktfwre+v-wmwv5ke9wte8zc6neyhn.png?_hv=2&w=600`,
      },
          ],
    // the upsell widget and post-purchase offers: accessories and tees priced well under the jersey
    upsells: [
      {
        id: "lids-yankees-59fifty-red",
        title: "New York Yankees New Era White Logo 59FIFTY Fitted Hat - Red",
        variant: "",
        price: 52.99,
        qty: 1,
        image: "/demo/lids-yankees-hat.png", // cropped from lids.com's product photo
      },
      // sale prices as listed (was $36 / $35 / $56)
      {
        id: "lids-204580359",
        title: "England National Team 1863FC Mono Badge Long Sleeve T-Shirt - Navy",
        variant: "",
        price: 28.8,
        qty: 1,
        image: `${FANATICS_IMG}/england-national-team/mens-1863fc-navy-england-national-team-mono-badge-long-sleeve-t-shirt_ss5_p-204580359+u-txyg3sripvkbuknur0n9+v-dlb0gexwg48oczuqs680.jpg?_hv=2&w=600`,
      },
      {
        id: "lids-203587817",
        title: "England National Team Nike 2026 Core T-Shirt - Navy",
        variant: "",
        price: 23.74,
        qty: 1,
        image: `${FANATICS_IMG}/england-national-team/mens-nike-navy-england-national-team-2026-core-t-shirt_ss5_p-203587817+u-mcb74c4rrtmaflsh3mzs+v-njhghqxzgfikxe7bd7sw.png?_hv=2&w=600`,
      },
      {
        id: "lids-204580368",
        title: "England National Team 1863FC Athletic Wordmark Fleece Hoodie - Navy",
        variant: "",
        price: 44.8,
        qty: 1,
        image: `${FANATICS_IMG}/england-national-team/mens-1863fc-navy-england-national-team-athletic-wordmark-fleece-hoodie_ss5_p-204580368+u-myc69h1qgbqtu3cdtdt6+v-ygcvcoe23pxtxomegu5f.jpg?_hv=2&w=600`,
      },
    ],
  },
};
/** Main products in the store's sample order. */
export function orderCount(store: { orderSize?: number }): number {
  return store.orderSize ?? 2;
}
/**
 * The products in the store's sample order, picked from `pool` (already filtered
 * and de-duped by the caller): never one of its add-ons (accessories belong in the
 * upsell slots), then its first or priciest products per the store's rule.
 */
export function orderProducts<T extends { title?: string; price?: number }>(
  store: Pick<DemoStore, "upsells" | "orderSize" | "orderPick">,
  pool: T[]
): T[] {
  const addonTitles = new Set((store.upsells ?? []).map((p) => p.title.toLowerCase().trim()));
  const main = pool.filter((p) => !addonTitles.has((p.title || "").toLowerCase().trim()));
  const base = main.length ? main : pool;
  const ranked = store.orderPick === "priciest" ? [...base].sort((a, b) => (b.price ?? 0) - (a.price ?? 0)) : base;
  return ranked.slice(0, orderCount(store));
}

// Sample catalog — used when a store's real products can't be read (non-Shopify
// sites, blocked endpoints). A realistic beauty + fashion mix with product images
// and prices so the demo always looks like a live storefront (INR-priced, since
// most fallbacks are Indian D2C stores; the currency follows store.currency).
const UNSPLASH = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&q=80&auto=format&fit=crop`;
export const mockStore: DemoStore = {
  brandName: "Northwind Goods",
  brandColor: "#1f7a5a",
  currency: "USD",
  products: [
    { id: "p1", title: "Everyday Glow Makeup Set", variant: "Full kit", price: 29, qty: 1, image: UNSPLASH("1596462502278-27bfdc403348") },
    { id: "p2", title: "Flowy Evening Gown", variant: "Red · M", price: 54, qty: 1, image: UNSPLASH("1595777457583-95e059d581b8") },
    { id: "p3", title: "Vitamin C Face Serum", variant: "30 ml", price: 19, qty: 1, image: UNSPLASH("1631730359585-38a4935cbec4") },
    { id: "p4", title: "Structured Leather Handbag", variant: "Coral", price: 69, qty: 1, image: UNSPLASH("1584917865442-de89df76afd3") },
    { id: "p5", title: "Nourishing Body Lotion", variant: "200 ml", price: 14, qty: 1, image: UNSPLASH("1620916566398-39f1143ab7be") },
    { id: "p6", title: "Round Metal Sunglasses", variant: "Gold", price: 24, qty: 1, image: UNSPLASH("1511499767150-a48a237f0083") },
  ],
};

// Globe arc events ("orders saved" narrative) — placeholder data
export const globeEvents = [
  { label: "Address corrected", city: "Austin, TX" },
  { label: "Order edited", city: "Lisbon" },
  { label: "Upsell accepted", city: "Berlin" },
  { label: "Cancellation avoided", city: "Mumbai" },
  { label: "Variant swapped", city: "Toronto" },
  { label: "Address corrected", city: "Sydney" },
];
