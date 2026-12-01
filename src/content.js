// Contenu de présentation du site visiteur : modifie les textes ici, puis relance le serveur (Ctrl+C puis node src/app.js).
const fs = require('fs');
const path = require('path');

module.exports = {
  // Photo : dépose ton fichier dans public/img/ sous le nom photo.jpg (ou .jpeg, .png, .webp). Sans fichier, des initiales s'affichent.
  get photo() {
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      if (fs.existsSync(path.join(__dirname, '..', 'public', 'img', 'photo.' + ext))) return '/static/img/photo.' + ext;
    }
    return null;
  },
  role: 'Futur administrateur systèmes et réseaux',
  school: 'Étudiant à SUPPTIC, Yaoundé',
  availability: 'Disponible pour un stage ou un premier poste', // laisse '' pour masquer la pastille
  pitch: 'Je monte des environnements réels en laboratoire (pare-feu, VPN, ZTNA) et je documente chaque étape pour qu’elle soit reproductible.',
  about: [
    'Je me forme à l’administration des systèmes et des réseaux, avec une forte dimension sécurité : j’y suis exposé en continu à travers des travaux pratiques exigeants.',
    'Ma méthode : monter le lab, le casser, corriger, puis écrire ce que j’ai appris. Chaque projet de ce site est le résultat de ce cycle.',
  ],
  looking: 'Un stage ou un premier poste en administration systèmes et réseaux, avec une part de sécurité. Basé à Yaoundé, ouvert aux opportunités au Cameroun comme à l’international.',
  whatsappText: 'Bonjour Grégoire, je vous contacte depuis votre portfolio.',
  // Réseaux affichés dans le pied de page. Une entrée sans url (url: '') est masquée.
  socials: [
    { key: 'whatsapp', name: 'WhatsApp', icon: 'fa-brands fa-whatsapp', url: 'https://wa.me/237689392007' },
    { key: 'linkedin', name: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', url: 'https://www.linkedin.com/search/results/people/?keywords=gregoire%20bihina' }, // remplace par l'adresse de ton profil : https://www.linkedin.com/in/...
    { key: 'facebook', name: 'Facebook', icon: 'fa-brands fa-facebook-f', url: 'https://www.facebook.com/yagrebita' },
    { key: 'tiktok', name: 'TikTok', icon: 'fa-brands fa-tiktok', url: 'https://www.tiktok.com/@yagrebita' },
  ],
  skills: [
    { title: 'Systèmes', note: 'Environnements de test et services', items: ['Linux Ubuntu', 'WSL', 'VMware Workstation', 'Redis'] },
    { title: 'Réseaux', note: 'Interconnexion et topologies de labs', items: ['PNETLab', 'VPN IPsec IKEv2', 'WireGuard'] },
    { title: 'Sécurité', note: 'Filtrage et accès zéro confiance', items: ['OPNsense', 'FortiGate', 'ZTNA', 'SASE'] },
    { title: 'Web', note: 'Ce portfolio, conçu et sécurisé par moi', items: ['Node.js', 'Express', 'SQLite', 'Authentification 2FA'] },
  ],
  timeline: [
    { period: 'Aujourd’hui', title: 'Étudiant à SUPPTIC, Yaoundé', text: 'Formation en informatique : réseaux, sécurité, bases de données et systèmes distribués.' },
    { period: 'Labs', title: 'Réseau et sécurité sur PNETLab', text: 'Pare-feu nouvelle génération, VPN IPsec et WireGuard, ZTNA, SASE : montés, testés et documentés.' },
    { period: 'Projet', title: 'Base NoSQL Redis', text: 'Module de consultation rapide des dossiers étudiants dans un projet de groupe.' },
    { period: 'Ce site', title: 'Portfolio sécurisé', text: 'Espace d’administration avec 2FA, protection CSRF, journal des connexions et limitation des tentatives.' },
  ],
};