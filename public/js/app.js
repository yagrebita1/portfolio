// Bouton « Copier » des blocs de code + sommaire actif de l'article (aucune donnée envoyée)
document.querySelectorAll('[data-copy]').forEach((b) => {
  b.addEventListener('click', async () => {
    const code = b.closest('.code').querySelector('code').textContent;
    try { await navigator.clipboard.writeText(code); b.textContent = 'Copié !'; } catch { b.textContent = 'Réessayer'; }
    setTimeout(() => { b.textContent = 'Copier'; }, 2000);
  });
});
const links = [...document.querySelectorAll('.toc a')];
if (links.length && 'IntersectionObserver' in window) {
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    const v = entries.find((e) => e.isIntersecting);
    if (v) { links.forEach((a) => a.removeAttribute('aria-current')); const a = byId.get(v.target.id); if (a) a.setAttribute('aria-current', 'location'); }
  }, { rootMargin: '-20% 0px -65% 0px' });
  document.querySelectorAll('.prose h2[id]').forEach((h) => io.observe(h));
}

// Apparition douce des sections de l'accueil (le contenu reste visible si le script échoue)
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js');
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));
}
