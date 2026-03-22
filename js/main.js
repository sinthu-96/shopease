const API_BASE = 'api';

// DOM Utilities
const select = (selector) => document.querySelector(selector);
const selectAll = (selector) => document.querySelectorAll(selector);

// UI Utilities
const showToast = (message, type = 'success') => {
    let container = select('#toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}" style="color: var(--${type === 'success' ? 'success' : 'danger'})"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);

    // Remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

// Auth State Management
const getAuthUser = () => {
    const user = localStorage.getItem('shopease_user');
    return user ? JSON.parse(user) : null;
};

const setAuthUser = (user) => {
    localStorage.setItem('shopease_user', JSON.stringify(user));
    updateNavUI();
};

const logout = () => {
    localStorage.removeItem('shopease_user');
    updateNavUI();
    showToast('Logged out successfully');
    
    if (window.location.pathname.includes('cart.html') || window.location.pathname.includes('orders.html') || window.location.pathname.includes('checkout.html')) {
        window.location.href = 'index.html';
    }
};

// Nav UI updates
const updateNavUI = () => {
    const user = getAuthUser();
    const navAuth = select('#nav-auth');
    if (navAuth) {
        if (user) {
            navAuth.innerHTML = `
                <a href="orders.html" class="nav-link">Orders</a>
                <span class="nav-link" style="color: var(--text-muted)">Hi, ${user.name.split(' ')[0]}</span>
                <button onclick="logout()" class="btn btn-outline" style="padding: 0.25rem 0.75rem; font-size: 0.875rem;">Logout</button>
            `;
        } else {
            navAuth.innerHTML = `
                <a href="login.html" class="nav-link">Login</a>
                <a href="register.html" class="btn btn-primary" style="padding: 0.25rem 0.75rem; font-size: 0.875rem;">Sign Up</a>
            `;
        }
    }
};

// Cart badging
const updateCartBadge = async () => {
    const badge = select('#cart-badge');
    const user = getAuthUser();
    
    if (!badge) return;

    if (user) {
        try {
            const res = await fetch(`${API_BASE}/cart.php?user_id=${user.id}`);
            const data = await res.json();
            if (data.success) {
                const count = data.items.reduce((acc, item) => acc + item.quantity, 0);
                badge.textContent = count;
                badge.style.display = count > 0 ? 'flex' : 'none';
            }
        } catch (err) {
            console.error(err);
        }
    } else {
        badge.style.display = 'none';
    }
};

// Format Currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
};

// Global init
document.addEventListener('DOMContentLoaded', () => {
    updateNavUI();
    updateCartBadge();
});
