const CART_KEY = 'wnw_cart';

function getProduct(id) {
    const config = window.STORE_CONFIG || {};
    if (id === 'tech-tee') return config.techTee;
    return null;
}

function readCart() {
    try {
        const raw = localStorage.getItem(CART_KEY);
        const parsed = raw ? JSON.parse(raw) : { items: [] };
        return Array.isArray(parsed.items) ? parsed : { items: [] };
    } catch {
        return { items: [] };
    }
}

function writeCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
    document.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
}

function getCartCount() {
    return readCart().items.reduce((sum, item) => sum + item.qty, 0);
}

function getCartItem(productId) {
    return readCart().items.find((item) => item.id === productId);
}

function updateCartBadge() {
    const count = getCartCount();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
        el.textContent = String(count);
        el.hidden = count === 0;
    });
}

function isTechTeeSoldOut() {
    return Boolean(getProduct('tech-tee')?.soldOut);
}

async function fetchStock() {
    try {
        const response = await fetch('/api/stock');
        if (!response.ok) throw new Error('Stock unavailable');
        const stock = await parseApiResponse(response);
        if (isTechTeeSoldOut()) {
            return { ...stock, remaining: 0, inStock: false, soldOut: true };
        }
        return stock;
    } catch {
        return { remaining: 3, inStock: true, total: 3, soldOut: false };
    }
}

async function addToCart(productId, qty = 1) {
    const product = getProduct(productId);
    if (!product) return { ok: false, message: 'Product not found.' };

    const stock = await fetchStock();
    if (!stock.inStock || stock.remaining < 1) {
        return { ok: false, message: 'Sorry — sold out.' };
    }

    const cart = readCart();
    const existing = cart.items.find((item) => item.id === productId);
    const currentQty = existing ? existing.qty : 0;
    const nextQty = currentQty + qty;

    if (nextQty > stock.remaining) {
        return {
            ok: false,
            message: `Only ${stock.remaining} left — you already have ${currentQty} in your basket.`,
        };
    }

    if (existing) {
        existing.qty = nextQty;
    } else {
        cart.items.push({
            id: product.id,
            name: product.name,
            priceDisplay: product.priceDisplay,
            pricePence: product.pricePence,
            image: product.image,
            page: product.page,
            qty,
        });
    }

    writeCart(cart);
    return { ok: true, message: 'Added to basket.' };
}

function setCartQuantity(productId, qty) {
    const cart = readCart();
    const item = cart.items.find((entry) => entry.id === productId);

    if (!item) return { ok: false, message: 'Item not in basket.' };

    if (qty <= 0) {
        cart.items = cart.items.filter((entry) => entry.id !== productId);
        writeCart(cart);
        return { ok: true };
    }

    item.qty = qty;
    writeCart(cart);
    return { ok: true };
}

function clearCart() {
    writeCart({ items: [] });
}

async function parseApiResponse(response) {
    const text = await response.text();

    if (!text) {
        return {};
    }

    try {
        return JSON.parse(text);
    } catch {
        const snippet = text.replace(/\s+/g, ' ').trim().slice(0, 160);
        throw new Error(
            snippet || `Checkout failed (${response.status}). Check Vercel env vars and redeploy.`
        );
    }
}

async function startCheckout(quantity) {
    const response = await fetch('/api/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
    });

    const data = await parseApiResponse(response);

    if (!response.ok || !data.url) {
        throw new Error(data.error || 'Checkout could not be started.');
    }

    window.location.href = data.url;
}

function formatLineTotal(item) {
    const pounds = ((item.pricePence * item.qty) / 100).toFixed(2);
    return `£${pounds}`;
}

function renderStockLabels(stock) {
    const remaining = stock.remaining ?? 0;
    const inStock = stock.inStock && remaining > 0;

    document.querySelectorAll('[data-stock-label]').forEach((el) => {
        if (!inStock) {
            el.textContent = 'Sold out';
            el.classList.add('sold-out');
            return;
        }

        el.textContent = remaining === 1 ? '1 left in stock' : `${remaining} in stock`;
        el.classList.remove('sold-out');
    });

    document.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
        btn.disabled = !inStock;
        if (!inStock) {
            btn.textContent = 'Sold out';
            btn.classList.add('sold-out');
        } else if (btn.dataset.defaultLabel) {
            btn.textContent = btn.dataset.defaultLabel;
            btn.classList.remove('sold-out');
        } else {
            btn.dataset.defaultLabel = btn.textContent;
            btn.classList.remove('sold-out');
        }
    });

    document.querySelectorAll('[data-checkout-btn]').forEach((btn) => {
        btn.disabled = !inStock;
    });
}

async function refreshStockUI() {
    const stock = await fetchStock();
    renderStockLabels(stock);
    return stock;
}

function bindAddToCartButtons() {
    document.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const productId = btn.dataset.addToCart;
            const qty = parseInt(btn.dataset.qty || '1', 10) || 1;
            const result = await addToCart(productId, qty);

            if (result.ok) {
                const original = btn.textContent;
                btn.textContent = 'Added ✓';
                setTimeout(() => {
                    btn.textContent = original;
                }, 1200);
            } else {
                alert(result.message);
            }

            await refreshStockUI();
        });
    });
}

