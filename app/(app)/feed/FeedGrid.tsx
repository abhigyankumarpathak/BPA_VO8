"use client";

import { useMutation, usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/convex/_generated/api";
import { formatPrice } from "@/lib/format";
import { bestPrice, getProduct, LOCAL_PICKS } from "@/lib/placeholder-data";

const PAGE_SIZE = 20;
const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export function FeedGrid() {
  const refresh = useMutation(api.feed.refresh);
  const [ready, setReady] = useState(false);
  const started = useRef(false);

  // Each visit re-ranks the feed with the latest taste, then starts reading.
  // (The ref stops React's development double-run from refreshing twice.)
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    refresh().finally(() => setReady(true));
  }, [refresh]);

  const { results, status, loadMore } = usePaginatedQuery(
    api.feed.page,
    ready ? {} : "skip",
    { initialNumItems: PAGE_SIZE },
  );

  // Endless scroll: when the marker under the grid comes into view, load the
  // next 20 cards.
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || status !== "CanLoadMore") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore(PAGE_SIZE);
      },
      { rootMargin: "600px" }, // start loading a bit before the bottom
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [status, loadMore]);

  if (!ready || status === "LoadingFirstPage") {
    return <p className="py-16 text-center text-zinc-500" role="status">Finding picks for you…</p>;
  }
  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="heading text-xl">You&rsquo;ve seen everything for now</p>
        <p className="text-zinc-600 dark:text-zinc-400">New products are on the way. Meanwhile, check your saved items.</p>
      </div>
    );
  }

  const first = results.slice(0, 10);
  const rest = results.slice(10);
  return (
    <div className="flex flex-col gap-10">
      <section className={GRID}>
        {first.map((card) => (
          <ProductCard key={card.productId} card={card} />
        ))}
      </section>

      <LocalPicksRow />

      {rest.length > 0 && (
        <section className={GRID}>
          {rest.map((card) => (
            <ProductCard key={card.productId} card={card} />
          ))}
        </section>
      )}

      <div ref={sentinel} />
      {status === "LoadingMore" && <p className="text-center text-zinc-500" role="status">Loading more…</p>}
      {status === "Exhausted" && (
        <p className="text-center text-sm text-zinc-500">
          That&rsquo;s everything for now.{" "}
          <Link href="/swipe" className="font-medium text-rose-600 hover:underline">
            Refine your taste
          </Link>{" "}
          to shake things up.
        </p>
      )}
    </div>
  );
}

// Paid listings from Wilmington shops. Every card is labeled.
// TODO: Stage 8 — real listings from the localPicks table (managed on the
// admin page), with taps and clicks counted for the shops.
function LocalPicksRow() {
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-lime-50 p-5 dark:bg-lime-950/40">
      <div>
        <h2 className="heading text-2xl">Local Picks</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">From shops around Wilmington</p>
      </div>
      <div className="-mx-5 flex gap-4 overflow-x-auto px-5 pb-2">
        {LOCAL_PICKS.map(({ productId, shopName }) => {
          const product = getProduct(productId)!;
          return (
            <article key={productId} className="flex w-44 shrink-0 flex-col gap-2 sm:w-52">
              <div className="relative">
                <ProductImage product={product} />
                <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-medium text-white">
                  Local Pick · {shopName}
                </span>
              </div>
              <p className="font-medium leading-snug">{product.name}</p>
              <p className="text-sm font-semibold">{formatPrice(bestPrice(product).priceCents)}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
