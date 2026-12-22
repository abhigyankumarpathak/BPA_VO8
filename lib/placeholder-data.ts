// TODO: Stage 5 — replace with Convex queries. Everything here is static demo
// data so every page can be clicked through before the real features exist.

export type Category =
  | "Tech"
  | "Home"
  | "Fashion"
  | "Sports & Outdoors"
  | "Hobbies & Books"
  | "Local";

export type StorePrice = { storeName: string; priceCents: number; url: string };

export type Product = {
  id: string;
  name: string;
  category: Category;
  emoji: string; // stands in for a product photo until we have real images
  description: string;
  prices: StorePrice[]; // sorted cheapest first
};

// Made-up stores, same as convex/seed.ts.
const STORES = ["ShopNest", "Cartwell", "BayMart"];
const FACTORS = [1.0, 0.93, 1.07];

// Builds 2–3 store prices around a typical price, cheapest first.
function prices(dollars: number, storeCount: 2 | 3): StorePrice[] {
  return STORES.slice(0, storeCount)
    .map((storeName, s) => ({
      storeName,
      priceCents: Math.round(dollars * FACTORS[s]) * 100 - 1,
      url: `https://example.com/${storeName.toLowerCase()}`,
    }))
    .sort((a, b) => a.priceCents - b.priceCents);
}

