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

// Recherche et filtres de la page Projets (version statique : tout se passe dans le navigateur)
(() => {
  const grid = document.getElementById('grid');
  if (!grid) return;
  const q = document.getElementById('q');
  const items = [...grid.querySelectorAll('.project-item')];
  const none = document.getElementById('none');
  const out = document.getElementById('results');
  const btns = [...document.querySelectorAll('button[data-cat]')];
  let cat = 'Tous';
  const apply = () => {
    const t = q.value.trim().toLowerCase();
    let n = 0;
    items.forEach((el) => {
      const ok = (cat === 'Tous' || el.dataset.cat === cat) && (!t || el.dataset.text.includes(t));
      el.classList.toggle('is-hidden', !ok);
      if (ok) n++;
    });
    none.hidden = n > 0;
    out.textContent = n + ' projet' + (n > 1 ? 's' : '') + (cat !== 'Tous' ? ' · ' + cat : '') + (t ? ' · « ' + q.value.trim() + ' »' : '');
  };
  q.addEventListener('input', apply);
  btns.forEach((b) => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    apply();
  }));
})();
