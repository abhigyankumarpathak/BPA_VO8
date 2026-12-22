// Taste quiz, recommendations and learning from taps.
// The math lives in ./lib/taste.ts; this file reads and writes the database.
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import {
  difference,
  isQuality,
  learn,
  logit,
  OVER_BUDGET_PENALTY,
  overBudget,
  productVector,
  sigmoid,
  subtract,
  tasteFromQuiz,
  topReason,
  type Taste,
} from "./lib/taste";
import { requireActiveUser } from "./users";
import { addToWishlist, removeFromWishlist } from "./wishlists";

const budgetValidator = v.union(v.literal("low"), v.literal("medium"), v.literal("high"));

export async function getProfile(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db
    .query("tasteProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
}

// The signed-in user's quiz answers and taste vector (null before the quiz).
export const myProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const profile = await getProfile(ctx, userId);
    if (profile === null) return null;
    return {
      styles: profile.styles,
      hobbies: profile.hobbies,
      budget: profile.budget,
      tagScores: profile.tagScores,
    };
  },
});

// Save quiz answers. Taking the quiz again restarts the taste vector from the
// new answers (a "reset my taste" button, in effect).
export const saveQuiz = mutation({
  args: {
    styles: v.array(v.string()),
    hobbies: v.array(v.string()),
    budget: budgetValidator,
  },
  handler: async (ctx, args) => {
    const userId = await requireActiveUser(ctx);
    // Only keep answers that are real qualities (anyone can call this directly).
    const styles = [...new Set(args.styles.filter(isQuality))];
    const hobbies = [...new Set(args.hobbies.filter(isQuality))];
    if (styles.length + hobbies.length === 0) {
      throw new ConvexError("Pick at least one style or hobby.");
    }
    const { tagScores, bias } = tasteFromQuiz(styles, hobbies);
    const fields = { styles, hobbies, budget: args.budget, tagScores, bias };

    const existing = await getProfile(ctx, userId);
    if (existing) await ctx.db.replace("tasteProfiles", existing._id, { userId, ...fields });
    else await ctx.db.insert("tasteProfiles", { userId, ...fields });

    // Older taps' saved changes were made to the old taste vector, so they
    // can't be undone from the new one. Keep the reactions, drop the changes.
    const interactions = await ctx.db
      .query("interactions")
      .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId))
      .take(5000);
    for (const i of interactions) {
      if (i.change) await ctx.db.patch("interactions", i._id, { change: undefined });
    }
  },
});

// How many catalog products a ranking reads. Our seed catalog is 300
// products, so scoring all of them is fine. With a real catalog we'd use a
// Convex vector index to fetch the closest products instead.
const CATALOG_SCAN_LIMIT = 500;
// Category of Local Picks products (convex/seedData.ts).
export const LOCAL_CATEGORY = "Local";
// Every 10th card is a less-certain pick, so the feed keeps exploring.
const EXPLORE_EVERY = 10;

// Score every catalog product for a user with the taste model, skipping
// anything they already reacted to. Shared by the feed ranking below and the
// swipe deck (convex/swipe.ts). Local Picks products are left out: they only
// appear in their own labeled row (convex/localPicks.ts).
export async function scoreCatalog(ctx: QueryCtx, userId: Id<"users">) {
  const profile = await getProfile(ctx, userId);
  // Before the quiz everyone gets the same neutral taste.
  const taste: Taste = profile ?? { tagScores: {}, bias: 0 };

  const reacted = new Set<Id<"products">>();
  const interactions = await ctx.db
    .query("interactions")
    .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId))
    .take(5000);
  for (const i of interactions) reacted.add(i.productId);

  const products = await ctx.db.query("products").take(CATALOG_SCAN_LIMIT);
  const scored = products
    .filter((p) => !reacted.has(p._id) && p.category !== LOCAL_CATEGORY)
    .map((p) => {
      const vector = productVector(p);
      const z = logit(taste, vector);
      const tooPricey = profile !== null && overBudget(profile.budget, p.bestPriceCents);
      return {
        product: p,
        chance: sigmoid(z), // the model's prediction, before the budget penalty
        rank: z - (tooPricey ? OVER_BUDGET_PENALTY : 0),
        tooPricey,
        reason: topReason(taste, vector),
      };
    });
  return { profile, taste, scored };
}
export type Scored = Awaited<ReturnType<typeof scoreCatalog>>["scored"][number];

// How unsure the model is about a product: 0 = a coin flip (most to learn),
// higher = surer. Over-budget products count as much surer, so they come last.
export function doubt(item: Scored) {
  return Math.abs(item.chance - 0.5) + (item.tooPricey ? 1 : 0);
}

// Rank products for a user, best first, skipping anything they already
// reacted to. Used by the feed (feed.refresh) and the recommend query.
export async function rankForUser(ctx: QueryCtx, userId: Id<"users">, limit: number) {
  const { scored } = await scoreCatalog(ctx, userId);
  return rankScored(scored, limit);
}

