// Vérifie tous les gabarits EJS et les fichiers JS avant de lancer le site : node scripts/check.js
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
let bad = 0;
(function walk(d) {
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, n.name);
    if (n.isDirectory()) walk(f);
    else if (f.endsWith('.ejs')) {
      try { ejs.compile(fs.readFileSync(f, 'utf8'), { filename: f }); }
      catch (e) { bad++; console.log('ERREUR dans', path.relative(root, f), '\n  ', String(e.message).split('\n').filter(Boolean).pop()); }
    }
  }
})(path.join(root, 'src', 'views'));
for (const f of ['src/app.js', 'src/db.js', 'src/csrf.js', 'src/content.js', 'src/session-store.js', 'src/routes/public.js', 'src/routes/admin.js', 'src/lib/render.js', 'public/js/app.js']) {
  try { execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); }
  catch (e) { bad++; console.log('ERREUR de syntaxe dans', f, '\n  ', String(e.stderr).split('\n').filter(Boolean).slice(0, 3).join('\n   ')); }
}
console.log(bad ? `\n${bad} fichier(s) à corriger.` : 'Tout est valide : tu peux lancer node src/app.js');