# Paid plans for the Wardrobe

## What people will get

| Plan | Price | Daily allowance (UK day) |
|---|---|---|
| Free | £0 | 3 new wardrobe items and 1 try-on photo |
| Plus | £3.99 a month | 15 creations |
| Pro | £4.99 a month | 20 creations |

A "creation" is one new wardrobe item (scanned or added without a photo) or one try-on photo (picked by hand or Surprise me). On paid plans they share one daily allowance. Check a size and Find my size stay free and unlimited. Plan names "Plus" and "Pro" are my suggestion and easy to change.

## What changes in the app

1. Turn on payments with Stripe. A short form opens in chat for your email, name and business name. It starts in test mode, so no real money moves.
2. Create the two monthly plans (£3.99 and £4.99) in Stripe, with Stripe handling tax, fraud, disputes and payment support for buyers (an extra 3.5% per payment on top of Stripe's normal fees; can be switched off later). This assumes your business is in the UK, which the setup form confirms.
3. Wardrobe page:
   - The counter shows what is left today for the person's plan, for example "2 of 3 items and 1 try-on left today" or "11 of 15 creations left today".
   - When the allowance is used up, the add and try-on buttons switch off and an "Upgrade" card shows both plans with a button to pay.
   - Paying members see their plan name and a "Manage subscription" link to change plan, update their card or cancel.
4. After paying, the person returns to the wardrobe with their new allowance active. Cancelling keeps the plan until the paid month ends, then returns them to Free.
5. Limits are enforced on your account's side as well as on the buttons, so they cannot be bypassed.

## Not included

- The phone app: Apple and Google require their own in-app purchases for subscriptions, so paying happens on the website only for now. A subscriber who signs in on the phone would still get their allowance once the phone app has sign-in.
- Yearly plans, free trials and discount codes.

## Going live

Everything is built and tested in test mode with a test card. To take real money you claim and verify the Stripe account (identity and bank details), then we switch to live.

## Technical details

- Current state (checked): the only limit is the `wardrobe_daily_limit` trigger on `wardrobe_items` (5 inserts per Europe/London day); try-on photos are not counted anywhere; no payment code exists.
- New table `subscriptions` (user_id, stripe customer and subscription ids, plan `plus`/`pro`, status, current_period_end, environment); users can read only their own row; written only by the webhook.
- New table `tryon_usage` (user_id, created_at) with own-row read; rows inserted server-side by `/api/wardrobe/outfit` before generation.
- Replace the trigger function so the daily cap comes from the user's active plan: Free = 3 items; Plus/Pro = 15/20 across items plus try-on rows. `/api/wardrobe/outfit` checks the same allowance (Free = 1 try-on) and returns a clear "limit reached" response. One shared SQL function `wardrobe_allowance(user_id)` used by both paths and by the page counter.
- Server routes: bearer-verified checkout and customer-portal routes; a signature-verified Stripe webhook under `src/routes/api/public/` that keeps `subscriptions` in sync (created, updated, deleted).
- Checkout sessions use `managed_payments: { enabled: true }`; each product gets a matching Stripe tax code.
- Account deletion also cancels any active subscription and removes the new rows.
- Tests: one per rule (Free 3 items, Free 1 try-on, Plus 15 combined, Pro 20 combined), then a test-mode checkout run through the wardrobe page.
- Memory: the old "5 items a day" rule is replaced by the table above.
