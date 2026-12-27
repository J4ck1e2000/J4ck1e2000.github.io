const configElement = document.getElementById('contributions-config');
const rawConfig = configElement ? JSON.parse(configElement.textContent) : {};
const config = {
  login: rawConfig.login || '',
  locale: rawConfig.locale || 'en',
  states: rawConfig.states || {},
  projects: rawConfig.projects || [],
  labels: {
    open: 'open',
    merged: 'merged',
    closed: 'closed',
    showMore: 'Show more',
    total: 'public PRs',
    ...(rawConfig.labels || {}),
  },
};

const ridge = document.querySelector('.ridge');
const timeline = document.querySelector('.timeline');
const range = timeline.querySelector('input');
const readout = document.querySelector('.selected');
const landscape = ridge.closest('figure');
const tooltip = timeline.querySelector('.scrub-label');
const stepper = document.querySelector('.stepper');
const [previous, next] = stepper.querySelectorAll('button');
const counter = stepper.querySelector('span');
const track = timeline.querySelector('.ticks');
const projects = document.querySelector('.projects');
const legend = document.querySelector('.pr-legend');
const totalCount = document.querySelector('.project-heading > span');

let changes = [];
let days = [];
let ticks = [];
let current;
let stride = 1;

function keyOf(row) {
  return `${row.repo}#${row.number}`;
}

function readSnapshot() {
  const rows = [];
  for (const article of document.querySelectorAll('.project')) {
    const repo = article.dataset.repo;
    if (!repo) continue;
    for (const link of article.querySelectorAll('.pull-request')) {
      const [number, title, time] = link.children;
      rows.push({
        repo,
        number: Number(number.textContent.slice(1)),
        title: title.textContent,
        state: link.dataset.state,
        date: time.dateTime,
        created: link.dataset.created,
      });
    }
  }
  return rows;
}

function sameRows(a, b) {
  if (a.length !== b.length) return false;
  const existing = new Map(b.map(row => [keyOf(row), row]));
  for (const row of a) {
    const other = existing.get(keyOf(row));
    if (!other || other.title !== row.title || other.state !== row.state ||
        other.date !== row.date || other.created !== row.created) return false;
  }
  return true;
}

function preserveSnapshotTimes(rows, snapshot) {
  // Search indexing can shift a persisted timestamp by a second; keep the authoritative sync value.
  const previous = new Map(snapshot.map(row => [keyOf(row), row]));
  for (const row of rows) {
    const old = previous.get(keyOf(row));
    if (!old) continue;
    row.created = old.created;
    if (old.state === row.state && Math.abs(Date.parse(old.date) - Date.parse(row.date)) <= 1000) {
      row.date = old.date;
    }
  }
  return rows;
}

function compareActivity(a, b) {
  return b.date.localeCompare(a.date) ||
    b.created.localeCompare(a.created) ||
    a.repo.localeCompare(b.repo) ||
    b.number - a.number;
}

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', `icon icon--${name}`);
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', {
    external: 'M5 19 19 5M6 5h13v13',
    chevron: 'm6 9 6 6 6-6',
    down: 'M12 3v18m-7-7 7 7 7-7',
  }[name]);
  svg.append(path);
  return svg;
}

function buildProject(repo, repoChanges, description) {
  const projectName = repo.split('/').pop();
  const article = document.createElement('article');
  article.className = 'project';
  article.dataset.project = projectName;
  article.dataset.repo = repo;

  const heading = document.createElement('h3');
  const repoLink = document.createElement('a');
  repoLink.href = `https://github.com/${repo}`;
  repoLink.setAttribute('aria-label', repo);
  repoLink.append(projectName, icon('external'));
  heading.append(repoLink);

  const details = document.createElement('details');
  const summary = document.createElement('summary');
  const descriptionElement = document.createElement('span');
  descriptionElement.className = 'project-description';
  descriptionElement.textContent = description;

  const merged = repoChanges.filter(row => row.state === 'merged').length;
  const closed = repoChanges.filter(row => row.state === 'closed').length;
  const open = repoChanges.length - merged - closed;
  const summaryParts = [];
  if (merged) summaryParts.push(`${merged} ${config.labels.merged}`);
  if (open) summaryParts.push(`${open} ${config.labels.open}`);
  if (closed) summaryParts.push(`${closed} ${config.labels.closed}`);
  const count = document.createElement('span');
  count.className = 'project-count';
  count.append(summaryParts.join(' · '), icon('chevron'));
  summary.append(descriptionElement, count);

  const list = document.createElement('ul');
  for (const row of repoChanges) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'pull-request';
    link.href = `https://github.com/${repo}/pull/${row.number}`;
    link.dataset.state = row.state;
    link.dataset.created = row.created;

    const number = document.createElement('strong');
    number.textContent = `#${row.number}`;
    const title = document.createElement('span');
    title.setAttribute('lang', 'en');
    title.textContent = row.title;
    const time = document.createElement('time');
    time.dateTime = row.date;
    time.textContent = row.date.slice(0, 10);
    const state = document.createElement('span');
    state.className = 'pr-state';
    state.textContent = config.states[row.state] ?? row.state;

    link.append(number, title, time, state);
    item.append(link);
    list.append(item);
  }

  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'more';
  more.hidden = true;
  more.append(config.labels.showMore, icon('down'));
  details.append(summary, list, more);
  article.append(heading, details);
  return article;
}

