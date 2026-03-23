from flask import Blueprint, request, jsonify
from database import get_db_connection

requests_bp = Blueprint('requests', __name__)

@requests_bp.route('/', methods=['GET'])
def get_requests():
    role = request.args.get('role')

    conn = get_db_connection()
    query = '''
        SELECT r.*, u.name as reporter_name, l.block, l.floor, l.room 
        FROM requests r
        JOIN users u ON r.user_id = u.id
        JOIN locations l ON r.location_id = l.id
        ORDER BY r.created_at DESC
    '''
    requests_raw = conn.execute(query).fetchall()
    conn.close()

    results = []
    for req in requests_raw:
        d = dict(req)
        d['is_viewed'] = bool(d['is_viewed'])

        # --- FINANCIAL ABSTRACTION ---
        # Only the Principal can see the actual monetary amounts.
        # All other users see estimate_text and bill_text (descriptions) but NOT costs.
        if role != 'principal':
            d['estimate_cost'] = None
            d['bill_cost'] = None

        results.append(d)

    return jsonify(results)

@requests_bp.route('/', methods=['POST'])
def create_request():
    data = request.json
    
    user_id = data.get('user_id')
    req_type = data.get('type')
    desc = data.get('description')
    loc_id = data.get('location_id')
    
    if not all([user_id, req_type, desc, loc_id]):
        print(f"DEBUG: Missing fields - user_id={user_id}, type={req_type}, description={desc}, location_id={loc_id}")
        return jsonify({'error': 'Missing required fields'}), 400
    
    print(f"DEBUG: Creating request - user_id={user_id}, type={req_type}, location_id={loc_id}")
        
    conn = get_db_connection()
    # All requests start at pending_hod — HOD first verifies before anything goes to principal
    initial_status = 'pending_hod'
    conn.execute(
        'INSERT INTO requests (user_id, type, description, status, location_id, is_viewed) VALUES (?, ?, ?, ?, ?, 0)',
        (user_id, req_type, desc, initial_status, loc_id)
    )
    conn.commit()
    conn.close()

    return jsonify({'message': 'Request created successfully'}), 201

# --- WORKFLOW ACTIONS ---

@requests_bp.route('/<int:id>/verify', methods=['POST'])
def verify_request(id):
    """HOD approves. Ticket goes to technician for inspection."""
    conn = get_db_connection()
    conn.execute('UPDATE requests SET status = "hod_approved" WHERE id = ?', (id,))
    conn.commit()
    conn.close()

    return jsonify({'message': 'HOD approved. Technician has been notified to inspect.'})

@requests_bp.route('/<int:id>/submit-estimate', methods=['POST'])
def submit_estimate(id):
    """Technician submits inspection notes, parts list, and cost estimate to Principal."""
    data = request.json
    estimate_text = data.get('estimate_text', '')
    estimate_cost = data.get('estimate_cost', 0)
    conn = get_db_connection()
    conn.execute(
        'UPDATE requests SET status = "pending_principal", estimate_text = ?, estimate_cost = ?, is_viewed = 1 WHERE id = ?',
        (estimate_text, estimate_cost, id)
    )
    conn.commit()
    conn.close()

    return jsonify({'message': 'Estimate submitted to Principal for approval.'})

@requests_bp.route('/<int:id>/approve-estimate', methods=['POST'])
def approve_estimate(id):
    """Principal approves the estimate. Technician is authorized to buy parts and start work."""
    conn = get_db_connection()
    conn.execute('UPDATE requests SET status = "work_approved" WHERE id = ?', (id,))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Estimate approved. Technician authorized to proceed.'})

@requests_bp.route('/<int:id>/submit-bill', methods=['POST'])
def submit_bill(id):
    """Technician submits the final bill and work completion notes after finishing."""
    data = request.json
    bill_text = data.get('bill_text', '')
    bill_cost = data.get('bill_cost', 0)
    conn = get_db_connection()
    conn.execute(
        'UPDATE requests SET status = "pending_bill", bill_text = ?, bill_cost = ? WHERE id = ?',
        (bill_text, bill_cost, id)
    )
    conn.commit()
    conn.close()

    return jsonify({'message': 'Bill submitted. Awaiting Principal acknowledgement.'})

@requests_bp.route('/<int:id>/close', methods=['POST'])
def close_request(id):
    """Principal acknowledges the bill and closes the ticket."""
    conn = get_db_connection()
    conn.execute('UPDATE requests SET status = "resolved" WHERE id = ?', (id,))
    conn.commit()
    conn.close()
        
    return jsonify({'message': 'Ticket closed and resolved.'})

@requests_bp.route('/<int:id>/approve', methods=['POST'])
def approve_request(id):
    """Principal action: approve a replacement request directly."""
    conn = get_db_connection()
    conn.execute('UPDATE requests SET status = "approved" WHERE id = ?', (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Approved by Principal.'})

@requests_bp.route('/<int:id>/reject', methods=['POST'])
def reject_request(id):
    """HOD or Principal declines a ticket."""
    conn = get_db_connection()
    conn.execute('UPDATE requests SET status = "rejected" WHERE id = ?', (id,))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Ticket declined.'})

@requests_bp.route('/<int:id>/feedback', methods=['POST'])
def provide_feedback(id):
    """Technician / Manager generic feedback update."""
    data = request.json
    status = data.get('status')
    feedback = data.get('feedback')
    is_viewed = data.get('is_viewed', True)
    conn = get_db_connection()
    conn.execute(
        'UPDATE requests SET status = ?, technician_feedback = ?, is_viewed = ? WHERE id = ?',
        (status, feedback, 1 if is_viewed else 0, id)
    )
    conn.commit()
    conn.close()
    return jsonify({'message': 'Feedback and status updated.'})
