"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";

const PERKS = ["No sponsored items in your feed", "Everything else stays the same", "Cancel any time"];

// The Premium plan card with a demo checkout. No card details are asked for
// and no money moves: "Confirm" just turns Premium on (convex/premium.ts).
export function PremiumPanel() {
  const plan = useQuery(api.premium.status);
  const subscribe = useMutation(api.premium.subscribe);
  const cancel = useMutation(api.premium.cancel);
  const checkout = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      checkout.current?.close();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (plan === undefined) {
    return <p className="py-8 text-center text-zinc-500" role="status">Loading…</p>;
  }

  return (
    <div className="flex flex-col gap-5 rounded-3xl border border-zinc-200 p-6 text-left dark:border-zinc-800">
      <p className="heading text-3xl">
        $1.99<span className="text-base font-normal text-zinc-500">/month</span>
      </p>
      <ul className="flex flex-col gap-2">
        {PERKS.map((perk) => (
          <li key={perk}>✓ {perk}</li>
        ))}
      </ul>

      {plan.premium ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-2xl bg-rose-50 p-4 font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            You&rsquo;re Premium ✓ Your feed has no sponsored items.
            {plan.renewsAt && (
              <span className="block text-sm font-normal text-zinc-600 dark:text-zinc-400">
                Renews {new Date(plan.renewsAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
              </span>
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/feed" className="btn-primary">See my feed</Link>
            <button type="button" disabled={busy} onClick={() => run(() => cancel())} className="btn-secondary">
              Cancel Premium
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => checkout.current?.showModal()} className="btn-primary">
          Go Premium
        </button>
      )}
      {error && plan.premium && <p role="alert" className="text-sm text-rose-600">{error}</p>}

      {/* Demo checkout. A native <dialog> traps focus and closes on Escape. */}
      <dialog
        ref={checkout}
        aria-labelledby="checkout-title"
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-background p-6 text-foreground shadow-2xl backdrop:bg-black/40 open:flex open:flex-col open:gap-4 transition-[opacity,scale] duration-200 starting:open:scale-95 starting:open:opacity-0 motion-reduce:transition-none"
      >
        <h2 id="checkout-title" className="heading text-2xl">Confirm Wishly Premium</h2>
        <div className="flex items-baseline justify-between border-y border-zinc-200 py-3 dark:border-zinc-800">
          <span>Premium, monthly</span>
          <span className="font-semibold">$1.99</span>
        </div>
        <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          Demo checkout: Wishly is a BPA project, so no payment is taken and no
          card details are needed.
        </p>
        {error && !plan.premium && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => checkout.current?.close()} className="btn-secondary">
            Not now
          </button>
          <button type="button" disabled={busy} onClick={() => run(() => subscribe())} className="btn-primary">
            {busy ? "Starting…" : "Confirm $1.99/month"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
