// Fills the database with placeholder products so the site has something to
// show before affiliate programs approve us. Run it with:
//
//   npx convex run seed:run
//
// It only seeds an empty catalog, so running it twice won't duplicate products.
// Each product gets 2–3 store prices and one productTags row per tag.
// TODO: Stage 5+ — replace with real affiliate catalog data once approved.
import { internalMutation } from "./_generated/server";

// Made-up stores and links; we never put fake prices next to real retailers.
const STORES = ["ShopNest", "Cartwell", "BayMart"] as const;

// [name, category, tags, description, typical price in dollars]
type SeedProduct = [string, string, string[], string, number];

const PRODUCTS: SeedProduct[] = [
  // Tech
  ["Wireless Earbuds", "Tech", ["techie", "music", "sporty"], "Pocket-size earbuds with a charging case and 24-hour battery.", 49],
  ["Mechanical Keyboard", "Tech", ["techie", "gaming"], "Clicky keys, RGB lighting and a detachable USB-C cable.", 79],
  ["Portable Charger 10,000mAh", "Tech", ["techie", "travel"], "Charges a phone about twice; fits in a jacket pocket.", 25],
  ["Bluetooth Speaker", "Tech", ["techie", "music", "outdoorsy"], "Water-resistant speaker with 12 hours of playtime.", 39],
  ["Gaming Mouse", "Tech", ["techie", "gaming"], "Lightweight mouse with adjustable DPI and side buttons.", 35],
  ["Smart LED Light Strip", "Tech", ["techie", "cozy", "home"], "Color-changing strip you control from your phone.", 22],
  ["Noise-Canceling Headphones", "Tech", ["techie", "music", "travel"], "Over-ear headphones that block out the bus ride.", 129],
  ["Instant Print Camera", "Tech", ["artsy", "techie"], "Snap a photo and hold the print a minute later.", 69],
  ["Phone Tripod with Remote", "Tech", ["techie", "artsy"], "Bendable legs and a Bluetooth shutter for group shots.", 19],
  ["Desk Phone Stand", "Tech", ["techie", "minimalist"], "Aluminum stand that holds a phone at eye level.", 15],

  // Home
  ["Chunky Knit Blanket", "Home", ["cozy", "home"], "Soft oversized throw for movie nights.", 45],
  ["Soy Candle Set", "Home", ["cozy", "home"], "Three small candles: vanilla, cedar and citrus.", 24],
  ["Mini Succulent Trio", "Home", ["home", "minimalist", "outdoorsy"], "Three hard-to-kill plants in ceramic pots.", 28],
  ["Ceramic Mug", "Home", ["cozy", "minimalist"], "Hand-glazed 12 oz mug in speckled cream.", 16],
  ["Desk Organizer", "Home", ["minimalist", "home"], "Wooden tray for pens, notes and a phone.", 21],
  ["Polaroid Photo Wall Kit", "Home", ["artsy", "cozy", "home"], "String lights and clips to hang photos.", 18],
  ["Aroma Diffuser", "Home", ["cozy", "home", "wellness"], "Quiet mist diffuser with a soft night light.", 32],
  ["Weighted Sleep Mask", "Home", ["wellness", "cozy"], "Gentle pressure and full blackout for better sleep.", 20],
  ["Mini Waffle Maker", "Home", ["cooking", "home"], "Makes one 4-inch waffle in about three minutes.", 12],
  ["Floor Cushion", "Home", ["cozy", "home"], "Big round cushion for reading corners.", 38],

  // Fashion
  ["Classic Canvas Sneakers", "Fashion", ["streetwear", "minimalist"], "Low-top sneakers that go with everything.", 55],
  ["Oversized Hoodie", "Fashion", ["streetwear", "cozy"], "Heavyweight cotton hoodie in washed charcoal.", 42],
  ["Everyday Tote Bag", "Fashion", ["minimalist", "artsy"], "Sturdy canvas tote with an inside pocket.", 19],
  ["Layered Necklace Set", "Fashion", ["jewelry", "artsy"], "Three dainty chains you can wear together or alone.", 26],
  ["Bucket Hat", "Fashion", ["streetwear", "outdoorsy"], "Reversible cotton hat for sunny days.", 22],
  ["Fuzzy Slippers", "Fashion", ["cozy"], "Memory-foam slippers with a non-slip sole.", 24],
  ["Minimalist Watch", "Fashion", ["minimalist", "jewelry"], "Clean dial with a leather strap.", 65],
  ["Crossbody Sling Bag", "Fashion", ["streetwear", "travel"], "Small water-resistant bag for phone and keys.", 34],
  ["Patterned Crew Socks (5 pack)", "Fashion", ["streetwear", "artsy"], "Five pairs in fun prints.", 15],
  ["Puffer Vest", "Fashion", ["outdoorsy", "streetwear"], "Lightweight vest that packs into its own pocket.", 59],

  // Sports & Outdoors
  ["Insulated Water Bottle", "Sports & Outdoors", ["sporty", "outdoorsy"], "Keeps drinks cold for 24 hours.", 29],
  ["Yoga Mat", "Sports & Outdoors", ["sporty", "wellness"], "Non-slip 6mm mat with a carrying strap.", 32],
  ["Hammock with Straps", "Sports & Outdoors", ["outdoorsy", "travel"], "Packs to the size of a grapefruit; holds 400 lb.", 39],
  ["Resistance Band Set", "Sports & Outdoors", ["sporty", "wellness"], "Five bands from light to extra heavy.", 18],
  ["Basketball", "Sports & Outdoors", ["sporty"], "Indoor/outdoor composite ball, official size.", 30],
  ["Trail Daypack", "Sports & Outdoors", ["outdoorsy", "travel"], "20-liter pack with a hydration sleeve.", 49],
  ["Pickleball Paddle Set", "Sports & Outdoors", ["sporty"], "Two paddles and four balls.", 45],
  ["Camping Lantern", "Sports & Outdoors", ["outdoorsy"], "Rechargeable LED lantern with three brightness levels.", 27],
  ["Jump Rope", "Sports & Outdoors", ["sporty", "wellness"], "Speed rope with adjustable cable.", 12],
  ["Disc Golf Starter Set", "Sports & Outdoors", ["outdoorsy", "sporty"], "Driver, mid-range and putter discs.", 35],

  // Hobbies & Books
  ["Watercolor Paint Set", "Hobbies & Books", ["artsy"], "24 colors, brushes and a pad of paper.", 27],
  ["Sketchbook", "Hobbies & Books", ["artsy", "minimalist"], "Hardcover, 120 pages of thick drawing paper.", 14],
  ["1000-Piece Puzzle", "Hobbies & Books", ["cozy", "games"], "A colorful city skyline puzzle.", 19],
  ["Strategy Board Game", "Hobbies & Books", ["games", "gaming"], "2–4 players, about an hour per game.", 44],
  ["Beginner Crochet Kit", "Hobbies & Books", ["artsy", "cozy"], "Yarn, hooks and patterns for three small projects.", 23],
  ["Graphic Novel Box Set", "Hobbies & Books", ["reading", "artsy"], "Three volumes of a fantasy adventure series.", 39],
  ["Bestselling Mystery Novel", "Hobbies & Books", ["reading", "cozy"], "A page-turner set in a small coastal town.", 17],
  ["Recipe Journal", "Hobbies & Books", ["cooking", "minimalist"], "Fill-in pages for your favorite recipes.", 16],
  ["Beginner Ukulele", "Hobbies & Books", ["music", "artsy"], "Soprano ukulele with a gig bag and tuner.", 49],
  ["Film Camera Starter Kit", "Hobbies & Books", ["artsy", "techie"], "Reusable 35mm camera with two rolls of film.", 55],
];

