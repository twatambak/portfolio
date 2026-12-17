// Builds the project grid from projects.json and handles the project finder (focus presets,
// skill tags and search), the demo player, the language switch (English / Portuguese)
// and the light / dark theme switch.

const root = document.documentElement;
const grid = document.getElementById('project-grid');
const player = document.getElementById('player');
const playerFrame = document.getElementById('player-frame');
const playerTitle = document.getElementById('player-title');
const langToggle = document.getElementById('lang-toggle');
const themeToggle = document.getElementById('theme-toggle');
const presetButtons = document.querySelectorAll('.preset');
const presetNote = document.getElementById('preset-note');
const searchInput = document.getElementById('project-search');
const resultCount = document.getElementById('result-count');
const clearButton = document.getElementById('clear-filters');
const skillGroups = document.getElementById('skill-groups');
const resumeLink = document.getElementById('resume-link');

const PT = window.I18N_PT || {};
const EN_UI = window.I18N_EN_UI || {};

let projects = [];
let lang = 'en';
const state = { preset: 'all', skills: new Set(), query: '' };

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Skills and presets ---------- */

// Tag groups, in display order.
const GROUPS = [
  { id: 'type', en: 'Type', pt: 'Tipo' },
  { id: 'tech', en: 'Engines & languages', pt: 'Engines e linguagens' },
  { id: 'platform', en: 'Platforms', pt: 'Plataformas' },
  { id: 'area', en: 'Areas', pt: 'Áreas' },
  { id: 'practice', en: 'Practices', pt: 'Práticas' },
];

// Every tag a project can have. "soon" marks skills I'm studying that have no public project yet:
// they show up disabled until a project in projects.json uses them.
const SKILLS = {
  professional: { group: 'type', en: 'Professional', pt: 'Profissionais' },
  indie: { group: 'type', en: 'Indie', pt: 'Indie' },
  prototype: { group: 'type', en: 'Prototypes & jams', pt: 'Protótipos e jams' },
  playable: { group: 'type', en: 'Playable', pt: 'Jogáveis' },

  unity: { group: 'tech', en: 'Unity', pt: 'Unity' },
  csharp: { group: 'tech', en: 'C#', pt: 'C#' },
  urp: { group: 'tech', en: 'URP', pt: 'URP' },
  'input-system': { group: 'tech', en: 'Input System', pt: 'Input System' },
  construct: { group: 'tech', en: 'Construct 2', pt: 'Construct 2' },
  go: { group: 'tech', en: 'Go', pt: 'Go', soon: true },
  postgresql: { group: 'tech', en: 'PostgreSQL', pt: 'PostgreSQL', soon: true },
  rust: { group: 'tech', en: 'Rust', pt: 'Rust', soon: true },

  ps5: { group: 'platform', en: 'PS5', pt: 'PS5' },
  xbox: { group: 'platform', en: 'Xbox', pt: 'Xbox' },
  webgl: { group: 'platform', en: 'WebGL', pt: 'WebGL' },
  mobile: { group: 'platform', en: 'Mobile', pt: 'Mobile' },

  gameplay: { group: 'area', en: 'Gameplay', pt: 'Gameplay' },
  ui: { group: 'area', en: 'UI', pt: 'UI' },
  multiplayer: { group: 'area', en: 'Multiplayer', pt: 'Multijogador' },
  porting: { group: 'area', en: 'Console porting', pt: 'Port para console' },
  performance: { group: 'area', en: 'Performance', pt: 'Desempenho' },
  ai: { group: 'area', en: 'Enemy AI', pt: 'IA de inimigos' },
  physics: { group: 'area', en: 'Physics', pt: 'Física' },
  'level-design': { group: 'area', en: 'Level design', pt: 'Level design' },
  procedural: { group: 'area', en: 'Procedural animation', pt: 'Animação procedural' },
  audio: { group: 'area', en: 'Audio analysis', pt: 'Análise de áudio' },
  'pixel-art': { group: 'area', en: 'Pixel art', pt: 'Pixel art' },
  education: { group: 'area', en: 'Educational', pt: 'Educacional' },
  '2d': { group: 'area', en: '2D', pt: '2D' },
  '3d': { group: 'area', en: '3D', pt: '3D' },
  'game-jam': { group: 'area', en: 'Game jam', pt: 'Game jam' },

  leadership: { group: 'practice', en: 'Leadership', pt: 'Liderança' },
  agile: { group: 'practice', en: 'Agile', pt: 'Ágil' },
  architecture: { group: 'practice', en: 'Architecture', pt: 'Arquitetura' },
  'bug-fixing': { group: 'practice', en: 'Bug fixing', pt: 'Correção de bugs' },
  certification: { group: 'practice', en: 'Console certification', pt: 'Certificação de console' },
  'post-launch': { group: 'practice', en: 'Post-launch support', pt: 'Suporte pós-lançamento' },
};

