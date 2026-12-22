"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";

// Shows the user's taste vector: what Wishly's model has learned so far.
// Great for explaining the recommender in the presentation.
export function YourTaste() {
  const profile = useQuery(api.taste.myProfile);
  if (profile === undefined) return <p className="text-zinc-500">Loading…</p>;
  if (profile === null) {
    return (
      <p className="text-zinc-600 dark:text-zinc-400">
        Take the <Link href="/quiz" className="font-medium text-rose-600 hover:underline">taste quiz</Link> so
        Wishly knows where to start.
      </p>
    );
  }

  const scores = Object.entries(profile.tagScores).sort((a, b) => b[1] - a[1]);
  const likes = scores.filter(([, s]) => s > 0).slice(0, 6);
  const dislikes = scores.filter(([, s]) => s < 0).reverse().slice(0, 3);
  // Bars are scaled to the strongest weight, so they compare to each other.
  const max = Math.max(...scores.map(([, s]) => Math.abs(s)), 1);

  return (
    <>
      <p className="text-sm text-zinc-500">
        Every ♡, &ldquo;Not interested&rdquo; and swipe adjusts these.
      </p>
      <ul className="flex flex-col gap-2">
        {likes.map(([quality, score]) => (
          <TasteBar key={quality} quality={quality} score={score} max={max} />
        ))}
        {dislikes.map(([quality, score]) => (
          <TasteBar key={quality} quality={quality} score={score} max={max} />
        ))}
      </ul>
      <Link href="/quiz" className="self-start text-sm font-medium text-rose-600 hover:underline">
        Retake the quiz
      </Link>
    </>
  );
}

function TasteBar({ quality, score, max }: { quality: string; score: number; max: number }) {
  const width = `${Math.round((Math.abs(score) / max) * 100)}%`;
  return (
    <li className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm">
      <span className="capitalize">{quality}</span>
      <span className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <span
          className={`block h-full rounded-full ${score > 0 ? "bg-rose-500" : "bg-zinc-400"}`}
          style={{ width }}
        />
      </span>
      <span className="text-right tabular-nums text-zinc-500">{score > 0 ? "+" : ""}{score.toFixed(1)}</span>
    </li>
  );
}
