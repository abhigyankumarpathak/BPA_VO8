// Paid listings: "Sponsored" cards in the feed and the "Local Picks" row.
// Brands and shops only ever get totals (views and clicks), never who.
import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { isQuality, logit, productVector, sigmoid, type Taste } from "./lib/taste";
import { getProfile, type Scored } from "./taste";
import { requireActiveUser } from "./users";

// A sponsored product is shown only if the model thinks the user is at least
// as likely to like it as not.
const MIN_SPONSORED_CHANCE = 0.5;
// How many Local Picks the feed row shows.
const LOCAL_ROW_SIZE = 8;

// Active sponsored listings that fit this user's taste, best match first.
// `scored` is the user's scored catalog (convex/taste.ts scoreCatalog), which
// already leaves out products they've reacted to. A listing fits when:
//   1. one of the brand's target qualities is something the user likes
//      (a positive number in their taste vector), and
//   2. the model's chance they'll like the product is at least 50%.
// Before the quiz the taste vector is empty, so nobody gets sponsored cards.
export async function matchSponsored(ctx: QueryCtx, taste: Taste, scored: Scored[]) {
  const byId = new Map(scored.map((item) => [item.product._id, item]));
  const listings = await ctx.db
    .query("sponsoredListings")
    .withIndex("by_status", (q) => q.eq("status", "active"))
    .take(100);

  const matches = [];
  for (const listing of listings) {
    const item = byId.get(listing.productId);
    if (!item) continue; // already reacted to, or no longer in the catalog
    const likesTarget = listing.targetTags.some((tag) => isQuality(tag) && (taste.tagScores[tag] ?? 0) > 0);
    if (likesTarget && item.chance >= MIN_SPONSORED_CHANCE) matches.push({ listing, item });
  }
  return matches.sort((a, b) => b.item.chance - a.item.chance);
}

// The feed's Local Picks row: active listings from Wilmington shops, the ones
// the user is most likely to like first. Includes ones the user hid, so the
// page can keep showing "Hidden · Undo" in place; the page skips them on its
// next load.
export const localRow = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const profile = await getProfile(ctx, userId);
    const taste: Taste = profile ?? { tagScores: {}, bias: 0 };

    const picks = await ctx.db
      .query("localPicks")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .take(50);
    const rows = await Promise.all(
      picks.map(async (pick) => {
        const product = await ctx.db.get("products", pick.productId);
        if (product === null) return null;
        const reaction = await ctx.db
          .query("interactions")
          .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId).eq("productId", product._id))
          .unique();
        return {
          chance: sigmoid(logit(taste, productVector(product))),
          card: {
            productId: product._id,
            name: product.name,
            category: product.category,
            emoji: product.emoji ?? null,
            bestPriceCents: product.bestPriceCents,
            bestStore: pick.shopName,
            reason: null,
            explore: false,
            reaction: reaction?.kind ?? null,
            listing: {
              kind: "local" as const,
              id: pick._id as string,
              label: pick.shopAddress.split(",")[0], // the neighborhood
            },
          },
        };
      }),
    );
    return rows
      .filter((row) => row !== null)
      .sort((a, b) => b.chance - a.chance || a.card.name.localeCompare(b.card.name))
      .slice(0, LOCAL_ROW_SIZE * 2) // spares, in case some are hidden
      .map((row) => row.card);
  },
});

const kindValidator = v.union(v.literal("sponsored"), v.literal("local"));

// Add 1 to a listing's view or click total. Ids come from the page, so they
// are checked before use; unknown ids are ignored.
async function bump(ctx: MutationCtx, kind: "sponsored" | "local", id: string, field: "impressions" | "clicks") {
  const next = (listing: { impressions: number; clicks: number }) =>
    field === "impressions" ? { impressions: listing.impressions + 1 } : { clicks: listing.clicks + 1 };
  if (kind === "sponsored") {
    const listingId = ctx.db.normalizeId("sponsoredListings", id);
    const listing = listingId && (await ctx.db.get("sponsoredListings", listingId));
    if (listing) await ctx.db.patch("sponsoredListings", listing._id, next(listing));
  } else {
    const listingId = ctx.db.normalizeId("localPicks", id);
    const listing = listingId && (await ctx.db.get("localPicks", listingId));
    if (listing) await ctx.db.patch("localPicks", listing._id, next(listing));
  }
}

// Count a view: the page calls this once when a paid card first scrolls
// into sight. Only the total goes up; nothing about the viewer is stored.
export const recordView = mutation({
  args: { kind: kindValidator, id: v.string() },
  handler: async (ctx, { kind, id }) => {
    await requireActiveUser(ctx);
    await bump(ctx, kind, id, "impressions");
  },
});

// Count a click: someone opened the product from a paid card.
export const recordClick = mutation({
  args: { kind: kindValidator, id: v.string() },
  handler: async (ctx, { kind, id }) => {
    await requireActiveUser(ctx);
    await bump(ctx, kind, id, "clicks");
  },
});
