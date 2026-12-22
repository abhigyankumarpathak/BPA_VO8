import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductDetails } from "./ProductDetails";

export const metadata: Metadata = { title: "Product" };

// /product?id=… — the id is read in the browser. A static site can only
// pre-build pages it knows about, and products live in Convex.
export default function ProductPage() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/feed" className="self-start text-sm font-medium text-zinc-500 hover:text-foreground">
        ← Back to For You
      </Link>
      {/* Reading ?id= from the address needs a Suspense boundary on a static
          site (see node_modules/next/dist/docs, useSearchParams). */}
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ProductDetails />
      </Suspense>
    </div>
  );
}
