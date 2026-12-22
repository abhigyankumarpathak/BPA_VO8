"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";
import { bestPrice, FEED_PRODUCTS } from "@/lib/placeholder-data";

// TODO: Stage 6 — drag/flick cards left and right with spring motion
// (SKILL.md §2–6), arrow keys on desktop, and save each answer to Convex.
// A session is 20 cards (PLAN.md, Stage 6); the placeholder deck is the 20
// feed products.
const SESSION_SIZE = 20;
const DECK = FEED_PRODUCTS.slice(0, SESSION_SIZE);

export function SwipeDeck() {
  const [index, setIndex] = useState(0);

  if (index >= DECK.length) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl bg-zinc-100 p-8 text-center dark:bg-zinc-900">
        <p className="heading text-xl">All done. Your feed is updated.</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => setIndex(0)} className="btn-secondary">
            Keep going
          </button>
          <Link href="/feed" className="btn-primary">
            Back to my feed
          </Link>
        </div>
      </div>
    );
  }

  const product = DECK[index];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-500" aria-live="polite">
        {index + 1} of {DECK.length}
      </p>
      <div className="flex flex-col gap-3 rounded-3xl border border-zinc-200 p-4 dark:border-zinc-800">
        <ProductImage product={product} size="large" />
        <div>
          <p className="heading text-xl">{product.name}</p>
          <p className="text-zinc-600 dark:text-zinc-400">
            {formatPrice(bestPrice(product).priceCents)}
          </p>
        </div>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={() => setIndex(index + 1)} className="btn-secondary flex-1">
          ← Not for me
        </button>
        <button type="button" onClick={() => setIndex(index + 1)} className="btn-primary flex-1">
          Love it →
        </button>
      </div>
    </div>
  );
}
