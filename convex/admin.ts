// The admin page: manage paid listings and see business totals.
// Only users with isAdmin (set by hand in the Convex dashboard) can call
// these. Everything here is totals; no individual user's data is shown.
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { notifyPriceChange } from "./alerts";
import { isQuality } from "./lib/taste";
import { PRICE_CENTS } from "./premium";
import { upsertProduct } from "./seed";
import { LOCAL_CATEGORY } from "./taste";
import { requireActiveUser } from "./users";

async function requireAdmin(ctx: QueryCtx) {
  const userId = await requireActiveUser(ctx);
  const user = await ctx.db.get("users", userId);
  if (user?.isAdmin !== true) throw new ConvexError("Only Wishly admins can do that.");
  return userId;
}

// Make an account an admin (or not) from the terminal, instead of editing the
// users table in the Convex dashboard. Internal, so the website can't call it:
//
//   npx convex run admin:setAdmin '{"username": "abhigyan"}'          (dev)
//   npx convex run admin:setAdmin '{"username": "abhigyan"}' --prod   (live site)
export const setAdmin = internalMutation({
  args: { username: v.string(), isAdmin: v.optional(v.boolean()) },
  handler: async (ctx, { username, isAdmin = true }) => {
    const userId = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username });
    const id = userId === null ? null : ctx.db.normalizeId("users", userId);
    if (id === null) throw new Error(`No account with username "${username}".`);
    await ctx.db.patch("users", id, { isAdmin });
    return `${username} is ${isAdmin ? "now" : "no longer"} an admin.`;
  },
});

// Click-through rate as a percent, e.g. 4.2 (null before any views).
function ctr(listing: { impressions: number; clicks: number }) {
  return listing.impressions === 0 ? null : Math.round((listing.clicks / listing.impressions) * 1000) / 10;
}

// Everything the admin page shows.
export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const premiumMembers = (
      await ctx.db
        .query("subscriptions")
        .withIndex("by_status", (q) => q.eq("status", "active"))
        .take(10000)
    ).length;

    const sponsoredRows = await ctx.db.query("sponsoredListings").take(500);
    const sponsored = await Promise.all(
      sponsoredRows.map(async (l) => ({
        id: l._id,
        brandName: l.brandName,
        product: (await ctx.db.get("products", l.productId))?.name ?? "(removed)",
        targetTags: l.targetTags,
        status: l.status,
        impressions: l.impressions,
        clicks: l.clicks,
        ctr: ctr(l),
      })),
    );

    const localRows = await ctx.db.query("localPicks").take(500);
    const local = await Promise.all(
      localRows.map(async (l) => {
        const product = await ctx.db.get("products", l.productId);
        return {
          id: l._id,
          shopName: l.shopName,
          area: l.shopAddress.split(",")[0],
          product: product?.name ?? "(removed)",
          priceCents: product?.bestPriceCents ?? null,
          status: l.status,
          impressions: l.impressions,
          clicks: l.clicks,
          ctr: ctr(l),
        };
      }),
    );

    const sum = (rows: { impressions: number; clicks: number }[]) => ({
      impressions: rows.reduce((n, r) => n + r.impressions, 0),
      clicks: rows.reduce((n, r) => n + r.clicks, 0),
    });
    return {
      premiumMembers,
      premiumMonthlyCents: premiumMembers * PRICE_CENTS,
      sponsoredTotals: sum(sponsored),
      localTotals: sum(local),
      sponsored,
      local,
    };
  },
});

// Product names for the "Add sponsored listing" form's suggestions.
export const catalogNames = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const products = await ctx.db.query("products").withIndex("by_name").take(1000);
    return products.filter((p) => p.category !== LOCAL_CATEGORY).map((p) => p.name);
  },
});

// Pause or resume a listing. Paused listings disappear from feeds right away.
export const setStatus = mutation({
  args: {
    kind: v.union(v.literal("sponsored"), v.literal("local")),
    id: v.string(),
    status: v.union(v.literal("active"), v.literal("paused")),
  },
  handler: async (ctx, { kind, id, status }) => {
    await requireAdmin(ctx);
    if (kind === "sponsored") {
      const listingId = ctx.db.normalizeId("sponsoredListings", id);
      if (listingId) await ctx.db.patch("sponsoredListings", listingId, { status });
    } else {
      const listingId = ctx.db.normalizeId("localPicks", id);
      if (listingId) await ctx.db.patch("localPicks", listingId, { status });
    }
  },
});

