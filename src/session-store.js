// Sessions stockées dans SQLite : elles survivent au redémarrage et les anciennes sont supprimées automatiquement.
const session = require('express-session');
const db = require('./db');
db.exec('CREATE TABLE IF NOT EXISTS sessions(sid TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL)');
const expiry = (sess) => (sess && sess.cookie && sess.cookie.expires ? new Date(sess.cookie.expires).getTime() : Date.now() + 3600000);

class SqliteStore extends session.Store {
  get(sid, cb) {
    try { const r = db.prepare('SELECT data FROM sessions WHERE sid=? AND expires>?').get(sid, Date.now()); cb(null, r ? JSON.parse(r.data) : null); }
    catch (e) { cb(e); }
  }
  set(sid, sess, cb) {
    try {
      db.prepare('INSERT INTO sessions(sid,data,expires) VALUES(?,?,?) ON CONFLICT(sid) DO UPDATE SET data=excluded.data, expires=excluded.expires').run(sid, JSON.stringify(sess), expiry(sess));
      if (cb) cb(null);
    } catch (e) { if (cb) cb(e); }
  }
  touch(sid, sess, cb) {
    try { db.prepare('UPDATE sessions SET expires=? WHERE sid=?').run(expiry(sess), sid); if (cb) cb(null); }
    catch (e) { if (cb) cb(e); }
  }
  destroy(sid, cb) {
    try { db.prepare('DELETE FROM sessions WHERE sid=?').run(sid); if (cb) cb(null); }
    catch (e) { if (cb) cb(e); }
  }
}
setInterval(() => db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now()), 10 * 60 * 1000).unref();
module.exports = SqliteStore;
