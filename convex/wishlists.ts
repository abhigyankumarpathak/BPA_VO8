// Wishlists and gifting.
//
// - Every ♡ save goes into the user's wishlist (taste.recordSignal calls
//   addToWishlist / removeFromWishlist), so "saved" and "on my wishlist" are
//   the same thing.
// - A wishlist is private until the owner creates a share link. Anyone with
//   the link can view it without an account and mark items as bought.
// - Bought marks are a surprise: the owner's queries (`mine`) never read the
//   boughtMarks table, and the shared view hides them from the owner too.
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { randomToken, requireActiveUser } from "./users";
import { rescheduleForWishlist } from "./reminders";

const MAX_ITEMS = 200;
const TOKEN_FORMAT = /^[0-9a-f]{32}$/;
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

// ---------- Helpers shared with taste.ts ----------

async function findWishlist(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db
    .query("wishlists")
    .withIndex("by_ownerId", (q) => q.eq("ownerId", userId))
    .first();
}

async function getOrCreateWishlist(ctx: MutationCtx, userId: Id<"users">) {
  const existing = await findWishlist(ctx, userId);
  if (existing) return existing;
  const user = await ctx.db.get("users", userId);
  const firstName = user?.name?.split(" ")[0];
  const id = await ctx.db.insert("wishlists", {
    ownerId: userId,
    title: firstName ? `${firstName}'s wishlist` : "My wishlist",
  });
  return (await ctx.db.get("wishlists", id))!;
}

async function findItem(ctx: QueryCtx, wishlistId: Id<"wishlists">, productId: Id<"products">) {
  return await ctx.db
    .query("wishlistItems")
    .withIndex("by_wishlistId_and_productId", (q) => q.eq("wishlistId", wishlistId).eq("productId", productId))
    .first();
}

export async function addToWishlist(ctx: MutationCtx, userId: Id<"users">, productId: Id<"products">) {
  const wishlist = await getOrCreateWishlist(ctx, userId);
  if (await findItem(ctx, wishlist._id, productId)) return;
  await ctx.db.insert("wishlistItems", { wishlistId: wishlist._id, productId });
}

export async function removeFromWishlist(ctx: MutationCtx, userId: Id<"users">, productId: Id<"products">) {
  const wishlist = await findWishlist(ctx, userId);
  if (!wishlist) return;
  const item = await findItem(ctx, wishlist._id, productId);
  if (!item) return;
  // Its bought marks go too, so they can't point at a missing item.
  const marks = await ctx.db
    .query("boughtMarks")
    .withIndex("by_wishlistItemId", (q) => q.eq("wishlistItemId", item._id))
    .take(10);
  for (const mark of marks) await ctx.db.delete("boughtMarks", mark._id);
  await ctx.db.delete("wishlistItems", item._id);
}

async function activeShareLink(ctx: QueryCtx, wishlistId: Id<"wishlists">) {
  const links = await ctx.db
    .query("shareLinks")
    .withIndex("by_wishlistId", (q) => q.eq("wishlistId", wishlistId))
    .take(50);
  return links.find((link) => link.revokedAt === undefined) ?? null;
}

// A product as a wishlist row: name, picture and best price.
async function itemView(ctx: QueryCtx, item: Doc<"wishlistItems">) {
  const product = await ctx.db.get("products", item.productId);
  if (product === null) return null;
  const best = await ctx.db
    .query("storePrices")
    .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", product._id))
    .first();
  return {
    itemId: item._id,
    productId: product._id,
    name: product.name,
    category: product.category,
    emoji: product.emoji ?? null,
    bestPriceCents: product.bestPriceCents,
    bestStore: best?.storeName ?? null,
    buyUrl: best?.url ?? null,
  };
}

// ---------- The owner's view ----------

// The signed-in user's wishlist. Deliberately never reads boughtMarks.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const wishlist = await findWishlist(ctx, userId);
    if (wishlist === null) return null;
    const items = await ctx.db
      .query("wishlistItems")
      .withIndex("by_wishlistId", (q) => q.eq("wishlistId", wishlist._id))
      .order("desc") // newest first
      .take(MAX_ITEMS);
    const link = await activeShareLink(ctx, wishlist._id);
    return {
      title: wishlist.title,
      occasion: wishlist.occasion ?? null,
      eventDate: wishlist.eventDate ?? null,
      shareToken: link?.token ?? null,
      items: (await Promise.all(items.map((item) => itemView(ctx, item)))).filter((x) => x !== null),
    };
  },
});

// Make sure the wishlist exists and holds every ♡ (including saves made
// before wishlists existed). The wishlist page calls this when it opens.
export const sync = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    await getOrCreateWishlist(ctx, userId);
    const saves = await ctx.db
      .query("interactions")
      .withIndex("by_userId_and_kind", (q) => q.eq("userId", userId).eq("kind", "save"))
      .take(MAX_ITEMS);
    for (const save of saves) await addToWishlist(ctx, userId, save.productId);
  },
});

