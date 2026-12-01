// TOTP (RFC 6238) fait maison avec node:crypto : compatible Google Authenticator, Authy, etc.
const crypto = require('crypto');
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
exports.newSecret = () => {
  let bits = '', s = '';
  for (const x of crypto.randomBytes(20)) bits += x.toString(2).padStart(8, '0');
  for (let i = 0; i < bits.length; i += 5) s += A[parseInt(bits.slice(i, i + 5), 2)];
  return s;
};
const decode = (s) => {
  let bits = '';
  for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, '0');
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
};
const code = (secret, counter) => {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', decode(secret)).update(buf).digest();
  const o = h[19] & 15;
  const n = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000;
  return String(n).padStart(6, '0');
};
exports.verify = (secret, token) => {
  token = String(token || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(token)) return false;
  const t = Math.floor(Date.now() / 30000);
  return [-1, 0, 1].some((d) => crypto.timingSafeEqual(Buffer.from(code(secret, t + d)), Buffer.from(token)));
};
exports.uri = (user, secret) =>
  `otpauth://totp/Portfolio:${encodeURIComponent(user)}?secret=${secret}&issuer=Portfolio`;
