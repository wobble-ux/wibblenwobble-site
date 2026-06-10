let stripeClient;

function getStripe() {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
        return null;
    }

    if (!stripeClient) {
        // Lazy load so missing env vars or deps return JSON instead of crashing at cold start.
        stripeClient = require('stripe')(key);
    }

    return stripeClient;
}

module.exports = { getStripe };
