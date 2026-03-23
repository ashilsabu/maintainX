import { state, setCurrentUser } from './js/api.js';
import { setupDashboardEnvironment } from './js/dashboard.js';
import './js/auth.js';
import './js/requests.js';
import './js/users.js';

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    const savedUser = localStorage.getItem('maintainx_user');
    if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
        setupDashboardEnvironment();
    }
});
