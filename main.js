// Builds the project grid from projects.json and handles filters, the demo player,
// the language switch (English / Portuguese) and the light / dark theme switch.

const root = document.documentElement;
const grid = document.getElementById('project-grid');
const filterButtons = document.querySelectorAll('.filter');
const player = document.getElementById('player');
const playerFrame = document.getElementById('player-frame');
const playerTitle = document.getElementById('player-title');
const langToggle = document.getElementById('lang-toggle');
const themeToggle = document.getElementById('theme-toggle');

const PT = window.I18N_PT || {};
const EN_UI = window.I18N_EN_UI || {};

let projects = [];
let currentFilter = 'all';
let lang = 'en';

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Language ---------- */

// The English text is the HTML itself; keep a copy of it so switching back restores it.
const original = new Map();
for (const node of document.querySelectorAll('[data-i18n]')) original.set(node, node.innerHTML);
for (const node of document.querySelectorAll('[data-i18n-alt]')) original.set(node, node.alt);
for (const node of document.querySelectorAll('[data-i18n-aria]')) original.set(node, node.getAttribute('aria-label'));
const originalTitle = document.title;
const metaDescription = document.querySelector('meta[name="description"]');
const originalDescription = metaDescription.content;

function t(key) {
  return lang === 'pt' && PT[key] ? PT[key] : EN_UI[key];
}

function pickLanguage() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (fromUrl === 'pt' || fromUrl === 'en') return fromUrl;
  const saved = localStorage.getItem('lang');
  if (saved === 'pt' || saved === 'en') return saved;
  return /^pt\b/i.test(navigator.language || '') ? 'pt' : 'en';
}

function applyLanguage(next) {
  lang = next;
  const pt = lang === 'pt';
  root.lang = pt ? 'pt-BR' : 'en';
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const key = node.dataset.i18n;
    node.innerHTML = pt && PT[key] ? PT[key] : original.get(node);
  }
  for (const node of document.querySelectorAll('[data-i18n-alt]')) {
    node.alt = pt && PT[node.dataset.i18nAlt] ? PT[node.dataset.i18nAlt] : original.get(node);
  }
  for (const node of document.querySelectorAll('[data-i18n-aria]')) {
    node.setAttribute('aria-label', pt && PT[node.dataset.i18nAria] ? PT[node.dataset.i18nAria] : original.get(node));
  }
  document.title = pt ? PT['meta.title'] : originalTitle;
  metaDescription.content = pt ? PT['meta.description'] : originalDescription;

  langToggle.textContent = pt ? 'EN' : 'PT';
  langToggle.setAttribute('aria-label', pt ? 'View in English' : 'Ver em português');
  langToggle.title = langToggle.getAttribute('aria-label');
  updateThemeLabel();
  if (projects.length) render(currentFilter);
}

langToggle.addEventListener('click', () => {
  const next = lang === 'pt' ? 'en' : 'pt';
  localStorage.setItem('lang', next);
  // Keep a shareable URL without reloading the page.
  const url = new URL(location.href);
  url.searchParams.set('lang', next);
  history.replaceState(null, '', url);
  applyLanguage(next);
});

/* ---------- Theme ---------- */

function updateThemeLabel() {
  const dark = root.dataset.theme !== 'light';
  const label = lang === 'pt'
    ? (dark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro')
    : (dark ? 'Switch to light theme' : 'Switch to dark theme');
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
}

themeToggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  localStorage.setItem('theme', next);
  updateThemeLabel();
});

// Follow the system theme while the visitor hasn't picked one.
matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
  if (localStorage.getItem('theme')) return;
  root.dataset.theme = e.matches ? 'light' : 'dark';
  updateThemeLabel();
});

/* ---------- Projects ---------- */

function isPlayable(project) {
  return Boolean(project.demo || project.playableOn);
}

// Text fields can be translated in projects.json under "pt": { "role": ..., "description": ..., "next": ... }.
function field(project, name) {
  return (lang === 'pt' && project.pt && project.pt[name]) || project[name];
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(href, label, className = 'btn small') {
  const a = el('a', className, label);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

function coverFor(project) {
  const cover = el('div', 'cover');
  if (project.cover) {
    if (project.coverFit === 'contain') cover.classList.add('contain');
    const img = document.createElement('img');
    img.src = project.cover;
    img.alt = `${t('card.screenshot')} ${project.title}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    cover.appendChild(img);
  } else {
    // Placeholder until a GIF or screenshot is added: initials on a colour from the title.
    let hash = 0;
    for (const ch of project.title) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
    cover.style.setProperty('--hue', hash);
    cover.classList.add('placeholder');
    cover.appendChild(el('span', null, project.title.split(/\s+/).map(w => w[0]).join('').slice(0, 3)));
  }
  return cover;
}

function card(project) {
  const article = el('article', 'card');
  article.appendChild(coverFor(project));

  const body = el('div', 'card-body');
  const head = el('div', 'card-head');
  head.appendChild(el('h3', null, project.title));
  head.appendChild(el('span', 'year', project.year));
  body.appendChild(head);
  body.appendChild(el('p', 'role', field(project, 'role')));
  body.appendChild(el('p', 'desc', field(project, 'description')));

  const tags = el('ul', 'tags');
  for (const tech of project.tech) tags.appendChild(el('li', null, tech));
  body.appendChild(tags);

  const actions = el('div', 'actions');
  if (project.demo) {
    const play = el('button', 'btn small primary', t('card.play'));
    play.addEventListener('click', () => openDemo(project));
    actions.appendChild(play);
  }
  if (project.links.itch) {
    const playable = project.playableOn === 'itch';
    actions.appendChild(link(project.links.itch, playable ? t('card.playItch') : 'itch.io', playable ? 'btn small primary' : 'btn small'));
  }
  if (project.links.store) actions.appendChild(link(project.links.store, t('card.store')));
  if (project.links.repo) actions.appendChild(link(project.links.repo, t('card.source')));
  const next = field(project, 'next');
  if (next) actions.appendChild(el('span', 'next', next));
  body.appendChild(actions);

  article.appendChild(body);
  return article;
}

function render(filter) {
  currentFilter = filter;
  grid.replaceChildren();
  const list = projects.filter(p =>
    filter === 'all' ||
    (filter === 'playable' ? isPlayable(p) : p.category === filter));
  for (const p of list) grid.appendChild(card(p));
}

function openDemo(project) {
  playerTitle.textContent = project.title;
  playerFrame.src = project.demo;
  player.showModal();
}

player.addEventListener('close', () => { playerFrame.src = 'about:blank'; });
document.getElementById('player-close').addEventListener('click', () => player.close());
document.getElementById('player-full').addEventListener('click', () => playerFrame.requestFullscreen?.());

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.toggle('active', b === button));
    render(button.dataset.filter);
  });
}

applyLanguage(pickLanguage());

fetch('projects.json?v=4')
  .then(r => r.json())
  .then(data => { projects = data.filter(p => !p.hidden); render(currentFilter); })
  .catch(() => { grid.textContent = t('card.loadError'); });