function cleanText(value: string, label: string, max: number) {
  const text = value.trim();
  if (text.length === 0 || text.length > max) {
    throw new ConvexError(`${label} must be 1–${max} characters.`);
  }
  return text;
}

function cleanQualities(qualities: string[]) {
  const picked = [...new Set(qualities)].filter(isQuality);
  if (picked.length === 0 || picked.length > 3) throw new ConvexError("Pick 1 to 3 qualities.");
  return picked;
}

// A brand pays to promote one catalog product to people who like `targets`.
export const addSponsored = mutation({
  args: { brandName: v.string(), productName: v.string(), targets: v.array(v.string()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const brandName = cleanText(args.brandName, "Brand name", 40);
    const targetTags = cleanQualities(args.targets);
    const product = await ctx.db
      .query("products")
      .withIndex("by_name", (q) => q.eq("name", args.productName.trim()))
      .first();
    if (product === null || product.category === LOCAL_CATEGORY) {
      throw new ConvexError("Pick a product from the catalog list.");
    }
    const existing = await ctx.db
      .query("sponsoredListings")
      .withIndex("by_productId", (q) => q.eq("productId", product._id))
      .first();
    if (existing) throw new ConvexError(`${product.name} is already sponsored by ${existing.brandName}.`);
    await ctx.db.insert("sponsoredListings", {
      productId: product._id,
      brandName,
      targetTags,
      status: "active",
      impressions: 0,
      clicks: 0,
    });
  },
});

// A Wilmington shop lists one product in the Local Picks row. This creates
// the product (sold only by that shop) and the listing together.
export const addLocalPick = mutation({
  args: {
    shopName: v.string(),
    area: v.string(),
    productName: v.string(),
    emoji: v.string(),
    priceDollars: v.number(),
    description: v.string(),
    qualities: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const shopName = cleanText(args.shopName, "Shop name", 40);
    const area = cleanText(args.area, "Neighborhood", 40);
    const name = cleanText(args.productName, "Product name", 60);
    const description = cleanText(args.description, "Description", 200);
    const emoji = cleanText(args.emoji, "Emoji", 8);
    if (!(args.priceDollars >= 1 && args.priceDollars <= 1000)) {
      throw new ConvexError("Price must be between $1 and $1,000.");
    }
    const taken = await ctx.db.query("products").withIndex("by_name", (q) => q.eq("name", name)).first();
    if (taken) throw new ConvexError("A product with that name already exists.");

    // The product's taste vector: the first quality picked is strongest.
    const strengths = [1, 0.7, 0.5];
    const qualities = Object.fromEntries(cleanQualities(args.qualities).map((q, i) => [q, strengths[i]]));
    const { productId } = await upsertProduct(ctx, {
      name,
      description,
      category: LOCAL_CATEGORY,
      emoji,
      qualities,
      prices: [{ storeName: shopName, priceCents: Math.round(args.priceDollars * 100) }],
    });
    await ctx.db.insert("localPicks", {
      productId,
      shopName,
      shopAddress: `${area}, Wilmington, DE`,
      status: "active",
      impressions: 0,
      clicks: 0,
    });
  },
});

// Demo for price-drop alerts: set a product's lowest store price. Everyone
// watching it whose last seen price was higher gets an alert right away.
// (A real launch would get new prices from store feeds instead.)
export const setPrice = mutation({
  args: { productName: v.string(), priceDollars: v.number() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (!(args.priceDollars >= 1 && args.priceDollars <= 1000)) {
      throw new ConvexError("Price must be between $1 and $1,000.");
    }
    const product = await ctx.db
      .query("products")
      .withIndex("by_name", (q) => q.eq("name", args.productName.trim()))
      .first();
    if (product === null) throw new ConvexError("Pick a product from the catalog list.");

    // Change the cheapest store's price, then recompute the best price.
    const cheapest = await ctx.db
      .query("storePrices")
      .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", product._id))
      .first();
    if (cheapest === null) throw new ConvexError("That product has no store prices.");
    await ctx.db.patch("storePrices", cheapest._id, { priceCents: Math.round(args.priceDollars * 100) });
    const newBest = await ctx.db
      .query("storePrices")
      .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", product._id))
      .first();
    await ctx.db.patch("products", product._id, { bestPriceCents: newBest!.priceCents });

    const notified = await notifyPriceChange(ctx, product._id);
    return `${product.name} is now $${(newBest!.priceCents / 100).toFixed(2)}. ${notified} ${notified === 1 ? "person" : "people"} alerted.`;
  },
});