function bindCheckoutButtons() {
    document.querySelectorAll('[data-checkout-btn]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const errorEl = document.getElementById('checkout-error');
            const qty = parseInt(btn.dataset.checkoutQty || '1', 10) || 1;

            btn.disabled = true;
            const original = btn.textContent;
            btn.textContent = 'Redirecting…';

            if (errorEl) {
                errorEl.hidden = true;
                errorEl.textContent = '';
            }

            try {
                await startCheckout(qty);
            } catch (error) {
                if (errorEl) {
                    errorEl.hidden = false;
                    errorEl.textContent = error.message;
                } else {
                    alert(error.message);
                }
                btn.disabled = false;
                btn.textContent = original;
            }
        });
    });
}

function renderCartPage() {
    const listEl = document.getElementById('cart-items');
    const emptyEl = document.getElementById('cart-empty');
    const summaryEl = document.getElementById('cart-summary');
    const totalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('cart-checkout-btn');
    const stockNote = document.getElementById('cart-stock-note');

    if (!listEl) return;

    const cart = readCart();

    if (cart.items.length === 0) {
        listEl.innerHTML = '';
        if (emptyEl) emptyEl.hidden = false;
        if (summaryEl) summaryEl.hidden = true;
        return;
    }

    if (emptyEl) emptyEl.hidden = true;
    if (summaryEl) summaryEl.hidden = false;

    let totalPence = 0;

    listEl.innerHTML = cart.items.map((item) => {
        totalPence += item.pricePence * item.qty;
        const prefix = item.image.startsWith('http') ? '' : '';

        return `
            <article class="cart-item" data-cart-item="${item.id}">
                <a href="${item.page || '#'}" class="cart-item-image-link">
                    <img src="${prefix}${item.image}" alt="${item.name}" class="cart-item-image">
                </a>
                <div class="cart-item-details">
                    <h3 class="cart-item-title">${item.name}</h3>
                    <p class="cart-item-price">${item.priceDisplay} each</p>
                    <div class="cart-item-qty">
                        <button type="button" class="qty-btn" data-qty-minus="${item.id}" aria-label="Decrease quantity">−</button>
                        <span class="qty-value" data-qty-value="${item.id}">${item.qty}</span>
                        <button type="button" class="qty-btn" data-qty-plus="${item.id}" aria-label="Increase quantity">+</button>
                    </div>
                    <button type="button" class="cart-item-remove" data-remove="${item.id}">Remove</button>
                </div>
                <p class="cart-item-line-total">${formatLineTotal(item)}</p>
            </article>
        `;
    }).join('');

    if (totalEl) {
        const deliveryPence = window.STORE_CONFIG?.deliveryPence || 500;
        const subtotalEl = document.getElementById('cart-subtotal');
        const deliveryEl = document.getElementById('cart-delivery');

        if (subtotalEl) {
            subtotalEl.textContent = `£${(totalPence / 100).toFixed(2)}`;
        }

        if (deliveryEl) {
            deliveryEl.textContent = window.STORE_CONFIG?.fulfilmentNote
                || '£5.00 delivery or free collection';
        }

        totalEl.textContent = `From £${(totalPence / 100).toFixed(2)}`;
    }

    listEl.querySelectorAll('[data-qty-minus]').forEach((btn) => {
        btn.addEventListener('click', () => updateCartItemQty(btn.dataset.qtyMinus, -1, stockNote, checkoutBtn));
    });

    listEl.querySelectorAll('[data-qty-plus]').forEach((btn) => {
        btn.addEventListener('click', () => updateCartItemQty(btn.dataset.qtyPlus, 1, stockNote, checkoutBtn));
    });

    listEl.querySelectorAll('[data-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
            setCartQuantity(btn.dataset.remove, 0);
            renderCartPage();
            refreshStockUI();
        });
    });

    bindCartCheckout(checkoutBtn, stockNote);
}

async function updateCartItemQty(productId, delta, stockNote, checkoutBtn) {
    const item = getCartItem(productId);
    if (!item) return;

    const stock = await fetchStock();
    const nextQty = item.qty + delta;

    if (nextQty > stock.remaining) {
        if (stockNote) {
            stockNote.textContent = `Only ${stock.remaining} available in total.`;
            stockNote.hidden = false;
        }
        return;
    }

    if (stockNote) stockNote.hidden = true;
    setCartQuantity(productId, nextQty);
    renderCartPage();
}

async function bindCartCheckout(checkoutBtn, stockNote) {
    if (!checkoutBtn || checkoutBtn.dataset.bound) return;
    checkoutBtn.dataset.bound = 'true';

    checkoutBtn.addEventListener('click', async () => {
        const cart = readCart();
        const item = cart.items.find((entry) => entry.id === 'tech-tee');
        const quantity = item ? item.qty : 0;

        if (quantity < 1) return;

        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Redirecting…';
        if (stockNote) stockNote.hidden = true;

        try {
            await startCheckout(quantity);
        } catch (error) {
            if (stockNote) {
                stockNote.textContent = error.message;
                stockNote.hidden = false;
            }
            checkoutBtn.disabled = false;
            checkoutBtn.textContent = 'Checkout — Apple Pay & card';
            await renderCartPage();
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    updateCartBadge();
    refreshStockUI();
    bindAddToCartButtons();
    bindCheckoutButtons();
    renderCartPage();
});

window.WNWCart = {
    addToCart,
    clearCart,
    getCartCount,
    fetchStock,
    refreshStockUI,
};