export const updateDetails = mutation({
  args: { title: v.string(), occasion: v.string(), eventDate: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireActiveUser(ctx);
    const wishlist = await getOrCreateWishlist(ctx, userId);
    const title = args.title.trim();
    if (title.length < 1 || title.length > 60) throw new ConvexError("Give your wishlist a name (up to 60 characters).");
    const occasion = args.occasion.trim().slice(0, 40);
    const eventDate = args.eventDate.trim();
    // Round-tripping the date catches impossible ones like Feb 31.
    const parsed = new Date(`${eventDate}T00:00:00Z`);
    const realDate =
      DATE_FORMAT.test(eventDate) && !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(eventDate);
    if (eventDate !== "" && !realDate) {
      throw new ConvexError("That date doesn't look right.");
    }
    const details = { title, occasion: occasion || undefined, eventDate: eventDate || undefined };
    await ctx.db.patch("wishlists", wishlist._id, details);
    // Gift givers' reminders follow the new date (or are dropped without one).
    if (details.eventDate !== wishlist.eventDate || details.occasion !== wishlist.occasion) {
      await rescheduleForWishlist(ctx, { ...wishlist, ...details });
    }
  },
});

// Turn sharing on: returns the link's secret token (the same one if it's
// already shared).
export const share = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const wishlist = await getOrCreateWishlist(ctx, userId);
    const existing = await activeShareLink(ctx, wishlist._id);
    if (existing) return existing.token;
    const token = randomToken();
    await ctx.db.insert("shareLinks", { wishlistId: wishlist._id, token });
    return token;
  },
});

// Turn sharing off: the old link stops working. Sharing again makes a new one.
export const stopSharing = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const wishlist = await findWishlist(ctx, userId);
    if (!wishlist) return;
    const link = await activeShareLink(ctx, wishlist._id);
    if (link) await ctx.db.patch("shareLinks", link._id, { revokedAt: Date.now() });
  },
});

// ---------- The shared view (no account needed) ----------

async function wishlistForToken(ctx: QueryCtx, token: string) {
  if (!TOKEN_FORMAT.test(token)) return null;
  const link = await ctx.db
    .query("shareLinks")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (link === null || link.revokedAt !== undefined) return null;
  return await ctx.db.get("wishlists", link.wishlistId);
}

// What someone with the share link sees. Null if the link is wrong or
// sharing was turned off.
export const shared = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const wishlist = await wishlistForToken(ctx, token);
    if (wishlist === null) return null;
    // The owner opening their own link must not see what was bought.
    const viewerId = await getAuthUserId(ctx);
    const isOwner = viewerId === wishlist.ownerId;

    const owner = await ctx.db.get("users", wishlist.ownerId);
    const items = await ctx.db
      .query("wishlistItems")
      .withIndex("by_wishlistId", (q) => q.eq("wishlistId", wishlist._id))
      .order("desc")
      .take(MAX_ITEMS);
    const marks = isOwner
      ? []
      : await ctx.db
          .query("boughtMarks")
          .withIndex("by_wishlistId", (q) => q.eq("wishlistId", wishlist._id))
          .take(MAX_ITEMS);

    const views = await Promise.all(
      items.map(async (item) => {
        const view = await itemView(ctx, item);
        if (view === null) return null;
        const mark = marks.find((m) => m.wishlistItemId === item._id);
        return { ...view, bought: mark ? { markId: mark._id, buyerName: mark.buyerName } : null };
      }),
    );
    return {
      title: wishlist.title,
      ownerFirstName: owner?.name?.split(" ")[0] ?? "Someone",
      occasion: wishlist.occasion ?? null,
      eventDate: wishlist.eventDate ?? null,
      isOwner,
      items: views.filter((x) => x !== null),
    };
  },
});

// A gift giver marks an item as bought, so nobody else buys it too.
export const markBought = mutation({
  args: { token: v.string(), itemId: v.id("wishlistItems"), buyerName: v.string() },
  handler: async (ctx, { token, itemId, buyerName }) => {
    const wishlist = await wishlistForToken(ctx, token);
    if (wishlist === null) throw new ConvexError("This wishlist link isn't working anymore.");
    const item = await ctx.db.get("wishlistItems", itemId);
    if (item === null || item.wishlistId !== wishlist._id) throw new ConvexError("That item isn't on this wishlist.");
    const viewerId = await getAuthUserId(ctx);
    if (viewerId === wishlist.ownerId) throw new ConvexError("It's your wishlist, so no peeking at gifts!");
    const name = buyerName.trim();
    if (name.length < 1 || name.length > 40) throw new ConvexError("Add your name (up to 40 characters).");
    const already = await ctx.db
      .query("boughtMarks")
      .withIndex("by_wishlistItemId", (q) => q.eq("wishlistItemId", itemId))
      .first();
    if (already) throw new ConvexError(`${already.buyerName} already got this one.`);
    return await ctx.db.insert("boughtMarks", {
      wishlistId: wishlist._id,
      wishlistItemId: itemId,
      buyerName: name,
      buyerUserId: viewerId ?? undefined,
    });
  },
});

// Take back a "bought" mark (the page only offers this to whoever made it).
export const unmarkBought = mutation({
  args: { token: v.string(), markId: v.id("boughtMarks") },
  handler: async (ctx, { token, markId }) => {
    const wishlist = await wishlistForToken(ctx, token);
    if (wishlist === null) throw new ConvexError("This wishlist link isn't working anymore.");
    const mark = await ctx.db.get("boughtMarks", markId);
    if (mark === null || mark.wishlistId !== wishlist._id) return;
    await ctx.db.delete("boughtMarks", markId);
  },
});
