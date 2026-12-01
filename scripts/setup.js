// Crée le fichier .env (secrets aléatoires) puis le compte admin. À lancer une seule fois.
const fs = require('fs');
const crypto = require('crypto');
const readline = require('readline/promises');
const bcrypt = require('bcryptjs');

if (!fs.existsSync('.env')) {
  fs.writeFileSync('.env', `PORT=3000\nNODE_ENV=development\nSESSION_SECRET=${crypto.randomBytes(32).toString('hex')}\nADMIN_PATH=gestion-${crypto.randomBytes(5).toString('hex')}\n`);
  console.log('.env créé.');
}
require('dotenv').config();
const db = require('../src/db');

(async () => {
  if (db.prepare('SELECT 1 FROM admin').get()) {
    console.log('Un compte admin existe déjà.');
  } else {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const user = (await rl.question("Nom d'utilisateur admin : ")).trim();
    const pw = await rl.question('Mot de passe (12 caractères minimum) : ');
    rl.close();
    if (!user || pw.length < 12) { console.error('Nom vide ou mot de passe trop court.'); process.exit(1); }
    db.prepare('INSERT INTO admin(username,password_hash) VALUES(?,?)').run(user, bcrypt.hashSync(pw, 12));
    console.log('Compte admin créé. Le 2FA sera configuré à la première connexion.');
  }
  console.log(`Lance : node src/app.js   puis ouvre http://localhost:${process.env.PORT}/${process.env.ADMIN_PATH}/login`);
  process.exit(0);
})();
