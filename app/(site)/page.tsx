import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";

// TODO: Stage 2 placeholder copy — the team can refine the wording.
const STEPS = [
  {
    title: "Take a 1-minute taste quiz",
    body: "Tell us your style, hobbies and budget. That's your starting point.",
  },
  {
    title: "Get a feed that learns",
    body: "Tap ♡ on what you love and “Not interested” on what you don't. Your picks get better every time.",
  },
  {
    title: "Share a wishlist",
    body: "Send one link to friends and family. They can mark gifts as bought, and you'll never know which. It stays a surprise.",
  },
];

// Four catalog products as decoration (emoji tiles, like the feed).
const HERO_PRODUCTS = [
  { name: "Wireless Earbuds", category: "Tech", emoji: "🎧" },
  { name: "Chunky Knit Blanket", category: "Home & Decor", emoji: "🧶" },
  { name: "Basketball", category: "Sports & Fitness", emoji: "🏀" },
  { name: "Watercolor Paint Set", category: "Art & Crafts", emoji: "🎨" },
];

export default function Landing() {
  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
        <div className="flex flex-col gap-5">
          <h1 className="heading text-5xl md:text-6xl">
            Find things you&rsquo;ll love. Get gifts you actually want.
          </h1>
          <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
            Wishly learns your taste and shows you products picked just for
            you, plus a wishlist your friends and family can shop from.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary">
              Get started, it&rsquo;s free
            </Link>
            <Link href="/login" className="btn-secondary">
              I have an account
            </Link>
          </div>
          <p className="text-sm text-zinc-500">For ages 13 and up. Now in Wilmington, DE.</p>
        </div>
        <div className="grid grid-cols-2 gap-4" aria-hidden>
          {HERO_PRODUCTS.map((p) => (
            <ProductImage key={p.name} product={p} />
          ))}
        </div>
      </section>

      <section className="bg-zinc-50 py-16 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="heading text-3xl">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2 rounded-2xl bg-background p-6">
                <span className="text-sm font-semibold text-rose-600">Step {i + 1}</span>
                <h3 className="heading text-xl">{step.title}</h3>
                <p className="text-zinc-600 dark:text-zinc-400">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-16 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
          <h2 className="heading text-2xl">Local Picks</h2>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Your feed includes a row of finds from Wilmington-area shops, so
            you can shop local too.
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
          <h2 className="heading text-2xl">Premium, $1.99/month</h2>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Wishly is free. Premium removes sponsored items from your feed.
          </p>
        </div>
      </section>
    </>
  );
}
