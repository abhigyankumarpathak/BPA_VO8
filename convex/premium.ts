// Wishly Premium: $1.99/month, no sponsored items.
// The BPA demo uses a fake checkout: no card details are asked for and no
// money moves. A real launch would hand checkout to a payment provider.
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireActiveUser } from "./users";

export const PRICE_CENTS = 199;
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

async function getSubscription(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db
    .query("subscriptions")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
}

// Used by the feed to decide whether to show sponsored cards.
export async function isPremium(ctx: QueryCtx, userId: Id<"users">) {
  const subscription = await getSubscription(ctx, userId);
  return subscription?.status === "active";
}

// The signed-in user's plan, for the Premium page.
export const status = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const subscription = await getSubscription(ctx, userId);
    return {
      premium: subscription?.status === "active",
      renewsAt: subscription?.status === "active" ? subscription.currentPeriodEnd : null,
    };
  },
});

// The demo checkout's "Confirm" button. Starts (or restarts) a month of Premium.
export const subscribe = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const fields = { status: "active" as const, currentPeriodEnd: Date.now() + MONTH_MS };
    const existing = await getSubscription(ctx, userId);
    if (existing) await ctx.db.patch("subscriptions", existing._id, fields);
    else await ctx.db.insert("subscriptions", { userId, ...fields });
  },
});

// Cancel Premium. In the demo it ends right away, so sponsored cards return
// the next time the feed opens.
export const cancel = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const existing = await getSubscription(ctx, userId);
    if (existing && existing.status === "active") {
      await ctx.db.patch("subscriptions", existing._id, { status: "canceled" });
    }
  },
});
