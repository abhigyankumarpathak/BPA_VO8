import type { Metadata } from "next";
import { WishlistView } from "./WishlistView";

export const metadata: Metadata = { title: "Wishlist" };

export default function Wishlist() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <WishlistView />
    </div>
  );
}
