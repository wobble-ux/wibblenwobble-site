const { getStripe } = require('./lib/stripe');
const { getStockInfo } = require('./lib/stock');

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const priceId = process.env.STRIPE_PRICE_ID_TECH_TEE;
        let client = null;

        try {
            client = getStripe();
        } catch (error) {
            console.error('Stripe init error:', error);
        }

        const stock = await getStockInfo(client, priceId);

        return res.status(200).json(stock);
    } catch (error) {
        console.error('Stock error:', error);
        return res.status(500).json({ error: 'Could not load stock' });
    }
};
