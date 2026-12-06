import { PROFILE, UI, ZONES } from './content.js';

// ═════════════════════════════════════════════════════════════
//  i18n + interface (fonctionne même sans 3D)
// ═════════════════════════════════════════════════════════════
const $ = (s) => document.querySelector(s);
let lang = localStorage.getItem('yc-lang') || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
const L = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] ?? v.fr ?? v.en : v ?? '');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const STRINGS = { ...UI, name: PROFILE.name, role: PROFILE.role, location: PROFILE.location, tagline: PROFILE.tagline };

function zoneHTML(z) {
  let h = `<section class="zone" style="--c:${z.color}">`;
  if (z.kicker) h += `<p class="kicker">${esc(L(z.kicker))}</p>`;
  h += `<h2>${esc(L(z.title))}</h2>`;
  if (z.intro) h += `<p class="intro">${esc(L(z.intro))}</p>`;
  if (z.stats) h += `<div class="stats">${z.stats.map((s) => `<div class="stat"><b>${esc(s.value)}</b><small>${esc(L(s.label))}</small></div>`).join('')}</div>`;
  if (z.items)
    h += z.items
      .map((it) => `<div class="card"><h3>${esc(L(it.title))}</h3>${it.meta ? `<span class="meta">${esc(L(it.meta))}</span>` : ''}<p>${esc(L(it.text))}</p></div>`)
      .join('');
  if (z.groups)
    h += z.groups.map((g) => `<div class="group"><h3>${esc(L(g.name))}</h3><div class="tags">${g.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>`).join('');
  if (z.tags) h += `<div class="tags">${z.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`;
  if (z.links)
    h += `<div class="links">${z.links
      .map((l) => `<a href="${esc(l.url)}" ${l.url.startsWith('http') ? 'target="_blank" rel="noopener"' : l.url.endsWith('.pdf') ? 'download="CV-Yossi-Capelluto.pdf"' : ''}>${esc(L(l.label))}</a>`)
      .join('')}</div>`;
  return h + '</section>';
}

function renderCV() {
  $('#cv-body').innerHTML =
    `<header><h1>${esc(PROFILE.name)}</h1><p><strong>${esc(L(PROFILE.role))}</strong> · ${esc(L(PROFILE.location))}</p>` +
    `<p>${esc(L(PROFILE.tagline))}</p>` +
    `<p><a href="mailto:${PROFILE.email}">${PROFILE.email}</a> · <a href="${PROFILE.linkedin}" target="_blank" rel="noopener">LinkedIn</a> · <a href="${PROFILE.cv}" download="CV-Yossi-Capelluto.pdf">PDF</a></p></header>` +
    ZONES.map(zoneHTML).join('');
}

let world = null; // rempli si la 3D démarre

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i]').forEach((el) => {
    if (el.id === 'start-btn' && !el.disabled) el.textContent = L(UI.explore);
    else el.textContent = L(STRINGS[el.dataset.i]);
  });
  $('#controls-list').innerHTML = L(UI.controls).map((c) => `<li>${c}</li>`).join('');
  const other = lang === 'fr' ? 'EN' : 'FR';
  ['#lang-btn', '#intro-lang-btn', '#cv-lang'].forEach((s) => ($(s).textContent = other));
  $('#panel-close').setAttribute('aria-label', L(UI.close));
  renderCV();
  buildNav();
  updateProgress();
  if (currentPanel) $('#panel-body').innerHTML = zoneHTML(currentPanel);
  if (world) world.refreshLabels();
}
function toggleLang() {
  lang = lang === 'fr' ? 'en' : 'fr';
  localStorage.setItem('yc-lang', lang);
  applyLang();
}

// ── Navigation / progression
const visited = new Set();
function buildNav() {
  $('#nav').innerHTML = ZONES.map(
    (z) => `<button data-z="${z.id}" style="--zc:${z.color}" class="${visited.has(z.id) ? 'visited' : ''} ${currentPanel?.id === z.id ? 'active' : ''}"><i></i>${esc(L(z.short))}</button>`
  ).join('');
}
$('#nav').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-z]');
  if (b && world) world.goTo(b.dataset.z);
});
function updateProgress() {
  const n = visited.size, t = ZONES.length;
  $('#progress-bar').style.width = `${(n / t) * 100}%`;
  $('#progress-text').textContent = `${L(UI.explored)} ${n}/${t}`;
}
let toastTimer;
function toast(msg, onClick) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  t.onclick = () => { t.classList.remove('show'); onClick?.(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 6000);
}
function markVisited(id) {
  if (visited.has(id)) return;
  visited.add(id);
  updateProgress();
  world?.powerUp(id);
  if (visited.size === ZONES.length) setTimeout(() => toast(L(UI.done), () => world?.goTo('contact')), 1500);
}

// ── Panneau
let currentPanel = null;
function openPanel(z) {
  currentPanel = z;
  const p = $('#panel');
  p.style.setProperty('--c', z.color);
  $('#panel-body').innerHTML = zoneHTML(z);
  $('#panel-body').scrollTop = 0;
  p.classList.add('open');
  document.body.classList.add('panel-open');
  $('#open-hint').classList.add('hidden');
  markVisited(z.id);
  buildNav();
}
function closePanel() {
  currentPanel = null;
  $('#panel').classList.remove('open');
  document.body.classList.remove('panel-open');
  buildNav();
}

// ── Version CV
function openCV() {
  $('#cv').classList.add('open');
  $('#cv').setAttribute('aria-hidden', 'false');
  $('#cv').scrollTop = 0;
  if (world) world.paused = true;
}
function closeCV() {
  if (!world) return; // pas de 3D : on reste sur le CV
  $('#cv').classList.remove('open');
  $('#cv').setAttribute('aria-hidden', 'true');
  world.paused = false;
}
$('#cv-btn').onclick = openCV;
$('#intro-cv-btn').onclick = openCV;
$('#cv-back').onclick = closeCV;
$('#cv-print').onclick = () => window.print();
['#lang-btn', '#intro-lang-btn', '#cv-lang'].forEach((s) => ($(s).onclick = toggleLang));

applyLang();

// ═════════════════════════════════════════════════════════════
//  Monde 3D (world.js) : chargé seulement si WebGL est disponible
// ═════════════════════════════════════════════════════════════
try {
  const THREE = await import('three');
  const c = document.createElement('canvas');
  if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('no webgl');
  const { createWorld } = await import('./world.js');
  world = createWorld(THREE, {
    $, L, UI, ZONES, visited,
    openPanel, closePanel, closeCV, updateProgress, toast,
    get currentPanel() { return currentPanel; },
  });
} catch (err) {
  console.warn('3D indisponible :', err);
  $('#intro').classList.add('hidden');
  $('#cv-back').style.display = 'none';
  openCV();
  toast(L(UI.noWebgl));
}
