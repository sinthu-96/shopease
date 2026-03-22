// js/cart.js
document.addEventListener('DOMContentLoaded', () => {
    const user = getAuthUser();
    
    // Redirect if not logged in (unless just showing empty cart message, but safer to redirect)
    if (!user && (window.location.pathname.includes('cart.html') || window.location.pathname.includes('checkout.html'))) {
        window.location.href = 'login.html';
        return;
    }

    const cartContainer = select('#cart-items');
    const orderSummary = select('#order-summary');
    const checkoutForm = select('#checkout-form');

    // Cart Page Logic
    if (cartContainer) {
        const fetchCart = async () => {
            cartContainer.innerHTML = '<div class="loader"></div>';
            try {
                const res = await fetch(`${API_BASE}/cart.php?user_id=${user.id}`);
                const data = await res.json();
                if (data.success) {
                    renderCart(data.items, data.subtotal);
                } else {
                    cartContainer.innerHTML = `<p>${data.message}</p>`;
                }
            } catch (err) {
                cartContainer.innerHTML = `<p>Failed to load cart.</p>`;
            }
        };

        const renderCart = (items, subtotal) => {
            if (items.length === 0) {
                cartContainer.innerHTML = `
                    <div class="text-center w-100" style="padding: 3rem 0;">
                        <i class="fas fa-shopping-cart fa-3x" style="color: var(--border); margin-bottom: 1rem;"></i>
                        <h3>Your cart is empty</h3>
                        <p>Looks like you haven't added any premium tech yet.</p>
                        <a href="index.html" class="btn btn-primary mt-4">Start Shopping</a>
                    </div>
                `;
                orderSummary.innerHTML = '';
                return;
            }

            cartContainer.innerHTML = items.map(item => `
                <div class="card" style="display: flex; gap: 1rem; padding: 1rem; margin-bottom: 1rem; align-items: center;">
                    <img src="${item.image_url}" alt="${item.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: var(--radius-md);">
                    <div style="flex: 1;">
                        <h4 style="margin-bottom: 0.25rem;">${item.name}</h4>
                        <p style="margin: 0; font-weight: 600; color: var(--primary);">${formatCurrency(item.price)}</p>
                    </div>
                    <div class="d-flex align-center gap-2">
                        <button class="btn btn-outline" style="padding: 0.25rem 0.5rem;" onclick="updateQuantity(${item.cart_id}, ${item.quantity - 1})"><i class="fas fa-minus"></i></button>
                        <span style="font-weight: 600; min-width: 2rem; text-align: center;">${item.quantity}</span>
                        <button class="btn btn-outline" style="padding: 0.25rem 0.5rem;" onclick="updateQuantity(${item.cart_id}, ${item.quantity + 1})"><i class="fas fa-plus"></i></button>
                    </div>
                    <button class="btn" style="color: var(--danger);" onclick="removeItem(${item.cart_id})"><i class="fas fa-trash"></i></button>
                </div>
            `).join('');

            orderSummary.innerHTML = `
                <div class="card" style="padding: 1.5rem;">
                    <h3>Order Summary</h3>
                    <div class="d-flex justify-between mt-4"><span>Subtotal:</span> <span>${formatCurrency(subtotal)}</span></div>
                    <div class="d-flex justify-between mt-4"><span>Shipping:</span> <span>Free</span></div>
                    <hr style="margin: 1rem 0; border: none; border-top: 1px solid var(--border);">
                    <div class="d-flex justify-between" style="font-size: 1.25rem; font-weight: 700;">
                        <span>Total:</span> <span>${formatCurrency(subtotal)}</span>
                    </div>
                    <a href="checkout.html" class="btn btn-primary w-100 mt-4" style="text-align: center;">Proceed to Checkout</a>
                </div>
            `;
        };

        window.updateQuantity = async (cartId, newQuantity) => {
            if (newQuantity < 1) {
                window.removeItem(cartId);
                return;
            }
            try {
                await fetch(`${API_BASE}/cart.php?action=update&user_id=${user.id}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ cart_id: cartId, quantity: newQuantity })
                });
                fetchCart();
                updateCartBadge();
            } catch (err) { showToast('Error updating quantity', 'error'); }
        };

        window.removeItem = async (cartId) => {
            try {
                await fetch(`${API_BASE}/cart.php?action=remove&user_id=${user.id}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ cart_id: cartId })
                });
                showToast('Item removed');
                fetchCart();
                updateCartBadge();
            } catch (err) { showToast('Error removing item', 'error'); }
        };

        fetchCart();
    }

    // Checkout Page Logic
    if (checkoutForm) {
        // Load summary
        const summaryContainer = select('#checkout-summary');
        
        const fetchCheckoutSummary = async () => {
            const res = await fetch(`${API_BASE}/cart.php?user_id=${user.id}`);
            const data = await res.json();
            
            if (data.items && data.items.length > 0) {
                summaryContainer.innerHTML = data.items.map(item => `
                    <div class="d-flex justify-between mb-4 align-center">
                        <div class="d-flex align-center gap-2">
                            <span style="background: var(--border); width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.75rem;">${item.quantity}</span>
                            <span style="font-size: 0.875rem;">${item.name}</span>
                        </div>
                        <span style="font-weight: 600;">${formatCurrency(item.price * item.quantity)}</span>
                    </div>
                `).join('') + `
                    <hr style="margin: 1rem 0; border: none; border-top: 1px solid var(--border);">
                    <div class="d-flex justify-between" style="font-size: 1.125rem; font-weight: 700;">
                        <span>Total:</span> <span>${formatCurrency(data.subtotal)}</span>
                    </div>
                `;
            } else {
                window.location.href = 'cart.html';
            }
        };
        fetchCheckoutSummary();

        checkoutForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = checkoutForm.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            
            const address = select('#address').value + ', ' + select('#city').value + ', ' + select('#zip').value;

            try {
                const res = await fetch(`${API_BASE}/orders.php?user_id=${user.id}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ shipping_address: address })
                });
                
                const data = await res.json();
                if (data.success) {
                    showToast('Order placed successfully!');
                    updateCartBadge();
                    setTimeout(() => window.location.href = 'orders.html', 1500);
                } else {
                    showToast(data.message, 'error');
                    btn.disabled = false;
                    btn.innerHTML = 'Place Order';
                }
            } catch (err) {
                showToast('Failed to place order', 'error');
                btn.disabled = false;
                btn.innerHTML = 'Place Order';
            }
        });
    }
});
