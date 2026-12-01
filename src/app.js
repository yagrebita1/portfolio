require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const SqliteStore = require('./session-store');

for (const k of ['SESSION_SECRET', 'ADMIN_PATH']) {
  if (!process.env[k]) { console.error(`Variable ${k} manquante : lance d'abord "node scripts/setup.js".`); process.exit(1); }
}
const prod = process.env.NODE_ENV === 'production';
const app = express();
app.disable('x-powered-by');
if (prod) app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
const url = (v) => (/^https?:\/\//i.test(v || '') ? v : null); // seuls http(s) : bloque javascript:
app.locals.site = { name: 'Yakawa Grégoire Bihina', tagline: 'Étudiant en sécurité informatique · SUPPTIC, Yaoundé', email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.CONTACT_EMAIL || '') ? process.env.CONTACT_EMAIL : 'yakawabihina@gmail.com', linkedin: url(process.env.LINKEDIN_URL), github: url(process.env.GITHUB_URL) };
Object.assign(app.locals, require('./lib/render').helpers);
app.locals.content = require('./content');
app.use(helmet({
  contentSecurityPolicy: { directives: { ...helmet.contentSecurityPolicy.getDefaultDirectives(), 'upgrade-insecure-requests': prod ? [] : null } },
  hsts: prod,
}));
// Limite générale par IP (anti-abus) ; des limites plus strictes existent sur la connexion et le contact
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(session({
  store: new SqliteStore(),
  name: 'sid', secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', secure: prod, maxAge: 60 * 60 * 1000 },
}));
app.use('/static', express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), { setHeaders: (r) => r.setHeader('X-Content-Type-Options', 'nosniff') }));
app.use('/', require('./routes/public'));
app.use('/' + process.env.ADMIN_PATH, require('./routes/admin'));
app.use((req, res) => res.status(404).render('public/404'));
app.use((err, req, res, next) => {
  console.error(err);
  const s = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 500);
  res.status(s).send(s === 400 ? (err.code === 'LIMIT_FILE_SIZE' ? 'Image trop lourde (2 Mo max).' : err.message) : 'Erreur serveur');
});
const port = process.env.PORT || 3000;
const host = process.env.HOST || '127.0.0.1'; // en hébergement : HOST=0.0.0.0
app.listen(port, host, () => console.log(`Site : http://localhost:${port}   Admin : http://localhost:${port}/${process.env.ADMIN_PATH}/login`));