// A preset scores each project by its tags and keeps the ones at or above "min", best first.
const PRESETS = {
  all: null,
  gamedev: {
    min: 1,
    byType: true, // professional first, then indie, then prototypes; newest first inside each
    weights: {
      gameplay: 3, multiplayer: 2, porting: 2, 'level-design': 2, ai: 2, professional: 2,
      physics: 1, procedural: 1, audio: 1, ui: 1, 'pixel-art': 1, 'game-jam': 1, indie: 1, playable: 1,
    },
    note: {
      en: 'Games I shipped or built: gameplay systems, co-op, console ports, levels and jam games.',
      pt: 'Jogos que lancei ou construí: sistemas de gameplay, co-op, ports para console, fases e jogos de jam.',
    },
  },
  software: {
    min: 3,
    weights: {
      architecture: 3, performance: 3, go: 3, postgresql: 3, rust: 3,
      certification: 2, 'bug-fixing': 2, 'post-launch': 2, multiplayer: 2, porting: 2, agile: 2,
      leadership: 1, csharp: 1, webgl: 1,
    },
    note: {
      en: 'C# in production: architecture, performance, critical bug fixing, certification and agile teamwork. Back-end projects in Go and PostgreSQL are on the way.',
      pt: 'C# em produção: arquitetura, desempenho, correção de bugs críticos, certificação e trabalho ágil. Projetos de back-end em Go e PostgreSQL estão a caminho.',
    },
  },
  leadership: {
    min: 4,
    weights: { leadership: 4, agile: 2, architecture: 2, certification: 1 },
    note: {
      en: 'Where I led a team, a feature or a project: planning, technical direction and delivery.',
      pt: 'Onde liderei uma equipe, uma feature ou um projeto: planejamento, direção técnica e entrega.',
    },
  },
};

const TYPE_ORDER = { professional: 0, indie: 1, prototype: 2 };

function label(id) {
  const skill = SKILLS[id];
  return skill ? skill[lang] : id;
}

// Tags of a project: the ones in projects.json plus its type.
function tagsOf(project) {
  if (!project._tags) {
    const tags = new Set(project.skills || []);
    tags.add(project.category);
    if (isPlayable(project)) tags.add('playable');
    project._tags = tags;
  }
  return project._tags;
}

function score(project, preset) {
  let total = 0;
  for (const tag of tagsOf(project)) total += preset.weights[tag] || 0;
  return total;
}

