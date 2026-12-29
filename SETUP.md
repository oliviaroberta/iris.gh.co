# IRIS setup: products (Sanity), orders (Airtable), payments (Paystack)

The site works without any of these: it then uses the built-in catalog in `src/data/catalog.js`
and shows "Online payment is not switched on yet" at checkout. Each service below switches on
one part. After changing environment variables in Vercel, **redeploy** (Deployments → ⋯ → Redeploy).

## How selling works

Each **style** (e.g. Ohemaa) is set in Sanity to one of:

- **Pre-order**: the customer picks denim colour, Ankara print and size, pays in full, and it is made for them
  (lead time shown on the page, e.g. "Ready in 1–2 weeks").
- **Ready to wear**: finished pairs ("ready pieces"), each with its own denim, print, photos and stock per size.
  Stock goes down automatically when a payment is confirmed, and sold-out sizes can't be bought.
- **Both**: the page shows "Ready to wear" and "Made for you" side by side.


## 1. Sanity (products)

Project ID: `on0ex4fe`, dataset `production` (public; only products live here, no customer data).

**Vercel environment variables**

| Name | Value | Notes |
|---|---|---|
| `VITE_SANITY_PROJECT_ID` | `on0ex4fe` | Not secret. Lets the website read products. |
| `VITE_SANITY_DATASET` | `production` | Optional. |
| `SANITY_WRITE_TOKEN` | Editor token | **Secret.** Lets the server reduce ready-to-wear stock after payment. Create it in sanity.io/manage → project → API → Tokens → "Add API token", name it `iris-web stock updates (Vercel)`, permission **Editor**. Paste it straight into Vercel. Never put it in code or chat. |

**CORS** (sanity.io/manage → project → API → CORS origins): add `https://iris-gh-co.vercel.app`
and your final domain, both **without** "Allow credentials". Add `http://localhost:5173` for local development.

**The editing dashboard (Studio)** lives in `studio/`:

```
cd studio
npm install
npx sanity login
npx sanity deploy          # publishes it at https://iris-storefront.sanity.studio
```

## 2. Airtable (orders)

Her base (`appyLlLvDdJNdW9x3`, in her own Airtable account) has the *Orders* table. (The *Custom requests* table is unused for now.)

| Name | Value |
|---|---|
| `AIRTABLE_TOKEN` | Personal access token (airtable.com/create/tokens) with scopes `data.records:read` and `data.records:write`, access to her IRIS base only, created from her account. **Secret.** |
| `AIRTABLE_BASE_ID` | `appyLlLvDdJNdW9x3` |

Order statuses: Awaiting payment → Paid (set automatically) → In production → Ready to deliver → Delivered.

## 3. Paystack (payments)

| Name | Value |
|---|---|
| `PAYSTACK_SECRET_KEY` | `sk_test_...` for testing, `sk_live_...` once the account is approved. **Secret.** |

Webhook URL (Paystack → Settings → API Keys & Webhooks, set for Test and Live):
`https://iris-gh-co.vercel.app/api/paystack-webhook`

Test mode MoMo number: `055 123 4987` (MTN).

## Still to confirm with the client

- Prices (all GH₵750 placeholders) and sizes.
- Real denim colours and Ankara prints, each with a fabric photo (the two prints in the built-in catalog
  are cut from the studio photos as stand-ins).
- Delivery fees (`src/data/checkout.js`; the rider currently collects them).
- WELCOME10 currently works for every order ("first order only" isn't checked).

## Tests

`npm test` runs all API tests (Paystack, Airtable and Sanity are mocked).

## Customer reviews

Product pages have a "Write a review" button. Each review is saved to the **Reviews** table in the
same Airtable base as Orders, with Status **Pending**. Nothing shows on the site until someone
changes Status to **Approved** in Airtable (set **Rejected** to hide one). Approved reviews appear
on the product page within about a minute. The customer's email, if given, is never shown.

Uses the same `AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID`. Optional: `AIRTABLE_REVIEWS_TABLE` if the
table is renamed (default "Reviews").