function renderProjects(rows) {
  const sorted = [...rows].sort(compareActivity);
  const grouped = new Map();
  for (const row of sorted) {
    if (!grouped.has(row.repo)) grouped.set(row.repo, []);
    grouped.get(row.repo).push(row);
  }

  const descriptions = new Map();
  const pinned = [];
  for (const project of config.projects) {
    descriptions.set(project.repo, project[config.locale] || project.en || '');
    if (grouped.has(project.repo)) pinned.push(project.repo);
  }
  const ordered = [...new Set([...pinned, ...sorted.map(row => row.repo)])];
  const fragment = document.createDocumentFragment();
  for (const repo of ordered) {
    const repoChanges = grouped.get(repo);
    const description = descriptions.get(repo) ??
      `#${repoChanges[0].number} · ${repoChanges[0].title}`;
    fragment.append(buildProject(repo, repoChanges, description));
  }
  projects.replaceChildren(fragment);

  const merged = rows.filter(row => row.state === 'merged').length;
  const closed = rows.filter(row => row.state === 'closed').length;
  const counts = { open: rows.length - merged - closed, merged, closed };
  for (const state of ['open', 'merged', 'closed']) {
    const label = legend?.querySelector(`[data-state="${state}"]`);
    if (label) label.textContent = `${counts[state]} ${config.states[state] ?? state}`;
  }
  if (totalCount) totalCount.textContent = `${rows.length} ${config.labels.total}`;
}

function collectChanges() {
  // Reassemble the project links in submission order, independent of later state changes.
  changes = Array.from(document.querySelectorAll('.pull-request')).sort((a, b) =>
    a.dataset.created.localeCompare(b.dataset.created) ||
    Number(a.firstElementChild.textContent.slice(1)) - Number(b.firstElementChild.textContent.slice(1)) ||
    a.href.localeCompare(b.href)
  );
  days = changes.map(change => change.dataset.created.slice(0, 10));
}

function syncStride(width) {
  if (!width || !ticks.length) return;
  const spacing = Math.ceil(5 * ticks.length / width);
  stride = spacing;
  ticks.forEach((tick, index) => {
    tick.classList.toggle('minor', (ticks.length - 1 - index) % stride !== 0);
  });
}

new ResizeObserver(([entry]) => syncStride(entry.contentRect.width)).observe(track);

function renderTicks() {
  const daily = new Map();
  for (const day of days) daily.set(day, (daily.get(day) || 0) + 1);
  const peak = Math.max(1, ...daily.values());
  ticks = days.map((day, index) => {
    const tick = document.createElement('i');
    tick.dataset.state = changes[index].dataset.state;
    tick.style.height = `${8 + 23 * daily.get(day) / peak}px`;
    return tick;
  });
  track.replaceChildren(...ticks);
  syncStride(track.getBoundingClientRect().width);
}

function select() {
  if (!changes.length) return;
  const index = Math.min(range.valueAsNumber, changes.length - 1);
  if (index === current) return;
  ticks[current]?.classList.remove('active');
  current = index;
  ticks[index]?.classList.add('active');
  const change = changes[index];
  const project = change.closest('article').dataset.project;
  const [number, title, , status] = change.children;
  const label = `${project} ${number.textContent}`;
  const day = days[index];
  readout.href = change.href;
  readout.dataset.state = change.dataset.state;
  readout.children[0].textContent = label;
  readout.children[1].textContent = title.textContent;
  readout.children[2].dateTime = change.dataset.created;
  readout.children[2].textContent = day;
  readout.children[3].textContent = status.textContent;
  range.setAttribute('aria-valuetext', `${day}, ${label}, ${status.textContent}, ${title.textContent}`);
  previous.disabled = index === 0;
  next.disabled = index === changes.length - 1;
  counter.textContent = `${index + 1} / ${changes.length}`;
  tooltip.textContent = `${day} · ${label}`;
  landscape.style.setProperty('--progress', index / Math.max(1, changes.length - 1));
}

function refreshTimeline(selectedHref = null) {
  collectChanges();
  renderTicks();
  const index = selectedHref ? changes.findIndex(change => change.href === selectedHref) : -1;
  const target = index >= 0 ? index : changes.length - 1;
  range.max = String(Math.max(0, changes.length - 1));
  range.value = String(Math.max(0, target));
  current = undefined;
  select();
}

function setupProjects() {
  for (const details of document.querySelectorAll('.project details')) {
    const rows = details.querySelector('ul').children;
    const more = details.querySelector('.more');
    const batch = 5;
    let visible = batch;
    for (let i = batch; i < rows.length; i++) rows[i].hidden = true;
    more.hidden = visible >= rows.length;
    more.addEventListener('click', () => {
      const first = rows[visible].firstElementChild;
      const end = Math.min(rows.length, visible + batch);
      while (visible < end) rows[visible++].hidden = false;
      more.hidden = visible === rows.length;
      first.focus({ preventScroll: true });
    });
  }
}

