# Wishly — Project Guide for Claude Code

**Always follow SKILL.md.** Read it at the start of every session and follow it at all times, for every task. If SKILL.md and this file ever conflict, stop and ask before continuing.

## What we're building
Wishly is a website (phone app comes later) that learns what a user likes and recommends products, plus a shareable wishlist for gift-giving. It launches in the Wilmington, Delaware area. This is the team's BPA V08 Virtual Start-up Enterprise entry.

Team: Gokul Patibandla (CEO), Abhigyan Pathak (CTO), Ayaan Shameem (COO), Dylan Guo (CFO).

## Core features
- **Taste quiz** at sign-up: style, hobbies, budget → starting taste profile.
- **Home feed**: endless-scroll grid of product cards, similar to the YouTube home page with products instead of videos. Each card shows a photo, the name and the best price, plus a ♡ (save) button and a "Not interested" button. Both feed the recommendations.
- **"Local Picks" row** in the feed: paid listings from Wilmington-area shops.
- **Sponsored products**: shown only if they match the user's taste, always labeled "Sponsored", capped at most 1 in every 10 cards. Premium users see none.
- **Refine-my-taste swipe mode**: optional left/right swipe session for when the feed feels off.
- **Product page**: details and best price across stores; "Buy" goes out through an affiliate link.
- **Wishlist**: private by default; shared by a link that works without an account. Gift givers can mark an item as "bought". That status is hidden from the wishlist owner.
- **Price-drop alerts** and **birthday/holiday reminders**.
- **Premium**: $1.99/month, removes sponsored items.

## Rules
- Ages 13+ only. Users under 18 need parent approval (an email link to the parent) before their account is active.
- Never sell or expose individual user data. Brands only ever see aggregate numbers.
- Sponsored and Local Picks items must always carry a visible label.
- Wishly is a BPA demo only, not a real launch. Products are permanent placeholders: made-up items, stores and prices from `convex/seedData.ts`, with emoji instead of photos. Never scrape store websites or use real product photos.
- Keep secrets (deploy keys, API keys) in `.env.local` or the Render/Convex dashboards, never in commits.

## Tech stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Convex for the database, server functions and file storage
  - Team: `abhigyan-pathak`, project: `bpa-vo8`, deployment: `courteous-dog-809`
  - Schema in `convex/schema.ts`; one Convex function file per feature (e.g. `convex/feed.ts`, `convex/wishlists.ts`)
  - Always add indexes for queries; never `.filter()` over a whole table
- Convex Auth (`@convex-dev/auth`) for accounts
- Render for hosting the website, defined in `render.yaml`
- Keep dependencies minimal; ask before adding a new one.

## Working style
- Small, focused changes. One feature or fix per commit.
- Run `npm run lint` and `npm run build` before saying a task is done.
- Explain any non-obvious code in a short comment. The team needs to understand and present every part of it.
- Follow the stages in PLAN.md in order unless told otherwise. Keep placeholders from Stage 2 clearly marked (`// TODO: Stage N`) until their stage replaces them.

## Commits
- Commit under the user's own git identity. Do not add Co-Authored-By lines.
- Add "Assisted by Claude" to the commit message only on small commits, about once every 5–6 pushes. All other commits have no AI attribution line.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
