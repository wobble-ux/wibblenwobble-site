const { getStripe } = require('./lib/stripe');
const { getCheckoutExpiresAt, getStockInfo } = require('./lib/stock');

function parseQuantity(req) {
    let body = req.body;

    if (typeof body === 'string') {
        try {
            body = JSON.parse(body);
        } catch {
            body = {};
        }
    }

    const quantity = parseInt(body?.quantity, 10);
    if (!Number.isFinite(quantity) || quantity < 1) {
        return 1;
    }

    return quantity;
}

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const priceId = process.env.STRIPE_PRICE_ID_TECH_TEE;
    const siteUrl = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '');
    const quantity = parseQuantity(req);

    if (!priceId) {
        return res.status(503).json({ error: 'Product price not configured. Add STRIPE_PRICE_ID_TECH_TEE in Vercel.' });
    }

    let stripe;
    try {
        stripe = getStripe();
    } catch (error) {
        console.error('Stripe init error:', error);
        const message = error.code === 'MODULE_NOT_FOUND'
            ? 'Stripe is not installed. Redeploy the site with package.json.'
            : (error.message || 'Could not initialize payments.');
        return res.status(503).json({ error: message });
    }

    if (!stripe) {
        return res.status(503).json({ error: 'Payments are not configured yet. Add STRIPE_SECRET_KEY in Vercel.' });
    }

    try {
        const stock = await getStockInfo(stripe, priceId);

        if (!stock.inStock || stock.remaining < 1) {
            return res.status(409).json({ error: 'Sorry — the Tech-Tee is sold out.' });
        }

        if (quantity > stock.remaining) {
            return res.status(409).json({
                error: `Only ${stock.remaining} left in stock.`,
                remaining: stock.remaining,
            });
        }

        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            line_items: [{ price: priceId, quantity }],
            expires_at: getCheckoutExpiresAt(),
            metadata: {
                product: 'tech-tee',
            },
            shipping_options: [
                {
                    shipping_rate_data: {
                        type: 'fixed_amount',
                        fixed_amount: { amount: 500, currency: 'gbp' },
                        display_name: 'Standard delivery',
                        delivery_estimate: {
                            minimum: { unit: 'business_day', value: 3 },
                            maximum: { unit: 'business_day', value: 7 },
                        },
                    },
                },
                {
                    shipping_rate_data: {
                        type: 'fixed_amount',
                        fixed_amount: { amount: 0, currency: 'gbp' },
                        display_name: 'Collect in person',
                        delivery_estimate: {
                            minimum: { unit: 'business_day', value: 1 },
                            maximum: { unit: 'business_day', value: 5 },
                        },
                    },
                },
            ],
            success_url: `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${siteUrl}/cart.html`,
            shipping_address_collection: {
                allowed_countries: ['GB', 'IE', 'US', 'CA', 'AU', 'NZ', 'FR', 'DE', 'ES', 'IT', 'NL'],
            },
            phone_number_collection: { enabled: true },
            billing_address_collection: 'required',
        });

        return res.status(200).json({ url: session.url });
    } catch (error) {
        console.error('Stripe checkout error:', error);
        return res.status(500).json({ error: error.message || 'Could not start checkout' });
    }
};
