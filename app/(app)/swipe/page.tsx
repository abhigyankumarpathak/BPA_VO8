import type { Metadata } from "next";
import { SwipeDeck } from "./SwipeDeck";

export const metadata: Metadata = { title: "Refine taste" };

export default function Swipe() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <div>
        <h1 className="heading text-3xl">Refine your taste</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Twenty quick yes-or-no picks on things Wishly isn&rsquo;t sure about yet. Every swipe updates your feed.
        </p>
      </div>
      <SwipeDeck />
    </div>
  );
}