export const PRODUCTS: Product[] = [
  { id: "p1", name: "Wireless Earbuds", category: "Tech", emoji: "🎧", description: "Pocket-size earbuds with a charging case and 24-hour battery.", prices: prices(49, 3) },
  { id: "p2", name: "Mechanical Keyboard", category: "Tech", emoji: "⌨️", description: "Clicky keys, RGB lighting and a detachable USB-C cable.", prices: prices(79, 2) },
  { id: "p3", name: "Bluetooth Speaker", category: "Tech", emoji: "🔊", description: "Water-resistant speaker with 12 hours of playtime.", prices: prices(39, 3) },
  { id: "p4", name: "Instant Print Camera", category: "Tech", emoji: "📷", description: "Snap a photo and hold the print a minute later.", prices: prices(69, 2) },
  { id: "p5", name: "Chunky Knit Blanket", category: "Home", emoji: "🧶", description: "Soft oversized throw for movie nights.", prices: prices(45, 3) },
  { id: "p6", name: "Soy Candle Set", category: "Home", emoji: "🕯️", description: "Three small candles: vanilla, cedar and citrus.", prices: prices(24, 2) },
  { id: "p7", name: "Mini Succulent Trio", category: "Home", emoji: "🪴", description: "Three hard-to-kill plants in ceramic pots.", prices: prices(28, 3) },
  { id: "p8", name: "Ceramic Mug", category: "Home", emoji: "☕", description: "Hand-glazed 12 oz mug in speckled cream.", prices: prices(16, 2) },
  { id: "p9", name: "Classic Canvas Sneakers", category: "Fashion", emoji: "👟", description: "Low-top sneakers that go with everything.", prices: prices(55, 3) },
  { id: "p10", name: "Oversized Hoodie", category: "Fashion", emoji: "🧥", description: "Heavyweight cotton hoodie in washed charcoal.", prices: prices(42, 2) },
  { id: "p11", name: "Bucket Hat", category: "Fashion", emoji: "👒", description: "Reversible cotton hat for sunny days.", prices: prices(22, 3) },
  { id: "p12", name: "Minimalist Watch", category: "Fashion", emoji: "⌚", description: "Clean dial with a leather strap.", prices: prices(65, 2) },
  { id: "p13", name: "Insulated Water Bottle", category: "Sports & Outdoors", emoji: "🥤", description: "Keeps drinks cold for 24 hours.", prices: prices(29, 3) },
  { id: "p14", name: "Yoga Mat", category: "Sports & Outdoors", emoji: "🧘", description: "Non-slip 6mm mat with a carrying strap.", prices: prices(32, 2) },
  { id: "p15", name: "Hammock with Straps", category: "Sports & Outdoors", emoji: "🏕️", description: "Packs to the size of a grapefruit; holds 400 lb.", prices: prices(39, 3) },
  { id: "p16", name: "Basketball", category: "Sports & Outdoors", emoji: "🏀", description: "Indoor/outdoor composite ball, official size.", prices: prices(30, 2) },
  { id: "p17", name: "Watercolor Paint Set", category: "Hobbies & Books", emoji: "🎨", description: "24 colors, brushes and a pad of paper.", prices: prices(27, 3) },
  { id: "p18", name: "1000-Piece Puzzle", category: "Hobbies & Books", emoji: "🧩", description: "A colorful city skyline puzzle.", prices: prices(19, 2) },
  { id: "p19", name: "Strategy Board Game", category: "Hobbies & Books", emoji: "🎲", description: "2–4 players, about an hour per game.", prices: prices(44, 3) },
  { id: "p20", name: "Beginner Ukulele", category: "Hobbies & Books", emoji: "🎸", description: "Soprano ukulele with a gig bag and tuner.", prices: prices(49, 2) },

  // Sponsored placeholder (fictional brand).
  { id: "s1", name: "Trail Running Shoes", category: "Sports & Outdoors", emoji: "🏃", description: "Grippy, lightweight shoes for dirt paths and pavement.", prices: prices(89, 2) },

  // Local Picks placeholders (fictional Wilmington-area shops).
  { id: "l1", name: "Cannoli Gift Box", category: "Local", emoji: "🍰", description: "A dozen mini cannoli, filled fresh the morning you pick up.", prices: [{ storeName: "Little Italy Sweets", priceCents: 2400, url: "https://example.com/local" }] },
  { id: "l2", name: "Handmade Clay Earrings", category: "Local", emoji: "💛", description: "Lightweight polymer clay earrings, made in Wilmington.", prices: [{ storeName: "Market Street Makers", priceCents: 1800, url: "https://example.com/local" }] },
  { id: "l3", name: "Signed Local Author Novel", category: "Local", emoji: "📚", description: "A signed copy of a mystery set along the Brandywine.", prices: [{ storeName: "Riverwalk Books", priceCents: 1700, url: "https://example.com/local" }] },
  { id: "l4", name: "Pothos in a Hanging Pot", category: "Local", emoji: "🌿", description: "An easy trailing plant in a handmade macramé hanger.", prices: [{ storeName: "Brandywine Plant Shop", priceCents: 3200, url: "https://example.com/local" }] },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function bestPrice(product: Product): StorePrice {
  return product.prices[0];
}

// The regular feed: everything that isn't sponsored or a Local Pick.
export const FEED_PRODUCTS = PRODUCTS.filter((p) => p.id.startsWith("p"));

export const SPONSORED = { productId: "s1", brandName: "Stridewell" };

export const LOCAL_PICKS = [
  { productId: "l1", shopName: "Little Italy Sweets" },
  { productId: "l2", shopName: "Market Street Makers" },
  { productId: "l3", shopName: "Riverwalk Books" },
  { productId: "l4", shopName: "Brandywine Plant Shop" },
];

export const DEMO_WISHLIST = {
  token: "demo", // the shared link is /w/demo
  ownerName: "Jordan",
  title: "Jordan's Birthday Wishlist",
  eventDate: "March 14",
  productIds: ["p5", "p17", "p3", "l2", "p6"],
};

// Admin page numbers. Totals only: brands never see individual users.
export const ADMIN_LOCAL_PICKS = [
  { shopName: "Little Italy Sweets", product: "Cannoli Gift Box", status: "Active", impressions: 1240, clicks: 86 },
  { shopName: "Market Street Makers", product: "Handmade Clay Earrings", status: "Active", impressions: 980, clicks: 71 },
  { shopName: "Riverwalk Books", product: "Signed Local Author Novel", status: "Active", impressions: 655, clicks: 32 },
  { shopName: "Brandywine Plant Shop", product: "Pothos in a Hanging Pot", status: "Paused", impressions: 410, clicks: 19 },
];

export const ADMIN_SPONSORED = [
  { brandName: "Stridewell", product: "Trail Running Shoes", targetTags: ["sporty", "outdoorsy"], status: "Active", impressions: 3120, clicks: 144 },
];
