const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const Database = require('better-sqlite3');

// Use DATABASE_PATH if set; otherwise default to DB-Backend/database/dentalbuddy.db
const DB_PATH =
  process.env.DATABASE_PATH ||
  path.resolve(__dirname, '..', 'database', 'dentalbuddy.db');

const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

console.log('Initializing SQLite at:', DB_PATH);

const db = new Database(DB_PATH);

// Create users table if missing (noop if it already exists)
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username   TEXT,
    role       TEXT,
    id_number  TEXT,
    password   TEXT
  )
`);

// Seed an Admin if none exists
const hasAdmin = db.prepare(
  `SELECT 1 FROM users WHERE lower(role)='admin' LIMIT 1`
).get();

if (!hasAdmin) {
  db.prepare(
    `INSERT INTO users (username, role, id_number, password) VALUES (?, ?, ?, ?)`
  ).run('admin', 'Admin', 'ADMIN001', 'admin123');

  console.log(
    'Seeded default Admin (username: admin, password: admin123, id_number: ADMIN001)'
  );
}

console.log('Database setup complete.');
