// Génère le site statique dans dist/ à partir de ta base locale : node scripts/export.js
// Seuls les projets PUBLIÉS et leurs images sont exportés. Aucun brouillon, message ni compte admin.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');
const db = require('../src/db');
const R = require('../src/lib/render');
const content = require('../src/content');
const digital = require('../src/digital-content');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist');
const views = path.join(root, 'src', 'views');
const url = (v) => (/^https?:\/\//i.test(v || '') ? v : null);
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.CONTACT_EMAIL || '') ? process.env.CONTACT_EMAIL : 'yakawabihina@gmail.com';
const site = { name: 'Yakawa Grégoire Bihina', email, linkedin: url(process.env.LINKEDIN_URL), github: url(process.env.GITHUB_URL) };
const base = { site, content, ...R.helpers };

const prefix = (process.env.SITE_BASE_PATH || '').replace(/\/$/, '');
const rewrite = html => prefix ? html.replace(/\b(href|src|action)=(["'])(\/(?!\/)[^"']*)\2/g, (all, attr, quote, target) => {
  const m = target.match(/^([^?#]*)(.*)$/);
  const route = m[1], suffix = m[2];
  const trailing = /^\/(professionnel|digital|projets|certifications|contact)(\/[^.]*)?$/.test(route) && !route.endsWith('/') ? '/' : '';
  return attr + '=' + quote + prefix + route + trailing + suffix + quote;
}) : html;
const write = (rel, html) => { const f = path.join(out, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, rewrite(html)); };
const render = (view, data) => ejs.renderFile(path.join(views, view + '.ejs'), { ...base, ...data });

(async () => {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const projects = db.prepare('SELECT * FROM projects WHERE published=1 ORDER BY created_at DESC, id DESC').all().filter((p) => /^[a-z0-9-]+$/.test(p.slug));
  const certs = db.prepare('SELECT * FROM certifications ORDER BY obtained DESC').all();
  const hasCv = fs.existsSync(path.join(root, 'public', 'cv.pdf'));

  // Fichiers statiques (CSS, JS, photo, CV) et images des projets publiés uniquement
  fs.cpSync(path.join(root, 'public'), path.join(out, 'static'), { recursive: true });
  fs.mkdirSync(path.join(out, 'uploads'), { recursive: true });
  for (const p of projects) {
    const src = path.join(root, 'uploads', String(p.image || ''));
    if (/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(p.image || '') && fs.existsSync(src)) fs.copyFileSync(src, path.join(out, 'uploads', p.image));
  }

  write('index.html', await render('public/gateway', {}));
  write('digital/index.html', await render('public/digital', { services: digital.services, ebooks: digital.ebooks, staticSite: true }));
  write('professionnel/index.html', await render('public/index', { projects: projects.slice(0, 3), certs, hasCv, stats: { projects: projects.length, certs: certs.length } }));
  write('projets/index.html', await render('public/projects-static', { projects, categories: R.CATEGORIES }));
  for (let i = 0; i < projects.length; i++) {
    const p = projects[i];
    const next = projects.length > 1 ? projects[(i + 1) % projects.length] : null;
    write(`projets/${p.slug}/index.html`, await render('public/project', { p, next, article: R.renderContent(p.content), learned: String(p.learned || '').trim() }));
  }
  write('certifications/index.html', await render('public/certs', { certs }));
  write('contact/index.html', await render('public/contact-static', {}));
  write('404.html', await render('public/404', {}));

  console.log(`Site statique généré dans dist/ : ${projects.length} projet(s), ${certs.length} certification(s).`);
  process.exit(0);
})().catch((e) => { console.error('Échec de l’export :', e.message); process.exit(1); });