// Builds the project grid from projects.json and handles filters and the demo player.

const grid = document.getElementById('project-grid');
const filterButtons = document.querySelectorAll('.filter');
const player = document.getElementById('player');
const playerFrame = document.getElementById('player-frame');
const playerTitle = document.getElementById('player-title');

let projects = [];

document.getElementById('year').textContent = new Date().getFullYear();

function isPlayable(project) {
  return Boolean(project.demo || project.playableOn);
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
    const img = document.createElement('img');
    img.src = project.cover;
    img.alt = `${project.title} screenshot`;
    img.loading = 'lazy';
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
  body.appendChild(el('p', 'role', project.role));
  body.appendChild(el('p', 'desc', project.description));

  const tags = el('ul', 'tags');
  for (const t of project.tech) tags.appendChild(el('li', null, t));
  body.appendChild(tags);

  const actions = el('div', 'actions');
  if (project.demo) {
    const play = el('button', 'btn small primary', 'Play in browser');
    play.addEventListener('click', () => openDemo(project));
    actions.appendChild(play);
  }
  if (project.links.itch) actions.appendChild(link(project.links.itch, project.playableOn === 'itch' ? 'Play on itch.io' : 'itch.io', project.playableOn === 'itch' ? 'btn small primary' : 'btn small'));
  if (project.links.store) actions.appendChild(link(project.links.store, 'Store page'));
  if (project.links.repo) actions.appendChild(link(project.links.repo, 'Source'));
  if (project.next) actions.appendChild(el('span', 'next', project.next));
  body.appendChild(actions);

  article.appendChild(body);
  return article;
}

function render(filter) {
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

function closeDemo() {
  player.close();
}

player.addEventListener('close', () => { playerFrame.src = 'about:blank'; });
document.getElementById('player-close').addEventListener('click', closeDemo);
document.getElementById('player-full').addEventListener('click', () => playerFrame.requestFullscreen?.());

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.toggle('active', b === button));
    render(button.dataset.filter);
  });
}

fetch('projects.json')
  .then(r => r.json())
  .then(data => { projects = data.filter(p => !p.hidden); render('all'); })
  .catch(() => { grid.textContent = 'Could not load the project list.'; });
