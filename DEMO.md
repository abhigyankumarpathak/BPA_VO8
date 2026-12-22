# Wishly live demo script

For the 10-minute BPA presentation (then 5 minutes of judges' questions).
The demo takes about **3½ minutes**, so the rest of the time is for the
business plan. Practice it until it fits. The site is a prop: judges score
the presentation, not the website itself, so every demo step should back up
something you say about the business.

Live site: https://wishly-y4vb.onrender.com

## Before the presentation (the day before)

1. **Load the products** (only needed once, or after editing `convex/seedData.ts`):
   `npx convex run seed:run --prod`
2. **Make three accounts** on the live site (sign-up → quiz). Any adult birthday works.
   - **Maya**: the main demo user. Take the quiz (Cozy + Music + Reading, budget "Under $25"). ♡ about 5 things. On **Wishlist**, set occasion Birthday with a date about **3 weeks away**, then tap **Share wishlist** and copy the link.
   - **Sam**: a gift giver. Just sign up and take the quiz.
   - **Fresh**: sign up but **don't** take the quiz. You take it live.
3. **Make yourself an admin** (use your own username):
   `npx convex run admin:setAdmin '{"username": "YOUR_USERNAME"}' --prod`
4. **Set up the windows**, all zoomed to about 125% so judges can read them:
   - Window A: logged in as **Fresh**.
   - Window B (a private/incognito window): logged in as **Sam**, with Maya's share link open.
   - Window C (another browser, e.g. Safari if A is Chrome): logged in as **Maya**.
   - Your admin account goes in whichever window you can switch to quickly. You can log Fresh out and log in as admin.
5. **Record a backup video** of the whole demo. If the Wi-Fi or the site fails during the live video, play the recording instead.

> The site is hosted on a free plan. Open it once a few minutes before
> presenting so everything is loaded and quick.

## The script

| Time | Do this | Say this (in your own words) |
|---|---|---|
| 0:00 | Window A (Fresh). Open **/quiz**. Pick 2 styles, 2 hobbies, a budget. Tap **See my picks**. | "Every new user starts with a one-minute taste quiz: styles, hobbies, budget. Wishly turns that into a taste profile." |
| 0:30 | Feed appears. Point at the small line under a few cards. | "Every card says *why* it's here: 'Because you like cozy.' Products and prices are placeholders for the demo." |
| 0:45 | Point at card 5, labeled **Sponsored**. | "This is how brands pay us. Sponsored items only show if they match your taste, always carry a label, and never more than 1 in 10 cards." |
| 1:00 | Scroll to **Local Picks**. | "Wilmington shops pay for this row. It's how we start local." |
| 1:10 | Tap ♡ on two cards, **Not interested** on one, then **Undo**. | "Every tap teaches the model, and mistakes are one tap to undo." |
| 1:25 | Open **Refine taste**. Swipe 4–5 cards, drag one halfway and let it spring back. | "If the feed feels off, a quick swipe session fixes it. It shows the products Wishly is least sure about, so each swipe teaches it the most." |
| 1:50 | Open **Settings → Your taste**. | "This is the actual taste vector: the numbers the model learned from those taps." |
| 2:05 | Switch to the admin window: **Admin**. Show the totals. Under **Demo: price drop**, pick a product Maya ♡'d and has **Alert me** on, and lower its price. | "Brands and shops only ever see totals like views and clicks, never who. Now watch a price drop…" |
| 2:30 | Window C (Maya): the **Alerts** badge shows 1. Open it. | "…Maya gets an alert instantly. In the real product this happens when store prices change." |
| 2:45 | Window B (Sam, on Maya's shared list). Tap **Mark as bought** on one item and type "Sam". Tap **Remind me in Wishly**. | "Maya shared her wishlist with one link. No account needed to view it. Sam marks a gift as bought so nobody doubles up, and gets a reminder a week before Maya's birthday." |
| 3:05 | Window C (Maya): open **Wishlist**. | "Maya can't see what was bought. The surprise is safe." |
| 3:15 | Any window: **Premium** → **Go Premium** → **Confirm**. | "For $1.99 a month Premium removes sponsored items. This checkout is a demo; no payment is taken." |
| 3:30 | Done. Back to the slides. | |

For **Alert me** to work at 2:05, tap it on one of Maya's ♡ items while setting up, and remember which one.

## If something goes wrong

- **A page is stuck on "Loading…":** refresh once. If it's still stuck, switch to the backup video.
- **No Sponsored card at spot 5:** sponsored cards only show when they match the quiz. Pick broader quiz answers (e.g. Sporty + Techie + Music), or just skip that line.
- **Price-drop alert didn't arrive:** check that Maya has **Alert me** on for that product and that **Settings → Price-drop alerts** is on. The new price must be lower than the old one.

## Likely judges' questions about the site

- **How does it learn my taste?** Every product has a vector of 18 qualities (cozy, techie, sporty…). Each user has a taste vector over the same qualities. The chance you'll like a product is `sigmoid(taste · product)`: logistic regression. Every ♡, "Not interested" or swipe nudges your taste vector one small step toward the right answer: stochastic gradient descent. About 1 card in 10 is a less-certain pick, so Wishly keeps learning instead of showing the same kind of thing forever.
- **How do you protect teens?** You must be 13+. Under-18 accounts don't work until a parent approves them. We never sell data, and brands only see totals.
- **How do you make money?** Sponsored items, paid Local Picks, and Premium at $1.99/month. A real launch would add affiliate commissions on "Buy" (see the financial section of the business plan).
- **Why emoji instead of photos?** It's a demo with made-up products. We avoided using anyone else's product photos.
- **What's it built with?** Next.js and TypeScript for the website, Convex for the database and server functions, hosted on Render.

## After rehearsals

Practice runs change Maya's taste and the listing totals. That's fine; they're
real numbers from your own testing. To start clean, make new demo accounts.
