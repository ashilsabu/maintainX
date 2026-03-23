import sqlite3

def fetch_all_users():
    try:
        # 1. Connect to the database file
        connection = sqlite3.connect('database.db')
        
        # 2. Create a cursor object to execute SQL
        cursor = connection.cursor()
        
        # 3. Execute the SELECT query
        cursor.execute("SELECT * FROM users")
        
        # 4. Fetch all results
        users = cursor.fetchall()
        
        # 5. Process and display the data
        for user in users:
            print(user)

    except sqlite3.Error as e:
        print(f"An error occurred: {e}")
        
    finally:
        # 6. Always close the connection
        if connection:
            connection.close()

if __name__ == "__main__":
    fetch_all_users()