function normalize(text) {
  return (text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Text searched for a project: both languages, so a search in either one finds it.
function searchText(project) {
  if (!project._search) {
    const parts = [project.title, project.role, project.description, project.year];
    if (project.pt) parts.push(project.pt.role, project.pt.description);
    for (const tag of tagsOf(project)) if (SKILLS[tag]) parts.push(SKILLS[tag].en, SKILLS[tag].pt);
    project._search = normalize(parts.join(' '));
  }
  return project._search;
}

// Projects of the preset and the search, before the skill filter (used for the tag counts).
function baseList() {
  const preset = PRESETS[state.preset];
  let list = projects;
  if (preset) {
    list = list
      .map((p, i) => ({ p, i, s: score(p, preset) }))
      .filter(x => x.s >= preset.min)
      .sort((a, b) => preset.byType
        ? TYPE_ORDER[a.p.category] - TYPE_ORDER[b.p.category] || a.i - b.i
        : b.s - a.s || a.i - b.i)
      .map(x => x.p);
  }
  const words = normalize(state.query).split(/\s+/).filter(Boolean);
  if (words.length) list = list.filter(p => words.every(w => searchText(p).includes(w)));
  return list;
}

function filteredList(base) {
  if (!state.skills.size) return base;
  return base.filter(p => [...state.skills].every(s => tagsOf(p).has(s)));
}

/* ---------- URL state (so a filtered view can be shared) ---------- */

function readUrl() {
  const params = new URLSearchParams(location.search);
  const preset = params.get('focus');
  if (preset && preset in PRESETS) state.preset = preset;
  for (const s of (params.get('skills') || '').split(',')) if (SKILLS[s]) state.skills.add(s);
  state.query = params.get('q') || '';
  searchInput.value = state.query;
}

function writeUrl() {
  const url = new URL(location.href);
  const set = (key, value) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
  set('focus', state.preset === 'all' ? '' : state.preset);
  set('skills', [...state.skills].join(','));
  set('q', state.query.trim());
  history.replaceState(null, '', url);
}

/* ---------- Language ---------- */

// The English text is the HTML itself; keep a copy of it so switching back restores it.
const original = new Map();
for (const node of document.querySelectorAll('[data-i18n]')) original.set(node, node.innerHTML);
for (const node of document.querySelectorAll('[data-i18n-alt]')) original.set(node, node.alt);
for (const node of document.querySelectorAll('[data-i18n-aria]')) original.set(node, node.getAttribute('aria-label'));
const originalPlaceholder = new Map();
for (const node of document.querySelectorAll('[data-i18n-placeholder]')) originalPlaceholder.set(node, node.placeholder);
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
  for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
    node.placeholder = pt && PT[node.dataset.i18nPlaceholder] ? PT[node.dataset.i18nPlaceholder] : originalPlaceholder.get(node);
  }
  document.title = pt ? PT['meta.title'] : originalTitle;
  metaDescription.content = pt ? PT['meta.description'] : originalDescription;

  langToggle.textContent = pt ? 'EN' : 'PT';
  langToggle.setAttribute('aria-label', pt ? 'View in English' : 'Ver em português');
  langToggle.title = langToggle.getAttribute('aria-label');
  updateThemeLabel();
  update();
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
  const text = lang === 'pt'
    ? (dark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro')
    : (dark ? 'Switch to light theme' : 'Switch to dark theme');
  themeToggle.setAttribute('aria-label', text);
  themeToggle.title = text;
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

function link(href, text, className = 'btn small') {
  const a = el('a', className, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

// "2025–" means the project is still going.
function period(project) {
  const year = project.year || '';
  return year.endsWith('–') ? `${year} ${t('card.present')}` : year;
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
  const when = el('span', 'year', period(project));
  when.title = t('card.period');
  head.appendChild(when);
  body.appendChild(head);
  body.appendChild(el('p', 'role', field(project, 'role')));
  body.appendChild(el('p', 'desc', field(project, 'description')));

  // Skill tags: clicking one filters the grid by it.
  const preset = PRESETS[state.preset];
  const tags = el('ul', 'tags');
  for (const id of project.skills || []) {
    const li = el('li');
    const button = el('button', 'tag', label(id));
    button.type = 'button';
    if (state.skills.has(id)) button.classList.add('active');
    else if (preset && preset.weights[id]) button.classList.add('match');
    button.title = `${t('card.filterBy')} ${label(id)}`;
    button.addEventListener('click', () => toggleSkill(id, true));
    li.appendChild(button);
    tags.appendChild(li);
  }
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

function renderSkills(base) {
  const counts = {};
  for (const p of filteredList(base)) for (const tag of tagsOf(p)) counts[tag] = (counts[tag] || 0) + 1;
  const used = new Set();
  for (const p of projects) for (const tag of tagsOf(p)) used.add(tag);
  const preset = PRESETS[state.preset];

  skillGroups.replaceChildren();
  for (const group of GROUPS) {
    const row = el('div', 'skill-row');
    row.appendChild(el('span', 'skill-row-label', group[lang]));
    const chips = el('div', 'chips');
    for (const [id, skill] of Object.entries(SKILLS)) {
      if (skill.group !== group.id) continue;
      const soon = skill.soon && !used.has(id);
      const active = state.skills.has(id);
      const count = counts[id] || 0;
      const chip = el('button', 'chip', skill[lang]);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', active);
      if (active) chip.classList.add('active');
      if (preset && preset.weights[id]) chip.classList.add('match');
      if (soon) {
        chip.disabled = true;
        chip.classList.add('soon');
        chip.title = t('chip.soon');
        chip.appendChild(el('small', null, t('chip.soonShort')));
      } else {
        chip.appendChild(el('small', null, String(count)));
        if (!count && !active) chip.classList.add('empty');
        chip.addEventListener('click', () => toggleSkill(id));
      }
      chips.appendChild(chip);
    }
    row.appendChild(chips);
    skillGroups.appendChild(row);
  }
}

// The resume follows the focus and the language: the Software Engineering focus gets the
// software resume; every other focus (all, game dev, leadership) gets the game dev one.
const RESUMES = {
  gamedev: { file: 'GameDev', short: 'Game Dev', en: 'Game Dev', pt: 'Game Dev' },
  software: { file: 'Software', short: 'Software', en: 'Software Engineering', pt: 'Engenharia de Software' },
};

function updateResume() {
  const kind = state.preset === 'software' ? RESUMES.software : RESUMES.gamedev;
  resumeLink.href = `assets/resume/Thiago-Watambak-Resume-${kind.file}-${lang === 'pt' ? 'PT' : 'EN'}.pdf`;
  resumeLink.textContent = `${t('hero.resume')} · ${kind.short}`;
  resumeLink.title = t('hero.resumeTitle').replace('{kind}', kind[lang]);
}

function update() {
  updateResume();
  if (!projects.length) return;
  for (const b of presetButtons) {
    const on = b.dataset.preset === state.preset;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  }
  const preset = PRESETS[state.preset];
  presetNote.hidden = !preset;
  presetNote.textContent = preset ? preset.note[lang] : '';

  const base = baseList();
  const list = filteredList(base);
  renderSkills(base);

  grid.replaceChildren();
  for (const p of list) grid.appendChild(card(p));
  if (!list.length) grid.appendChild(el('p', 'empty-note', t('projects.none')));

  resultCount.textContent = (list.length === 1 ? t('projects.countOne') : t('projects.count')).replace('{n}', list.length);
  clearButton.hidden = state.preset === 'all' && !state.skills.size && !state.query.trim();
  writeUrl();
}

// A click on a card's tag always adds it; a click on a filter chip toggles it.
function toggleSkill(id, fromCard) {
  if (state.skills.has(id) && !fromCard) state.skills.delete(id);
  else state.skills.add(id);
  update();
  if (fromCard) document.querySelector('.finder').scrollIntoView({ block: 'start' });
}

for (const button of presetButtons) {
  button.addEventListener('click', () => {
    state.preset = button.dataset.preset;
    update();
  });
}

let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.query = searchInput.value; update(); }, 120);
});

clearButton.addEventListener('click', () => {
  state.preset = 'all';
  state.skills.clear();
  state.query = '';
  searchInput.value = '';
  update();
});

function openDemo(project) {
  playerTitle.textContent = project.title;
  playerFrame.src = project.demo;
  player.showModal();
}

player.addEventListener('close', () => { playerFrame.src = 'about:blank'; });
document.getElementById('player-close').addEventListener('click', () => player.close());
document.getElementById('player-full').addEventListener('click', () => playerFrame.requestFullscreen?.());

readUrl();
applyLanguage(pickLanguage());

fetch('projects.json?v=7')
  .then(r => r.json())
  .then(data => { projects = data.filter(p => !p.hidden); update(); })
  .catch(() => { grid.textContent = t('card.loadError'); });
