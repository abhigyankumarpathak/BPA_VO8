// The home feed: ranked by the taste model, read 20 cards at a time, with
// taste-matched "Sponsored" cards mixed in for non-Premium users.
import { paginationOptsValidator } from "convex/server";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { matchSponsored } from "./listings";
import { isPremium } from "./premium";
import { rankScored, scoreCatalog } from "./taste";
import { requireActiveUser } from "./users";

// How many products one feed holds. The seed catalog is ~50; with a real
// catalog this keeps each refresh small (the top 200 is plenty to scroll).
const FEED_SIZE = 200;
// Sponsored cards: at most 1 in every 10, in the 5th spot of each group of 10
// (positions 4, 14, 24, …), so one is visible near the top but never two
// close together.
const GROUP = 10;
const SPONSORED_SLOT = 4;

// Re-rank the signed-in user's feed with their latest taste. The feed page
// calls this each time it opens, so new ♡ / "Not interested" taps show up
// on the next visit (not mid-scroll, which would make cards jump around).
export const refresh = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);

    const old = await ctx.db
      .query("feedItems")
      .withIndex("by_userId_and_position", (q) => q.eq("userId", userId))
      .take(FEED_SIZE + 50);
    for (const item of old) await ctx.db.delete("feedItems", item._id);

    const { taste, scored } = await scoreCatalog(ctx, userId);
    // Premium members never get sponsored cards.
    const sponsored = (await isPremium(ctx, userId))
      ? []
      : (await matchSponsored(ctx, taste, scored)).slice(0, FEED_SIZE / GROUP);
    // A product placed as a sponsored card doesn't also appear unlabeled.
    const sponsoredProducts = new Set(sponsored.map((m) => m.item.product._id));
    const organic = rankScored(
      scored.filter((item) => !sponsoredProducts.has(item.product._id)),
      FEED_SIZE,
    );

    let o = 0;
    let s = 0;
    for (let position = 0; position < FEED_SIZE; position++) {
      const adSlot = position % GROUP === SPONSORED_SLOT && s < sponsored.length;
      if (adSlot) {
        const { listing, item } = sponsored[s++];
        await ctx.db.insert("feedItems", {
          userId,
          position,
          productId: item.product._id,
          reason: item.reason ?? undefined,
          explore: false,
          sponsoredId: listing._id,
        });
      } else if (o < organic.length) {
        const item = organic[o++];
        await ctx.db.insert("feedItems", {
          userId,
          position,
          productId: item.product._id,
          reason: item.reason ?? undefined,
          explore: item.explore,
        });
      } else {
        break; // out of products
      }
    }
  },
});

// One page of the feed (the page asks for 20 at a time as you scroll).
// Each card includes the user's current reaction, so ♡ and "Hidden" show
// up right away while the order stays the same.
export const page = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const userId = await requireActiveUser(ctx);
    const result = await ctx.db
      .query("feedItems")
      .withIndex("by_userId_and_position", (q) => q.eq("userId", userId))
      .paginate(paginationOpts);

    const cards = await Promise.all(result.page.map((item) => toCard(ctx, userId, item.productId, item)));
    // A product removed from the catalog since the refresh is just skipped.
    return { ...result, page: cards.filter((card) => card !== null) };
  },
});

async function toCard(
  ctx: QueryCtx,
  userId: Id<"users">,
  productId: Id<"products">,
  item: { reason?: string; explore: boolean; sponsoredId?: Id<"sponsoredListings"> },
) {
  const product = await ctx.db.get("products", productId);
  if (product === null) return null;
  // A sponsored card carries the brand for its "Sponsored" label. If the
  // listing was paused since the refresh, the card is dropped.
  let listing = null;
  if (item.sponsoredId) {
    const sponsored = await ctx.db.get("sponsoredListings", item.sponsoredId);
    if (sponsored === null || sponsored.status !== "active") return null;
    listing = { kind: "sponsored" as const, id: sponsored._id as string, label: sponsored.brandName };
  }
  const [best, reaction] = await Promise.all([
    // Cheapest store first, thanks to the index order.
    ctx.db
      .query("storePrices")
      .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", productId))
      .first(),
    ctx.db
      .query("interactions")
      .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId).eq("productId", productId))
      .unique(),
  ]);
  return {
    productId,
    name: product.name,
    category: product.category,
    emoji: product.emoji ?? null,
    bestPriceCents: product.bestPriceCents,
    bestStore: best?.storeName ?? null,
    reason: item.reason ?? null,
    explore: item.explore,
    reaction: reaction?.kind ?? null,
    listing,
  };
}
