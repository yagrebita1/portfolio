const services = [
  { id: 'audit', category: 'Stratégie', name: 'Audit de compte & stratégie', description: 'Analyse de la bio, des contenus, des statistiques et du positionnement. Plan d’action personnalisé.' },
  { id: 'tiktok', category: 'Stratégie', name: 'Création & optimisation TikTok', description: 'Configuration du profil, calendrier éditorial et accompagnement conforme aux règles de la plateforme.' },
  { id: 'monetisation', category: 'Stratégie', name: 'Accompagnement à la monétisation', description: 'Diagnostic d’éligibilité, contenus originaux et progression vers les critères officiels. Aucun revenu ni accès garanti.' },
  { id: 'montage', category: 'Production', name: 'Montage vidéo CapCut', description: 'Reels, TikTok, sous-titres, voix off, transitions et habillage graphique pour vos vidéos.' },
  { id: 'contenu', category: 'Production', name: 'Création de contenu sur mesure', description: 'Scripts, formats courts, visuels et séries de vidéos adaptées à votre marque.' },
  { id: 'football', category: 'Production', name: 'Design footballistique', description: 'Badges de joueurs, compositions tactiques, classements, annonces de transferts et miniatures.' },
  { id: 'formation', category: 'Formation', name: 'Formation individuelle TikTok & CapCut', description: 'Apprendre à créer, monter, publier et analyser ses propres vidéos.' },
  { id: 'ia', category: 'Formation', name: 'Création de contenu avec l’intelligence artificielle', description: 'Apprendre à utiliser ChatGPT, Canva et les outils audio dans un processus de production.' },
  { id: 'gestion', category: 'Stratégie', name: 'Gestion éditoriale des réseaux sociaux', description: 'Calendrier de contenus, préparation des publications et suivi des performances.' }
];
const ebooks = [
  { id: 'guide-tiktok', name: 'Développer son compte TikTok', label: 'Stratégie & croissance', description: 'Construire sa ligne éditoriale, créer des vidéos originales et interpréter ses statistiques.' },
  { id: 'guide-capcut', name: 'CapCut, de la première vidéo au montage avancé', label: 'Montage vidéo', description: 'Découpage, animations, voix off, sous-titres et export pour les réseaux.' },
  { id: 'guide-monetisation', name: 'Comprendre la monétisation TikTok', label: 'Monétisation', description: 'Comprendre les conditions, éviter les erreurs et diversifier ses revenus.' },
  { id: 'guide-ia', name: 'Créer du contenu avec l’IA', label: 'Productivité créative', description: 'Recherche, scripts, design et production de vidéos courtes.' }
];
const requests = new Map([...services.map(x => [x.id, 'Demande de devis : ' + x.name]), ...ebooks.map(x => [x.id, 'Je souhaite être informé de la sortie : ' + x.name])]);
function requestText(id) { return typeof id === 'string' && requests.has(id) ? requests.get(id) + '\n\nMon besoin : ' : ''; }
module.exports = { services, ebooks, requestText };
