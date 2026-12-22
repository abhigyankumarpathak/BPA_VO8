// Wishly's taste model: vectors + logistic regression trained one tap at a
// time (online SGD). Plain TypeScript, shared by the Convex functions and the
// quiz page. See PLAN.md, Stage 4.
//
// - Every product is a vector over QUALITIES (how cozy, how techie, ...).
// - Every user has a taste vector over the same QUALITIES (tagScores) plus a
//   bias. Positive = likes it, negative = doesn't.
// - Predicted chance a user likes a product = sigmoid(bias + taste · product).
// - Each ♡ / swipe right (like) or "Not interested" / swipe left (dislike)
//   nudges the taste vector toward or away from that product's vector.

// The qualities (vector dimensions). Seed product tags use these names.
export const QUALITIES = [
  "cozy", "minimalist", "streetwear", "sporty", "artsy", "techie",
  "gaming", "music", "reading", "cooking", "outdoorsy", "travel",
  "wellness", "home", "jewelry", "games", "beauty", "pets",
] as const;
export type Quality = (typeof QUALITIES)[number];
export type Vector = Partial<Record<Quality, number>>;

// Quiz answers, each mapped to the quality it tells us about.
export const STYLE_OPTIONS = [
  { id: "cozy", label: "Cozy" },
  { id: "minimalist", label: "Minimalist" },
  { id: "streetwear", label: "Streetwear" },
  { id: "sporty", label: "Sporty" },
  { id: "artsy", label: "Artsy" },
  { id: "techie", label: "Techie" },
] as const satisfies readonly { id: Quality; label: string }[];

export const HOBBY_OPTIONS = [
  { id: "gaming", label: "Video games" },
  { id: "games", label: "Board games & puzzles" },
  { id: "music", label: "Music" },
  { id: "reading", label: "Reading" },
  { id: "cooking", label: "Cooking" },
  { id: "outdoorsy", label: "Outdoors" },
  { id: "travel", label: "Travel" },
  { id: "wellness", label: "Fitness & wellness" },
  { id: "home", label: "Decorating" },
  { id: "jewelry", label: "Jewelry & accessories" },
  { id: "beauty", label: "Beauty & skincare" },
  { id: "pets", label: "Pets" },
] as const satisfies readonly { id: Quality; label: string }[];

export const BUDGET_OPTIONS = [
  { id: "low", label: "Under $25", maxCents: 2500 },
  { id: "medium", label: "$25–$75", maxCents: 7500 },
  { id: "high", label: "$75+", maxCents: Infinity },
] as const;
export type Budget = (typeof BUDGET_OPTIONS)[number]["id"];

export function isQuality(value: string): value is Quality {
  return (QUALITIES as readonly string[]).includes(value);
}

// ---------- Product vectors ----------

// Seed products list their qualities with strengths from 0 to 1
// (convex/seedData.ts), e.g. { cozy: 1, home: 0.8 }. That is the vector.
// Products without strengths fall back to their tag order: the first tag is
// the main quality and later tags are weaker.
const TAG_STRENGTHS = [1.0, 0.7, 0.5];

export function productVector(product: { tags: string[]; qualities?: Record<string, number> }): Vector {
  const vector: Vector = {};
  if (product.qualities) {
    for (const [quality, strength] of Object.entries(product.qualities)) {
      if (isQuality(quality)) vector[quality] = Math.max(0, Math.min(1, strength));
    }
    return vector;
  }
  product.tags.filter(isQuality).forEach((tag, i) => {
    vector[tag] = TAG_STRENGTHS[Math.min(i, TAG_STRENGTHS.length - 1)];
  });
  return vector;
}

// ---------- Prediction ----------

export type Taste = { tagScores: Vector; bias: number };

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

