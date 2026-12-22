// Each seed product stores its own emoji (convex/seedData.ts); it stands in
// for a product photo on a category-colored tile (components/ProductImage.tsx).
// This is only the fallback when a product has no emoji.
const BY_CATEGORY: Record<string, string> = {
  Tech: "🔌",
  Gaming: "🎮",
  "Home & Decor": "🏠",
  "Kitchen & Food": "🍳",
  Fashion: "👕",
  "Jewelry & Accessories": "💍",
  "Beauty & Self-Care": "🧴",
  "Sports & Fitness": "🏅",
  "Outdoors & Travel": "⛰️",
  "Books & Reading": "📚",
  "Art & Crafts": "🎨",
  Music: "🎵",
  "Games & Puzzles": "🧩",
  Pets: "🐾",
  Local: "📍",
};

export function productEmoji(category: string): string {
  return BY_CATEGORY[category] ?? "🎁";
}
