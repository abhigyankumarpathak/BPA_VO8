# Wishly

Wishly is a website that learns what you like and recommends products. It also gives you a wishlist you can share for gift-giving. It launches first in the Wilmington, Delaware area.

This is our team's entry for the BPA V08 Virtual Start-up Enterprise event.

**Team:** Gokul Patibandla (CEO), Abhigyan Pathak (CTO), Ayaan Shameem (COO), Dylan Guo (CFO)

## What it does

- **Taste quiz** at sign-up (style, hobbies, budget) builds your starting taste profile.
- **Home feed:** an endless grid of product cards. ♡ saves an item and "Not interested" hides it, and both teach the recommendations.
- **Local Picks:** a row of products from Wilmington-area shops.
- **Shareable wishlist:** private until you share the link. Friends and family don't need an account to see it, and they can mark items as bought without you seeing.
- **Price-drop alerts** and **birthday/holiday reminders**.
- **Premium** ($1.99/month) removes sponsored items.

Users must be 13 or older. Users under 18 need a parent's approval.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript + Tailwind CSS
- [Convex](https://convex.dev) for the database and server functions, and Convex Auth for accounts
- [Render](https://render.com) for hosting (see `render.yaml`)

## Running it locally

```bash
npm install
npx convex dev          # first run: pick team abhigyan-pathak, project bpa-vo8
npx convex run seed:run # in a second terminal: loads the 300 placeholder products, Local Picks and sponsored listings (safe to re-run)
npm run dev             # then open http://localhost:3000
```

`npx convex dev` writes `.env.local` with the Convex connection details. It is ignored by git, so never commit it.

The build plan is in [PLAN.md](PLAN.md), and the project rules are in [CLAUDE.md](CLAUDE.md).

The script for the live demo in our presentation is in [DEMO.md](DEMO.md).
