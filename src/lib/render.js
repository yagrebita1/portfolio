// Outils d'affichage : mini-Markdown sécurisé, coloration de configs, schéma de topologie, dates.
const CATEGORIES = ['Pare-feu', 'VPN', 'ZTNA', 'SASE', 'Réseau'];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const slugify = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function parseDate(s) { const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('T') || String(s).endsWith('Z') ? '' : 'Z')); return isNaN(d) ? null : d; }
const formatMonthYear = (s) => { const d = parseDate(s); return d ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : ''; };
const isoDate = (s) => { const d = parseDate(s); return d ? d.toISOString().slice(0, 10) : ''; };

// ---- Coloration des configurations (FortiGate, Cisco, WireGuard...) ----
const TOKEN = /("(?:[^"\\]|\\.)*"|\b(?:config|edit|set|next|end|interface|vlan|name|switchport)\b|\b(?:aes256-sha256|ike-version|dhgrp|accept|disable|all)\b|\b(?:\d{1,3}\.){3}\d{1,3}(?:\s+\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})?\b|#.*$)/g;
function highlightLine(line) {
  return line.split(TOKEN).map((t) => {
    if (!t) return '';
    let c = '';
    if (t[0] === '#') c = 'tk-comment';
    else if (t[0] === '"') c = 'tk-string';
    else if (/^(?:config|edit|set|next|end|interface|vlan|name|switchport)$/.test(t)) c = 'tk-key';
    else if (/^(?:aes256-sha256|ike-version|dhgrp|accept|disable|all)$/.test(t)) c = 'tk-param';
    else if (/^\d/.test(t)) c = 'tk-num';
    return c ? `<span class="${c}">${esc(t)}</span>` : esc(t);
  }).join('');
}
function codeBlock(label, lines) {
  return `<div class="code"><div class="code-bar"><span>${esc(label || 'configuration')}</span><button type="button" class="copy" data-copy>Copier</button></div>` +
    `<pre tabindex="0"><code>${lines.map(highlightLine).join('\n')}</code></pre></div>`;
}

// ---- Mini-Markdown : ## titre, - liste, 1. liste, ```bloc de code```, `code`, **gras**. Tout le reste est échappé. ----
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
function renderContent(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const toc = [], used = new Set();
  let html = '', para = [], list = null, i = 0;
  const flushP = () => { if (para.length) { html += `<p>${inline(para.join(' '))}</p>`; para = []; } };
  const flushL = () => { if (list) { html += `<${list.t}>${list.items.map((x) => `<li>${inline(x)}</li>`).join('')}</${list.t}>`; list = null; } };
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (l.startsWith('```')) {
      flushP(); flushL();
      const label = l.slice(3).trim().slice(0, 60), code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      html += codeBlock(label, code);
      continue;
    }
    if ((m = l.match(/^##\s+(.+)/))) {
      flushP(); flushL();
      let id = slugify(m[1]), n = 2;
      while (used.has(id)) id = slugify(m[1]) + '-' + n++;
      used.add(id);
      toc.push({ id, label: m[1].trim() });
      html += `<h2 id="${id}">${inline(m[1])}</h2>`;
    } else if ((m = l.match(/^[-*]\s+(.+)/))) {
      flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]);
    } else if ((m = l.match(/^\d+[.)]\s+(.+)/))) {
      flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]);
    } else if (!l.trim()) { flushP(); flushL(); }
    else { flushL(); para.push(l.trim()); }
    i++;
  }
  flushP(); flushL();
  return { html, toc };
}

// ---- Schéma de topologie (SVG, 4 variantes) ----
const LAYOUTS = [
  { nodes: [[60,80],[180,40],[300,90],[90,220],[220,180],[340,240],[160,320],[300,330]], edges: [[0,1],[1,2],[0,3],[1,4],[2,4],[4,5],[3,6],[4,6],[5,7],[6,7]], focus: 4, arc: 'M60 80 C 150 0, 260 0, 300 90', al: [150,22,'tunnel VPN'], fl: [186,225,'pare-feu'] },
  { nodes: [[40,190],[140,80],[140,300],[250,190],[350,110],[350,270],[250,60],[250,330]], edges: [[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[1,6],[2,7],[4,6],[5,7]], focus: 3, arc: 'M140 80 C 200 20, 300 30, 350 110', al: [186,32,'entrées filtrées'], fl: [216,235,'DMZ'] },
  { nodes: [[200,180],[60,70],[340,70],[60,300],[340,300],[200,40],[200,330],[100,190]], edges: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7]], focus: 0, arc: 'M60 70 C 140 10, 260 10, 340 70', al: [164,24,'pairs chiffrés'], fl: [158,225,'passerelle'] },
  { nodes: [[80,90],[200,60],[320,90],[120,230],[280,230],[200,330],[40,320],[360,320]], edges: [[0,1],[1,2],[0,3],[2,4],[3,4],[3,5],[4,5],[5,6],[5,7],[1,4]], focus: 4, arc: 'M80 90 C 150 170, 250 170, 320 90', al: [138,192,'politiques cloud'], fl: [250,275,'SWG'] },
];
function topology(variant = 0, cls = 'topo') {
  const v = ((parseInt(variant, 10) || 0) % LAYOUTS.length + LAYOUTS.length) % LAYOUTS.length;
  const L = LAYOUTS[v], f = L.nodes[L.focus];
  const edges = L.edges.map(([a, b]) => `<line x1="${L.nodes[a][0]}" y1="${L.nodes[a][1]}" x2="${L.nodes[b][0]}" y2="${L.nodes[b][1]}" stroke="var(--border)" stroke-width="1.5"/>`).join('');
  const nodes = L.nodes.map(([x, y], i) => (i === L.focus ? '' : `<circle cx="${x}" cy="${y}" r="7" fill="var(--card)" stroke="var(--primary)" stroke-width="1.5"/>`)).join('');
  const bars = [12, 24, 36].map((y) => `<line x1="6" x2="42" y1="${y}" y2="${y}" stroke="var(--primary)" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 400 380" class="${cls}" fill="none" role="img" aria-label="Schéma de topologie réseau">${edges}` +
    `<path d="${L.arc}" stroke="var(--primary)" stroke-width="2" stroke-dasharray="6 6"/>` +
    `<text x="${L.al[0]}" y="${L.al[1]}" fill="var(--primary)" font-family="var(--font-mono)" font-size="11">${L.al[2]}</text>${nodes}` +
    `<g transform="translate(${f[0] - 24},${f[1] - 24})"><rect width="48" height="48" rx="6" fill="var(--card)" stroke="var(--primary)" stroke-width="2"/>${bars}` +
    `<line x1="24" x2="24" y1="12" y2="24" stroke="var(--primary)" stroke-width="1.5"/><line x1="14" x2="14" y1="24" y2="36" stroke="var(--primary)" stroke-width="1.5"/><line x1="34" x2="34" y1="24" y2="36" stroke="var(--primary)" stroke-width="1.5"/></g>` +
    `<text x="${L.fl[0]}" y="${L.fl[1]}" fill="var(--muted-foreground)" font-family="var(--font-mono)" font-size="11">${L.fl[2]}</text></svg>`;
}
const tagsOf = (p) => String(p.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
module.exports = { CATEGORIES, renderContent, topology, formatMonthYear, isoDate, tagsOf, helpers: { topology, formatMonthYear, isoDate, tagsOf, CATEGORIES } };
