// Price-drop alerts and in-app notifications (the Alerts page).
// The demo has no email, so every alert is a notification inside Wishly.
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { requireActiveUser } from "./users";

function dollars(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

async function findAlert(ctx: QueryCtx, userId: Id<"users">, productId: Id<"products">) {
  return await ctx.db
    .query("priceAlerts")
    .withIndex("by_userId_and_productId", (q) => q.eq("userId", userId).eq("productId", productId))
    .unique();
}

// ---------- Price-drop alerts ----------

// Is the signed-in user watching this product's price?
export const watching = query({
  args: { productId: v.id("products") },
  handler: async (ctx, { productId }) => {
    const userId = await requireActiveUser(ctx);
    return (await findAlert(ctx, userId, productId)) !== null;
  },
});

// "Alert me": remember today's best price; a lower one later fires an alert.
export const watch = mutation({
  args: { productId: v.id("products") },
  handler: async (ctx, { productId }) => {
    const userId = await requireActiveUser(ctx);
    const product = await ctx.db.get("products", productId);
    if (product === null || (await findAlert(ctx, userId, productId))) return;
    await ctx.db.insert("priceAlerts", { userId, productId, lastSeenPriceCents: product.bestPriceCents });
  },
});

export const unwatch = mutation({
  args: { productId: v.id("products") },
  handler: async (ctx, { productId }) => {
    const userId = await requireActiveUser(ctx);
    const alert = await findAlert(ctx, userId, productId);
    if (alert) await ctx.db.delete("priceAlerts", alert._id);
  },
});

// Call after a product's best price changes. Everyone watching it whose last
// seen price was higher gets a notification (unless they turned price-drop
// alerts off in Settings). Returns how many were notified.
export async function notifyPriceChange(ctx: MutationCtx, productId: Id<"products">) {
  const product = await ctx.db.get("products", productId);
  if (product === null) return 0;
  const newPrice = product.bestPriceCents;
  const cheapest = await ctx.db
    .query("storePrices")
    .withIndex("by_productId_and_priceCents", (q) => q.eq("productId", productId))
    .first();

  const alerts = await ctx.db
    .query("priceAlerts")
    .withIndex("by_productId", (q) => q.eq("productId", productId))
    .take(1000);
  let notified = 0;
  for (const alert of alerts) {
    const dropped = newPrice < alert.lastSeenPriceCents;
    const user = await ctx.db.get("users", alert.userId);
    if (dropped && user?.priceDropAlerts !== false) {
      await ctx.db.insert("notifications", {
        userId: alert.userId,
        kind: "priceDrop",
        title: `Price drop: ${product.name}`,
        body: `Now ${dollars(newPrice)}${cheapest ? ` at ${cheapest.storeName}` : ""} (was ${dollars(alert.lastSeenPriceCents)}).`,
        href: `/product/?id=${productId}`,
        read: false,
      });
      notified++;
    }
    // Remember the new price either way, so the next alert compares to it.
    await ctx.db.patch("priceAlerts", alert._id, {
      lastSeenPriceCents: newPrice,
      ...(dropped ? { lastNotifiedAt: Date.now() } : {}),
    });
  }
  return notified;
}

// ---------- Notifications ----------

// The Alerts page: newest first.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
    return rows.map((n) => ({
      id: n._id,
      kind: n.kind,
      title: n.title,
      body: n.body,
      href: n.href ?? null,
      read: n.read,
      createdAt: n._creationTime,
    }));
  },
});

// The badge on the Alerts link. Reads at most 10 rows: the badge shows "9+"
// past that, so an exact count isn't needed.
export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_read", (q) => q.eq("userId", userId).eq("read", false))
      .take(10);
    return unread.length;
  },
});

// Opening the Alerts page marks everything read.
export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_read", (q) => q.eq("userId", userId).eq("read", false))
      .take(200);
    for (const n of unread) await ctx.db.patch("notifications", n._id, { read: true });
  },
});
