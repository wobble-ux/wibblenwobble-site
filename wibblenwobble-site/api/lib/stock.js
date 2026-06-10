const SOLD_OUT = process.env.TECH_TEE_SOLD_OUT === 'true' || process.env.TECH_TEE_SOLD_OUT === '1';
const TOTAL_STOCK = SOLD_OUT ? 0 : parseInt(process.env.TECH_TEE_TOTAL_STOCK || '3', 10);
const CHECKOUT_HOLD_MINUTES = parseInt(process.env.TECH_TEE_CHECKOUT_HOLD_MINUTES || '30', 10);

function parseOptionalInt(value) {
    if (value === undefined || value === '') {
        return null;
    }

    const parsed = parseInt(value, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

const SOLD_OVERRIDE = parseOptionalInt(process.env.TECH_TEE_SOLD_OVERRIDE);
const INVENTORY_EPOCH = parseOptionalInt(process.env.TECH_TEE_INVENTORY_EPOCH);

async function getTechTeeQuantity(stripe, sessionId, priceId) {
    const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, {
        limit: 10,
    });

    let quantity = 0;

    for (const item of lineItems.data) {
        if (item.price && item.price.id === priceId) {
            quantity += item.quantity || 0;
        }
    }

    return quantity;
}

function isPaidCheckoutSession(session) {
    if (session.status !== 'complete' || session.payment_status !== 'paid') {
        return false;
    }

    const paymentIntent = session.payment_intent;

    if (!paymentIntent) {
        return false;
    }

    if (typeof paymentIntent === 'object') {
        return paymentIntent.status === 'succeeded';
    }

    // Expanded payment intent was not available — verify in the caller.
    return null;
}

async function countSoldUnits(stripe, priceId) {
    if (SOLD_OVERRIDE !== null) {
        return SOLD_OVERRIDE;
    }

    let sold = 0;
    let startingAfter;

    do {
        const page = await stripe.checkout.sessions.list({
            limit: 100,
            starting_after: startingAfter,
            status: 'complete',
            expand: ['data.payment_intent'],
        });

        for (const session of page.data) {
            if (INVENTORY_EPOCH !== null && session.created < INVENTORY_EPOCH) {
                continue;
            }

            const paid = isPaidCheckoutSession(session);

            if (paid === false) {
                continue;
            }

            if (paid === null) {
                const paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent);
                if (paymentIntent.status !== 'succeeded') {
                    continue;
                }
            }

            sold += await getTechTeeQuantity(stripe, session.id, priceId);
        }

        startingAfter = page.has_more ? page.data[page.data.length - 1].id : undefined;
    } while (startingAfter);

    return sold;
}

async function countReservedUnits(stripe, priceId) {
    const now = Math.floor(Date.now() / 1000);
    let reserved = 0;
    let startingAfter;

    do {
        const page = await stripe.checkout.sessions.list({
            limit: 100,
            starting_after: startingAfter,
            status: 'open',
        });

        for (const session of page.data) {
            if (session.expires_at && session.expires_at <= now) {
                continue;
            }

            reserved += await getTechTeeQuantity(stripe, session.id, priceId);
        }

        startingAfter = page.has_more ? page.data[page.data.length - 1].id : undefined;
    } while (startingAfter);

    return reserved;
}

function getCheckoutExpiresAt() {
    return Math.floor(Date.now() / 1000) + CHECKOUT_HOLD_MINUTES * 60;
}

async function getStockInfo(stripe, priceId) {
    const total = TOTAL_STOCK;

    if (!stripe || !priceId) {
        return {
            total,
            sold: 0,
            reserved: 0,
            remaining: total,
            inStock: total > 0,
        };
    }

    const [sold, reserved] = await Promise.all([
        countSoldUnits(stripe, priceId),
        countReservedUnits(stripe, priceId),
    ]);
    const remaining = Math.max(0, total - sold - reserved);

    return {
        total,
        sold,
        reserved,
        remaining,
        inStock: remaining > 0,
    };
}

module.exports = {
    TOTAL_STOCK,
    CHECKOUT_HOLD_MINUTES,
    getCheckoutExpiresAt,
    getStockInfo,
};
