const ridge = document.querySelector('.ridge');
const timeline = document.querySelector('.timeline');
const range = timeline.querySelector('input');
const readout = document.querySelector('.selected');
const landscape = ridge.closest('figure');
const tooltip = timeline.querySelector('.scrub-label');
const stepper = document.querySelector('.stepper');
const [previous, next] = stepper.querySelectorAll('button');
const counter = stepper.querySelector('span');
// Reassemble the project links in submission order, independent of later state changes.
const changes = Array.from(document.querySelectorAll('.pull-request')).sort((a, b) =>
  a.dataset.created.localeCompare(b.dataset.created) ||
  Number(a.firstElementChild.textContent.slice(1)) - Number(b.firstElementChild.textContent.slice(1)) ||
  a.href.localeCompare(b.href)
);
const days = changes.map(change => change.dataset.created.slice(0, 10));
const daily = new Map();
for (const day of days) daily.set(day, (daily.get(day) || 0) + 1);
const peak = Math.max(...daily.values());
const ticks = days.map((day, index) => {
  const tick = document.createElement('i');
  tick.dataset.state = changes[index].dataset.state;
  tick.style.height = `${8 + 23 * daily.get(day) / peak}px`;
  return tick;
});
const track = timeline.querySelector('.ticks');
track.append(...ticks);
// Keep every PR's slot selectable, even when the phone layout skips some marks.
let stride = 1;
new ResizeObserver(([entry]) => {
  const spacing = Math.ceil(5 * ticks.length / entry.contentRect.width);
  if (spacing === stride) return;
  stride = spacing;
  ticks.forEach((tick, index) => {
    tick.classList.toggle('minor', (ticks.length - 1 - index) % stride !== 0);
  });
}).observe(track);
let current;
function select() {
  const index = range.valueAsNumber;
  if (index === current) return;
  ticks[current]?.classList.remove('active');
  current = index;
  ticks[index].classList.add('active');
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
  landscape.style.setProperty('--position', `${index / Math.max(1, changes.length - 1) * 100}%`);
}
range.addEventListener('input', select);
select();
timeline.hidden = stepper.hidden = document.querySelector('.hint').hidden = false;
previous.addEventListener('click', () => { range.stepDown(); select(); });
next.addEventListener('click', () => { range.stepUp(); select(); });

function scrub(event) {
  const rect = ridge.getBoundingClientRect();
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
