// The product page: details plus prices at every store.
import { v } from "convex/values";
import { query } from "./_generated/server";

// Product details and store prices, cheapest first. Null if the id isn't a
// real product (e.g. a mistyped link). The catalog isn't private, so this
// doesn't require signing in.
export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    // The id comes from the page's address, so check it's a products id
    // instead of trusting it.
    const id = ctx.db.normalizeId("products", args.id);
    if (id === null) return null;
    const product = await ctx.db.get("products", id);
    if (product === null) return null;

    const prices = await ctx.db
      .query("storePrices")
      .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", id))
      .take(20);
    return {
      productId: id,
      name: product.name,
      description: product.description,
      category: product.category,
      emoji: product.emoji ?? null,
      tags: product.tags,
      prices: prices.map((p) => ({ storeName: p.storeName, priceCents: p.priceCents, url: p.url })),
    };
  },
});
