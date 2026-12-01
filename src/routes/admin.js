const r = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const QR = require('qrcode');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const csrf = require('../csrf');
const totp = require('../totp');
const { CATEGORIES } = require('../lib/render');

const base = '/' + process.env.ADMIN_PATH;
const UP = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UP, { recursive: true });
const DUMMY = bcrypt.hashSync('dummy-password', 12); // égalise le temps de réponse si l'utilisateur n'existe pas
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } }).single('image');

const blocked = (ip) => db.prepare("SELECT COUNT(*) n FROM login_attempts WHERE ip=? AND success=0 AND created_at>datetime('now','-15 minutes')").get(ip).n >= 5;
const logAttempt = (ip, u, ok) => db.prepare('INSERT INTO login_attempts(ip,username,success) VALUES(?,?,?)').run(ip, u, ok ? 1 : 0);
const need = (req, res, next) => (req.session.adminId ? next() : res.redirect(base + '/login'));
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'projet';

// Contexte commun + pas de cache pour l'admin
r.use((req, res, next) => {
  res.locals.base = base;
  res.locals.admin = !!req.session.adminId;
  res.locals.csrf = csrf.token(req);
  res.locals.unread = req.session.adminId ? db.prepare('SELECT COUNT(*) n FROM messages WHERE is_read=0').get().n : 0;
  res.setHeader('Cache-Control', 'no-store');
  next();
});
// Les formulaires POST (urlencoded ou multipart) sont lus puis vérifiés contre le CSRF
r.use((req, res, next) => (req.method === 'POST' ? upload(req, res, (e) => (e ? next(e) : next())) : next()));
r.use((req, res, next) => (req.method === 'POST' ? csrf.check(req, res, next) : next()));

// ---------- Connexion : mot de passe puis code 2FA ----------
r.get('/login', (req, res) => res.render('admin/login', { error: null }));
r.post('/login', loginLimit, (req, res, next) => {
  const ip = req.ip;
  const u = String(req.body.username || '').slice(0, 50);
  const p = String(req.body.password || '').slice(0, 200);
  if (blocked(ip)) return res.status(429).render('admin/login', { error: 'Trop de tentatives. Réessaie dans 15 minutes.' });
  const a = db.prepare('SELECT * FROM admin WHERE username=?').get(u);
  const ok = bcrypt.compareSync(p, a ? a.password_hash : DUMMY) && !!a;
  logAttempt(ip, u, ok);
  if (!ok) return res.status(401).render('admin/login', { error: 'Identifiants incorrects.' });
  req.session.regenerate((e) => {
    if (e) return next(e);
    req.session.pendingId = a.id;
    res.redirect(base + (a.totp_enabled ? '/2fa' : '/setup-2fa'));
  });
});
r.get('/2fa', (req, res) => (req.session.pendingId ? res.render('admin/2fa', { error: null }) : res.redirect(base + '/login')));
r.post('/2fa', loginLimit, (req, res, next) => {
  const id = req.session.pendingId;
  if (!id) return res.redirect(base + '/login');
  if (blocked(req.ip)) return res.status(429).render('admin/2fa', { error: 'Trop de tentatives. Réessaie dans 15 minutes.' });
  const a = db.prepare('SELECT * FROM admin WHERE id=?').get(id);
  if (a && a.totp_enabled && totp.verify(a.totp_secret, req.body.code)) {
    logAttempt(req.ip, a.username + ' (2FA)', true);
    return req.session.regenerate((e) => {
      if (e) return next(e);
      req.session.adminId = a.id;
      res.redirect(base);
    });
  }
  logAttempt(req.ip, '2FA', false);
  res.status(401).render('admin/2fa', { error: 'Code invalide.' });
});
r.get('/setup-2fa', async (req, res, next) => {
  try {
    const id = req.session.pendingId;
    if (!id) return res.redirect(base + '/login');
    const a = db.prepare('SELECT * FROM admin WHERE id=?').get(id);
    if (a.totp_enabled) return res.redirect(base + '/2fa');
    let s = a.totp_secret;
    if (!s) { s = totp.newSecret(); db.prepare('UPDATE admin SET totp_secret=? WHERE id=?').run(s, id); }
    const qr = await QR.toDataURL(totp.uri(a.username, s));
    res.render('admin/setup2fa', { qr, secret: s, error: req.query.e ? 'Code invalide, réessaie.' : null });
  } catch (e) { next(e); }
});
r.post('/setup-2fa', loginLimit, (req, res, next) => {
  const id = req.session.pendingId;
  if (!id) return res.redirect(base + '/login');
  if (blocked(req.ip)) return res.status(429).send('Trop de tentatives. Réessaie dans 15 minutes.');
  const a = db.prepare('SELECT * FROM admin WHERE id=?').get(id);
  if (a && a.totp_secret && !a.totp_enabled && totp.verify(a.totp_secret, req.body.code)) {
    db.prepare('UPDATE admin SET totp_enabled=1 WHERE id=?').run(id);
    logAttempt(req.ip, a.username + ' (2FA activée)', true);
    return req.session.regenerate((e) => {
      if (e) return next(e);
      req.session.adminId = a.id;
      res.redirect(base);
    });
  }
  logAttempt(req.ip, '2FA setup', false);
  res.redirect(base + '/setup-2fa?e=1');
});
r.post('/logout', (req, res) => req.session.destroy(() => { res.clearCookie('sid'); res.redirect(base + '/login'); }));

