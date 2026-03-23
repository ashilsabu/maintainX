from database import get_db_connection, init_db

print("Resetting database to apply completely new schema...")

try:
    conn = get_db_connection()
    conn.execute('DROP TABLE IF EXISTS requests')
    conn.execute('DROP TABLE IF EXISTS locations')
    conn.execute('DROP TABLE IF EXISTS users')
    conn.commit()
    conn.close()
except Exception as e:
    print(f"Error dropping tables: {e}")

init_db()
print("Database successfully re-seeded with updated schema (is_viewed, reset_token, technician_feedback) and all new blocks and rooms.")
