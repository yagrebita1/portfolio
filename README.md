# Portfolio sécurisé

Site portfolio avec espace d'administration, conçu pour documenter mes labs réseau et sécurité.

**Technologies :** Node.js, Express, EJS, SQLite (module node:sqlite), CSS.

## Fonctionnalités
- Site visiteur : accueil, projets et labs (recherche, filtres, pagination), détail d'un projet avec blocs de code, certifications, contact
- Administration : projets, certifications, messages avec notifications, journal des connexions

## Sécurité
- Mots de passe hachés avec bcrypt, double authentification TOTP écrite avec node:crypto
- Protection CSRF, sessions HttpOnly et SameSite=Strict stockées dans SQLite
- Limitation des tentatives de connexion (par IP) et limite générale de requêtes
- Requêtes SQL paramétrées, sorties échappées, en-têtes helmet (CSP stricte)
- Upload d'images contrôlé sur le contenu réel du fichier

## Lancer en local
npm install
node scripts/setup.js
node src/app.js
Node.js 22 ou plus est requis.
