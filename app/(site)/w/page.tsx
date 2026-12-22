import type { Metadata } from "next";
import { Suspense } from "react";
import { SharedWishlist } from "./SharedWishlist";

export const metadata: Metadata = { title: "Shared wishlist" };

// The page a share link opens (/w/?t=…). No account needed. The code in the
// link is read in the browser, so it works on our static site.
export default function SharedWishlistPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <Suspense fallback={<p className="text-center text-zinc-500">Loading…</p>}>
        <SharedWishlist />
      </Suspense>
    </div>
  );
}
