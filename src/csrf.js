const crypto = require('crypto');
exports.token = (req) => {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  return req.session.csrf;
};
exports.check = (req, res, next) => {
  const t = String((req.body && req.body._csrf) || '');
  const s = String(req.session.csrf || '');
  if (s && t.length === s.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(s))) return next();
  res.status(403).send('Jeton CSRF invalide. Recharge la page et réessaie.');
};
