"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { occasionPhrase } from "@/convex/lib/occasion";
import { downloadCalendarFile } from "@/lib/calendar";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatPrice } from "@/lib/format";

// This browser remembers the marks it made, so only the person who marked
// an item sees "Undo", and their name is filled in next time. Nothing here
// identifies them to Wishly.
const MY_MARKS = "wishly-my-bought-marks";
const MY_NAME = "wishly-gift-giver-name";

function readMyMarks(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(MY_MARKS) ?? "[]");
  } catch {
    return [];
  }
}

export function SharedWishlist() {
  const token = useSearchParams().get("t") ?? "";
  const wishlist = useQuery(api.wishlists.shared, { token });
  const [myMarks, setMyMarks] = useState<string[]>(readMyMarks);

  useEffect(() => {
    if (wishlist) document.title = `${wishlist.title} · Wishly`;
  }, [wishlist]);

  const rememberMark = (markId: string, add: boolean) => {
    const next = add ? [...myMarks, markId] : myMarks.filter((id) => id !== markId);
    setMyMarks(next);
    localStorage.setItem(MY_MARKS, JSON.stringify(next));
  };

  if (wishlist === undefined) return <p className="text-center text-zinc-500" role="status">Loading…</p>;
  if (wishlist === null) {
    return (
      <div className="flex flex-col gap-3 py-10">
        <h1 className="heading text-3xl">This link isn&rsquo;t working</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          The owner may have stopped sharing this wishlist, or the link is incomplete. Ask them for a new link.
        </p>
      </div>
    );
  }

  const left = wishlist.items.filter((item) => !item.bought).length;
  return (
    <>
      <div>
        <h1 className="heading text-3xl">{wishlist.title}</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          {wishlist.occasion && wishlist.eventDate && (
            <>
              {wishlist.ownerFirstName}&rsquo;s {occasionPhrase(wishlist.occasion)} is {formatDate(wishlist.eventDate)}.{" "}
            </>
          )}
          {wishlist.isOwner
            ? "This is how your wishlist looks to the people you share it with."
            : `If you buy something, mark it so nobody doubles up. ${wishlist.ownerFirstName} won’t see what’s been bought.`}
        </p>
      </div>

      {!wishlist.isOwner && wishlist.eventDate && (
        <ReminderBar
          token={token}
          title={`${wishlist.ownerFirstName}’s ${occasionPhrase(wishlist.occasion)}`}
          eventDate={wishlist.eventDate}
        />
      )}

      {wishlist.isOwner ? (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          You&rsquo;re the owner, so which items were bought stays hidden from you. No peeking!
        </p>
      ) : (
        wishlist.items.length > 0 && (
          <p className="text-sm text-zinc-500">
            {left} of {wishlist.items.length} still available
          </p>
        )
      )}

      {wishlist.items.length === 0 ? (
        <p className="rounded-3xl bg-zinc-100 p-8 text-center text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          Nothing on this wishlist yet.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
          {wishlist.items.map((item) => (
            <li key={item.itemId} className="flex flex-wrap items-center gap-4 py-4">
              <div className={`w-16 shrink-0 ${item.bought ? "opacity-50" : ""}`}>
                <ProductImage product={item} size="thumb" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`font-medium ${item.bought ? "text-zinc-500 line-through" : ""}`}>{item.name}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {formatPrice(item.bestPriceCents)}
                  {item.bestStore && <> at {item.bestStore}</>}
                  {item.buyUrl && !item.bought && (
                    <>
                      {" · "}
                      {/* Placeholder store link in the demo (see convex/seed.ts). */}
                      <a href={item.buyUrl} target="_blank" rel="sponsored noopener noreferrer" className="font-medium text-rose-600 hover:underline">
                        Buy ↗
                      </a>
                    </>
                  )}
                </p>
              </div>
              {!wishlist.isOwner && (
                <BoughtControl
                  token={token}
                  itemId={item.itemId}
                  bought={item.bought}
                  mine={item.bought !== null && myMarks.includes(item.bought.markId)}
                  onMarked={(markId) => rememberMark(markId, true)}
                  onUnmarked={(markId) => rememberMark(markId, false)}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-2xl bg-zinc-100 p-5 dark:bg-zinc-900">
        <p className="font-medium">Want your own wishlist?</p>
        <Link href="/signup" className="btn-primary pressable mt-3">
          Make one on Wishly
        </Link>
      </div>
    </>
  );
}

function BoughtControl({
  token,
  itemId,
  bought,
  mine,
  onMarked,
  onUnmarked,
}: {
  token: string;
  itemId: Id<"wishlistItems">;
  bought: { markId: Id<"boughtMarks">; buyerName: string } | null;
  mine: boolean;
  onMarked: (markId: string) => void;
  onUnmarked: (markId: string) => void;
}) {
  const markBought = useMutation(api.wishlists.markBought);
  const unmarkBought = useMutation(api.wishlists.unmarkBought);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (bought) {
    return mine ? (
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium text-emerald-700 dark:text-emerald-400">You&rsquo;re getting this ✓</span>
        <button
          type="button"
          onClick={() => unmarkBought({ token, markId: bought.markId }).then(() => onUnmarked(bought.markId))}
          className="text-rose-600 hover:underline"
        >
          Undo
        </button>
      </div>
    ) : (
      <span className="text-sm text-zinc-500">Bought by {bought.buyerName}</span>
    );
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="btn-secondary pressable py-2 text-sm">
        Mark as bought
      </button>
    );
  }

  return (
    <form
      className="flex w-full flex-col gap-2 sm:w-auto"
      action={async (form) => {
        setError(null);
        const name = String(form.get("name") ?? "");
        try {
          const markId = await markBought({ token, itemId, buyerName: name });
          localStorage.setItem(MY_NAME, name.trim());
          onMarked(markId);
        } catch (e) {
          setError(errorMessage(e));
        }
      }}
    >
      <div className="flex gap-2">
        <input
          name="name"
          required
          maxLength={40}
          autoFocus
          placeholder="Your name"
          defaultValue={typeof window === "undefined" ? "" : (localStorage.getItem(MY_NAME) ?? "")}
          aria-label="Your name, so others know it's taken"
          className="input min-w-0 flex-1 py-2 text-sm"
        />
        <button type="submit" className="btn-primary pressable py-2 text-sm">Confirm</button>
        <button type="button" onClick={() => setAsking(false)} className="btn-secondary py-2 text-sm">Cancel</button>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </form>
  );
}

// Reminders for gift givers: signed-in Wishly users get an in-app reminder a
// week before (convex/reminders.ts); anyone can add the date to their own
// calendar.
function ReminderBar({ token, title, eventDate }: { token: string; title: string; eventDate: string }) {
  const status = useQuery(api.reminders.forSharedList, { token });
  const follow = useMutation(api.reminders.follow);
  const unfollow = useMutation(api.reminders.unfollow);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const addToCalendar = () => downloadCalendarFile({ title, date: eventDate, url: window.location.href });

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm">
          {status?.sent
            ? "Reminder sent ✓ Check your Alerts."
            : status?.remindAt
              ? `We’ll remind you on ${new Date(status.remindAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })}.`
              : "Don’t miss it: get a reminder a week before."}
        </p>
        {status?.allowed && !status.sent && (
          status.remindAt ? (
            <button type="button" disabled={busy} onClick={() => run(() => unfollow({ token }))} className="btn-secondary py-2 text-sm">
              Cancel reminder
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => run(() => follow({ token }))} className="btn-primary py-2 text-sm">
              Remind me in Wishly
            </button>
          )
        )}
        <button type="button" onClick={addToCalendar} className="btn-secondary py-2 text-sm">
          Add to calendar
        </button>
      </div>
      {status === null && (
        <p className="text-xs text-zinc-500">
          <Link href="/login" className="font-medium text-rose-600 hover:underline">Log in</Link> to get the reminder in Wishly instead.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}
