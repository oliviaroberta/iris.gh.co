# Payments setup (Paystack mobile money)

Checkout is built and tested against a simulated Paystack. To switch it on, follow these steps.

## How it works

1. The customer fills in delivery details at `/checkout` and taps **Pay with Mobile Money**.
2. A popup asks for the mobile money number and network (MTN, Telecel, AirtelTigo).
3. `api/checkout/charge.js` checks the bag against `src/data/catalog.js`, so prices always come
   from the server and never from the browser. It saves the order to Airtable as *Awaiting payment*,
   then asks Paystack to send a prompt to the phone.
4. The customer enters their PIN on their phone. If the network first texts a code, the popup asks for it
   (`api/checkout/otp.js`).
5. The page checks `api/checkout/status.js` every 5 seconds. Paystack must confirm the payment, and the
   amount must match the order, before the order counts as paid. The order is then marked *Paid* in
   Airtable, the bag is cleared and the customer sees their reference.
6. `api/paystack-webhook.js` also marks the order *Paid* if the customer closed the page before
   confirmation.

## 1. Paystack keys (Vercel → Settings → Environment Variables)

| Name | Value |
|---|---|
| `PAYSTACK_SECRET_KEY` | `sk_test_...` for testing; `sk_live_...` once Paystack approves the account |

Paystack dashboard → Settings → API Keys & Webhooks. Never put the secret key in the code or in chat.
Until this is set, checkout shows "Online payment is not switched on yet".

## 2. Webhook (Paystack dashboard → Settings → API Keys & Webhooks)

Webhook URL: `https://YOUR-DOMAIN/api/paystack-webhook`
(for now: `https://iris-gh-co.vercel.app/api/paystack-webhook`). Set it separately for Test and Live mode.

## 3. Airtable orders (optional, recommended)

| Name | Value |
|---|---|
| `AIRTABLE_TOKEN` | Personal access token with `data.records:read` and `data.records:write` on the base |
| `AIRTABLE_BASE_ID` | Starts with `app...` (from the base URL) |
| `AIRTABLE_ORDERS_TABLE` | Optional, defaults to `Orders` |

Create a table called **Orders** with these fields (names must match exactly):

Reference (primary, single line text) · Status (single select: Awaiting payment, Paid, Failed) ·
Customer name · Email · Phone · Delivery area · Address · GPS address · Notes · Items (long text) ·
Subtotal (number) · Discount code · Discount (number) · Total (number) · MoMo number · MoMo network ·
Paid at (date with time) · Payment message (long text)

Without these variables, checkout still works and Paystack's dashboard is the record of payments.

## 4. Redeploy and test

After adding variables, redeploy in Vercel (Deployments → ⋯ → Redeploy).
In test mode, Paystack's test MoMo number is `055 123 4987` (MTN), which needs no PIN.

## Things to confirm with the client

- Prices and sizes: `src/data/catalog.js` (all GH₵750 placeholders today).
- Delivery: `src/data/checkout.js`. The rider currently collects the fee. Set `fee` on each area to charge it online.
- Discount codes: `src/data/checkout.js`. WELCOME10 gives 10%, and "first order only" is not enforced yet.
- Optional: `CHECKOUT_ALLOWED_ORIGINS` (comma-separated) to only accept checkout requests from your domain.

## Tests

`npm test` runs the waitlist and checkout API tests (Paystack and Airtable are mocked).
