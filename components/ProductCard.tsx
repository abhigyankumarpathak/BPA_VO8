"use client";

import { useMutation } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatPrice } from "@/lib/format";

export type Reaction = "save" | "notInterested" | "swipeRight" | "swipeLeft" | null;

export type CardData = {
  productId: Id<"products">;
  name: string;
  category: string;
  emoji: string | null;
  bestPriceCents: number;
  bestStore: string | null;
  reason: string | null; // the quality behind "Because you like …"
  explore: boolean;
  reaction: Reaction;
  // Set on paid cards: a brand's "Sponsored" card (label = brand name) or a
  // Local Picks card (label = the shop's neighborhood).
  listing?: { kind: "sponsored" | "local"; id: string; label: string } | null;
};

// Paid cards whose view was already counted on this page load, so scrolling
// past one twice still counts once.
const counted = new Set<string>();

export function productHref(productId: string) {
  return `/product/?id=${productId}`; // trailing slash: the static page lives at /product/
}

// One card in the feed: photo, name, best price, ♡ and "Not interested".
// Both buttons teach the taste model (convex/taste.ts).
export function ProductCard({ card }: { card: CardData }) {
  const recordSignal = useMutation(api.taste.recordSignal);
  const undoSignal = useMutation(api.taste.undoSignal);
  // Show the tap's result instantly, before the server confirms it
  // (SKILL.md §1: respond immediately). `undefined` = use the server's value.
  const [pending, setPending] = useState<Reaction | undefined>(undefined);
  const reaction = pending !== undefined ? pending : card.reaction;
  const href = productHref(card.productId);

  // Paid cards: count a view when at least half the card is on screen, and a
  // click when it's opened. Only totals are stored (convex/listings.ts).
  const recordView = useMutation(api.listings.recordView);
  const recordClick = useMutation(api.listings.recordClick);
  const listingKind = card.listing?.kind;
  const listingId = card.listing?.id;
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = cardRef.current;
    if (!listingKind || !listingId || !el) return;
    const key = `${listingKind}:${listingId}`;
    if (counted.has(key)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || counted.has(key)) return;
        counted.add(key);
        observer.disconnect();
        void recordView({ kind: listingKind, id: listingId });
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [listingKind, listingId, recordView]);
  const onOpen = () => {
    if (listingKind && listingId) void recordClick({ kind: listingKind, id: listingId });
  };

  async function react(next: Reaction) {
    setPending(next);
    try {
      if (next === null) await undoSignal({ productId: card.productId });
      else await recordSignal({ productId: card.productId, kind: next });
    } finally {
      setPending(undefined); // the live query now has the real value
    }
  }

  // "Not interested" hides the card but offers Undo, so a mis-tap is easy to
  // take back (SKILL.md §16, Agency).
  if (reaction === "notInterested") {
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-500 dark:border-zinc-700">
        <p>Hidden. We&rsquo;ll show fewer like this.</p>
        <button type="button" onClick={() => react(null)} className="pressable font-medium text-rose-600 hover:underline">
          Undo
        </button>
      </div>
    );
  }

  const saved = reaction === "save";
  const listing = card.listing;
  return (
    <article ref={cardRef} className="flex flex-col gap-2">
      <div className="relative">
        <Link href={href} tabIndex={-1} onClick={onOpen}>
          <ProductImage product={card} />
        </Link>
        {/* Paid cards are always labeled (CLAUDE.md rules). */}
        {listing && (
          <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
            {listing.kind === "sponsored" ? "Sponsored" : "Local Pick"}
          </span>
        )}
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${card.name} from saved` : `Save ${card.name}`}
          onClick={() => react(saved ? null : "save")}
          className="pressable glass absolute right-2 top-2 flex size-9 items-center justify-center rounded-full text-lg"
        >
          <span className={saved ? "text-rose-600" : ""}>{saved ? "♥" : "♡"}</span>
        </button>
      </div>
      <Link href={href} onClick={onOpen} className="line-clamp-2 font-medium leading-snug hover:underline">
        {card.name}
      </Link>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        <span className="font-semibold text-foreground">{formatPrice(card.bestPriceCents)}</span>
        {card.bestStore && ` at ${card.bestStore}`}
      </p>
      {/* Why this card is here: who paid for it, the model's top reason, or
          an exploration pick. */}
      <p className="text-xs text-zinc-500">
        {listing?.kind === "sponsored"
          ? `Sponsored by ${listing.label}`
          : listing?.kind === "local"
            ? `Wilmington shop · ${listing.label}`
            : card.explore
              ? "Something new to try"
              : card.reason
                ? `Because you like ${card.reason}`
                : null}
      </p>
      <button
        type="button"
        onClick={() => react("notInterested")}
        className="pressable self-start text-sm text-zinc-500 hover:text-foreground"
      >
        Not interested
      </button>
    </article>
  );
}
