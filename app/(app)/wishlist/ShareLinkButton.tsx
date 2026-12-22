"use client";

import Link from "next/link";
import { useState } from "react";

// Wishlists are private until shared. Sharing shows a link anyone can open
// without an account.
// TODO: Stage 7 — create a real shareLinks row with a random token, and let
// the owner turn the link off again.
export function ShareLinkButton({ path }: { path: string }) {
  const [shared, setShared] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!shared) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button type="button" onClick={() => setShared(true)} className="btn-primary">
          Share wishlist
        </button>
        <span className="text-sm text-zinc-500">🔒 Private: only you can see it</span>
      </div>
    );
  }

  const url = `${window.location.origin}${path}`;
  return (
    <div className="flex w-full flex-col gap-2 rounded-2xl bg-zinc-100 p-4 sm:w-auto dark:bg-zinc-900">
      <p className="text-sm font-medium">Anyone with this link can view it:</p>
      <div className="flex gap-2">
        <input readOnly value={url} className="input min-w-0 flex-1 text-sm" aria-label="Share link" />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
          className="btn-secondary py-2"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <Link href={path} className="text-sm font-medium text-rose-600 hover:underline">
        Preview what they&rsquo;ll see →
      </Link>
    </div>
  );
}
