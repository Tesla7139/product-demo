"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleCheck, Globe, ShoppingBag } from "lucide-react";
import { orderProducts, type DemoStore } from "@/lib/site";
import { dedupeByTitle } from "@/lib/utils";
import { DEFAULT_ADDR } from "./DemoMock";
import { DemoImg } from "./DemoImg";
import { ThankYouMap } from "./ThankYouMap";

const money = (n: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&q=80&auto=format&fit=crop`;

/**
 * The partner offer ClickPost Profit shows on the thank-you page — another brand pays
 * to reach the shopper, and the store earns on every claim. A placeholder advertiser
 * (not a real brand) until real partners are signed.
 */
const OFFER = {
  brand: "Stillwater",
  color: "#2f6fb5",
  headline: "Your purchase unlocked 30 days of Stillwater Premium free!",
  body: "Experience Stillwater Premium with full access to the entire library.",
  image: photo("1501785888041-af3ef285b470"),
};

/** ClickPost Profit: the store's thank-you page carrying a partner brand's offer. */
export function ProfitAdsMock({ store, maxHeight }: { store: DemoStore; maxHeight?: number }) {
  const currency = store.currency || "USD";
  const fmt = (n: number) => money(n, currency);
  const priced = store.products.filter((p) => (p.price ?? 0) > 0);
  const items = orderProducts(store, dedupeByTitle(priced.length ? priced : store.products));
  const subtotal = items.reduce((s, p) => s + (p.price ?? 0) * (p.qty ?? 1), 0);

  const [claimed, setClaimed] = useState(false);
  const [dismissed, setDismissed] = useState(false); // "Next Offer" with only one offer: hide the card

  return (
    <div
      className="no-scrollbar bg-white text-left lg:overflow-y-auto"
      style={maxHeight ? { height: maxHeight } : undefined}
    >
      {/* store header, as on its Shopify thank-you page */}
      <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
        <div className="flex items-center gap-2.5">
          {store.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- store logo from any domain
            <img src={store.logo} alt="" className="h-7 w-auto max-w-[120px] object-contain" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.display = "none")} />
          ) : (
            <Globe className="size-6 text-neutral-400" />
          )}
          <span className="font-serif text-lg font-semibold text-neutral-900">{store.brandName}</span>
        </div>
        <ShoppingBag className="size-5 text-[#155FFF]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        {/* LEFT: confirmation, partner offer, map */}
        <div className="flex flex-col gap-4 p-5 lg:border-r lg:border-neutral-200">
          <div className="flex items-center gap-3">
            <CircleCheck className="size-10 shrink-0 text-[#155FFF]" strokeWidth={1.5} />
            <div>
              <div className="text-xs text-neutral-500">Confirmation #613706</div>
              <div className="text-xl font-bold text-neutral-900">Thank you, {DEFAULT_ADDR.first}!</div>
            </div>
          </div>

          {/* the partner offer card */}
          <AnimatePresence initial={false} mode="wait">
            {dismissed ? (
              <motion.div
                key="dismissed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-between rounded-xl border border-dashed border-neutral-300 px-4 py-3 text-[13px] text-neutral-500"
              >
                No more offers right now.
                <button type="button" onClick={() => setDismissed(false)} className="font-medium text-neutral-800 underline">
                  Show offer again
                </button>
              </motion.div>
            ) : (
              /* the partner offer card: copy left (~60%), photo right (~40%), the photo
                 always filling the card's full height so the two stay in proportion */
              <motion.div
                key="offer"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] overflow-hidden rounded-xl border border-neutral-200 shadow-sm"
              >
                <div className="flex flex-col p-4">
                  <div className="mb-2 text-center font-serif text-[26px] italic leading-none" style={{ color: OFFER.color }}>
                    {OFFER.brand}
                  </div>
                  <div className="text-[14.5px] font-bold leading-snug text-neutral-900">{OFFER.headline}</div>
                  <p className="mt-1.5 text-[12.5px] leading-snug text-neutral-600">{OFFER.body}</p>
                  <span className="mt-1.5 text-[11px] text-neutral-500 underline">Terms &amp; Conditions</span>

                  <div className="mt-4 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setClaimed(true)}
                      disabled={claimed}
                      className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-[13px] font-semibold text-white transition-colors ${
                        claimed ? "bg-emerald-600" : "bg-neutral-900 hover:bg-neutral-800"
                      }`}
                    >
                      {claimed ? (<><Check className="size-4 shrink-0" strokeWidth={3} /> Claimed</>) : "Claim Offer"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDismissed(true)}
                      className="shrink-0 whitespace-nowrap text-[13px] text-neutral-700 underline hover:text-neutral-950"
                    >
                      Next Offer
                    </button>
                  </div>
                  {claimed && <p className="mt-2 text-[11.5px] text-emerald-700">Check your email for your Stillwater code.</p>}
                </div>
                <div className="relative">
                  <DemoImg src={OFFER.image} alt="" className="absolute inset-0 size-full object-cover" />
                </div>
                {/* attribution strip across the whole card, so it never squeezes the copy */}
                <div className="col-span-2 flex items-center justify-center gap-1.5 whitespace-nowrap border-t border-neutral-100 py-2 text-[11px] text-neutral-500">
                  Powered by <span className="font-bold tracking-wide text-neutral-800">CLICKPOST</span>
                  <span className="text-neutral-300">|</span>
                  <span className="underline">Privacy Policy</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <ThankYouMap city={DEFAULT_ADDR.city} region={DEFAULT_ADDR.state} />
        </div>

        {/* RIGHT: order summary */}
        <aside className="bg-neutral-50 p-5">
          <div className="flex flex-col gap-3">
            {items.map((p) => (
              <div key={p.id} className="flex items-start gap-3">
                <div className="relative size-14 shrink-0 rounded-lg border border-neutral-200 bg-white">
                  <DemoImg src={p.image} alt={p.title} className="size-full rounded-lg object-cover" />
                  <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-neutral-900 text-[11px] font-bold text-white">
                    {p.qty ?? 1}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-[13px] font-medium text-neutral-900">{p.title}</div>
                  {p.variant && <div className="text-xs text-neutral-500">{p.variant}</div>}
                </div>
                <div className="text-[13px] text-neutral-900">{fmt(p.price ?? 0)}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-2 border-t border-neutral-200 pt-4 text-[13px] text-neutral-700">
            <div className="flex justify-between"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>Free</span></div>
            <div className="flex justify-between"><span>Estimated taxes</span><span>{fmt(0)}</span></div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-base font-bold text-neutral-900">Total</span>
            <span className="text-lg font-bold text-neutral-900">
              <span className="mr-1.5 text-xs font-normal text-neutral-500">{currency}</span>
              {fmt(subtotal)}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
