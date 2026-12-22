"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";
import { bestPrice, type Product } from "@/lib/placeholder-data";

// One card in the feed: photo, name, best price, ♡ and "Not interested".
// `label` marks paid placements, which must always be visibly labeled.
// TODO: Stage 5 — ♡ and "Not interested" update the taste profile in Convex.
export function ProductCard({
  product,
  label,
}: {
  product: Product;
  label?: string;
}) {
  const [saved, setSaved] = useState(false);
  const [hidden, setHidden] = useState(false);
  const price = bestPrice(product);
  const href = `/product/${product.id}`;

  // "Not interested" hides the card but offers Undo, so a mis-tap is easy to
  // take back (SKILL.md §16, Agency).
  if (hidden) {
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-500 dark:border-zinc-700">
        <p>Hidden. We&rsquo;ll show fewer like this.</p>
        <button
          type="button"
          onClick={() => setHidden(false)}
          className="pressable font-medium text-rose-600 hover:underline"
        >
          Undo
        </button>
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-2">
      <div className="relative">
        <Link href={href} tabIndex={-1}>
          <ProductImage product={product} />
        </Link>
        {label && (
          <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-medium text-white">
            {label}
          </span>
        )}
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          onClick={() => setSaved(!saved)}
          className="pressable glass absolute right-2 top-2 flex size-9 items-center justify-center rounded-full text-lg"
        >
          <span className={saved ? "text-rose-600" : ""}>{saved ? "♥" : "♡"}</span>
        </button>
      </div>
      <Link href={href} className="line-clamp-2 font-medium leading-snug hover:underline">
        {product.name}
      </Link>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        <span className="font-semibold text-foreground">{formatPrice(price.priceCents)}</span>{" "}
        at {price.storeName}
      </p>
      <button
        type="button"
        onClick={() => setHidden(true)}
        className="pressable self-start text-sm text-zinc-500 hover:text-foreground"
      >
        Not interested
      </button>
    </article>
  );
}
