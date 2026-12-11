import { localDate, monthCells, publishedPosts, validDate } from '../lib/calendar-grid';

const root = document.querySelector<HTMLElement>('[data-posts]')!;
const posts = publishedPosts(JSON.parse(root.dataset.posts!));
const grid = root.querySelector<HTMLElement>('[data-browser-grid]')!;
const heading = root.querySelector<HTMLElement>('#period-title')!;
const today = localDate();
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let selected = today;
let view: 'month' | 'year' = 'month';

function readLocation() {
  const params = new URL(location.href).searchParams;
  const date = params.get('d');
  selected = validDate(date) && Number(date.slice(0, 4)) >= 1900 && Number(date.slice(0, 4)) <= 9999 ? date : today;
  view = params.get('view') === 'year' ? 'year' : 'month';
}

function monthTable(year: number, month: number) {
  const section = document.createElement('section');
  section.className = 'browse-month';
  const name = monthFormat.format(new Date(Date.UTC(year, month, 1)));
  if (view === 'year') {
    const title = document.createElement('h3');
    const zoom = document.createElement('button');
    zoom.type = 'button';
    zoom.className = 'browse-month-title';
    zoom.textContent = name;
    zoom.setAttribute('aria-label', `Zoom in to ${name} ${year}`);
    zoom.addEventListener('click', () => {
      selected = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      view = 'month';
      render(true);
      heading.focus();
    });
    title.append(zoom);
    section.append(title);
  }
  const table = document.createElement('table');
  const caption = table.createCaption();
  caption.className = 'visually-hidden';
  caption.textContent = `${name} ${year}`;
  const header = table.createTHead().insertRow();
  for (const day of weekdays) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.abbr = day;
    th.textContent = day.slice(0, 2);
    header.append(th);
  }
  const body = table.createTBody();
  const cells = monthCells(year, month);
  for (let i = 0; i < cells.length; i += 7) {
    const row = body.insertRow();
    for (const date of cells.slice(i, i + 7)) {
      const td = row.insertCell();
      if (!date) continue;
      const post = posts.get(date);
      const day = document.createElement(post ? 'a' : 'span');
      const label = dateFormat.format(new Date(`${date}T12:00:00Z`));
      day.className = 'browse-day';
      day.textContent = String(Number(date.slice(-2)));
      day.setAttribute('aria-label', post ? `${label}: ${post.question}` : `${label}, no published post`);
      if (post && day instanceof HTMLAnchorElement) {
        day.href = post.notebookHref;
        day.classList.add('is-published');
        day.title = post.question;
      }
      if (date === today) day.setAttribute('aria-current', 'date');
      td.append(day);
    }
  }
  section.append(table);
  return section;
}

function render(push = false) {
  const [year, monthNumber] = selected.split('-').map(Number);
  const month = monthNumber - 1;
  const prefix = view === 'year' ? `${year}-` : selected.slice(0, 7);
  heading.textContent = view === 'year' ? String(year) : `${monthFormat.format(new Date(Date.UTC(year, month, 1)))} ${year}`;
  heading.tabIndex = -1;
  grid.classList.toggle('is-year', view === 'year');
  grid.replaceChildren(...(view === 'year' ? Array.from({ length: 12 }, (_, i) => monthTable(year, i)) : [monthTable(year, month)]));
  root.querySelector<HTMLElement>('[data-browser-empty]')!.hidden = [...posts.keys()].some((date) => date.startsWith(prefix));
  root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  });
  root.querySelectorAll<HTMLButtonElement>('[data-period]').forEach((button) => {
    const previous = button.dataset.period === '-1';
    button.setAttribute('aria-label', `${previous ? 'Previous' : 'Next'} ${view}`);
    button.disabled = previous ? year === 1900 && (view === 'year' || month === 0) : year === 9999 && (view === 'year' || month === 11);
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-desk-link]').forEach((desk) => {
    const deskUrl = new URL(desk.href);
    deskUrl.searchParams.set('d', selected);
    desk.href = deskUrl.href;
  });
  const url = new URL(location.href);
  url.searchParams.set('d', selected);
  url.searchParams.set('view', view);
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
}

root.querySelectorAll<HTMLButtonElement>('[data-period]').forEach((button) => {
  button.addEventListener('click', () => {
    const [year, month] = selected.split('-').map(Number);
    const offset = Number(button.dataset.period);
    const next = new Date(Date.UTC(year + (view === 'year' ? offset : 0), month - 1 + (view === 'month' ? offset : 0), 1));
    selected = next.toISOString().slice(0, 10);
    render(true);
  });
});
root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
  button.addEventListener('click', () => {
    view = button.dataset.view === 'year' ? 'year' : 'month';
    render(true);
  });
});
root.querySelector('[data-today]')!.addEventListener('click', () => {
  selected = today;
  render(true);
});
window.addEventListener('popstate', () => { readLocation(); render(); });
readLocation();
render();
root.querySelector<HTMLElement>('[data-post-list]')!.hidden = true;
root.querySelector<HTMLElement>('[data-browser-controls]')!.hidden = false;
root.querySelector<HTMLElement>('[data-browser-legend]')!.hidden = false;
