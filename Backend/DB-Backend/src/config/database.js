const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

let dbInstance = null;
let dbType = 'sqlite';

const initializeDatabase = async () => {
  try {
    if (process.env.MONGODB_URI && process.env.MONGODB_URI.trim() !== '') {
      dbType = 'mongodb';
      const mongoose = require('mongoose');
      await mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
      dbInstance = mongoose.connection;
      logger.info('Connected to MongoDB (Pro mode)');
    } else {
      dbType = 'sqlite';
      const Database = require('better-sqlite3');
      const dbPath = process.env.DATABASE_PATH || path.join(process.env.APP_DATA_PATH || process.cwd(), 'database', 'dentalbuddy.db');
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      dbInstance = new Database(dbPath);
      dbInstance.pragma('journal_mode = WAL');
      initializeSQLiteTables(dbInstance);
      logger.info(`Connected to SQLite at ${dbPath}`);
    }
  } catch (err) {
    logger.error('Database init failed', err);
    throw err;
  }
};

const initializeSQLiteTables = (db) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patientId TEXT UNIQUE,
      firstName TEXT, lastName TEXT, email TEXT, phone TEXT,
      dateOfBirth TEXT, address TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS uploads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      originalName TEXT NOT NULL,
      mimetype TEXT NOT NULL,
      size INTEGER NOT NULL,
      module TEXT NOT NULL,
      patientId INTEGER,
      uploadedBy INTEGER,
      storageType TEXT NOT NULL,
      storagePath TEXT NOT NULL,
      cloudUrl TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      module TEXT,
      UNIQUE(key, module)
    );
  `);

  // seed admin user if none
  const row = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (!row || row.c === 0) {
    const bcrypt = require('bcryptjs');
    const pwd = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (username,email,password,role) VALUES (?,?,?,?)')
      .run('admin', 'admin@dentalbuddy.local', pwd, 'admin');
  }

  // default storage settings per module
  const modules = ['xray','photos','labReports','documents','consentForms','prescriptions','invoices','insurance','inventoryImages','generalMedia'];
  for (const m of modules) {
    const exists = db.prepare('SELECT 1 FROM settings WHERE key=? AND module=?').get('storage_type', m);
    if (!exists) {
      db.prepare('INSERT OR IGNORE INTO settings (key,value,module) VALUES (?,?,?)').run('storage_type','local',m);
      const defPath = path.join(process.env.APP_DATA_PATH || path.join(process.cwd(),'media'), m);
      db.prepare('INSERT OR IGNORE INTO settings (key,value,module) VALUES (?,?,?)').run('storage_path', defPath, m);
    }
  }
};

const getDatabase = () => dbInstance;
const getDatabaseType = () => dbType;

module.exports = { initializeDatabase, getDatabase, getDatabaseType };