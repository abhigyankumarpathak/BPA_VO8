/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as alerts from "../alerts.js";
import type * as auth from "../auth.js";
import type * as feed from "../feed.js";
import type * as lib_age from "../lib/age.js";
import type * as lib_occasion from "../lib/occasion.js";
import type * as lib_taste from "../lib/taste.js";
import type * as listings from "../listings.js";
import type * as parentApprovals from "../parentApprovals.js";
import type * as premium from "../premium.js";
import type * as products from "../products.js";
import type * as reminders from "../reminders.js";
import type * as seed from "../seed.js";
import type * as seedData from "../seedData.js";
import type * as swipe from "../swipe.js";
import type * as taste from "../taste.js";
import type * as users from "../users.js";
import type * as wishlists from "../wishlists.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  alerts: typeof alerts;
  auth: typeof auth;
  feed: typeof feed;
  "lib/age": typeof lib_age;
  "lib/occasion": typeof lib_occasion;
  "lib/taste": typeof lib_taste;
  listings: typeof listings;
  parentApprovals: typeof parentApprovals;
  premium: typeof premium;
  products: typeof products;
  reminders: typeof reminders;
  seed: typeof seed;
  seedData: typeof seedData;
  swipe: typeof swipe;
  taste: typeof taste;
  users: typeof users;
  wishlists: typeof wishlists;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
