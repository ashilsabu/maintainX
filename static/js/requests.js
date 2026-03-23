import { API_URL, state, DOM, showToast, RESOLVED_STATUSES, ACTIVE_IN_FIELD_STATUSES, setCurrentRequests } from './api.js';

// --- Submit Request ---
document.getElementById('request-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submit-request-btn');
    btn.disabled = true;
    try {
        const res = await fetch(`${API_URL}/requests/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: parseInt(state.currentUser.id),
                type: document.getElementById('issue-type').value,
                location_id: parseInt(document.getElementById('issue-location').value),
                description: document.getElementById('issue-desc').value
            })
        });

        const data = await res.json();

        if (res.ok) {
            e.target.reset();
            document.getElementById('issue-location').disabled = true;
            showToast('Report filed. Routing to HOD for approval.', 'success');
            setTimeout(() => DOM.navDashboard.click(), 1000);
        } else {
            console.error('Submission error response:', data);
            showToast(data.error || 'Submission failed.', 'error');
        }
    } catch (err) {
        console.error('Submission fetch error:', err);
        showToast('Submission failed. Check connection.', 'error');
    }
    finally { btn.disabled = false; }
});

document.getElementById('refresh-btn')?.addEventListener('click', () => { showToast('Syncing...', 'info'); loadRequests(); });

// --- Load Requests ---
export async function loadRequests() {
    try {
        const res = await fetch(`${API_URL}/requests?role=${state.currentUser.role}&user_id=${state.currentUser.id}`);
        const data = await res.json();
        setCurrentRequests(data);
        const active = data.filter(r => !RESOLVED_STATUSES.includes(r.status));
        const history = data.filter(r => RESOLVED_STATUSES.includes(r.status));
        renderDataTable(active, 'requests-tbody');
        const htbody = document.getElementById('history-tbody');
        if (htbody) renderDataTable(history, 'history-tbody');
        updateKPIs(data);
    } catch {
        const tbody = document.getElementById('requests-tbody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Failed to sync.</td></tr>';
    }
}

function updateKPIs(data) {
    if (!['hod', 'principal', 'technician', 'manager'].includes(state.currentUser.role)) return;
    let p = 0, a = 0, r = 0;
    data.forEach(req => {
        if (req.status.startsWith('pending')) p++;
        else if (ACTIVE_IN_FIELD_STATUSES.includes(req.status)) a++;
        else if (req.status === 'resolved' || req.status === 'approved') r++;
    });
    document.getElementById('kpi-pending').textContent = p;
    document.getElementById('kpi-active').textContent = a;
    document.getElementById('kpi-resolved').textContent = r;
}

// Format status for display
function formatStatus(status) {
    const labels = {
        pending_hod: 'Pending HOD',
        hod_approved: 'HOD Approved',
        pending_estimate: 'Awaiting Estimate',
        pending_principal: 'Pending Principal',
        work_approved: 'Work Approved',
        pending_bill: 'Awaiting Bill',
        resolved: 'Resolved',
        approved: 'Approved',
        rejected: 'Rejected'
    };
    return labels[status] || status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function parseRoom(roomStr) {
    const match = roomStr?.match(/^(.*?)\((.*?)\)$/);
    return match ? { num: match[1], name: match[2] } : { num: roomStr, name: '' };
}

function renderDataTable(requests, tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    if (requests.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No records found.</td></tr>`;
        return;
    }
    tbody.innerHTML = requests.map(req => {
        const date = new Date(req.created_at).toLocaleDateString('en-IN') + ' ' + new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const room = parseRoom(req.room);
        let actionsHtml = `<button class="btn-secondary btn-action" onclick="openTicketDetail(${req.id})">View</button>`;

        if (state.currentUser.role === 'hod' && req.status === 'pending_hod' && req.block === state.currentUser.department) {
            actionsHtml += ` <button class="btn-verify btn-action" onclick="quickVerify(${req.id}, event)">Verify</button>
                             <button class="btn-decline btn-action" onclick="quickDecline(${req.id}, event)">Decline</button>`;
        }
        if (state.currentUser.role === 'principal') {
            if (req.status === 'pending_principal') {
                actionsHtml += ` <button class="btn-approve btn-action" onclick="quickApprove_Est(${req.id}, event)">Approve</button>
                                 <button class="btn-decline btn-action" onclick="quickDecline(${req.id}, event)">Decline</button>`;
            } else if (req.status === 'pending_hod' && req.type === 'replacement') {
                actionsHtml += ` <button class="btn-approve btn-action" onclick="quickApprove_Replacement(${req.id}, event)">Approve</button>
                                 <button class="btn-decline btn-action" onclick="quickDecline(${req.id}, event)">Decline</button>`;
            } else if (req.status === 'pending_hod' && req.type === 'technical') {
                actionsHtml += ` <button class="btn-verify btn-action" onclick="quickVerify(${req.id}, event)">Override</button>
                                 <button class="btn-decline btn-action" onclick="quickDecline(${req.id}, event)">Decline</button>`;
            }
        }
        if (state.currentUser.role === 'principal' && req.status === 'pending_bill') {
            actionsHtml += ` <button class="btn-verify btn-action" onclick="quickClose(${req.id}, event)">Close</button>`;
        }

        return `
            <tr>
                <td class="text-muted">#TKT-${req.id}</td>
                <td><span class="badge badge-${req.type}">${req.type}</span></td>
                <td><strong>${req.block}</strong><br><small class="text-muted">${room.num}${room.name ? ' - ' + room.name : ''}</small></td>
                <td><span class="badge badge-status" data-status="${req.status}">${formatStatus(req.status)}</span></td>
                <td class="text-muted" style="font-size:0.8rem;">${date}</td>
                <td>${actionsHtml}</td>
            </tr>`;
    }).join('');
    lucide.createIcons();
}

