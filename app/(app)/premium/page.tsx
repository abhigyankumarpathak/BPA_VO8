import type { Metadata } from "next";
import { PremiumPanel } from "./PremiumPanel";

export const metadata: Metadata = { title: "Premium" };

// Premium removes sponsored items. The checkout is a demo (no payment).
export default function Premium() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6 text-center">
      <h1 className="heading text-4xl">Wishly Premium</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Wishly is free. Premium is for people who&rsquo;d rather never see a
        sponsored item.
      </p>
      <PremiumPanel />
    </div>
  );
}
