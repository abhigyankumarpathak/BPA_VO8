// Loads the placeholder catalog (convex/seedData.ts) into the database:
//
//   npx convex run seed:run          (dev database)
//   npx convex run seed:run --prod   (the live site's database)
//
// Safe to run again after editing seedData.ts: products are matched by name,
// so existing ones are updated in place (their ♡s and feed spots keep
// working) and new ones are added. Each product gets 2–3 store prices and one
// productTags row per quality.
import { internalMutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { isQuality } from "./lib/taste";
import { CATALOG, RENAMED } from "./seedData";

// Made-up stores; the BPA demo never shows real retailers' prices.
const STORES = ["ShopNest", "Cartwell", "BayMart", "Northfield Market", "Brightcart"] as const;
// Each store's price is a small, fixed tweak on the typical price, so the
// "best price" store differs from product to product but re-seeding gives
// the same numbers.
const PRICE_FACTORS = [1.0, 0.93, 1.07, 0.96, 1.04];

// "cozy 1, home .8" → { cozy: 1, home: 0.8 }, checking every quality name.
function parseQualities(productName: string, text: string): Record<string, number> {
  const qualities: Record<string, number> = {};
  for (const pair of text.split(",")) {
    const [quality, strength] = pair.trim().split(/\s+/);
    const value = Number(strength);
    if (!isQuality(quality) || !(value > 0 && value <= 1)) {
      throw new Error(`Bad quality "${pair.trim()}" on ${productName}`);
    }
    qualities[quality] = value;
  }
  return qualities;
}

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Rename products whose name changed since an earlier seed.
    for (const [oldName, newName] of Object.entries(RENAMED)) {
      const old = await ctx.db.query("products").withIndex("by_name", (q) => q.eq("name", oldName)).first();
      const taken = await ctx.db.query("products").withIndex("by_name", (q) => q.eq("name", newName)).first();
      if (old && !taken) await ctx.db.patch("products", old._id, { name: newName });
    }

    let added = 0;
    let updated = 0;
    let i = 0;
    const seen = new Set<string>();

    for (const [category, items] of Object.entries(CATALOG)) {
      for (const [name, emoji, dollars, qualityText, description] of items) {
        if (seen.has(name)) throw new Error(`Duplicate product name: ${name}`);
        seen.add(name);

        const qualities = parseQualities(name, qualityText);
        // Tags = the qualities, strongest first (productTags lookups use them).
        const tags = Object.keys(qualities).sort((a, b) => qualities[b] - qualities[a]);

        // Alternate between 3 and 2 stores, starting at a different store
        // each time, and end every price in 99¢.
        const storeCount = i % 2 === 0 ? 3 : 2;
        const prices = Array.from({ length: storeCount }, (_, s) => {
          const store = (i + s) % STORES.length;
          return {
            storeName: STORES[store],
            priceCents: Math.round(dollars * PRICE_FACTORS[(store + i) % PRICE_FACTORS.length]) * 100 - 1,
          };
        });
        i++;

        const fields = {
          name,
          description,
          category,
          tags,
          qualities,
          emoji,
          bestPriceCents: Math.min(...prices.map((p) => p.priceCents)),
        };

        const existing = await ctx.db.query("products").withIndex("by_name", (q) => q.eq("name", name)).first();
        let productId: Id<"products">;
        if (existing) {
          productId = existing._id;
          await ctx.db.patch("products", productId, fields);
          // Clear the old tags and prices; they're re-added below.
          const oldTags = await ctx.db
            .query("productTags")
            .withIndex("by_productId", (q) => q.eq("productId", productId))
            .take(50);
          for (const row of oldTags) await ctx.db.delete("productTags", row._id);
          const oldPrices = await ctx.db
            .query("storePrices")
            .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", productId))
            .take(50);
          for (const row of oldPrices) await ctx.db.delete("storePrices", row._id);
          updated++;
        } else {
          productId = await ctx.db.insert("products", fields);
          added++;
        }

        for (const tag of tags) {
          await ctx.db.insert("productTags", { tag, productId });
        }
        for (const { storeName, priceCents } of prices) {
          await ctx.db.insert("storePrices", {
            productId,
            storeName,
            priceCents,
            // Placeholder "Buy" link; the demo never sends anyone to a real store.
            url: `https://example.com/${storeName.toLowerCase().replace(/\s+/g, "-")}/${productId}`,
          });
        }
      }
    }

    return `Catalog has ${seen.size} products: ${added} added, ${updated} updated.`;
  },
});
