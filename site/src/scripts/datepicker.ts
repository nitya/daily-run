const pad = (n: number) => String(n).padStart(2, '0');
const toISO = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fromISO = (iso: string) => new Date(`${iso}T00:00:00Z`);
const addDays = (iso: string, n: number) => {
  const d = fromISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
};
const addMonths = (iso: string, n: number) => {
  const d = fromISO(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const max = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, max));
  return toISO(d);
};

interface Options {
  root: HTMLElement;
  today: string;
  hasEntry: (iso: string) => boolean;
  onSelect: (iso: string) => void;
}

export function createDatePicker({ root, today, hasEntry, onSelect }: Options) {
  const btn = root.querySelector<HTMLButtonElement>('[data-picker-btn]')!;
  const label = root.querySelector<HTMLElement>('[data-picker-label]')!;
  const pop = root.querySelector<HTMLElement>('[data-picker-pop]')!;
  const title = root.querySelector<HTMLElement>('[data-picker-title]')!;
  const grid = root.querySelector<HTMLElement>('[data-picker-grid]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = (opts: Intl.DateTimeFormatOptions, iso: string) =>
    new Intl.DateTimeFormat(undefined, { ...opts, timeZone: 'UTC' }).format(fromISO(iso));
  const weekdays = Array.from({ length: 7 }, (_, i) => addDays('2027-01-03', i));

  let value = today;
  let focus = today;
  let slide = 0;

  function render() {
    const first = fromISO(focus);
    first.setUTCDate(1);
    const start = addDays(toISO(first), -first.getUTCDay());
    title.textContent = fmt({ month: 'long', year: 'numeric' }, focus);
    const month = focus.slice(0, 7);
    let html = '<div role="row" class="picker__row picker__row--head">';
    for (const w of weekdays) {
      html += `<span role="columnheader" class="picker__wd" aria-label="${fmt({ weekday: 'long' }, w)}">${fmt({ weekday: 'narrow' }, w)}</span>`;
    }
    html += '</div>';
    for (let r = 0; r < 6; r++) {
      html += '<div role="row" class="picker__row">';
      for (let c = 0; c < 7; c++) {
        const iso = addDays(start, r * 7 + c);
        const cls = ['picker__day'];
        if (iso.slice(0, 7) !== month) cls.push('is-outside');
        if (hasEntry(iso)) cls.push('has-entry');
        if (iso === today) cls.push('is-today');
        const sel = iso === value;
        html += `<span role="gridcell" aria-selected="${sel}"><button type="button" class="${cls.join(' ')}" data-iso="${iso}" tabindex="${iso === focus ? 0 : -1}" aria-label="${fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }, iso)}${hasEntry(iso) ? ', run available' : ''}"${sel ? ' aria-current="date"' : ''}>${Number(iso.slice(8))}</button></span>`;
      }
      html += '</div>';
    }
    grid.innerHTML = html;
    if (slide && !reduced.matches) {
      grid.animate(
        [{ transform: `translateX(${slide * 24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' },
      );
    }
    slide = 0;
  }

  function moveFocus(iso: string) {
    if (iso.slice(0, 7) !== focus.slice(0, 7)) slide = iso > focus ? 1 : -1;
    const changed = slide !== 0;
    focus = iso;
    if (changed) render();
    else {
      grid.querySelector('[tabindex="0"]')?.setAttribute('tabindex', '-1');
      grid.querySelector(`[data-iso="${iso}"]`)?.setAttribute('tabindex', '0');
    }
    grid.querySelector<HTMLButtonElement>(`[data-iso="${iso}"]`)?.focus();
  }

  const isOpen = () => root.classList.contains('is-open');

  function open() {
    if (isOpen()) return;
    focus = value;
    render();
    pop.hidden = false;
    pop.style.setProperty('--shift', '0px');
    const r = pop.getBoundingClientRect();
    const gutter = 12;
    const shift = Math.max(gutter - r.left, 0) - Math.max(r.right - (document.documentElement.clientWidth - gutter), 0);
    pop.style.setProperty('--shift', `${shift}px`);
    btn.setAttribute('aria-expanded', 'true');
    root.classList.add('is-open');
    if (!reduced.matches) {
      pop.animate(
        [
          { opacity: 0, transform: 'translateX(calc(-50% + var(--shift, 0px))) translateY(-10px) scale(.94)' },
          { opacity: 1, transform: 'translateX(calc(-50% + var(--shift, 0px))) translateY(0) scale(1)' },
        ],
        { duration: 280, easing: 'cubic-bezier(.34,1.4,.64,1)' },
      );
    }
    grid.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
  }

  function close(returnFocus = true) {
    if (!isOpen()) return;
    btn.setAttribute('aria-expanded', 'false');
    root.classList.remove('is-open');
    const done = () => {
      if (!isOpen()) pop.hidden = true;
    };
    if (reduced.matches) done();
    else
      pop
        .animate(
          [
            { opacity: 1, transform: 'translateX(calc(-50% + var(--shift, 0px))) scale(1)' },
            { opacity: 0, transform: 'translateX(calc(-50% + var(--shift, 0px))) translateY(-6px) scale(.97)' },
          ],
          { duration: 160, easing: 'ease-in' },
        )
        .finished.then(done, done);
    if (returnFocus) btn.focus();
  }

  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  root.querySelectorAll<HTMLButtonElement>('[data-picker-month]').forEach((b) =>
    b.addEventListener('click', () => {
      const n = Number(b.dataset.pickerMonth);
      slide = n;
      focus = addMonths(focus, n);
      render();
    }),
  );
  grid.addEventListener('click', (e) => {
    const day = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-iso]');
    if (!day) return;
    close();
    onSelect(day.dataset.iso!);
  });
  grid.addEventListener('keydown', (e) => {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      Home: () => addDays(focus, -fromISO(focus).getUTCDay()),
      End: () => addDays(focus, 6 - fromISO(focus).getUTCDay()),
      PageUp: () => addMonths(focus, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, e.shiftKey ? 12 : 1),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    e.stopPropagation();
    moveFocus(move());
  });
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      const items = [...pop.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])')];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
      e.preventDefault();
      items[next].focus();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (isOpen() && !root.contains(e.target as Node)) close(false);
  });

  return {
    get value() {
      return value;
    },
    set value(iso: string) {
      value = iso;
      label.textContent = fmt({ weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }, iso);
      if (isOpen()) {
        focus = iso;
        render();
      }
    },
    close,
  };
}
