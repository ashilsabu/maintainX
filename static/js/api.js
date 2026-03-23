export const API_URL = '/api';

export const RESOLVED_STATUSES = ['resolved', 'approved', 'rejected'];
export const ACTIVE_IN_FIELD_STATUSES = ['hod_approved', 'pending_estimate', 'pending_principal', 'work_approved', 'pending_bill'];

// --- Global State ---
export let state = {
    currentUser: null,
    locations: [],
    reqListInterval: null,
    currentRequests: []
};

export function setCurrentUser(user) {
    state.currentUser = user;
}

export function setLocations(locs) {
    state.locations = locs;
}

export function setReqListInterval(interval) {
    state.reqListInterval = interval;
}

export function setCurrentRequests(reqs) {
    state.currentRequests = reqs;
}


// --- DOM Elements ---
export const DOM = {
    loginScreen: document.getElementById('login-screen'),
    dashboardScreen: document.getElementById('dashboard-screen'),
    loginForm: document.getElementById('login-form'),
    navDashboard: document.getElementById('nav-dashboard'),
    navNewRequest: document.getElementById('nav-new-request'),
    navHistory: document.getElementById('nav-history'),
    navUsers: document.getElementById('nav-users'),

    newRequestSection: document.getElementById('new-request-section'),
    requestsListSection: document.getElementById('requests-list-section'),
    historyListSection: document.getElementById('history-list-section'),
    usersListSection: document.getElementById('users-list-section'),

    pageTitle: document.getElementById('page-title'),
    kpiRow: document.getElementById('kpi-row')
};

// --- Toast Notification ---
export function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    let icon = 'info';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'alert-circle';
    toast.innerHTML = `<i data-lucide="${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    lucide.createIcons();
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 4000);
}
