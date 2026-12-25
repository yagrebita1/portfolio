const fs = require('fs');
const path = require('path');
const r = require('express').Router();
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const digital = require('../digital-content');
const csrf = require('../csrf');
const { CATEGORIES, renderContent } = require('../lib/render');

const PER_PAGE = 6;
const contactLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });
const CV = path.join(__dirname, '..', '..', 'public', 'cv.pdf');

r.get('/', (req, res) => res.render('public/gateway'));
r.get('/digital', (req, res) => res.render('public/digital', { services: digital.services, ebooks: digital.ebooks }));
r.get('/professionnel', (req, res) => {
  const certs = db.prepare('SELECT * FROM certifications ORDER BY obtained DESC').all();
  res.render('public/index', {
    projects: db.prepare('SELECT * FROM projects WHERE published=1 ORDER BY created_at DESC, id DESC LIMIT 3').all(),
    certs,
    hasCv: fs.existsSync(CV),
    stats: { projects: db.prepare('SELECT COUNT(*) n FROM projects WHERE published=1').get().n, certs: certs.length },
  });
});

r.get('/projects', (req, res) => res.redirect(301, '/projets'));
r.get('/projets', (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 80);
  const cat = CATEGORIES.includes(req.query.cat) ? req.query.cat : 'Tous';
  const where = ['published=1'], params = [];
  if (q) {
    const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
    where.push("(title LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }
  if (cat !== 'Tous') { where.push('category=?'); params.push(cat); }
  const total = db.prepare(`SELECT COUNT(*) n FROM projects WHERE ${where.join(' AND ')}`).get(...params).n;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), pages);
  const projects = db.prepare(`SELECT * FROM projects WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(...params, PER_PAGE, (page - 1) * PER_PAGE);
  const link = (o = {}) => {
    const v = { q, cat, page: 1, ...o };
    const sp = new URLSearchParams();
    if (v.q) sp.set('q', v.q);
    if (v.cat !== 'Tous') sp.set('cat', v.cat);
    if (v.page > 1) sp.set('page', v.page);
    return '/projets' + (sp.toString() ? '?' + sp : '');
  };
  res.render('public/projects', { projects, q, cat, total, pages, page, link, categories: ['Tous', ...CATEGORIES] });
});
r.get('/projects/:slug', (req, res) => res.redirect(301, '/projets/' + encodeURIComponent(req.params.slug)));
r.get('/projets/:slug', (req, res) => {
  const p = db.prepare('SELECT * FROM projects WHERE slug=? AND published=1').get(req.params.slug);
  if (!p) return res.status(404).render('public/404');
  const all = db.prepare('SELECT id, slug, title FROM projects WHERE published=1 ORDER BY created_at DESC, id DESC').all();
  const next = all.length > 1 ? all[(all.findIndex((x) => x.id === p.id) + 1) % all.length] : null;
  res.render('public/project', { p, next, article: renderContent(p.content), learned: String(p.learned || '').trim() });
});

r.get('/certifications', (req, res) => {
  res.render('public/certs', { certs: db.prepare('SELECT * FROM certifications ORDER BY obtained DESC').all() });
});

const view = (req, extra = {}) => ({ csrf: csrf.token(req), errors: {}, values: {}, sent: false, ...extra });
r.get('/contact', (req, res) => res.render('public/contact', view(req, { values: { message: digital.requestText(req.query.service) } })));
r.post('/contact', contactLimit, csrf.check,
  body('name').trim().isLength({ min: 1, max: 80 }).withMessage('Indique ton nom (80 caractères max).'),
  body('email').trim().isEmail().isLength({ max: 120 }).withMessage('Adresse e-mail invalide.'),
  body('message').trim().isLength({ min: 5, max: 3000 }).withMessage('Écris un message de 5 à 3000 caractères.'),
  (req, res) => {
    const e = validationResult(req);
    if (!e.isEmpty()) {
      const errors = {};
      e.array().forEach((x) => { const k = x.path || x.param; if (!errors[k]) errors[k] = x.msg; });
      const values = { name: req.body.name, email: req.body.email, message: req.body.message };
      return res.status(400).render('public/contact', view(req, { errors, values }));
    }
    db.prepare('INSERT INTO messages(name,email,body) VALUES(?,?,?)').run(req.body.name, req.body.email, req.body.message);
    res.render('public/contact', view(req, { sent: true }));
  });
module.exports = r;