// Order already-scored products for the feed (rankForUser without the
// database reads, so feed.refresh can leave sponsored products out first).
export function rankScored(scored: Scored[], limit: number) {
  // Main list: highest predicted chance first (ties broken by name so the
  // order is stable).
  const ranked = [...scored].sort((a, b) => b.rank - a.rank || a.product.name.localeCompare(b.product.name));
  // Exploration list: the products the model is least sure about (chance
  // closest to 50%), in-budget ones first.
  const uncertain = [...scored].sort((a, b) => doubt(a) - doubt(b));

  // Fill the list: every 10th slot takes the next uncertain product, every
  // other slot the next best one, never repeating a product.
  const used = new Set<Id<"products">>();
  const nextFrom = (list: typeof scored) => list.find((item) => !used.has(item.product._id));
  const picked: ((typeof scored)[number] & { explore: boolean })[] = [];
  while (picked.length < limit) {
    const exploreSlot = (picked.length + 1) % EXPLORE_EVERY === 0;
    const fromUncertain = exploreSlot ? nextFrom(uncertain) : undefined;
    const item = fromUncertain ?? nextFrom(ranked);
    if (!item) break; // ran out of products
    used.add(item.product._id);
    picked.push({ ...item, explore: fromUncertain !== undefined });
  }
  return picked;
}

// Products ranked for the signed-in user, best first, with the model's
// predicted chance. Handy for testing and for swipe mode (Stage 6).
export const recommend = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await requireActiveUser(ctx);
    const picked = await rankForUser(ctx, userId, Math.min(args.limit ?? 20, 100));
    return picked.map(({ product, chance, reason, explore }) => ({
      productId: product._id,
      name: product.name,
      category: product.category,
      emoji: product.emoji ?? null,
      bestPriceCents: product.bestPriceCents,
      chance: Math.round(chance * 100) / 100,
      reason,
      explore,
    }));
  },
});

const LABELS: Record<Doc<"interactions">["kind"], { liked: 0 | 1; weight: number }> = {
  save: { liked: 1, weight: 1 },
  swipeRight: { liked: 1, weight: 0.5 }, // a quick swipe counts half
  notInterested: { liked: 0, weight: 1 },
  swipeLeft: { liked: 0, weight: 0.5 },
};

const kindValidator = v.union(
  v.literal("save"),
  v.literal("notInterested"),
  v.literal("swipeRight"),
  v.literal("swipeLeft"),
);

async function findInteraction(ctx: QueryCtx, userId: Id<"users">, productId: Id<"products">) {
  return await ctx.db
    .query("interactions")
    .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId).eq("productId", productId))
    .unique();
}

// Take an interaction's saved change back out of the taste vector.
async function unlearn(ctx: MutationCtx, userId: Id<"users">, interaction: Doc<"interactions">) {
  if (!interaction.change) return;
  const profile = await getProfile(ctx, userId);
  if (profile === null) return;
  await ctx.db.patch("tasteProfiles", profile._id, subtract(profile, interaction.change));
}

// Record a ♡, "Not interested" or swipe, and learn from it (one SGD step).
// Changing your mind (e.g. ♡ then "Not interested") first undoes the old one.
export const recordSignal = mutation({
  args: { productId: v.id("products"), kind: kindValidator },
  handler: async (ctx, { productId, kind }) => {
    const userId = await requireActiveUser(ctx);
    const product = await ctx.db.get("products", productId);
    if (product === null) throw new ConvexError("That product doesn't exist.");

    // One interaction per user and product: a new reaction replaces the old.
    const existing = await findInteraction(ctx, userId, productId);
    if (existing?.kind === kind) return; // same tap twice: nothing new to learn
    if (existing) await unlearn(ctx, userId, existing);

    // Learn, and remember exactly what changed so it can be undone.
    let change: Taste | undefined;
    const profile = await getProfile(ctx, userId);
    if (profile !== null) {
      const { liked, weight } = LABELS[kind];
      const updated = learn(profile, productVector(product), liked, weight);
      change = difference(updated, profile);
      await ctx.db.patch("tasteProfiles", profile._id, updated);
    }

    if (existing) await ctx.db.replace("interactions", existing._id, { userId, productId, kind, change });
    else await ctx.db.insert("interactions", { userId, productId, kind, change });

    // A ♡ puts the product on the wishlist; any other reaction takes it off.
    if (kind === "save") await addToWishlist(ctx, userId, productId);
    else if (existing?.kind === "save") await removeFromWishlist(ctx, userId, productId);
  },
});

// Un-♡ or "Undo" a "Not interested": forget the reaction and take back
// exactly what it taught the model.
export const undoSignal = mutation({
  args: { productId: v.id("products") },
  handler: async (ctx, { productId }) => {
    const userId = await requireActiveUser(ctx);
    const existing = await findInteraction(ctx, userId, productId);
    if (existing === null) return;
    await unlearn(ctx, userId, existing);
    await ctx.db.delete("interactions", existing._id);
    if (existing.kind === "save") await removeFromWishlist(ctx, userId, productId);
  },
});

// The signed-in user's reaction to one product (for the product page).
export const myReaction = query({
  args: { productId: v.id("products") },
  handler: async (ctx, { productId }) => {
    const userId = await requireActiveUser(ctx);
    const existing = await findInteraction(ctx, userId, productId);
    return existing?.kind ?? null;
  },
});
