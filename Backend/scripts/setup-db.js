const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const dbPath = process.env.DATABASE_PATH || './DB-Backend/database/dentalbuddy.db';
const absDbPath = path.isAbsolute(dbPath) ? dbPath : path.join(__dirname, '..', dbPath);

// Ensure directory exists
fs.mkdirSync(path.dirname(absDbPath), { recursive: true });

const db = new sqlite3.Database(absDbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

(async () => {
  try {
    // Example schema — tweak to your actual one
    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);

    const adminEmail = 'admin@dentalbuddy.local';
    const existing = await get(`SELECT id FROM users WHERE email = ?`, [adminEmail]);
    if (!existing) {
      const hash = await bcrypt.hash('admin123', 10);
      await run(
        `INSERT INTO users (email, password, role) VALUES (?, ?, ?)`,
        [adminEmail, hash, 'admin']
      );
      console.log(`Seeded default admin: ${adminEmail} / admin123`);
    } else {
      console.log('Admin user already exists — skipping seed.');
    }

    db.close();
  } catch (e) {
    console.error('DB setup error:', e.message);
    db.close();
    process.exit(1);
  }
})();
