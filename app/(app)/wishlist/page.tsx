import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";
import { bestPrice, DEMO_WISHLIST, getProduct } from "@/lib/placeholder-data";
import { ShareLinkButton } from "./ShareLinkButton";

export const metadata: Metadata = { title: "Wishlist" };

// The owner's view. It must never show which items gift givers marked as
// bought, so the surprise stays a surprise.
// TODO: Stage 7 — load the user's wishlist and items from Convex.
export default function Wishlist() {
  const items = DEMO_WISHLIST.productIds.map((id) => getProduct(id)!);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading text-3xl">My Birthday Wishlist</h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            {items.length} items · Birthday: {DEMO_WISHLIST.eventDate}
          </p>
        </div>
        <ShareLinkButton path={`/w/${DEMO_WISHLIST.token}`} />
      </div>

      <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
        {items.map((product) => {
          const price = bestPrice(product);
          return (
            <li key={product.id} className="flex items-center gap-4 py-4">
              <Link href={`/product/${product.id}`} className="w-16 shrink-0">
                <ProductImage product={product} size="thumb" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/product/${product.id}`} className="font-medium hover:underline">
                  {product.name}
                </Link>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {formatPrice(price.priceCents)} at {price.storeName}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-sm text-zinc-500">
        Friends and family can mark items as bought. You won&rsquo;t see which
        ones, so your gifts stay a surprise.
      </p>
    </div>
  );
}
