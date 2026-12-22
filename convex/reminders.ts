// Birthday and holiday reminders for gift givers.
// A signed-in person viewing a shared wishlist taps "Remind me"; Convex's
// scheduler then runs `send` a week before the wishlist's date, which leaves
// them an in-app notification. If the owner changes the date, every reminder
// for that wishlist is rescheduled.
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { occasionPhrase } from "./lib/occasion";
import { requireActiveUser } from "./users";

export const DAYS_BEFORE = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
// Reminders go out at 14:00 UTC (9 or 10 a.m. in Wilmington).
const SEND_HOUR_UTC = 14;

// When to remind for an event on `eventDate` ("YYYY-MM-DD"): a week before.
// If that moment has already passed but the event hasn't, remind right away
// (handy in the demo: set a date 3 days out and the reminder fires at once).
// Null if the event itself is over.
function remindAtFor(eventDate: string, now: number): number | null {
  const [y, m, d] = eventDate.split("-").map(Number);
  const eventDay = Date.UTC(y, m - 1, d);
  if (eventDay + DAY_MS <= now) return null; // the day is over
  return Math.max(eventDay - DAYS_BEFORE * DAY_MS + SEND_HOUR_UTC * 60 * 60 * 1000, now);
}

// "March 14" for the notification text.
function monthDay(eventDate: string) {
  const [y, m, d] = eventDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

// The wishlist behind an active share link (not revoked), or null.
async function wishlistForToken(ctx: QueryCtx, token: string) {
  const link = await ctx.db
    .query("shareLinks")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (link === null || link.revokedAt !== undefined) return null;
  return await ctx.db.get("wishlists", link.wishlistId);
}

async function findReminder(ctx: QueryCtx, userId: Id<"users">, wishlistId: Id<"wishlists">) {
  return await ctx.db
    .query("reminders")
    .withIndex("by_recipientUserId_and_wishlistId", (q) => q.eq("recipientUserId", userId).eq("wishlistId", wishlistId))
    .unique();
}

// Schedule (or reschedule) one reminder for the wishlist's current date.
// Deletes it if the wishlist no longer has an upcoming date.
async function schedule(ctx: MutationCtx, reminder: Doc<"reminders">, wishlist: Doc<"wishlists">) {
  if (reminder.scheduledId) await ctx.scheduler.cancel(reminder.scheduledId);
  const remindAt = wishlist.eventDate ? remindAtFor(wishlist.eventDate, Date.now()) : null;
  if (remindAt === null) {
    await ctx.db.delete("reminders", reminder._id);
    return;
  }
  const scheduledId = await ctx.scheduler.runAt(remindAt, internal.reminders.send, { reminderId: reminder._id });
  await ctx.db.patch("reminders", reminder._id, {
    occasion: wishlist.occasion ?? "Other",
    remindAt,
    status: "scheduled",
    scheduledId,
  });
}

// Called by wishlists.updateDetails when the owner changes the date.
export async function rescheduleForWishlist(ctx: MutationCtx, wishlist: Doc<"wishlists">) {
  const reminders = await ctx.db
    .query("reminders")
    .withIndex("by_wishlistId", (q) => q.eq("wishlistId", wishlist._id))
    .take(500);
  for (const reminder of reminders) await schedule(ctx, reminder, wishlist);
}

// For the shared wishlist page: can this viewer get a reminder, and do they
// have one? Null for signed-out viewers and the owner.
export const forSharedList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const wishlist = await wishlistForToken(ctx, token);
    if (wishlist === null || wishlist.ownerId === userId) return null;
    const owner = await ctx.db.get("users", wishlist.ownerId);
    const reminder = await findReminder(ctx, userId, wishlist._id);
    return {
      allowed: owner?.shareReminders !== false && wishlist.eventDate !== undefined,
      remindAt: reminder?.status === "scheduled" ? reminder.remindAt : null,
      sent: reminder?.status === "sent",
    };
  },
});

// "Remind me": schedule a reminder a week before the wishlist's date.
export const follow = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireActiveUser(ctx);
    const wishlist = await wishlistForToken(ctx, token);
    if (wishlist === null) throw new ConvexError("This wishlist isn't shared anymore.");
    if (wishlist.ownerId === userId) throw new ConvexError("This is your own wishlist.");
    const owner = await ctx.db.get("users", wishlist.ownerId);
    if (owner?.shareReminders === false) throw new ConvexError("Reminders are turned off for this wishlist.");
    if (!wishlist.eventDate || remindAtFor(wishlist.eventDate, Date.now()) === null) {
      throw new ConvexError("This wishlist doesn't have an upcoming date.");
    }

    let reminder = await findReminder(ctx, userId, wishlist._id);
    if (reminder === null) {
      const id = await ctx.db.insert("reminders", {
        wishlistId: wishlist._id,
        recipientUserId: userId,
        occasion: wishlist.occasion ?? "Other",
        remindAt: 0, // set by schedule() below
        status: "scheduled",
      });
      reminder = (await ctx.db.get("reminders", id))!;
    }
    await schedule(ctx, reminder, wishlist);
  },
});

// "Cancel reminder".
export const unfollow = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireActiveUser(ctx);
    const wishlist = await wishlistForToken(ctx, token);
    if (wishlist === null) return;
    const reminder = await findReminder(ctx, userId, wishlist._id);
    if (reminder === null) return;
    if (reminder.scheduledId) await ctx.scheduler.cancel(reminder.scheduledId);
    await ctx.db.delete("reminders", reminder._id);
  },
});

// Run by the scheduler at `remindAt`: leave the gift giver a notification
// that links back to the shared wishlist.
export const send = internalMutation({
  args: { reminderId: v.id("reminders") },
  handler: async (ctx, { reminderId }) => {
    const reminder = await ctx.db.get("reminders", reminderId);
    if (reminder === null || reminder.status === "sent") return;
    await ctx.db.patch("reminders", reminderId, { status: "sent", scheduledId: undefined });

    const wishlist = await ctx.db.get("wishlists", reminder.wishlistId);
    if (wishlist === null || !wishlist.eventDate) return;
    const owner = await ctx.db.get("users", wishlist.ownerId);
    if (owner?.shareReminders === false) return; // the owner turned reminders off
    const links = await ctx.db
      .query("shareLinks")
      .withIndex("by_wishlistId", (q) => q.eq("wishlistId", wishlist._id))
      .take(50);
    const link = links.find((l) => l.revokedAt === undefined);
    if (!link) return; // no longer shared

    const name = owner?.name?.split(" ")[0] ?? "Someone";
    const occasion = occasionPhrase(reminder.occasion);
    await ctx.db.insert("notifications", {
      userId: reminder.recipientUserId,
      kind: "reminder",
      title: `${name}'s ${occasion} is ${monthDay(wishlist.eventDate)}`,
      body: `See what's still on ${name}'s wishlist before someone else gets it.`,
      href: `/w/?t=${link.token}`,
      read: false,
    });
  },
});
