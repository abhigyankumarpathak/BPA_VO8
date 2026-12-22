import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import {
  FEED_PRODUCTS,
  getProduct,
  LOCAL_PICKS,
  SPONSORED,
  type Product,
} from "@/lib/placeholder-data";

export const metadata: Metadata = { title: "For You" };

// TODO: Stage 5 — load cards from Convex, 20 at a time, as the user scrolls.
// TODO: Stage 8 — choose sponsored items by taste, max 1 per 10 cards, none for Premium.

const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export default function Feed() {
  const sponsored = getProduct(SPONSORED.productId)!;
  // First 10 cards: 9 regular + 1 sponsored in the 5th spot (the 1-in-10 cap).
  const firstRows: { product: Product; label?: string }[] = FEED_PRODUCTS.slice(0, 9).map((product) => ({ product }));
  firstRows.splice(4, 0, { product: sponsored, label: "Sponsored" });
  const moreRows = FEED_PRODUCTS.slice(9);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="heading text-3xl">Picks for you</h1>
        <Link href="/swipe" className="text-sm font-medium text-rose-600 hover:underline">
          Feed feel off? Refine your taste →
        </Link>
      </div>

      <section className={GRID}>
        {firstRows.map(({ product, label }) => (
          <ProductCard key={product.id} product={product} label={label} />
        ))}
      </section>

      {/* Paid listings from Wilmington shops. Every card is labeled. */}
      <section className="flex flex-col gap-4 rounded-3xl bg-lime-50 p-5 dark:bg-lime-950/40">
        <div>
          <h2 className="heading text-2xl">Local Picks</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">From shops around Wilmington</p>
        </div>
        <div className="-mx-5 flex gap-4 overflow-x-auto px-5 pb-2">
          {LOCAL_PICKS.map(({ productId, shopName }) => (
            <div key={productId} className="w-44 shrink-0 sm:w-52">
              <ProductCard product={getProduct(productId)!} label={`Local Pick · ${shopName}`} />
            </div>
          ))}
        </div>
      </section>

      <section className={GRID}>
        {moreRows.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </section>
    </div>
  );
}
