import { productEmoji } from "@/lib/product-emoji";

// Placeholder products have no photos: a soft category-colored tile with the
// product's emoji stands in for one.
// (Full class names are written out so Tailwind can find them.)
const TILE_COLORS: Record<string, string> = {
  Tech: "from-sky-100 to-indigo-200 dark:from-sky-950 dark:to-indigo-900",
  Gaming: "from-purple-100 to-violet-200 dark:from-purple-950 dark:to-violet-900",
  "Home & Decor": "from-amber-100 to-orange-200 dark:from-amber-950 dark:to-orange-900",
  "Kitchen & Food": "from-yellow-100 to-amber-200 dark:from-yellow-950 dark:to-amber-900",
  Fashion: "from-pink-100 to-rose-200 dark:from-pink-950 dark:to-rose-900",
  "Jewelry & Accessories": "from-fuchsia-100 to-pink-200 dark:from-fuchsia-950 dark:to-pink-900",
  "Beauty & Self-Care": "from-teal-100 to-cyan-200 dark:from-teal-950 dark:to-cyan-900",
  "Sports & Fitness": "from-orange-100 to-red-200 dark:from-orange-950 dark:to-red-900",
  "Outdoors & Travel": "from-green-100 to-emerald-200 dark:from-green-950 dark:to-emerald-900",
  "Books & Reading": "from-stone-100 to-stone-300 dark:from-stone-900 dark:to-stone-800",
  "Art & Crafts": "from-violet-100 to-fuchsia-200 dark:from-violet-950 dark:to-fuchsia-900",
  Music: "from-indigo-100 to-blue-200 dark:from-indigo-950 dark:to-blue-900",
  "Games & Puzzles": "from-lime-100 to-green-200 dark:from-lime-950 dark:to-green-900",
  Pets: "from-cyan-100 to-sky-200 dark:from-cyan-950 dark:to-sky-900",
  Local: "from-lime-100 to-yellow-200 dark:from-lime-950 dark:to-yellow-900",
  // Older placeholder categories, still used by lib/placeholder-data.ts.
  Home: "from-amber-100 to-orange-200 dark:from-amber-950 dark:to-orange-900",
  "Sports & Outdoors": "from-emerald-100 to-teal-200 dark:from-emerald-950 dark:to-teal-900",
  "Hobbies & Books": "from-violet-100 to-fuchsia-200 dark:from-violet-950 dark:to-fuchsia-900",
};
const DEFAULT_COLORS = "from-zinc-100 to-zinc-200 dark:from-zinc-900 dark:to-zinc-800";

export function ProductImage({
  product,
  size = "card",
}: {
  product: { name: string; category: string; emoji?: string | null };
  size?: "thumb" | "card" | "large";
}) {
  const emojiSize = { thumb: "text-2xl", card: "text-6xl", large: "text-8xl" }[size];
  return (
    <div
      role="img"
      aria-label={product.name}
      className={`flex aspect-square items-center justify-center rounded-2xl bg-linear-to-br ${TILE_COLORS[product.category] ?? DEFAULT_COLORS} ${emojiSize}`}
    >
      <span aria-hidden>{product.emoji ?? productEmoji(product.category)}</span>
    </div>
  );
}