function renderAll(rows) {
  // Keep a user's older selection, but follow the newest PR when the latest entry was selected.
  const selectedHref = current != null && current < changes.length - 1 && changes[current]
    ? changes[current].href
    : null;
  renderProjects(rows);
  setupProjects();
  refreshTimeline(selectedHref);
}

function toRow(item) {
  const match = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/\d+/.exec(item.html_url);
  if (!match) return null;
  let state = item.state;
  if (state === 'open') {
    state = item.draft ? 'draft' : 'open';
  } else {
    state = item.pull_request?.merged_at ? 'merged' : 'closed';
  }
  const date = item.pull_request?.merged_at || item.closed_at || item.created_at;
  return {
    repo: match[1],
    number: item.number,
    title: item.title,
    state,
    date,
    created: item.created_at,
  };
}

async function fetchLiveRows() {
  if (!config.login) return null;
  const query = encodeURIComponent(`author:${config.login} type:pr`);
  const base = `https://api.github.com/search/issues?q=${query}&sort=created&order=desc&per_page=100`;
  const getPage = async page => {
    const response = await fetch(`${base}&page=${page}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`GitHub search request failed with ${response.status}`);
    return response.json();
  };
  const first = await getPage(1);
  if (first.incomplete_results) throw new Error('GitHub search results were incomplete');
  const pageCount = Math.max(1, Math.ceil(Math.min(first.total_count, 1000) / 100));
  const rest = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) => getPage(index + 2)));
  const unique = new Map();
  for (const page of [first, ...rest]) {
    for (const item of page.items || []) {
      const row = toRow(item);
      if (row) unique.set(keyOf(row), row);
    }
  }
  return [...unique.values()];
}

range.addEventListener('input', select);
refreshTimeline();
setupProjects();
timeline.hidden = stepper.hidden = document.querySelector('.hint').hidden = false;
previous.addEventListener('click', () => { range.stepDown(); select(); });
next.addEventListener('click', () => { range.stepUp(); select(); });

function scrub(event) {
  const rect = track.getBoundingClientRect();
  range.value = Math.round((event.clientX - rect.left) / rect.width * range.max);
  select();
}
ridge.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  ridge.setPointerCapture(event.pointerId);
  landscape.classList.add('scrubbing');
  scrub(event);
});
ridge.addEventListener('pointermove', event => {
  if (ridge.hasPointerCapture(event.pointerId)) scrub(event);
});

ridge.addEventListener('lostpointercapture', () => landscape.classList.remove('scrubbing'));

const snapshot = readSnapshot();
if (config.login) {
  fetchLiveRows()
    .then(rows => {
      if (!rows?.length) return;
      const merged = preserveSnapshotTimes(rows, snapshot);
      if (sameRows(merged, snapshot)) return;
      renderAll(merged);
    })
    .catch(() => {
      // Keep the committed snapshot when GitHub is unreachable or rate-limited.
    });
}

const navigation = Array.from(document.querySelectorAll('.masthead nav a'), link => ({
  link, section: document.querySelector(link.hash),
}));
let active;
function markSection() {
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  // About and Contact can both land at the end of a short page.
  const item = atEnd
    ? navigation.find(({ link, section }) => link.hash === location.hash && section.getBoundingClientRect().top >= 0) ?? navigation.at(-1)
    : navigation.findLast(({ section }) => section.getBoundingClientRect().top <= window.innerHeight * 0.35);
  if (active === item) return;
  active?.link.removeAttribute('aria-current');
  item?.link.setAttribute('aria-current', 'location');
  active = item;
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
window.addEventListener('hashchange', markSection);
markSection();

const notice = document.querySelector('.copy-notice');
const manual = document.querySelector('.manual-copy');
let clearNotice;
for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(clearNotice);
    document.querySelector('.copied')?.classList.remove('copied');
    notice.textContent = '';
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
    } catch {
      const field = manual.querySelector('textarea');
      field.value = button.dataset.copy;
      manual.showModal();
      field.select();
      return;
    }
    button.classList.add('copied');
    notice.textContent = document.documentElement.lang === 'zh-CN' ? '已复制' : 'Copied';
    clearNotice = setTimeout(() => {
      notice.textContent = '';
      button.classList.remove('copied');
    }, 1800);
  });
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (!reduced.matches) {
  const entrances = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      entrances.unobserve(target);
      if (!reduced.matches) target.classList.add('enter');
    }
  });
  document.querySelectorAll('.project-heading, .project, .profile_box')
    .forEach(element => entrances.observe(element));

  import('./asciify.js').then(({ createAsciify }) => {
    createAsciify({ output: ridge.querySelector('canvas') }, {
      characters: ' .:+=/<>#J4ck1e2000',
      colors: ['#397260', '#82d5ac', '#ddffdc'],
      background: '#101815',
      cellSize: 13, radius: 112, trail: 0.65,
      glow: 0, veil: 0.5, click: 'wave',
    });
  });
}
