// TODO: later — real product photos (products.imageUrl) once affiliate
// catalogs are approved. Until then each seed product gets an emoji, shown on
// a category-colored tile (components/ProductImage.tsx).
const BY_NAME: Record<string, string> = {
  "Wireless Earbuds": "🎧", "Mechanical Keyboard": "⌨️", "Portable Charger 10,000mAh": "🔋",
  "Bluetooth Speaker": "🔊", "Gaming Mouse": "🖱️", "Smart LED Light Strip": "💡",
  "Noise-Canceling Headphones": "🎧", "Instant Print Camera": "📷", "Phone Tripod with Remote": "📱",
  "Desk Phone Stand": "📱", "Chunky Knit Blanket": "🧶", "Soy Candle Set": "🕯️",
  "Mini Succulent Trio": "🪴", "Ceramic Mug": "☕", "Desk Organizer": "🗂️",
  "Polaroid Photo Wall Kit": "🖼️", "Aroma Diffuser": "🌸", "Weighted Sleep Mask": "😴",
  "Mini Waffle Maker": "🧇", "Floor Cushion": "🛋️", "Classic Canvas Sneakers": "👟",
  "Oversized Hoodie": "🧥", "Everyday Tote Bag": "👜", "Layered Necklace Set": "📿",
  "Bucket Hat": "👒", "Fuzzy Slippers": "🥿", "Minimalist Watch": "⌚",
  "Crossbody Sling Bag": "👝", "Patterned Crew Socks (5 pack)": "🧦", "Puffer Vest": "🦺",
  "Insulated Water Bottle": "🥤", "Yoga Mat": "🧘", "Hammock with Straps": "🏕️",
  "Resistance Band Set": "💪", "Basketball": "🏀", "Trail Daypack": "🎒",
  "Pickleball Paddle Set": "🏓", "Camping Lantern": "🏮", "Jump Rope": "🪢",
  "Disc Golf Starter Set": "🥏", "Watercolor Paint Set": "🎨", "Sketchbook": "✏️",
  "1000-Piece Puzzle": "🧩", "Strategy Board Game": "🎲", "Beginner Crochet Kit": "🧵",
  "Graphic Novel Box Set": "📚", "Bestselling Mystery Novel": "📖", "Recipe Journal": "📒",
  "Beginner Ukulele": "🎸", "Film Camera Starter Kit": "🎞️",
};

const BY_CATEGORY: Record<string, string> = {
  Tech: "🔌", Home: "🏠", Fashion: "👕", "Sports & Outdoors": "⛰️", "Hobbies & Books": "🎨", Local: "📍",
};

export function productEmoji(name: string, category: string): string {
  return BY_NAME[name] ?? BY_CATEGORY[category] ?? "🎁";
}
