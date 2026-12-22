"use client";

import { useMutation, useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatPrice } from "@/lib/format";

export function ProductDetails() {
  const id = useSearchParams().get("id") ?? "";
  const product = useQuery(api.products.get, { id });

  // Show the product's name in the browser tab.
  useEffect(() => {
    if (product) document.title = `${product.name} · Wishly`;
  }, [product]);

  if (product === undefined) return <p className="text-zinc-500" role="status">Loading…</p>;
  if (product === null) {
    return (
      <div className="flex flex-col gap-2 py-10">
        <h1 className="heading text-3xl">Product not found</h1>
        <p className="text-zinc-600 dark:text-zinc-400">It may have been removed, or the link is incomplete.</p>
      </div>
    );
  }

  const best = product.prices[0];
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <ProductImage product={product} size="large" />
      <div className="flex flex-col gap-5">
        <div>
          <p className="text-sm text-zinc-500">{product.category}</p>
          <h1 className="heading text-4xl">{product.name}</h1>
          <p className="mt-3 text-zinc-600 dark:text-zinc-400">{product.description}</p>
        </div>

        {best && (
          <div>
            <p className="text-sm text-zinc-500">Best price</p>
            <p className="heading text-3xl">
              {formatPrice(best.priceCents)}{" "}
              <span className="text-base font-normal text-zinc-500">at {best.storeName}</span>
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {best && (
            // Buy opens the store's site in a new tab. rel="sponsored" tells
            // search engines it's an affiliate link.
            // TODO: later — real affiliate links once programs approve us.
            <a href={best.url} target="_blank" rel="sponsored noopener noreferrer" className="btn-primary">
              Buy at {best.storeName} ↗
            </a>
          )}
          <ReactionButtons productId={product.productId} />
        </div>

        {product.prices.length > 0 && (
          <section>
            <h2 className="heading text-lg">
              Prices at {product.prices.length} {product.prices.length === 1 ? "store" : "stores"}
            </h2>
            <table className="mt-2 w-full text-left">
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {product.prices.map((p, i) => (
                  <tr key={p.storeName}>
                    <td className="py-2.5">{p.storeName}</td>
                    <td className="py-2.5 text-right font-medium">
                      {formatPrice(p.priceCents)}
                      {i === 0 && product.prices.length > 1 && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          Lowest
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <PriceAlert productId={product.productId} />
      </div>
    </div>
  );
}

// ♡ Save and "Not interested", wired to the taste model like the feed cards.
function ReactionButtons({ productId }: { productId: Id<"products"> }) {
  const reaction = useQuery(api.taste.myReaction, { productId });
  const recordSignal = useMutation(api.taste.recordSignal);
  const undoSignal = useMutation(api.taste.undoSignal);
  if (reaction === undefined) return null;

  const saved = reaction === "save";
  const hidden = reaction === "notInterested";
  return (
    <>
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => (saved ? undoSignal({ productId }) : recordSignal({ productId, kind: "save" }))}
        className={saved ? "btn-primary" : "btn-secondary"}
      >
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
      <button
        type="button"
        aria-pressed={hidden}
        onClick={() => (hidden ? undoSignal({ productId }) : recordSignal({ productId, kind: "notInterested" }))}
        className="btn-secondary"
      >
        {hidden ? "Undo “Not interested”" : "Not interested"}
      </button>
    </>
  );
}

// "Alert me": watch this product's price. A drop shows up on the Alerts page
// (convex/alerts.ts).
function PriceAlert({ productId }: { productId: Id<"products"> }) {
  const watching = useQuery(api.alerts.watching, { productId });
  const watch = useMutation(api.alerts.watch);
  const unwatch = useMutation(api.alerts.unwatch);
  // Flip right away on tap, before the server confirms (SKILL.md §1).
  const [pending, setPending] = useState<boolean | null>(null);
  if (watching === undefined) return null;
  const on = pending ?? watching;

  async function toggle() {
    setPending(!on);
    try {
      if (on) await unwatch({ productId });
      else await watch({ productId });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
      <p className="flex-1 text-sm">
        {on ? "We’ll alert you here if the price drops." : "Get an alert if the price drops."}
      </p>
      <button type="button" aria-pressed={on} onClick={toggle} className={on ? "btn-primary py-2 text-sm" : "btn-secondary py-2 text-sm"}>
        {on ? "Alert on ✓" : "Alert me"}
      </button>
    </div>
  );
}