// bias + taste · product (the "logit": any number; sigmoid turns it into a
// probability between 0 and 1).
export function logit(taste: Taste, product: Vector): number {
  let z = taste.bias;
  for (const [quality, strength] of Object.entries(product) as [Quality, number][]) {
    z += (taste.tagScores[quality] ?? 0) * strength;
  }
  return z;
}

// Predicted chance (0–1) that this user likes this product.
export function predict(taste: Taste, product: Vector): number {
  return sigmoid(logit(taste, product));
}

// The quality that pushes this product's score up the most, for a
// "Because you like cozy" label. Null if nothing pushes it up.
export function topReason(taste: Taste, product: Vector): Quality | null {
  let best: Quality | null = null;
  let bestContribution = 0;
  for (const [quality, strength] of Object.entries(product) as [Quality, number][]) {
    const contribution = (taste.tagScores[quality] ?? 0) * strength;
    if (contribution > bestContribution) {
      best = quality;
      bestContribution = contribution;
    }
  }
  return best;
}

// ---------- Learning (one SGD step of logistic regression) ----------

const LEARNING_RATE = 0.5;
// Each update also shrinks every weight a little (L2 regularization), so old
// signals slowly fade and no single tap dominates.
const SHRINK = 0.01;
const MAX_WEIGHT = 5;

// `liked` is the label: 1 for ♡ / swipe right, 0 for "Not interested" /
// swipe left. `weight` lets weaker signals (a quick swipe) count for less.
export function learn(taste: Taste, product: Vector, liked: 0 | 1, weight = 1): Taste {
  // The error: how wrong the prediction was. Big surprise = big update;
  // already-correct prediction = tiny update.
  const error = liked - predict(taste, product);
  const step = LEARNING_RATE * weight;

  const tagScores: Vector = {};
  for (const quality of QUALITIES) {
    const old = taste.tagScores[quality] ?? 0;
    const updated = old * (1 - step * SHRINK) + step * error * (product[quality] ?? 0);
    const clamped = Math.max(-MAX_WEIGHT, Math.min(MAX_WEIGHT, updated));
    if (Math.abs(clamped) > 1e-6) tagScores[quality] = round(clamped);
  }
  return { tagScores, bias: round(taste.bias + step * error) };
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

// ---------- Undo ----------

// What one learning step changed (after − before). Saved with each tap so
// un-♡ or "Undo" can take exactly that change back out.
export function difference(after: Taste, before: Taste): Taste {
  const tagScores: Vector = {};
  for (const quality of QUALITIES) {
    const d = (after.tagScores[quality] ?? 0) - (before.tagScores[quality] ?? 0);
    if (Math.abs(d) > 1e-6) tagScores[quality] = round(d);
  }
  return { tagScores, bias: round(after.bias - before.bias) };
}

// Take a saved change back out of the taste vector.
export function subtract(taste: Taste, change: Taste): Taste {
  const tagScores: Vector = {};
  for (const quality of QUALITIES) {
    const value = (taste.tagScores[quality] ?? 0) - (change.tagScores[quality] ?? 0);
    const clamped = Math.max(-MAX_WEIGHT, Math.min(MAX_WEIGHT, value));
    if (Math.abs(clamped) > 1e-6) tagScores[quality] = round(clamped);
  }
  return { tagScores, bias: round(taste.bias - change.bias) };
}

// ---------- Starting point from the quiz ----------

// Each quality picked in the quiz starts at +1 (a mild "likes this").
export function tasteFromQuiz(styles: Quality[], hobbies: Quality[]): Taste {
  const tagScores: Vector = {};
  for (const quality of new Set([...styles, ...hobbies])) tagScores[quality] = 1;
  return { tagScores, bias: 0 };
}

// Ranking penalty (in logit units) for products above the user's budget, so
// they sink in the feed instead of disappearing.
export const OVER_BUDGET_PENALTY = 1.5;

export function overBudget(budget: Budget, priceCents: number): boolean {
  const option = BUDGET_OPTIONS.find((b) => b.id === budget)!;
  return priceCents > option.maxCents;
}
