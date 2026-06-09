from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import pandas as pd
import joblib
import sqlite3

app = Flask(__name__)
# Enable CORS so your HTML file can communicate with this API
CORS(app)

# ==========================================
# DATABASE SETUP (WITH AUTO-HEALER)
# ==========================================
def init_db():
    conn = sqlite3.connect('fraudguard.db')
    c = conn.cursor()
    
    # 1. Create the base transactions table
    c.execute('''
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            merchant TEXT,
            location TEXT,
            amount REAL,
            is_fraud BOOLEAN,
            probability REAL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 2. AUTO-HEALER: Forcefully inject the new user_email column if it's missing!
    try:
        c.execute('ALTER TABLE transactions ADD COLUMN user_email TEXT DEFAULT "unknown"')
    except sqlite3.OperationalError:
        pass # If it throws an error, it means the column already exists. All good!

    # 3. Create the users table
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    c.execute('SELECT * FROM users WHERE email = "admin@university.edu"')
    if not c.fetchone():
        hashed_pw = generate_password_hash("password123")
        c.execute('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', 
                  ("Default Admin", "admin@university.edu", hashed_pw))
        
    conn.commit()
    conn.close()

# Run the database setup when the app starts
init_db()

# ==========================================
# MACHINE LEARNING SETUP
# ==========================================
try:
    model = joblib.load("xgboost_model.pkl") 
    print("✅ XGBoost Model loaded successfully.")
    print("✅ SQLite Database initialized.")
except Exception as e:
    print(f"❌ Error loading model: {e}")

# ==========================================
# AUTHENTICATION ROUTES 
# ==========================================
@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({"status": "error", "message": "All fields are required."}), 400

    hashed_pw = generate_password_hash(password)

    try:
        conn = sqlite3.connect('fraudguard.db')
        c = conn.cursor()
        c.execute('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', (name, email, hashed_pw))
        conn.commit()
        conn.close()
        return jsonify({"status": "success", "message": "Account created successfully!", "name": name, "email": email})
    except sqlite3.IntegrityError:
        return jsonify({"status": "error", "message": "Email already exists. Please log in."}), 400
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    try:
        conn = sqlite3.connect('fraudguard.db')
        c = conn.cursor()
        c.execute('SELECT name, password_hash FROM users WHERE email = ?', (email,))
        user = c.fetchone()
        conn.close()

        if user and check_password_hash(user[1], password):
            return jsonify({"status": "success", "message": "Login successful", "name": user[0], "email": email})
        else:
            return jsonify({"status": "error", "message": "Invalid email or password."}), 401
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ==========================================
# TRANSACTION API ROUTES
# ==========================================
@app.route('/predict', methods=['POST'])
def predict_fraud():
    try:
        payload = request.get_json()
        features_data = payload.get('features')
        meta_data = payload.get('meta', {}) 
        
        features = pd.DataFrame([features_data])
        base_probability = float(model.predict_proba(features)[0][1])
        
        user_email = meta_data.get('user_email', 'unknown') 
        custom_amount = float(meta_data.get('amount', 0))
        time_str = str(meta_data.get('time', '')).strip().upper()
        merchant = str(meta_data.get('merchant', '')).lower()
        location = str(meta_data.get('location', '')).lower()
        
        final_probability = base_probability

        # RULE A: Amount Anomalies
        if custom_amount <= 2.00:
            final_probability += 0.35  
        elif custom_amount >= 5000:
            final_probability += 0.40  
        elif custom_amount >= 1000:
            final_probability += 0.15

        # RULE B: Time Anomalies
        late_night_hours = ["1:", "2:", "3:", "4:", "5:", "01:", "02:", "03:", "04:", "05:"]
        if "AM" in time_str and any(time_str.startswith(hour) for hour in late_night_hours):
            final_probability += 0.35 

        # RULE C: Keywords
        if "unknown" in merchant or "offshore" in merchant:
            final_probability += 0.10 
        if "international" in location or "ip:" in location:
            final_probability += 0.10

        final_probability = min(final_probability, 0.999)
        is_fraud = bool(final_probability >= 0.50)

        # Save the transaction linked to the user's email
        if meta_data:
            conn = sqlite3.connect('fraudguard.db')
            c = conn.cursor()
            c.execute('''
                INSERT INTO transactions (user_email, merchant, location, amount, is_fraud, probability)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (user_email, meta_data.get('merchant'), meta_data.get('location'), custom_amount, is_fraud, final_probability))
            conn.commit()
            conn.close()
        
        return jsonify({"is_fraud": is_fraud, "fraud_probability": final_probability, "status": "success"})
        
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 400

@app.route('/history', methods=['GET'])
def get_history():
    try:
        user_email = request.args.get('email')
        
        conn = sqlite3.connect('fraudguard.db')
        conn.row_factory = sqlite3.Row 
        c = conn.cursor()
        c.execute('SELECT * FROM transactions WHERE user_email = ? ORDER BY timestamp DESC LIMIT 50', (user_email,))
        rows = c.fetchall()
        conn.close()
        history = [dict(row) for row in rows]
        return jsonify({"status": "success", "data": history})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 400

@app.route('/clear_history', methods=['POST'])
def clear_history():
    try:
        data = request.get_json()
        user_email = data.get('email')
        
        conn = sqlite3.connect('fraudguard.db')
        c = conn.cursor()
        c.execute('DELETE FROM transactions WHERE user_email = ?', (user_email,))
        conn.commit()
        conn.close()
        return jsonify({"status": "success", "message": "Your database history was wiped."})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 400

@app.route('/delete_transaction/<int:tx_id>', methods=['DELETE'])
def delete_transaction(tx_id):
    try:
        conn = sqlite3.connect('fraudguard.db')
        c = conn.cursor()
        c.execute('DELETE FROM transactions WHERE id = ?', (tx_id,))
        conn.commit()
        conn.close()
        return jsonify({"status": "success", "message": f"Transaction {tx_id} deleted."})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)