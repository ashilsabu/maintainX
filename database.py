import sqlite3
from werkzeug.security import generate_password_hash

DB_PATH = 'database.db'

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    c = conn.cursor()
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL,
            name TEXT NOT NULL,
            department TEXT DEFAULT NULL,
            reset_token TEXT DEFAULT NULL,
            otp_code TEXT DEFAULT NULL,
            otp_expiry TIMESTAMP DEFAULT NULL,
            is_active BOOLEAN DEFAULT 1
        )
    ''')
    
    # Create Locations Table
    c.execute('''
        CREATE TABLE IF NOT EXISTS locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            block TEXT NOT NULL,
            floor TEXT NOT NULL,
            room TEXT NOT NULL
        )
    ''')
    
    # Create Requests Table with new technician feedback columns
    c.execute('''
        CREATE TABLE IF NOT EXISTS requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            type TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            location_id INTEGER NOT NULL,
            is_viewed BOOLEAN DEFAULT 0,
            technician_feedback TEXT DEFAULT NULL,
            estimate_text TEXT DEFAULT NULL,
            estimate_cost REAL DEFAULT NULL,
            bill_text TEXT DEFAULT NULL,
            bill_cost REAL DEFAULT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (location_id) REFERENCES locations (id)
        )
    ''')
    

    # Seed Data
    c.execute('SELECT COUNT(*) FROM users')
    if c.fetchone()[0] == 0:
        # Seed Users (username, email, password, role, name, department, is_active)
        hashed_pass = generate_password_hash('pass123')

        users = [
            ('afra', 'maintainxsupport@gmail.com', hashed_pass, 'advisor', 'Afra', None, 1),
            ('hod_cs', 'maintainxsupport@gmail.com', hashed_pass, 'hod', 'HOD Computer Science', 'A-Block', 1),
            ('hod_ee', 'maintainxsupport@gmail.com', hashed_pass, 'hod', 'HOD Electrical', 'B-Block', 1),
            ('hod_me', 'maintainxsupport@gmail.com', hashed_pass, 'hod', 'HOD Mechanical', 'C-Block', 1),
            ('hod_ec', 'maintainxsupport@gmail.com', hashed_pass, 'hod', 'HOD Electronics & Communication', 'D-Block', 1),
            ('principal', 'maintainxsupport@gmail.com', hashed_pass, 'principal', 'College Principal', None, 1),
            ('technician', 'maintainxsupport@gmail.com', hashed_pass, 'technician', 'Tech Support', None, 1),
        ]
        c.executemany('INSERT INTO users (username, email, password, role, name, department, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)', users)
        
        # Seed Locations mapping
        locations = [
            # A-Block 1st Floor
            ('A-Block', '1st Floor', 'A101(Library)'),
            ('A-Block', '1st Floor', 'A102(Librarian Room)'),
            ('A-Block', '1st Floor', 'A103(Server Room)'),
            ('A-Block', '1st Floor', 'A104(HOD Room)'),
            ('A-Block', '1st Floor', 'A105(Central Computing Center)'),
            ('A-Block', '1st Floor', 'A106(Ladies Restroom)'),
            ('A-Block', '1st Floor', 'A106(Digital Image Processing Lab)'),
            # A-Block 2nd Floor
            ('A-Block', '2nd Floor', 'A201(PG Lab)'),
            ('A-Block', '2nd Floor', 'A202(UPS Room)'),
            ('A-Block', '2nd Floor', 'A203(System Programming Lab)'),
            ('A-Block', '2nd Floor', 'A204(Administrative Office/Exam Cell)'),
            ('A-Block', '2nd Floor', 'A205(Seminar Hall)'),
            ('A-Block', '2nd Floor', 'A206(Conference Room)'),
            ('A-Block', '2nd Floor', 'A207(Gents Toilet)'),
            ('A-Block', '2nd Floor', 'A208(Computer Programming Lab)'),
            # A-Block 3rd Floor
            ('A-Block', '3rd Floor', 'A301(Faculty Room)'),
            ('A-Block', '3rd Floor', 'A302(Class Room)'),
            ('A-Block', '3rd Floor', 'A303(Department of General Engineering)'),
            ('A-Block', '3rd Floor', 'A304(Class Room)'),
            ('A-Block', '3rd Floor', 'A305(Class Room)'),
            ('A-Block', '3rd Floor', 'A306(Ladies Restroom)'),

            # D-Block 1st Floor
            ('D-Block', '1st Floor', 'D102(Class Room)'),
            ('D-Block', '1st Floor', 'D103(Class Room)'),
            ('D-Block', '1st Floor', 'D104(Staff Room)'),
            ('D-Block', '1st Floor', 'D105(Class Room)'),
            ('D-Block', '1st Floor', 'D106(Seminar Hall)'),
            ('D-Block', '1st Floor', 'D107(Boys Toilet)'),
            ('D-Block', '1st Floor', 'D108(Class Room)'),
            # D-Block 2nd Floor
            ('D-Block', '2nd Floor', 'D201(Digital Electronics Lab)'),
            ('D-Block', '2nd Floor', 'D202(Communication Lab)'),
            ('D-Block', '2nd Floor', 'D203(Basic Electronics Lab)'),
            ('D-Block', '2nd Floor', 'D204(NSS Room)'),
            ('D-Block', '2nd Floor', 'D205(Placement Cell)'),
            ('D-Block', '2nd Floor', 'D206(Project Lab)'),
            ('D-Block', '2nd Floor', 'D207(Signal Processing Lab)'),
            ('D-Block', '2nd Floor', 'D208(Project Lab)'),
            ('D-Block', '2nd Floor', 'D209(Girls Restroom)'),
            ('D-Block', '2nd Floor', 'D210(Ladies Restroom)'),
            ('D-Block', '2nd Floor', 'D211(Embedded System Lab)'),
            ('D-Block', '2nd Floor', 'D212(HOD Room)'),

            # B-Block 1st Floor
            ('B-Block', '1st Floor', 'B101(Staff Room)'),
            ('B-Block', '1st Floor', 'B102(Class Room)'),
            ('B-Block', '1st Floor', 'B103(Class Room)'),
            ('B-Block', '1st Floor', 'B104(Class Room)'),
            ('B-Block', '1st Floor', 'B105(Class Room)'),
            ('B-Block', '1st Floor', 'B106(Class Room)'),
            ('B-Block', '1st Floor', 'B107(Class Room)'),
            ('B-Block', '1st Floor', 'B108(Class Room)'),
            # B-Block 2nd Floor
            ('B-Block', '2nd Floor', 'B201(Project Lab)'),
            ('B-Block', '2nd Floor', 'B202(Class Room)'),
            ('B-Block', '2nd Floor', 'B203(Software Development Lab)'),
            ('B-Block', '2nd Floor', 'B204(Class Room)'),
            ('B-Block', '2nd Floor', 'B205(Class Room)'),
            ('B-Block', '2nd Floor', 'B206(Class Room)'),
            ('B-Block', '2nd Floor', 'B207(UPS Room)'),
            ('B-Block', '2nd Floor', 'B208(Physics Lab)'),

            # C-Block 1st Floor
            ('C-Block', '1st Floor', 'C101(Electrical Lab)'),
            ('C-Block', '1st Floor', 'C102(Staff Room)'),
            # C-Block 2nd Floor
            ('C-Block', '2nd Floor', 'C201(Class Room)'),
            ('C-Block', '2nd Floor', 'C202(Class Room)'),
            ('C-Block', '2nd Floor', 'C203(Class Room)'),
            ('C-Block', '2nd Floor', 'C204(Class Room)')
        ]
        c.executemany('INSERT INTO locations (block, floor, room) VALUES (?, ?, ?)', locations)
        
    conn.commit()
    conn.close()

if __name__ == '__main__':
    init_db()
    print("Database initialized successfully.")