// ---------- Tableau de bord ----------
r.get('/', need, (req, res) => {
  const n = (t, w = '') => db.prepare(`SELECT COUNT(*) n FROM ${t} ${w}`).get().n;
  res.render('admin/dashboard', {
    stats: { projects: n('projects'), published: n('projects', 'WHERE published=1'), certs: n('certifications'), unread: n('messages', 'WHERE is_read=0') },
    messages: db.prepare('SELECT * FROM messages ORDER BY created_at DESC LIMIT 5').all(),
  });
});

// ---------- Projets ----------
function saveImage(file) {
  if (!file) return null;
  const b = file.buffer;
  let ext = null;
  if (b[0] === 0xff && b[1] === 0xd8) ext = '.jpg';
  else if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) ext = '.png';
  else if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') ext = '.webp';
  if (!ext) { const e = new Error('Image invalide : seuls jpg, png et webp sont acceptés.'); e.status = 400; throw e; }
  const name = crypto.randomBytes(16).toString('hex') + ext; // nom régénéré, jamais celui de l'utilisateur
  fs.writeFileSync(path.join(UP, name), b);
  return name;
}
r.get('/projects', need, (req, res) => res.render('admin/projects', { projects: db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all() }));
r.get('/projects/new', need, (req, res) => res.render('admin/project-form', { p: null, categories: CATEGORIES }));
r.get('/projects/:id/edit', need, (req, res) => {
  const p = db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id);
  return p ? res.render('admin/project-form', { p, categories: CATEGORIES }) : res.status(404).send('Introuvable');
});
function saveProject(req, res, next) {
  try {
    const title = String(req.body.title || '').trim().slice(0, 120);
    if (!title) { const e = new Error('Le titre est obligatoire.'); e.status = 400; throw e; }
    const summary = String(req.body.summary || '').trim().slice(0, 300);
    const content = String(req.body.content || '').slice(0, 30000);
    const learned = String(req.body.learned || '').trim().slice(0, 3000);
    const category = CATEGORIES.includes(req.body.category) ? req.body.category : 'Réseau';
    const tags = [...new Set(String(req.body.tags || '').split(',').map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 6).join(',');
    const published = req.body.published ? 1 : 0;
    const img = saveImage(req.file);
    if (req.params.id) {
      const p = db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id);
      if (!p) return res.status(404).send('Introuvable');
      db.prepare('UPDATE projects SET title=?, summary=?, content=?, learned=?, category=?, tags=?, published=?, image=COALESCE(?,image) WHERE id=?').run(title, summary, content, learned, category, tags, published, img, p.id);
    } else {
      const b = slugify(title);
      let slug = b, i = 2;
      while (db.prepare('SELECT 1 FROM projects WHERE slug=?').get(slug)) slug = b + '-' + i++;
      db.prepare('INSERT INTO projects(title,slug,summary,content,learned,category,tags,image,published) VALUES(?,?,?,?,?,?,?,?,?)').run(title, slug, summary, content, learned, category, tags, img, published);
    }
    res.redirect(base + '/projects');
  } catch (e) { next(e); }
}
r.post('/projects/new', need, saveProject);
r.post('/projects/:id/edit', need, saveProject);
r.post('/projects/:id/delete', need, (req, res) => {
  db.prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  res.redirect(base + '/projects');
});

// ---------- Certifications ----------
r.get('/certifications', need, (req, res) => res.render('admin/certs', { certs: db.prepare('SELECT * FROM certifications ORDER BY obtained DESC').all() }));
r.post('/certifications', need, (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 120);
  if (!name) return res.status(400).send('Le nom est obligatoire.');
  const link = String(req.body.link || '').trim().slice(0, 300);
  // seuls http(s) sont acceptés : bloque les liens javascript:
  db.prepare('INSERT INTO certifications(name,issuer,obtained,link) VALUES(?,?,?,?)').run(
    name, String(req.body.issuer || '').trim().slice(0, 120), String(req.body.obtained || '').trim().slice(0, 20), /^https?:\/\//i.test(link) ? link : null);
  res.redirect(base + '/certifications');
});
r.post('/certifications/:id/delete', need, (req, res) => {
  db.prepare('DELETE FROM certifications WHERE id=?').run(req.params.id);
  res.redirect(base + '/certifications');
});

// ---------- Messages et journal ----------
r.get('/messages', need, (req, res) => res.render('admin/messages', { messages: db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all() }));
r.post('/messages/read-all', need, (req, res) => {
  db.prepare('UPDATE messages SET is_read=1 WHERE is_read=0').run();
  res.redirect(base + '/messages');
});
r.post('/messages/:id/read', need, (req, res) => {
  db.prepare('UPDATE messages SET is_read=1 WHERE id=?').run(req.params.id);
  res.redirect(base + '/messages');
});
r.post('/messages/:id/delete', need, (req, res) => {
  db.prepare('DELETE FROM messages WHERE id=?').run(req.params.id);
  res.redirect(base + '/messages');
});
r.get('/logins', need, (req, res) => res.render('admin/logins', { rows: db.prepare('SELECT * FROM login_attempts ORDER BY id DESC LIMIT 100').all() }));

module.exports = r;
