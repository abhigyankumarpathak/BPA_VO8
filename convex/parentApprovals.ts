// Parent approval for users aged 13–17.
// The approval link's secret token is what proves someone is the parent, so
// the parent doesn't need an account.
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";

// For the waiting teen: their approval request, so the page can show the
// link and update live when the parent decides.
// TODO: later — once we can send email, stop returning the token here so
// only the parent ever sees the link.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const approval = await ctx.db
      .query("parentApprovals")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc") // newest request first
      .first();
    if (approval === null) return null;
    return { token: approval.token, parentEmail: approval.parentEmail, status: approval.status };
  },
});

// For the parent's page: who is asking. Only the first name and birthday,
// nothing else about the teen.
export const getByToken = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const approval = await findByToken(ctx, token);
    if (approval === null) return null;
    const user = await ctx.db.get("users", approval.userId);
    return {
      childName: user?.name ?? "Your teen",
      birthDate: user?.birthDate ?? null,
      status: approval.status,
    };
  },
});

// The parent's answer. A decision is final: the link can't be used again.
export const decide = mutation({
  args: { token: v.string(), approve: v.boolean() },
  handler: async (ctx, { token, approve }) => {
    const approval = await findByToken(ctx, token);
    if (approval === null) throw new ConvexError("This approval link isn't valid.");
    if (approval.status !== "pending") return approval.status;

    const status = approve ? "approved" : "denied";
    await ctx.db.patch("parentApprovals", approval._id, { status, decidedAt: Date.now() });
    await ctx.db.patch("users", approval.userId, {
      status: approve ? "active" : "parentDenied",
    });
    return status;
  },
});

// Works in queries and mutations (a mutation's ctx can do everything a
// query's can).
async function findByToken(ctx: QueryCtx, token: string) {
  // Tokens are 32 hex characters; skip the lookup for anything else.
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  return await ctx.db
    .query("parentApprovals")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
}
