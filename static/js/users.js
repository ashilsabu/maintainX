import { API_URL, showToast } from './api.js';

// --- Pending Users Management (Principal) ---
export async function loadPendingUsers() {
    try {
        const res = await fetch(`${API_URL}/users/pending`);
        const users = await res.json();
        const tbody = document.getElementById('users-tbody');
        if (users.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No pending users.</td></tr>`;
            return;
        }
        tbody.innerHTML = users.map(u => `
            <tr>
                <td><strong>${u.name}</strong></td>
                <td><span class="text-muted">@${u.username}</span></td>
                <td>${u.email}</td>
                <td><span class="badge badge-role" style="background:var(--primary-light); color:var(--primary); font-size:12px; font-weight:700">${u.role.replace('_', ' ').toUpperCase()}</span></td>
                <td>${u.department || '-'}</td>
                <td>
                    <button class="btn-verify btn-action" onclick="approveUser(${u.id})"><i data-lucide="check" style="width:14px;height:14px;"></i> Approve</button>
                    <button class="btn-decline btn-action" onclick="rejectUser(${u.id})"><i data-lucide="x" style="width:14px;height:14px;"></i> Reject</button>
                </td>
            </tr>
        `).join('');
        lucide.createIcons();
    } catch {
        document.getElementById('users-tbody').innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Failed to load users.</td></tr>';
    }
}

window.approveUser = async (id) => {
    try {
        const res = await fetch(`${API_URL}/users/${id}/approve`, { method: 'POST' });
        if (res.ok) { showToast('User approved.', 'success'); loadPendingUsers(); }
    } catch { showToast('Action failed', 'error'); }
};

window.rejectUser = async (id) => {
    try {
        const res = await fetch(`${API_URL}/users/${id}/reject`, { method: 'POST' });
        if (res.ok) { showToast('User rejected.', 'success'); loadPendingUsers(); }
    } catch { showToast('Action failed', 'error'); }
};
