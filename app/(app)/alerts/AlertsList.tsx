"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect } from "react";
import { api } from "@/convex/_generated/api";

// "5 min ago", "3 hr ago", "2 days ago", or the date.
function timeAgo(ms: number) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function AlertsList() {
  const alerts = useQuery(api.alerts.list);
  const markAllRead = useMutation(api.alerts.markAllRead);
  const hasUnread = alerts?.some((a) => !a.read) ?? false;

  // Seeing the page counts as reading them; the nav badge clears. New ones
  // that arrive while the page is open stay highlighted until the next visit.
  useEffect(() => {
    if (hasUnread) void markAllRead();
  }, [hasUnread, markAllRead]);

  if (alerts === undefined) {
    return <p className="py-16 text-center text-zinc-500" role="status">Loading…</p>;
  }
  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-zinc-300 px-6 py-14 text-center dark:border-zinc-700">
        <p className="heading text-xl">No alerts yet</p>
        <p className="max-w-sm text-zinc-600 dark:text-zinc-400">
          Tap <span className="font-medium">Alert me</span> on a product to hear
          about price drops, or <span className="font-medium">Remind me</span> on
          a friend&rsquo;s wishlist to get a nudge before their big day.
        </p>
        <Link href="/feed" className="btn-secondary mt-2">Browse your feed</Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {alerts.map((a) => {
        const body = (
          <div className="flex gap-4">
            <span aria-hidden className="text-2xl">{a.kind === "priceDrop" ? "📉" : "🎁"}</span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{a.title}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{a.body}</p>
              <p className="mt-1 text-xs text-zinc-500">{timeAgo(a.createdAt)}</p>
            </div>
            {!a.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-rose-600" aria-label="New" />}
          </div>
        );
        const box = `block rounded-2xl border p-4 ${a.read ? "border-zinc-200 dark:border-zinc-800" : "border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30"}`;
        return (
          <li key={a.id}>
            {a.href ? (
              <Link href={a.href} className={`${box} pressable hover:border-zinc-400`}>{body}</Link>
            ) : (
              <div className={box}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
