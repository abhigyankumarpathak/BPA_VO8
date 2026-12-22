import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ProductImage";
import { ToggleButton } from "@/components/ToggleButton";
import { formatPrice } from "@/lib/format";
import { bestPrice, DEMO_WISHLIST, getProduct } from "@/lib/placeholder-data";

export const metadata: Metadata = { title: "Shared wishlist" };

// The page a shared link opens. No account needed.
// TODO: Stage 7 — look the token up in shareLinks; "Mark as bought" writes
// to boughtMarks, which the wishlist owner never sees.

// The static site only has pages built ahead of time, so the demo link is
// built here; any other token shows the 404 page.
// TODO: Stage 7 — real share tokens are created at runtime, so this page
// will need to read the token in the browser instead.
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ token: DEMO_WISHLIST.token }];
}

export default async function SharedWishlist({ params }: PageProps<"/w/[token]">) {
  const { token } = await params;
  if (token !== DEMO_WISHLIST.token) notFound();
  const items = DEMO_WISHLIST.productIds.map((id) => getProduct(id)!);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="heading text-3xl">{DEMO_WISHLIST.title}</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Birthday: {DEMO_WISHLIST.eventDate}. No account needed.
          If you buy something, mark it so nobody doubles up.{" "}
          {DEMO_WISHLIST.ownerName} won&rsquo;t see what&rsquo;s been bought.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
        {items.map((product) => {
          const price = bestPrice(product);
          return (
            <li key={product.id} className="flex items-center gap-4 py-4">
              <div className="w-16 shrink-0">
                <ProductImage product={product} size="thumb" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{product.name}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {formatPrice(price.priceCents)} at {price.storeName}
                </p>
              </div>
              <ToggleButton off="Mark as bought" on="Bought ✓" />
            </li>
          );
        })}
      </ul>
      <div className="rounded-2xl bg-zinc-100 p-5 dark:bg-zinc-900">
        <p className="font-medium">Want your own wishlist?</p>
        <Link href="/signup" className="btn-primary mt-3">
          Make one on Wishly
        </Link>
      </div>
    </div>
  );
}
