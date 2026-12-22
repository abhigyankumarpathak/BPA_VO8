import type { Category, Product } from "@/lib/placeholder-data";

// TODO: Stage 5 — show the real product photo. Until then, a soft
// category-colored tile with an emoji stands in for it.
// (Full class names are written out so Tailwind can find them.)
const TILE_COLORS: Record<Category, string> = {
  Tech: "from-sky-100 to-indigo-200 dark:from-sky-950 dark:to-indigo-900",
  Home: "from-amber-100 to-orange-200 dark:from-amber-950 dark:to-orange-900",
  Fashion: "from-pink-100 to-rose-200 dark:from-pink-950 dark:to-rose-900",
  "Sports & Outdoors": "from-emerald-100 to-teal-200 dark:from-emerald-950 dark:to-teal-900",
  "Hobbies & Books": "from-violet-100 to-fuchsia-200 dark:from-violet-950 dark:to-fuchsia-900",
  Local: "from-lime-100 to-yellow-200 dark:from-lime-950 dark:to-yellow-900",
};

export function ProductImage({
  product,
  size = "card",
}: {
  product: Product;
  size?: "thumb" | "card" | "large";
}) {
  const emojiSize = { thumb: "text-2xl", card: "text-6xl", large: "text-8xl" }[size];
  return (
    <div
      role="img"
      aria-label={product.name}
      className={`flex aspect-square items-center justify-center rounded-2xl bg-linear-to-br ${TILE_COLORS[product.category]} ${emojiSize}`}
    >
      <span aria-hidden>{product.emoji}</span>
    </div>
  );
}
