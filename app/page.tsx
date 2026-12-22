// TODO: Stage 2 — replace with the real landing page.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      {/* Large text gets tight line spacing and slightly tighter letters (SKILL.md §15). */}
      <h1 className="text-5xl font-semibold leading-[1.05] tracking-[-0.02em]">
        Wishly
      </h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Finds things you&rsquo;ll love, and keeps a wishlist your friends and
        family can shop from. Coming soon to Wilmington.
      </p>
    </main>
  );
}
