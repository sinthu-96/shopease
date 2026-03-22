// js/auth.js
document.addEventListener('DOMContentLoaded', () => {
    // Redirect if already logged in
    const user = getAuthUser();
    
    // Elements
    const loginForm = select('#login-form');
    const registerForm = select('#register-form');

    if (loginForm) {
        if (user) window.location.href = 'index.html';
        
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';

            const email = select('#email').value;
            const password = select('#password').value;

            try {
                const res = await fetch(`${API_BASE}/auth.php?action=login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                
                const data = await res.json();
                if (data.success) {
                    setAuthUser(data.user);
                    showToast(data.message);
                    setTimeout(() => window.location.href = 'index.html', 1000);
                } else {
                    showToast(data.message, 'error');
                    btn.disabled = false;
                    btn.innerHTML = 'Login';
                }
            } catch (err) {
                showToast('An error occurred during login', 'error');
                btn.disabled = false;
                btn.innerHTML = 'Login';
            }
        });
    }

    if (registerForm) {
        if (user) window.location.href = 'index.html';
        
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = registerForm.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';

            const name = select('#name').value;
            const email = select('#email').value;
            const password = select('#password').value;
            const confirm = select('#confirm-password').value;

            if (password !== confirm) {
                showToast('Passwords do not match', 'error');
                btn.disabled = false;
                btn.innerHTML = 'Create Account';
                return;
            }

            try {
                const res = await fetch(`${API_BASE}/auth.php?action=register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });
                
                const data = await res.json();
                if (data.success) {
                    setAuthUser(data.user);
                    showToast(data.message);
                    setTimeout(() => window.location.href = 'index.html', 1000);
                } else {
                    showToast(data.message, 'error');
                    btn.disabled = false;
                    btn.innerHTML = 'Create Account';
                }
            } catch (err) {
                showToast('An error occurred during registration', 'error');
                btn.disabled = false;
                btn.innerHTML = 'Create Account';
            }
        });
    }
});