// --- Ticket Detail Modal ---
const modalDetail = document.getElementById('modal-ticket-detail');

// Init modal close buttons
document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const modal = btn.closest('.modal-backdrop');
        if (modal) modal.classList.remove('show');
    });
});

// Allow clicking outside the modal to close it
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) {
        e.target.classList.remove('show');
    }
});

window.openTicketDetail = (id) => {
    const ticket = state.currentRequests.find(r => r.id === id);
    if (!ticket) return;

    // Reset all dynamic areas
    ['area-submit-estimate', 'area-view-estimate', 'area-submit-bill', 'area-view-bill'].forEach(a => {
        document.getElementById(a).style.display = 'none';
    });
    document.getElementById('principal-estimate-cost').style.display = 'none';
    document.getElementById('principal-bill-cost').style.display = 'none';
    document.getElementById('tech-viewed-indicator').style.display = 'none';
    document.getElementById('detail-action-container').innerHTML = '';

    // Fill meta
    document.getElementById('detail-ticket-id').textContent = `#TKT-${ticket.id}`;
    document.getElementById('detail-reporter').textContent = ticket.reporter_name;
    const room = parseRoom(ticket.room);
    document.getElementById('detail-location').textContent = `${ticket.block}, ${ticket.floor}, ${room.num}${room.name ? ' - ' + room.name : ''}`;
    const typeEl = document.getElementById('detail-type');
    typeEl.className = `badge badge-${ticket.type}`;
    typeEl.textContent = ticket.type;
    const statusEl = document.getElementById('detail-status');
    statusEl.className = 'badge badge-status';
    statusEl.setAttribute('data-status', ticket.status);
    statusEl.textContent = formatStatus(ticket.status);
    document.getElementById('detail-desc').textContent = ticket.description;

    if (ticket.is_viewed) {
        document.getElementById('tech-viewed-indicator').style.display = 'inline-block';
    } else if (state.currentUser.role === 'technician') {
        // Automatically mark as viewed for the technician
        fetch(`${API_URL}/requests/${id}/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: ticket.status,
                feedback: ticket.technician_feedback || '',
                is_viewed: true
            })
        });
        document.getElementById('tech-viewed-indicator').style.display = 'inline-block';
        ticket.is_viewed = true; // Update local state
    }

    const actionCont = document.getElementById('detail-action-container');
    const s = ticket.status;

    // === STAGE-BASED UI RENDERING ===

    // Technician: hod_approved → can submit estimate
    if (state.currentUser.role === 'technician' && s === 'hod_approved') {
        document.getElementById('area-submit-estimate').style.display = 'block';
        actionCont.innerHTML = `<button class="btn-primary" onclick="handleSubmitEstimate(${ticket.id})"><i data-lucide="send"></i> Submit Estimate</button>`;
    }

    // Estimate has been submitted (pending_principal or beyond): show its text & optionally cost
    if (ticket.estimate_text && ['pending_principal', 'work_approved', 'pending_bill', 'resolved'].includes(s)) {
        document.getElementById('area-view-estimate').style.display = 'block';
        document.getElementById('view-estimate-text').textContent = ticket.estimate_text;
        if (state.currentUser.role === 'principal' && ticket.estimate_cost !== null) {
            document.getElementById('principal-estimate-cost').style.display = 'block';
            document.getElementById('view-estimate-cost-val').textContent = Number(ticket.estimate_cost).toLocaleString('en-IN');
        }
    }

    // Principal: pending_principal → approve estimate or decline
    if (state.currentUser.role === 'principal' && s === 'pending_principal') {
        actionCont.innerHTML = `
            <button class="btn-decline" onclick="quickDecline(${ticket.id})"><i data-lucide="x"></i> Decline</button>
            <button class="btn-approve" onclick="quickApprove_Est(${ticket.id})"><i data-lucide="check"></i> Approve Budget</button>`;
    }

    // Principal override: can also approve things still stuck at pending_hod
    if (state.currentUser.role === 'principal' && s === 'pending_hod') {
        if (ticket.type === 'replacement') {
            actionCont.innerHTML = `
                <button class="btn-decline" onclick="quickDecline(${ticket.id})"><i data-lucide="x"></i> Decline</button>
                <button class="btn-approve" onclick="quickApprove_Replacement(${ticket.id})"><i data-lucide="check"></i> Approve Replacement</button>`;
        } else {
            actionCont.innerHTML = `
                <button class="btn-decline" onclick="quickDecline(${ticket.id})"><i data-lucide="x"></i> Decline</button>
                <button class="btn-verify" onclick="quickVerify(${ticket.id})"><i data-lucide="check"></i> Override & Verify</button>`;
        }
    }

    // HOD actions
    if (state.currentUser.role === 'hod' && s === 'pending_hod' && ticket.block === state.currentUser.department) {
        actionCont.innerHTML = `
            <button class="btn-decline" onclick="quickDecline(${ticket.id})"><i data-lucide="x"></i> Decline</button>
            <button class="btn-verify" onclick="quickVerify(${ticket.id})"><i data-lucide="check"></i> Verify & Dispatch Tech</button>`;
    }

    // Technician: work_approved → submit bill
    if (state.currentUser.role === 'technician' && s === 'work_approved') {
        document.getElementById('area-submit-bill').style.display = 'block';
        actionCont.innerHTML = `<button class="btn-primary" onclick="handleSubmitBill(${ticket.id})"><i data-lucide="receipt"></i> Submit Final Bill</button>`;
    }

    // Bill submitted: show its text & optionally bill cost
    if (ticket.bill_text && ['pending_bill', 'resolved'].includes(s)) {
        document.getElementById('area-view-bill').style.display = 'block';
        document.getElementById('view-bill-text').textContent = ticket.bill_text;
        if (state.currentUser.role === 'principal' && ticket.bill_cost !== null) {
            document.getElementById('principal-bill-cost').style.display = 'block';
            document.getElementById('view-bill-cost-val').textContent = Number(ticket.bill_cost).toLocaleString('en-IN');
        }
    }

    // Principal: pending_bill → close ticket
    if (state.currentUser.role === 'principal' && s === 'pending_bill') {
        actionCont.innerHTML = `<button class="btn-verify" onclick="quickClose(${ticket.id})"><i data-lucide="check-circle"></i> Acknowledge & Close</button>`;
    }

    lucide.createIcons();
    if (modalDetail) modalDetail.classList.add('show');
};

// --- Workflow Handlers ---
window.handleSubmitEstimate = async (id) => {
    const text = document.getElementById('est-text').value;
    const cost = parseFloat(document.getElementById('est-cost').value);
    if (!text || isNaN(cost)) return showToast('Fill in all estimate fields', 'error');
    try {
        await fetch(`${API_URL}/requests/${id}/submit-estimate`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estimate_text: text, estimate_cost: cost })
        });
        showToast('Estimate submitted to Principal.', 'success');
        modalDetail.classList.remove('show');
        loadRequests();
    } catch { showToast('Failed to submit estimate', 'error'); }
};

window.handleSubmitBill = async (id) => {
    const text = document.getElementById('bill-text').value;
    const cost = parseFloat(document.getElementById('bill-cost').value);
    if (!text || isNaN(cost)) return showToast('Fill in all bill fields', 'error');
    try {
        await fetch(`${API_URL}/requests/${id}/submit-bill`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bill_text: text, bill_cost: cost })
        });
        showToast('Final bill submitted to Principal.', 'success');
        modalDetail.classList.remove('show');
        loadRequests();
    } catch { showToast('Failed to submit bill', 'error'); }
};

window.quickVerify = async (id, event) => {
    if (event) event.stopPropagation();
    try {
        await fetch(`${API_URL}/requests/${id}/verify`, { method: 'POST' });
        showToast('Approved. Technician dispatched for inspection.', 'success');
        if (modalDetail.classList.contains('show')) modalDetail.classList.remove('show');
        loadRequests();
    } catch { showToast('Action failed', 'error'); }
};

window.quickApprove_Est = async (id, event) => {
    if (event) event.stopPropagation();
    try {
        await fetch(`${API_URL}/requests/${id}/approve-estimate`, { method: 'POST' });
        showToast('Budget approved. Technician can proceed.', 'success');
        if (modalDetail.classList.contains('show')) modalDetail.classList.remove('show');
        loadRequests();
    } catch { showToast('Action failed', 'error'); }
};

window.quickApprove_Replacement = async (id, event) => {
    if (event) event.stopPropagation();
    try {
        const res = await fetch(`${API_URL}/requests/${id}/approve`, { method: 'POST' });
        if (res.ok) {
            showToast('Replacement approved successfully.', 'success');
            if (modalDetail.classList.contains('show')) modalDetail.classList.remove('show');
            loadRequests();
        } else {
            showToast('Replacement approval failed.', 'error');
        }
    } catch { showToast('Action failed', 'error'); }
};

window.quickClose = async (id, event) => {
    if (event) event.stopPropagation();
    try {
        const res = await fetch(`${API_URL}/requests/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'resolved' })
        });
        if (res.ok) {
            showToast('Ticket acknowledged and closed.', 'success');
            if (modalDetail.classList.contains('show')) modalDetail.classList.remove('show');
            loadRequests();
        } else {
            showToast('Failed to close ticket.', 'error');
        }
    } catch { showToast('Action failed', 'error'); }
};


window.quickDecline = async (id, event) => {
    if (event) event.stopPropagation();
    try {
        await fetch(`${API_URL}/requests/${id}/reject`, { method: 'POST' });
        showToast('Ticket declined and archived.', 'success');
        if (modalDetail.classList.contains('show')) modalDetail.classList.remove('show');
        loadRequests();
    } catch { showToast('Action failed', 'error'); }
};
