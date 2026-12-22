// Taste quiz, recommendations and learning from taps.
// The math lives in ./lib/taste.ts; this file reads and writes the database.
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import {
  isQuality,
  learn,
  logit,
  OVER_BUDGET_PENALTY,
  overBudget,
  productVector,
  sigmoid,
  tasteFromQuiz,
  topReason,
  type Taste,
} from "./lib/taste";
import { requireActiveUser } from "./users";

const budgetValidator = v.union(v.literal("low"), v.literal("medium"), v.literal("high"));

async function getProfile(ctx: QueryCtx, userId: Id<"users">) {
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
  },
});

// How many catalog products a recommendation query reads. Our seed catalog
// is ~50 products, so scoring all of them is fine. With a real catalog we'd
// use a Convex vector index to fetch the closest products instead.
const CATALOG_SCAN_LIMIT = 500;
// Every 10th card is a less-certain pick, so the feed keeps exploring.
const EXPLORE_EVERY = 10;

// Products ranked for the signed-in user, best first.
// TODO: Stage 5 — the feed uses this, 20 cards at a time.
export const recommend = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 20, 100); // keep each call small
    const userId = await requireActiveUser(ctx);
    const profile = await getProfile(ctx, userId);
    // Before the quiz everyone gets the same neutral taste.
    const taste: Taste = profile ?? { tagScores: {}, bias: 0 };

    // Skip products this user already saved, dismissed or swiped.
    const reacted = new Set<Id<"products">>();
    const interactions = await ctx.db
      .query("interactions")
      .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId))
      .take(5000);
    for (const i of interactions) reacted.add(i.productId);

    const products = await ctx.db.query("products").take(CATALOG_SCAN_LIMIT);
    const scored = products
      .filter((p) => !reacted.has(p._id))
      .map((p) => {
        const vector = productVector(p.tags);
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

    // Main list: highest predicted chance first (ties broken by name so the
    // order is stable).
    const ranked = [...scored].sort((a, b) => b.rank - a.rank || a.product.name.localeCompare(b.product.name));
    // Exploration list: the products the model is least sure about (chance
    // closest to 50%), in-budget ones first.
    const doubt = (item: (typeof scored)[number]) => Math.abs(item.chance - 0.5) + (item.tooPricey ? 1 : 0);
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

    return picked.map(({ product, chance, reason, explore }) => ({
      productId: product._id,
      name: product.name,
      category: product.category,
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

// Record a ♡, "Not interested" or swipe, and learn from it (one SGD step).
// TODO: Stage 5 / 6 — the feed buttons and swipe mode call this.
export const recordSignal = mutation({
  args: {
    productId: v.id("products"),
    kind: v.union(v.literal("save"), v.literal("notInterested"), v.literal("swipeRight"), v.literal("swipeLeft")),
  },
  handler: async (ctx, { productId, kind }) => {
    const userId = await requireActiveUser(ctx);
    const product = await ctx.db.get("products", productId);
    if (product === null) throw new ConvexError("That product doesn't exist.");

    // One interaction per user and product: a new reaction replaces the old.
    const existing = await ctx.db
      .query("interactions")
      .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId).eq("productId", productId))
      .unique();
    if (existing?.kind === kind) return; // same tap twice: nothing new to learn
    if (existing) await ctx.db.patch("interactions", existing._id, { kind });
    else await ctx.db.insert("interactions", { userId, productId, kind });

    const profile = await getProfile(ctx, userId);
    if (profile === null) return; // no quiz yet: keep the signal, learn later
    const { liked, weight } = LABELS[kind];
    const updated = learn(profile, productVector(product.tags), liked, weight);
    await ctx.db.patch("tasteProfiles", profile._id, updated);
  },
});
