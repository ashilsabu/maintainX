from flask import Blueprint, request, jsonify
from database import get_db_connection
from extensions import mail
from flask_mail import Message
import random
import string
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash, check_password_hash

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    conn = get_db_connection()
    user = conn.execute(
        'SELECT id, username, password, role, name, department, is_active FROM users WHERE username = ?',
        (username,)
    ).fetchone()
    conn.close()
    
    if user and check_password_hash(user['password'], password):
        if not user['is_active']:
            return jsonify({'error': 'Account pending approval from Principal.'}), 403
        
        user_dict = dict(user)
        # Don't send is_active or password back to frontend
        del user_dict['is_active']
        del user_dict['password']
        return jsonify(user_dict)
    return jsonify({'error': 'Invalid credentials'}), 401

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    name = data.get('name')
    role = data.get('role', 'class_staff')
    department = data.get('department')
    
    if not all([username, email, password, name]):
        return jsonify({'error': 'All fields are required.'}), 400
        
    hashed_password = generate_password_hash(password)
    conn = get_db_connection()
    try:
        # Default is_active = 0 (false)
        conn.execute(
            'INSERT INTO users (username, email, password, role, name, department, is_active) VALUES (?, ?, ?, ?, ?, ?, 0)',
            (username, email, hashed_password, role, name, department)
        )
        conn.commit()
    except Exception as e:
        conn.close()
        return jsonify({'error': 'Username or Email already exists.'}), 409
        
    conn.close()
    return jsonify({'message': 'Registration successful. Awaiting Principal approval.'}), 201

@auth_bp.route('/reset-password', methods=['POST'])
def request_password_reset():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    
    conn = get_db_connection()
    user = conn.execute('SELECT id FROM users WHERE username = ? AND email = ?', (username, email)).fetchone()
    if user:
        # Generate 6 digit OTP
        otp = ''.join(random.choices(string.digits, k=6))
        expiry = (datetime.now() + timedelta(minutes=15)).strftime('%Y-%m-%d %H:%M:%S')
        
        conn.execute('UPDATE users SET otp_code = ?, otp_expiry = ? WHERE id = ?', (otp, expiry, user['id']))
        conn.commit()
        conn.close()
        
        # Send Email
        try:
            msg = Message('MaintainX Password Reset OTP', recipients=[email])
            msg.body = f"Your OTP for password reset is: {otp}. It is valid for 15 minutes."
            mail.send(msg)
            return jsonify({'message': 'OTP sent to your email.'})
        except Exception as e:
            # If email fails, we might still return the OTP for debugging/demo purposes based on current dummy state
            print("Email Send Error:", e)
            return jsonify({'message': f'Failed to send email. (Demo OTP fallback: {otp})'})
            
    conn.close()
    return jsonify({'error': 'Invalid Username or Email'}), 404

@auth_bp.route('/update-password', methods=['POST'])
def update_password():
    data = request.json
    otp = data.get('otp')
    new_password = data.get('new_password')
    
    if not otp or not new_password:
        return jsonify({'error': 'OTP and new password are required.'}), 400
        
    conn = get_db_connection()
    user = conn.execute('SELECT id, otp_expiry FROM users WHERE otp_code = ?', (otp,)).fetchone()
    
    if user:
        expiry_dt = datetime.strptime(user['otp_expiry'], '%Y-%m-%d %H:%M:%S')
        if datetime.now() > expiry_dt:
            conn.close()
            return jsonify({'error': 'OTP has expired'}), 400
            
        hashed_password = generate_password_hash(new_password)
        conn.execute('UPDATE users SET password = ?, otp_code = NULL, otp_expiry = NULL WHERE id = ?', (hashed_password, user['id']))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Password updated successfully'})
        
    conn.close()
    return jsonify({'error': 'Invalid OTP'}), 400
