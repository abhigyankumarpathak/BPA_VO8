import type { Metadata } from "next";
import Link from "next/link";
import { FeedGrid } from "./FeedGrid";

export const metadata: Metadata = { title: "For You" };

export default function Feed() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="heading text-3xl">Picks for you</h1>
        <Link href="/swipe" className="text-sm font-medium text-rose-600 hover:underline">
          Feed feel off? Refine your taste →
        </Link>
      </div>
      <FeedGrid />
    </div>
  );
}
