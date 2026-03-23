import { API_URL, state, setCurrentUser, DOM, showToast } from './api.js';
import { setupDashboardEnvironment } from './dashboard.js';

// --- Auth UI Tabs ---
document.getElementById('tab-login')?.addEventListener('click', (e) => {
    e.target.classList.add('active');
    document.getElementById('tab-register').classList.remove('active');
    document.getElementById('auth-form-login').style.display = 'block';
    document.getElementById('auth-form-register').style.display = 'none';
    const resetForm = document.getElementById('auth-form-reset');
    if (resetForm) resetForm.style.display = 'none';
});
document.getElementById('tab-register')?.addEventListener('click', (e) => {
    e.target.classList.add('active');
    document.getElementById('tab-login').classList.remove('active');
    document.getElementById('auth-form-register').style.display = 'block';
    document.getElementById('auth-form-login').style.display = 'none';
    const resetForm = document.getElementById('auth-form-reset');
    if (resetForm) resetForm.style.display = 'none';
});

// --- Authentication ---
DOM.loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = 'Authenticating...';
    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: document.getElementById('username').value.trim(), password: document.getElementById('password').value })
        });
        const data = await res.json();
        if (res.ok) {
            setCurrentUser(data);
            localStorage.setItem('maintainx_user', JSON.stringify(data));
            showToast('Login successful', 'success');
            setupDashboardEnvironment();
        } else {
            showToast(data.error || 'Login failed', 'error');
        }
    } catch { showToast('Server connection failed.', 'error'); }
    finally { btn.disabled = false; btn.innerHTML = orig; }
});

document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('register-btn');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = 'Submitting...';
    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: document.getElementById('reg-name').value.trim(),
                email: document.getElementById('reg-email').value.trim(),
                username: document.getElementById('reg-username').value.trim(),
                role: document.getElementById('reg-role').value,
                department: document.getElementById('reg-department').value,
                password: document.getElementById('reg-password').value
            })
        });
        const data = await res.json();
        if (res.ok) {
            showToast(data.message, 'success');
            e.target.reset();
            document.getElementById('tab-login').click(); // Switch back to login
        } else {
            showToast(data.error || 'Registration failed', 'error');
        }
    } catch { showToast('Server connection failed.', 'error'); }
    finally { btn.disabled = false; btn.innerHTML = orig; }
});

document.getElementById('logout-btn')?.addEventListener('click', () => {
    localStorage.removeItem('maintainx_user');
    setCurrentUser(null);
    DOM.loginScreen.classList.add('view-active');
    DOM.dashboardScreen.classList.remove('view-active');
    if (state.reqListInterval) clearInterval(state.reqListInterval);
});

// --- Password Reset logic has been moved to reset.js ---
