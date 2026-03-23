from flask import Flask, jsonify, render_template
from flask_cors import CORS
from database import init_db, get_db_connection
import os
from extensions import mail
from dotenv import load_dotenv

load_dotenv()

def create_app():
    app = Flask(__name__, static_folder='static', template_folder='templates')
    CORS(app)

    # --- CONFIGURATION (Flask-Mail) ---
    app.config['MAIL_SERVER'] = 'smtp.gmail.com'
    app.config['MAIL_PORT'] = 587
    app.config['MAIL_USE_SSL'] = False
    app.config['MAIL_USE_TLS'] = True
    app.config['MAIL_USERNAME'] = os.getenv("MAIL_USER")
    app.config['MAIL_PASSWORD'] = os.getenv("MAIL_PASS")
    app.config['MAIL_DEFAULT_SENDER'] = os.getenv("MAIL_USER")
    
    mail.init_app(app)

    if not os.path.exists('database.db'):
        init_db()

    # --- UI ROUTES ---
    @app.route('/')
    def index():
        return render_template('index.html')

    @app.route('/reset-password')
    def reset_password_page():
        return render_template('reset-password.html')

    # --- BLUEPRINTS ---
    from routes.auth import auth_bp
    from routes.users import users_bp
    from routes.requests import requests_bp

    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(requests_bp, url_prefix='/api/requests')

    # --- LOCATIONS ---
    @app.route('/api/locations', methods=['GET'])
    def get_locations():
        conn = get_db_connection()
        locations = conn.execute('SELECT * FROM locations').fetchall()
        conn.close()
        return jsonify([dict(loc) for loc in locations])

    return app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
