import type { Metadata } from "next";
import { ToggleButton } from "@/components/ToggleButton";

export const metadata: Metadata = { title: "Premium" };

// TODO: Stage 8 — demo checkout that creates a subscriptions row.
// Real payments come after BPA.
export default function Premium() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6 text-center">
      <h1 className="heading text-4xl">Wishly Premium</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Wishly is free. Premium is for people who&rsquo;d rather never see a
        sponsored item.
      </p>
      <div className="flex flex-col gap-5 rounded-3xl border border-zinc-200 p-6 text-left dark:border-zinc-800">
        <p className="heading text-3xl">
          $1.99<span className="text-base font-normal text-zinc-500">/month</span>
        </p>
        <ul className="flex flex-col gap-2">
          <li>✓ No sponsored items in your feed</li>
          <li>✓ Everything else stays the same</li>
          <li>✓ Cancel any time</li>
        </ul>
        <ToggleButton off="Go Premium" on="You're Premium ✓" />
      </div>
    </div>
  );
}
