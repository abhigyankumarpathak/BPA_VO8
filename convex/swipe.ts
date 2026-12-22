// "Refine my taste" swipe mode: short sessions of products the taste model
// is least sure about, so each swipe teaches it the most. The swipes
// themselves are saved with taste.recordSignal (swipeRight / swipeLeft).
import { mutation } from "./_generated/server";
import { doubt, scoreCatalog, type Scored } from "./taste";
import { requireActiveUser } from "./users";

export const SESSION_SIZE = 20;
// At most this many cards from one category per session, for variety.
const MAX_PER_CATEGORY = 3;

// Deal a new session of up to 20 cards. A mutation rather than a query so
// the deck stays fixed while the user swipes (a query would re-run after
// every swipe and reshuffle the cards) and so it may use randomness.
export const deck = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireActiveUser(ctx);
    const { scored } = await scoreCatalog(ctx, userId);

    // Most uncertain first, plus a little randomness so every session is
    // different even when the model hasn't changed.
    const shuffled = scored
      .map((item) => ({ item, key: doubt(item) + Math.random() * 0.15 }))
      .sort((a, b) => a.key - b.key)
      .map(({ item }) => item);

    const perCategory = new Map<string, number>();
    const picked: Scored[] = [];
    for (const item of shuffled) {
      if (picked.length === SESSION_SIZE) break;
      const count = perCategory.get(item.product.category) ?? 0;
      if (count >= MAX_PER_CATEGORY) continue;
      perCategory.set(item.product.category, count + 1);
      picked.push(item);
    }

    return picked.map(({ product }) => ({
      productId: product._id,
      name: product.name,
      category: product.category,
      emoji: product.emoji ?? null,
      description: product.description,
      bestPriceCents: product.bestPriceCents,
    }));
  },
});
