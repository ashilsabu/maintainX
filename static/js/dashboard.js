import { API_URL, state, DOM, showToast, setLocations, setReqListInterval } from './api.js';
import { loadRequests } from './requests.js';
import { loadPendingUsers } from './users.js';

// --- Dashboard Setup ---
export async function setupDashboardEnvironment() {
    DOM.loginScreen.classList.remove('view-active');
    DOM.dashboardScreen.classList.add('view-active');
    document.getElementById('user-name').textContent = state.currentUser.name;
    document.getElementById('user-role').textContent = state.currentUser.role.replace(/_/g, ' ').toUpperCase();
    document.getElementById('user-avatar').textContent = state.currentUser.name.charAt(0);

    if (['advisor', 'class_staff'].includes(state.currentUser.role)) {
        DOM.navNewRequest.style.display = 'flex';
        DOM.navHistory.style.display = 'flex';
        DOM.navUsers.style.display = 'none';
        DOM.historyListSection.style.display = 'none';
        DOM.kpiRow.style.display = 'none';
        await loadLocations();
    } else {
        DOM.navNewRequest.style.display = 'none';
        DOM.newRequestSection.style.display = 'none';
        DOM.kpiRow.style.display = 'grid';
        if (state.currentUser.role === 'principal') {
            DOM.navUsers.style.display = 'flex';
        } else {
            DOM.navUsers.style.display = 'none';
        }
    }
    DOM.navDashboard.click();

}

export async function loadLocations() {
    try {
        const res = await fetch(`${API_URL}/locations`);
        const locs = await res.json();
        setLocations(locs);
        const blockSelect = document.getElementById('issue-block');
        const locSelect = document.getElementById('issue-location');
        const blocks = [...new Set(locs.map(l => l.block))].sort();
        blockSelect.innerHTML = '<option value="" disabled selected>Select Block...</option>';
        blocks.forEach(b => blockSelect.innerHTML += `<option value="${b}">${b}</option>`);
        blockSelect.addEventListener('change', (e) => {
            const filtered = locs.filter(l => l.block === e.target.value);
            locSelect.innerHTML = '<option value="" disabled selected>Select Room...</option>';
            filtered.forEach(loc => {
                const match = loc.room.match(/^(.*?)\((.*?)\)$/);
                const label = match ? `${loc.floor} | ${match[1]} - ${match[2]}` : `${loc.floor} | ${loc.room}`;
                locSelect.innerHTML += `<option value="${loc.id}">${label}</option>`;
            });
            locSelect.disabled = false;
        });
    } catch { showToast('Error loading locations.', 'error'); }
}

// --- Navigation ---
export function clearNav() {
    [DOM.navDashboard, DOM.navNewRequest, DOM.navHistory, DOM.navUsers].forEach(n => n.classList.remove('active'));
    [DOM.requestsListSection, DOM.newRequestSection, DOM.historyListSection, DOM.usersListSection].forEach(s => s.style.display = 'none');
    if (state.reqListInterval) clearInterval(state.reqListInterval);
}

DOM.navDashboard?.addEventListener('click', () => {
    clearNav();
    DOM.navDashboard.classList.add('active');
    DOM.requestsListSection.style.display = 'block';
    if (['hod', 'principal', 'technician', 'manager'].includes(state.currentUser?.role)) DOM.kpiRow.style.display = 'grid';
    else DOM.kpiRow.style.display = 'none';
    DOM.pageTitle.textContent = 'Active Tickets';
    loadRequests();
    setReqListInterval(setInterval(loadRequests, 15000));
});

DOM.navNewRequest?.addEventListener('click', () => {
    clearNav();
    DOM.navNewRequest.classList.add('active');
    DOM.newRequestSection.style.display = 'block';
    DOM.kpiRow.style.display = 'none';
    DOM.pageTitle.textContent = 'Submit Infrastructure Report';
});

DOM.navHistory?.addEventListener('click', () => {
    clearNav();
    DOM.navHistory.classList.add('active');
    DOM.historyListSection.style.display = 'block';
    DOM.kpiRow.style.display = 'none';
    DOM.pageTitle.textContent = 'Resolved & Rejected Tasks';
    loadRequests();
    setReqListInterval(setInterval(loadRequests, 15000));
});

DOM.navUsers?.addEventListener('click', () => {
    clearNav();
    DOM.navUsers.classList.add('active');
    DOM.usersListSection.style.display = 'block';
    DOM.kpiRow.style.display = 'none';
    DOM.pageTitle.textContent = 'Pending User Approvals';
    loadPendingUsers();
});
