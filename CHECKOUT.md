# Checkout setup (Stripe + Apple Pay)

The **Wibble N Wobble Tech-Tee** uses [Stripe Checkout](https://stripe.com/docs/payments/checkout). Apple Pay, Google Pay and cards appear automatically on the Stripe payment page — no extra code needed once configured.

## What you need

1. A free [Stripe account](https://dashboard.stripe.com/register)
2. Your site deployed on **Vercel** (the `/api/create-checkout` route only works on Vercel, not plain static hosting)

---

## Step 1 — Create the product in Stripe

1. Stripe Dashboard → **Product catalogue** → **Add product**
2. Name: `Wibble N Wobble Tech-Tee`
3. Price: **£10.00** (one-time) — delivery **£5.00** is added at Stripe checkout
4. Save and copy the **Price ID** (starts with `price_…`)

If you change the price on the website, update both Stripe and `tech-tee.html` / the shop card.

---

## Step 2 — Add secrets in Vercel

Vercel → your project → **Settings** → **Environment Variables**

| Name | Value |
|------|--------|
| `STRIPE_SECRET_KEY` | Secret key from Stripe → **Developers** → **API keys** (`sk_live_…` or `sk_test_…` for testing) |
| `STRIPE_PRICE_ID_TECH_TEE` | Price ID from Step 1 (`price_…`) |
| `SITE_URL` | `https://wibblenwobble.com` (optional but recommended) |
| `TECH_TEE_TOTAL_STOCK` | `3` (optional — max units available, default 3) |

Apply to **Production** (and Preview if you want to test).

Redeploy after adding variables.

---

## Step 3 — Enable Apple Pay

1. Stripe Dashboard → **Settings** → **Payment methods** → enable **Apple Pay**
2. Stripe Dashboard → **Settings** → **Apple Pay** → **Add new domain**
3. Enter: `wibblenwobble.com` and `www.wibblenwobble.com`
4. Stripe gives you a verification file — follow their steps (Vercel usually handles this when domain is on Stripe)

Apple Pay shows on Stripe Checkout when:

- Customer uses Safari on iPhone/iPad/Mac (or supported Chrome)
- Domain is verified in Stripe
- Site is **HTTPS** (Vercel provides this)

---

## Step 4 — Test before going live

1. Use Stripe **test mode** keys (`sk_test_…`) in Vercel
2. Open `https://wibblenwobble.com/tech-tee.html`
3. Click **Buy now**
4. Test card: `4242 4242 4242 4242`, any future expiry, any CVC

When ready, switch to **live** keys and live Price ID.

---

## How it works

```
Shop card → tech-tee.html → POST /api/create-checkout → Stripe Checkout (Apple Pay / card) → success.html
```

Files involved:

- `tech-tee.html` — product checkout page
- `api/create-checkout.js` — Vercel serverless function
- `success.html` / `cancel.html` — after payment

---

## Orders & fulfilment

After a sale, Stripe Dashboard → **Payments** shows each order with shipping address (collected at checkout).

Optional next steps:

- Stripe email receipts (Settings → Emails)
- Connect Stripe to shipping/print-on-demand
- Webhook for order notifications (`api/stripe-webhook.js`)

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| “Payments are not configured” | Add `STRIPE_SECRET_KEY` in Vercel and redeploy |
| “Product price not configured” | Add `STRIPE_PRICE_ID_TECH_TEE` |
| No Apple Pay button | Verify domain in Stripe; use Safari on Apple device |
| Checkout works on `.vercel.app` but not custom domain | Set `SITE_URL=https://wibblenwobble.com` |

Questions? **help@wibblenwobble.com**
