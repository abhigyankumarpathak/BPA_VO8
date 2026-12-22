// The Wishly database: every table, its fields, and the indexes our queries use.
//
// Conventions:
// - Money is stored as whole cents (1999 = $19.99) so math never hits
//   floating-point rounding errors.
// - Convex adds `_id` and `_creationTime` to every row automatically, so tables
//   only get their own timestamp fields for times that differ from "created".
// - Every lookup has an index (named by_<fields>). We never scan a whole table.
// - Sign-in sessions are stored by the Convex Auth component in its own tables
//   (added in Stage 3). It never reads or writes the `users` table below; it
//   only keeps the `_id` our sign-up code creates there.
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ---------- Accounts ----------

  // One row per Wishly account. The username and password live in Convex
  // Auth's own tables, which are the one source of truth for them.
  users: defineTable({
    // Filled in by users.completeProfile right after sign-up.
    name: v.optional(v.string()),
    // "YYYY-MM-DD". Used for the 13+ age check, parent approval for under-18s,
    // and the owner's birthday reminder.
    birthDate: v.optional(v.string()),
    // needsProfile → (under 18) pendingParentApproval → active or parentDenied.
    // Only "active" accounts can use the app.
    status: v.union(
      v.literal("needsProfile"),
      v.literal("pendingParentApproval"),
      v.literal("parentDenied"),
      v.literal("active"),
    ),
    // Admins manage Local Picks and sponsored listings. Set by hand in the
    // Convex dashboard.
    isAdmin: v.optional(v.boolean()),
    // Settings → Notifications. Missing means on.
    priceDropAlerts: v.optional(v.boolean()), // tell me when a watched price drops
    shareReminders: v.optional(v.boolean()), // let people I share with get reminders
  }),

  // A parent-approval request for an under-18 user. The parent opens a link
  // containing `token` to approve or deny the account. For now the link is
  // shown on screen; later it's emailed to parentEmail.
  parentApprovals: defineTable({
    userId: v.id("users"),
    parentEmail: v.string(),
    token: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("denied"),
    ),
    decidedAt: v.optional(v.number()),
  })
    .index("by_token", ["token"])
    .index("by_userId", ["userId"]),

  // Premium ($1.99/month, no sponsored items). One row per user who has ever
  // subscribed; the demo uses a fake checkout.
  subscriptions: defineTable({
    userId: v.id("users"),
    status: v.union(v.literal("active"), v.literal("canceled")),
    // Premium lasts until this time; renewal pushes it forward a month.
    currentPeriodEnd: v.number(),
  })
    .index("by_userId", ["userId"])
    // Counting active Premium members for the admin page.
    .index("by_status", ["status"]),

  // ---------- Taste ----------

  // What a user likes. Starts from the sign-up quiz and then changes with
  // every save, "Not interested" and swipe.
  tasteProfiles: defineTable({
    userId: v.id("users"),
    // Quiz answers, e.g. styles: ["cozy", "minimalist"], hobbies: ["gaming"].
    styles: v.array(v.string()),
    hobbies: v.array(v.string()),
    budget: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    // The taste vector: a learned weight per quality, e.g. { cozy: 1.4,
    // sporty: -0.6 }. Positive = show more like this, negative = show less.
    // See convex/lib/taste.ts for the model.
    tagScores: v.record(v.string(), v.number()),
    // The model's starting tilt toward "likes" or "dislikes" overall.
    bias: v.number(),
  }).index("by_userId", ["userId"]),

  // Every ♡ save, "Not interested" and swipe. One table for all of them so the
  // recommendation score can read a user's whole history in one query.
  interactions: defineTable({
    userId: v.id("users"),
    productId: v.id("products"),
    kind: v.union(
      v.literal("save"),
      v.literal("notInterested"),
      v.literal("swipeRight"),
      v.literal("swipeLeft"),
    ),
    // Exactly how this tap changed the taste vector, so undoing it can take
    // that change back out (see convex/lib/taste.ts). Missing if the user
    // hadn't taken the quiz yet.
    change: v.optional(
      v.object({ tagScores: v.record(v.string(), v.number()), bias: v.number() }),
    ),
  })
    // Has this user already reacted to this product?
    .index("by_userId_and_productId", ["userId", "productId"])
    // e.g. all of a user's saves.
    .index("by_userId_and_kind", ["userId", "kind"])
    // Aggregate counts for brands (never who did it).
    .index("by_productId_and_kind", ["productId", "kind"]),

  // A user's feed, ranked by the taste model when they open it (feed.refresh)
  // and then read 20 at a time. Storing the order keeps cards from jumping
  // around while the user taps ♡ / "Not interested".
  feedItems: defineTable({
    userId: v.id("users"),
    position: v.number(), // 0 = top of the feed
    productId: v.id("products"),
    reason: v.optional(v.string()), // the quality behind "Because you like …"
    explore: v.boolean(), // a less-certain pick, to keep learning
    // Set when this slot is a paid "Sponsored" card (max 1 in every 10).
    sponsoredId: v.optional(v.id("sponsoredListings")),
  }).index("by_userId_and_position", ["userId", "position"]),

  // ---------- Catalog ----------

  // Made-up placeholder products for the BPA demo (convex/seedData.ts).
  products: defineTable({
    name: v.string(),
    description: v.string(),
    category: v.string(),
    // Taste tags matched against tasteProfiles, strongest first, e.g. ["cozy", "home"].
    tags: v.array(v.string()),
    // The product's taste vector: each quality's strength from 0 to 1,
    // e.g. { cozy: 1, home: 0.8 }. Optional so older rows still load.
    qualities: v.optional(v.record(v.string(), v.number())),
    // Stands in for a product photo (shown on a colored tile).
    emoji: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    // Lowest price across all stores, copied here so feed cards don't have to
    // look up every store. Whoever writes storePrices must keep it in sync.
    bestPriceCents: v.number(),
  })
    .index("by_name", ["name"]) // lets the seed update products in place
    .index("by_category", ["category"])
    .index("by_category_and_bestPriceCents", ["category", "bestPriceCents"]),

  // One row per (tag, product) pair. Convex can't index the items inside an
  // array like products.tags, so "find products tagged cozy" (feed, sponsored
  // matching) reads this table instead. Keep it in sync with products.tags.
  productTags: defineTable({
    tag: v.string(),
    productId: v.id("products"),
  })
    .index("by_tag", ["tag"])
    .index("by_productId", ["productId"]),

  // One product's price at one store. The product page compares these.
  storePrices: defineTable({
    productId: v.id("products"),
    storeName: v.string(),
    priceCents: v.number(),
    // Where "Buy" goes: an affiliate link once approved, a placeholder for now.
    url: v.string(),
  })
    // Sorted by price, so the first row is the best price.
    .index("by_productId_and_priceCents", ["productId", "priceCents"]),

  // ---------- Wishlists and gifting ----------

  wishlists: defineTable({
    ownerId: v.id("users"),
    title: v.string(),
    // The occasion and its "YYYY-MM-DD" date (birthday, holiday), shown to
    // gift givers and used for reminders.
    occasion: v.optional(v.string()),
    eventDate: v.optional(v.string()),
  }).index("by_ownerId", ["ownerId"]),

  wishlistItems: defineTable({
    wishlistId: v.id("wishlists"),
    productId: v.id("products"),
    note: v.optional(v.string()),
  })
    .index("by_wishlistId", ["wishlistId"])
    .index("by_wishlistId_and_productId", ["wishlistId", "productId"]),

  // A wishlist is private until it has a share link. Anyone with the link's
  // token can view it, no account needed. Revoking makes it private again.
  shareLinks: defineTable({
    wishlistId: v.id("wishlists"),
    token: v.string(),
    revokedAt: v.optional(v.number()),
  })
    .index("by_token", ["token"])
    .index("by_wishlistId", ["wishlistId"]),

  // A gift giver marked an item as bought. Owner-facing queries must never
  // read this table, so the surprise stays a surprise.
  boughtMarks: defineTable({
    wishlistId: v.id("wishlists"),
    wishlistItemId: v.id("wishlistItems"),
    // Gift givers may not have an account, so they just type a name.
    buyerName: v.string(),
    buyerUserId: v.optional(v.id("users")),
  })
    .index("by_wishlistId", ["wishlistId"])
    .index("by_wishlistItemId", ["wishlistItemId"]),

  // ---------- Revenue ----------

  // Paid placements from brands. Shown only to non-Premium users whose taste
  // matches `targetTags`, always labeled "Sponsored", max 1 per 10 cards.
  sponsoredListings: defineTable({
    productId: v.id("products"),
    brandName: v.string(),
    targetTags: v.array(v.string()),
    status: v.union(v.literal("active"), v.literal("paused")),
    endsAt: v.optional(v.number()),
    // Aggregate totals only; brands never see individual users.
    impressions: v.number(),
    clicks: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_productId", ["productId"]),

  // Paid listings from Wilmington-area shops, shown in the labeled
  // "Local Picks" row of the feed.
  localPicks: defineTable({
    productId: v.id("products"),
    shopName: v.string(),
    shopAddress: v.string(),
    status: v.union(v.literal("active"), v.literal("paused")),
    endsAt: v.optional(v.number()),
    impressions: v.number(),
    clicks: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_productId", ["productId"]),

  // ---------- Retention ----------

  // A birthday/holiday reminder for a signed-in gift giver who tapped "Remind
  // me" on a shared wishlist. A scheduled Convex function (reminders.send)
  // runs at `remindAt` and leaves them an in-app notification. (The demo has
  // no email; givers without an account can add the date to their calendar.)
  reminders: defineTable({
    wishlistId: v.id("wishlists"),
    recipientUserId: v.id("users"),
    occasion: v.string(), // e.g. "Birthday", "Christmas"
    remindAt: v.number(), // when to remind (ms since 1970)
    status: v.union(v.literal("scheduled"), v.literal("sent")),
    // The pending scheduled function, so it can be canceled if the date changes.
    scheduledId: v.optional(v.id("_scheduled_functions")),
  })
    .index("by_wishlistId", ["wishlistId"])
    .index("by_recipientUserId_and_wishlistId", ["recipientUserId", "wishlistId"]),

  // "Tell me when this product drops in price."
  priceAlerts: defineTable({
    userId: v.id("users"),
    productId: v.id("products"),
    // The best price when the alert was set (or last fired); a lower price
    // than this triggers the alert.
    lastSeenPriceCents: v.number(),
    lastNotifiedAt: v.optional(v.number()),
  })
    .index("by_userId", ["userId"])
    // When a product's price changes, find everyone watching it.
    .index("by_productId", ["productId"])
    .index("by_userId_and_productId", ["userId", "productId"]),

  // In-app messages: price drops and gift reminders. Shown on the Alerts page,
  // with an unread count on the nav.
  notifications: defineTable({
    userId: v.id("users"),
    kind: v.union(v.literal("priceDrop"), v.literal("reminder")),
    title: v.string(),
    body: v.string(),
    href: v.optional(v.string()), // where tapping it goes
    read: v.boolean(),
  })
    .index("by_userId", ["userId"]) // newest first with .order("desc")
    .index("by_userId_and_read", ["userId", "read"]),
});
