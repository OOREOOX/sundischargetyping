const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'hospital.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'doctor', 'staff')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS discharges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_code TEXT,
    patient_name TEXT NOT NULL,
    age TEXT,
    sex TEXT,
    address TEXT,
    phone TEXT,
    admission_date TEXT,
    admission_time TEXT,
    discharge_date TEXT,
    discharge_time TEXT,
    bed_number TEXT,
    consultant_name TEXT,
    ot_date TEXT,
    final_diagnosis TEXT,
    history TEXT,
    investigation TEXT,
    condition_at_discharge TEXT,
    treatment TEXT,
    advice TEXT DEFAULT '[]',
    medicines TEXT DEFAULT '[]',
    follow_up TEXT,
    review_text TEXT DEFAULT 'Review After 7 Days at OPD/ ER SOS.',
    status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'completed')),
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    data TEXT NOT NULL,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS signatures (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    role_type TEXT NOT NULL,
    image_data TEXT NOT NULL,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
  );
`);

// Add signature columns to discharges if they don't exist (migration)
try { db.prepare('ALTER TABLE discharges ADD COLUMN rmo_signature TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE discharges ADD COLUMN rmo_signature_name TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE discharges ADD COLUMN consultant_signature TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE discharges ADD COLUMN consultant_signature_name TEXT').run(); } catch (e) {}

// Seed default admin user if not exists
const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
if (!existingAdmin) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)').run(
    'admin', hashedPassword, 'Administrator', 'admin'
  );
  console.log('Default admin user created (admin / admin123)');
}

// Seed default doctor if not exists
const existingDoctor = db.prepare('SELECT id FROM users WHERE username = ?').get('doctor');
if (!existingDoctor) {
  const hashedPassword = bcrypt.hashSync('doctor123', 10);
  db.prepare('INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)').run(
    'doctor', hashedPassword, 'Dr. Sudipta Ghosh', 'doctor'
  );
  console.log('Default doctor user created (doctor / doctor123)');
}

module.exports = db;
