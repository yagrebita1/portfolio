const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
fs.mkdirSync(path.join(__dirname, '..', 'data'), { recursive: true });
const db = new DatabaseSync(path.join(__dirname, '..', 'data', 'portfolio.db'));
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS admin(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, totp_secret TEXT, totp_enabled INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, title TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, summary TEXT, content TEXT, image TEXT, published INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS certifications(id INTEGER PRIMARY KEY, name TEXT NOT NULL, issuer TEXT, obtained TEXT, link TEXT);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, name TEXT, email TEXT, body TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, is_read INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS login_attempts(id INTEGER PRIMARY KEY, ip TEXT, username TEXT, success INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
// Migration : nouvelles colonnes du design v2 (sans toucher aux données existantes)
const cols = db.prepare('PRAGMA table_info(projects)').all().map((c) => c.name);
for (const [n, d] of [['category', "TEXT DEFAULT 'Réseau'"], ['tags', "TEXT DEFAULT ''"], ['learned', 'TEXT']]) {
  if (!cols.includes(n)) db.exec(`ALTER TABLE projects ADD COLUMN ${n} ${d}`);
}
module.exports = db;
