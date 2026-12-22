"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { productHref } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatPrice } from "@/lib/format";

// The owner's view of their wishlist. It never shows which items gift
// givers marked as bought (convex/wishlists.ts never sends that here).
export function WishlistView() {
  const sync = useMutation(api.wishlists.sync);
  const undoSignal = useMutation(api.taste.undoSignal);
  const wishlist = useQuery(api.wishlists.mine);
  const [editing, setEditing] = useState(false);

  // Make sure the wishlist exists and has every ♡ (once per visit).
  const synced = useRef(false);
  useEffect(() => {
    if (synced.current) return;
    synced.current = true;
    sync().catch((e) => console.error(e));
  }, [sync]);

  if (wishlist === undefined || wishlist === null) {
    return <p className="py-16 text-center text-zinc-500" role="status">Loading your wishlist…</p>;
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="heading text-3xl">{wishlist.title}</h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            {wishlist.items.length} {wishlist.items.length === 1 ? "item" : "items"}
            {wishlist.occasion && wishlist.eventDate && (
              <> · {wishlist.occasion}: {formatDate(wishlist.eventDate)}</>
            )}{" "}
            ·{" "}
            <button type="button" onClick={() => setEditing(!editing)} className="font-medium text-rose-600 hover:underline">
              {editing ? "Close" : "Edit details"}
            </button>
          </p>
        </div>
        <ShareControls token={wishlist.shareToken} />
      </div>

      {editing && (
        <DetailsForm
          title={wishlist.title}
          occasion={wishlist.occasion ?? ""}
          eventDate={wishlist.eventDate ?? ""}
          onDone={() => setEditing(false)}
        />
      )}

      {wishlist.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-zinc-100 p-8 text-center dark:bg-zinc-900">
          <p className="heading text-xl">Nothing here yet</p>
          <p className="text-zinc-600 dark:text-zinc-400">Tap ♡ on anything you like and it lands here.</p>
          <Link href="/feed" className="btn-primary">Browse my feed</Link>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
          {wishlist.items.map((item) => (
            <li key={item.itemId} className="flex items-center gap-4 py-4">
              <Link href={productHref(item.productId)} className="w-16 shrink-0">
                <ProductImage product={item} size="thumb" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={productHref(item.productId)} className="font-medium hover:underline">
                  {item.name}
                </Link>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {formatPrice(item.bestPriceCents)}
                  {item.bestStore && <> at {item.bestStore}</>}
                </p>
              </div>
              {/* Removing un-♡s it, which also takes back what the ♡ taught the model. */}
              <button
                type="button"
                onClick={() => undoSignal({ productId: item.productId })}
                className="btn-secondary pressable py-2 text-sm"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-zinc-500">
        Friends and family can mark items as bought. You won&rsquo;t see which
        ones, so your gifts stay a surprise.
      </p>
    </>
  );
}

// Private by default. Sharing creates a secret link anyone can open without
// an account; "Stop sharing" turns that link off for good.
function ShareControls({ token }: { token: string | null }) {
  const share = useMutation(api.wishlists.share);
  const stopSharing = useMutation(api.wishlists.stopSharing);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  if (token === null) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            share().finally(() => setBusy(false));
          }}
          className="btn-primary pressable"
        >
          Share wishlist
        </button>
        <span className="text-sm text-zinc-500">🔒 Private: only you can see it</span>
      </div>
    );
  }

  const path = `/w/?t=${token}`;
  const url = `${window.location.origin}${path}`;
  return (
    <div className="flex w-full flex-col gap-2 rounded-2xl bg-zinc-100 p-4 sm:w-auto dark:bg-zinc-900">
      <p className="text-sm font-medium">Anyone with this link can view it:</p>
      <div className="flex gap-2">
        <input readOnly value={url} onFocus={(e) => e.target.select()} className="input min-w-0 flex-1 text-sm" aria-label="Share link" />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
          className="btn-secondary pressable py-2"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <div className="flex justify-between gap-4 text-sm">
        <Link href={path} className="font-medium text-rose-600 hover:underline">
          Preview what they&rsquo;ll see →
        </Link>
        <button type="button" onClick={() => stopSharing()} className="text-zinc-500 hover:underline">
          Stop sharing
        </button>
      </div>
    </div>
  );
}

const OCCASIONS = ["Birthday", "Christmas", "Hanukkah", "Graduation", "Other"];

function DetailsForm({
  title,
  occasion,
  eventDate,
  onDone,
}: {
  title: string;
  occasion: string;
  eventDate: string;
  onDone: () => void;
}) {
  const updateDetails = useMutation(api.wishlists.updateDetails);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
      action={async (form) => {
        setError(null);
        try {
          await updateDetails({
            title: String(form.get("title") ?? ""),
            occasion: String(form.get("occasion") ?? ""),
            eventDate: String(form.get("eventDate") ?? ""),
          });
          onDone();
        } catch (e) {
          setError(errorMessage(e));
        }
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="label">Wishlist name</span>
        <input name="title" defaultValue={title} maxLength={60} required className="input" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="label">Occasion</span>
          <select name="occasion" defaultValue={occasion} className="input">
            <option value="">None</option>
            {OCCASIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Date</span>
          <input name="eventDate" type="date" defaultValue={eventDate} className="input" />
        </label>
      </div>
      <p className="text-sm text-zinc-500">People you share with see the occasion and can get a reminder before it.</p>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button type="submit" className="btn-primary pressable self-start">Save</button>
    </form>
  );
}
