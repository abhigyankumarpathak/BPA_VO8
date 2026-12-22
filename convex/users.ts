// Accounts: creating users, finishing sign-up, and reading "who am I".
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { ADULT_AGE, ageOn, MIN_AGE } from "./lib/age";

// Called by Convex Auth when a new account signs up (see auth.ts). The
// account starts as "needsProfile" until completeProfile runs.
export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", { status: "needsProfile" });
  },
});

// The signed-in user, or null when signed out. The page uses `status` to
// decide where to send them.
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get("users", userId);
    if (user === null) return null;
    // Convex Auth's username component is the source of truth for usernames.
    const username = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId,
    });
    return {
      name: user.name ?? null,
      birthDate: user.birthDate ?? null,
      status: user.status,
      isAdmin: user.isAdmin === true,
      priceDropAlerts: user.priceDropAlerts !== false,
      shareReminders: user.shareReminders !== false,
      username,
    };
  },
});

const statusValidator = v.union(v.literal("pendingParentApproval"), v.literal("active"));

// Second half of sign-up: save name and birthday, and apply the age rules.
// - Under 13: rejected, nothing is saved.
// - 13–17: account waits for a parent to approve.
// - 18+: account is active right away.
export const completeProfile = mutation({
  args: {
    name: v.string(),
    birthDate: v.string(),
    parentEmail: v.optional(v.string()),
  },
  returns: v.object({ status: statusValidator }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError("Please log in first.");
    const user = await ctx.db.get("users", userId);
    if (user === null || user.status !== "needsProfile") {
      throw new ConvexError("Your profile is already set up.");
    }

    const name = args.name.trim();
    if (name.length < 1 || name.length > 50) {
      throw new ConvexError("Please enter a first name (up to 50 characters).");
    }

    // The server re-checks the age even though the page already did, because
    // anyone can call this function directly.
    const age = ageOn(args.birthDate, new Date(Date.now()));
    if (age === null) throw new ConvexError("Please enter a valid birthday.");
    if (age < MIN_AGE) throw new ConvexError("Wishly is for ages 13 and up.");

    if (age >= ADULT_AGE) {
      await ctx.db.patch("users", userId, { name, birthDate: args.birthDate, status: "active" });
      return { status: "active" as const };
    }

    const parentEmail = args.parentEmail?.trim().toLowerCase() ?? "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
      throw new ConvexError("Please enter a parent's email address.");
    }
    await ctx.db.insert("parentApprovals", {
      userId,
      parentEmail,
      token: randomToken(),
      status: "pending",
    });
    await ctx.db.patch("users", userId, {
      name,
      birthDate: args.birthDate,
      status: "pendingParentApproval",
    });
    return { status: "pendingParentApproval" as const };
  },
});

// Settings → Notifications switches.
export const setNotifications = mutation({
  args: { priceDropAlerts: v.optional(v.boolean()), shareReminders: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const userId = await requireActiveUser(ctx);
    await ctx.db.patch("users", userId, args);
  },
});

// For functions only active accounts may use (not waiting for a parent).
// Returns the user's id, or throws a message the page can show.
export async function requireActiveUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new ConvexError("Please log in first.");
  const user = await ctx.db.get("users", userId);
  if (user === null || user.status !== "active") {
    throw new ConvexError("Your account isn't active yet.");
  }
  return userId;
}

// 32 random hex characters: the secret in parent-approval and wishlist share
// links. Convex provides the browser's `crypto` inside functions.
export function randomToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
