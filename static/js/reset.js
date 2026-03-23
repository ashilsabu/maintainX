import { API_URL, showToast } from './api.js';

document.addEventListener('DOMContentLoaded', () => {
    const reqForm = document.getElementById('reset-req-form');
    const pwdForm = document.getElementById('reset-pwd-form');

    reqForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const un = document.getElementById('reset-req-username').value.trim();
        const email = document.getElementById('reset-req-email').value.trim();

        if (!un || !email) return showToast('Enter username and email', 'error');

        const btn = document.getElementById('btn-send-reset');
        const origText = btn.innerHTML;
        btn.innerHTML = 'Sending...';
        btn.disabled = true;

        try {
            const res = await fetch(`${API_URL}/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: un, email: email })
            });
            const data = await res.json();

            if (res.ok) {
                document.getElementById('reset-req-container').style.display = 'none';
                document.getElementById('reset-pwd-container').style.display = 'block';
                document.getElementById('reset-subtitle').innerText = 'Check your email for the OTP code.';
                showToast(data.message, 'success');
            } else {
                showToast(data.error || 'Failed', 'error');
            }
        } catch (err) {
            showToast('Error connecting to server', 'error');
            console.error(err);
        } finally {
            btn.innerHTML = origText;
            if (window.lucide) window.lucide.createIcons();
            btn.disabled = false;
        }
    });

    pwdForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const otp = document.getElementById('reset-otp-value').value.trim();
        const newPwd = document.getElementById('reset-new-pwd').value;

        if (!otp || !newPwd || newPwd.length < 4) return showToast('Check inputs and password length', 'error');

        const btn = document.getElementById('btn-update-pwd');
        const origText = btn.innerHTML;
        btn.innerHTML = 'Updating...';
        btn.disabled = true;

        try {
            const res = await fetch(`${API_URL}/update-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otp, new_password: newPwd })
            });
            const data = await res.json();

            if (res.ok) {
                showToast('Password updated! Redirecting to login...', 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
            } else {
                showToast(data.error || 'Failed', 'error');
            }
        } catch (err) {
            showToast('Error connecting to server', 'error');
        } finally {
            btn.innerHTML = origText;
            if (window.lucide) window.lucide.createIcons();
            btn.disabled = false;
        }
    });
});
