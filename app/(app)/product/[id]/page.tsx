import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ProductImage";
import { ToggleButton } from "@/components/ToggleButton";
import { formatPrice } from "@/lib/format";
import { bestPrice, getProduct, PRODUCTS } from "@/lib/placeholder-data";

// TODO: Stage 5 — load the product and its storePrices from Convex.

// The static site only has pages built ahead of time, so list every
// placeholder product here; any other id shows the 404 page.
export const dynamicParams = false;
export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getProduct(id)?.name ?? "Product" };
}

export default async function ProductPage({ params }: PageProps<"/product/[id]">) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();
  const best = bestPrice(product);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/feed" className="self-start text-sm font-medium text-zinc-500 hover:text-foreground">
        ← Back to For You
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <ProductImage product={product} size="large" />
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-sm text-zinc-500">{product.category}</p>
            <h1 className="heading text-4xl">{product.name}</h1>
            <p className="mt-3 text-zinc-600 dark:text-zinc-400">{product.description}</p>
          </div>

          <div>
            <p className="text-sm text-zinc-500">Best price</p>
            <p className="heading text-3xl">
              {formatPrice(best.priceCents)}{" "}
              <span className="text-base font-normal text-zinc-500">at {best.storeName}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {/* Buy opens the store's site. TODO: Stage 5 — real affiliate link. */}
            <a href={best.url} target="_blank" rel="sponsored noopener noreferrer" className="btn-primary">
              Buy at {best.storeName} ↗
            </a>
            <ToggleButton off="♡ Save" on="♥ Saved" />
          </div>

          <section>
            <h2 className="heading text-lg">Prices at {product.prices.length} {product.prices.length === 1 ? "store" : "stores"}</h2>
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

          {/* TODO: Stage 9 — save a priceAlerts row. */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
            <p className="flex-1 text-sm">Get an email if the price drops.</p>
            <ToggleButton off="Alert me" on="Alert on ✓" />
          </div>
        </div>
      </div>
    </div>
  );
}
