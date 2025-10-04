const { getDatabase } = require('../config/database');

/**
 * Lightweight repository for SQLite using better-sqlite3.
 * IMPORTANT: we DO NOT cache the DB instance at construction time,
 * so we can safely require this module before initializeDatabase()
 * finishes. Each method grabs the current DB handle on-demand.
 */
class SQLiteRepository {
  constructor(table) {
    this.table = table;
  }

  _db() {
    const db = getDatabase();
    if (!db) throw new Error('Database not initialized yet');
    return db;
  }

  findById(id) {
    return this._db().prepare(`SELECT * FROM ${this.table} WHERE id=?`).get(id);
  }

  findOne(conditions) {
    const keys = Object.keys(conditions);
    const where = keys.map(k => `${k}=?`).join(' AND ');
    return this._db()
      .prepare(`SELECT * FROM ${this.table} WHERE ${where} LIMIT 1`)
      .get(...keys.map(k => conditions[k]));
  }

  findAll(conditions = {}, opts = {}) {
    const keys = Object.keys(conditions);
    const where = keys.length ? ` WHERE ${keys.map(k => `${k}=?`).join(' AND ')}` : '';
    let q = `SELECT * FROM ${this.table}${where}`;
    if (opts.orderBy) q += ` ORDER BY ${opts.orderBy}`;
    if (opts.limit) q += ` LIMIT ${opts.limit}`;
    if (opts.offset) q += ` OFFSET ${opts.offset}`;
    return this._db()
      .prepare(q)
      .all(...keys.map(k => conditions[k]));
  }

  create(data) {
    const keys = Object.keys(data);
    const placeholders = keys.map(() => '?').join(',');
    const q = `INSERT INTO ${this.table} (${keys.join(',')}) VALUES (${placeholders})`;
    const res = this._db().prepare(q).run(...keys.map(k => data[k]));
    return this.findById(res.lastInsertRowid);
  }

  update(id, data) {
    const keys = Object.keys(data);
    const set = keys.map(k => `${k}=?`).join(',');
    const q = `UPDATE ${this.table} SET ${set} WHERE id=?`;
    this._db().prepare(q).run(...keys.map(k => data[k]), id);
    return this.findById(id);
  }

  delete(id) {
    return this._db().prepare(`DELETE FROM ${this.table} WHERE id=?`).run(id).changes > 0;
  }
}

module.exports = SQLiteRepository;