// Each store's price is a small, fixed tweak on the typical price, so the
// "best price" differs from product to product but re-seeding gives the same data.
const PRICE_FACTORS = [1.0, 0.93, 1.07];

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("products").first();
    if (existing) {
      if (await ctx.db.query("productTags").first()) {
        return "Products already exist; nothing seeded.";
      }
      // Products seeded before the productTags table existed: add their tags.
      const products = await ctx.db.query("products").take(PRODUCTS.length);
      for (const product of products) {
        for (const tag of product.tags) {
          await ctx.db.insert("productTags", { tag, productId: product._id });
        }
      }
      return `Added tags for ${products.length} existing products.`;
    }

    for (const [i, [name, category, tags, description, dollars]] of PRODUCTS.entries()) {
      // Alternate between 2 and 3 stores per product.
      const storeCount = i % 2 === 0 ? 3 : 2;
      const prices = Array.from({ length: storeCount }, (_, s) => {
        // Rotate which store gets which factor, then end every price in 99¢.
        const factor = PRICE_FACTORS[(i + s) % PRICE_FACTORS.length];
        return {
          storeName: STORES[s],
          priceCents: Math.round(dollars * factor) * 100 - 1,
        };
      });

      const productId = await ctx.db.insert("products", {
        name,
        description,
        category,
        tags,
        bestPriceCents: Math.min(...prices.map((p) => p.priceCents)),
      });

      for (const tag of tags) {
        await ctx.db.insert("productTags", { tag, productId });
      }

      for (const { storeName, priceCents } of prices) {
        await ctx.db.insert("storePrices", {
          productId,
          storeName,
          priceCents,
          // TODO: Stage 5 — placeholder until we have real affiliate links.
          url: `https://example.com/${storeName.toLowerCase()}/${productId}`,
        });
      }
    }

    return `Seeded ${PRODUCTS.length} products.`;
  },
});
