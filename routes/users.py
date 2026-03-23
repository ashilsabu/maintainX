from flask import Blueprint, jsonify
from database import get_db_connection

users_bp = Blueprint('users', __name__)

@users_bp.route('/pending', methods=['GET'])
def get_pending_users():
    conn = get_db_connection()
    users = conn.execute('SELECT id, username, email, role, name, department FROM users WHERE is_active = 0').fetchall()
    conn.close()
    return jsonify([dict(u) for u in users])

@users_bp.route('/<int:id>/approve', methods=['POST'])
def approve_user(id):
    conn = get_db_connection()
    conn.execute('UPDATE users SET is_active = 1 WHERE id = ?', (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'User approved successfully'})

@users_bp.route('/<int:id>/reject', methods=['POST'])
def reject_user(id):
    conn = get_db_connection()
    conn.execute('DELETE FROM users WHERE id = ? AND is_active = 0', (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'User rejected and deleted'})
