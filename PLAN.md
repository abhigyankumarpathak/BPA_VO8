# Wishly — Build Plan (Claude Code)

Goal: a working demo website in time for the BPA presentation. The business plan PDF is due Jan 15, 2027; the demo can keep improving after that, up to the presentation.

## Stage 1 — GitHub, Render and the Convex database
- Create the GitHub repo; add CLAUDE.md, PLAN.md, `.gitignore` (include `.env*`), and README.
- Create the Next.js + TypeScript + Tailwind project.
- Connect Convex: run `npx convex dev` and choose the existing project `bpa-vo8` (team `abhigyan-pathak`), so local development uses the `courteous-dog-809` deployment. This writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` to `.env.local`.
- Add the Convex provider to the Next.js app.
- Write the full schema in `convex/schema.ts`: users, parent approvals, taste profiles, products, store prices, likes / not-interested / swipes, wishlists, share links, "bought" marks, sponsored listings, Local Picks listings, premium status, reminders, price alerts. Add indexes for every lookup.
- Add a Convex seed function with placeholder products.
- Write `render.yaml` (Render Blueprint):
  - One web service for the Next.js app.
  - Build: `npm install && npx convex deploy --cmd 'npm run build'` (deploys Convex functions, then builds the site with the right Convex URL).
  - Start: `npm start`.
  - `CONVEX_DEPLOY_KEY` as an environment variable marked `sync: false` (a production deploy key from the Convex dashboard, set in Render, never committed).
- Connect the repo to Render and deploy, so every push to `main` updates the live site.

## Stage 2 — Full outline with placeholders
Build every page and navigation link with simple placeholder content, so the whole site can be clicked through end to end:
- Landing page
- Sign up / log in / parent-approval page
- Taste quiz (placeholder questions)
- Home feed (static grid of placeholder cards with ♡ and "Not interested" buttons; a "Local Picks" row; a "Sponsored" label on one card)
- Swipe mode (placeholder cards)
- Product page (placeholder price table, "Buy" button)
- Wishlist page and shared-wishlist page (with "Mark as bought")
- Premium page
- Settings / notifications page
- Admin page for Local Picks and sponsored listings

## Stage 3 — Accounts
- Real sign up / log in with Convex Auth (email + password).
- Age check: under 13 blocked; 13–17 sends a parent-approval email, and the account stays locked until it's approved.
- Decision (Dec 2026): no email yet (sending needs Resend + a domain we own). For now accounts use username + password, and the parent-approval link is shown on the teen's screen instead of emailed. Switch to email + password and emailed approval links once we have a domain.

## Stage 4 — Taste quiz and recommendations
- Real quiz questions → tags saved to the taste profile.
- Recommendation score: tag matches + ♡ saves − "Not interested" signals.
- **Taste is vector-based (team decision, Dec 2026).** Each product gets a set of qualities (cozy, sporty, techie, minimalist, …), each with a strength from 0 to 1. Together these form the product's vector. Each user has a taste vector over the same qualities (`tasteProfiles.tagScores`), started from the quiz.
  - **Learning (proposed): logistic regression, trained one tap at a time.** Predicted chance of liking = sigmoid(taste · product). After each signal (♡ / swipe right = like, "Not interested" / swipe left = dislike), nudge the taste vector: `taste += rate × (actual − predicted) × product`. It learns more from surprises and barely changes when it was already right.
  - **Feed ranking:** sort by predicted chance of liking, filtered by budget, and skip anything already reacted to. Mix in a few less-certain items (about 1 in 10) so the feed doesn't get stuck in one style. This also chooses the swipe-mode cards (Stage 6).
  - **Scale:** with ~50 seed products, score every product in a bounded query. With a real catalog, add a Convex vector index on product vectors for fast top-K lookup.
  - **Later (after BPA, needs many users):** add "people like you also liked" (collaborative filtering), and/or text embeddings of product descriptions so new products get vectors automatically.

## Stage 5 — Home feed and product page
- Feed reads from Convex with infinite scroll (Convex paginated queries, 20 cards at a time).
- ♡ and "Not interested" update the profile.
- Product page shows seeded prices across stores and a placeholder affiliate link.

## Stage 6 — Swipe mode
- "Refine my taste" swipe mode (left/right, keyboard arrows on desktop) updating the same scores.
- Sessions of 20 cards, then "Your feed is updated" with a "Keep going" option. Cards are products the user hasn't reacted to yet, favoring tags Wishly is least sure about, so each session is different.

## Stage 7 — Wishlist and gifting
- Saved items → wishlist, private by default.
- Share link works without an account; gift givers can mark items "bought", hidden from the owner.

## Stage 8 — Revenue features (demo level)
- Sponsored items: taste-matched, labeled, max 1 per 10 cards; hidden for Premium.
- Local Picks row driven by the admin page.
- Premium toggle (fake checkout for the demo).

## Stage 9 — Retention and polish
- Birthday/holiday reminder emails (Convex scheduled functions) to people a wishlist was shared with.
- Price-drop alert (demo: change a seeded price → alert fires).
- Mobile-friendly layout, loading and empty states.
- Short demo script for the 10-minute presentation.

## Later (after BPA)
- Real affiliate catalogs once approved; real payments for Premium; phone app.