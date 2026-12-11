import { createDatePicker } from './datepicker';
const pad = (n: number) => String(n).padStart(2, '0');
export const localISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const root = document.documentElement;
const stage = document.querySelector<HTMLElement>('[data-stage]')!;
const cards = [...stage.querySelectorAll<HTMLElement>('[data-entry]')].sort((a, b) =>
  a.dataset.date!.localeCompare(b.dataset.date!),
);
const dates = cards.map((c) => c.dataset.date!);
const runStart = stage.dataset.runStart!;
const empty = stage.querySelector<HTMLElement>('[data-empty]')!;
const prevBtn = document.querySelector<HTMLButtonElement>('[data-prev]')!;
const nextBtn = document.querySelector<HTMLButtonElement>('[data-next]')!;
const todayBtn = document.querySelector<HTMLButtonElement>('[data-today]')!;
const live = document.querySelector<HTMLElement>('[data-live]')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const today = localISO();

let current = '';
const picker = createDatePicker({
  root: document.querySelector<HTMLElement>('[data-picker]')!,
  today,
  hasEntry: (iso) => dates.includes(iso),
  onSelect: (iso) => show(iso, { push: true, dir: iso > current ? 'next' : 'prev', announce: true }),
});

const fmtLong = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${iso}T12:00:00Z`));

function nearest(iso: string) {
  const t = Date.parse(iso);
  return dates.reduce((best, d) => (Math.abs(Date.parse(d) - t) < Math.abs(Date.parse(best) - t) ? d : best), dates[0]);
}

const calendarEl = document.querySelector<HTMLElement>('[data-calendar]')!;
const EASE_FLIP = 'cubic-bezier(.45,.05,.35,1)';

type NumFx = (el: HTMLElement, w: HTMLElement | null) => void;
const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
const NUM_FX: NumFx[] = [
  // odometer roll
  (el, w) => {
    el.animate(
      [
        { transform: 'translateY(.6em) scaleY(1.25)', opacity: 0, filter: 'blur(6px)' },
        { transform: 'translateY(-.08em) scaleY(.95)', opacity: 1, filter: 'blur(0)', offset: .6 },
        { transform: 'translateY(0) scaleY(1)' },
      ],
      { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)' },
    );
    w?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 250, easing: 'ease-out', fill: 'backwards' });
  },
  // rubber stamp
  (el, w) => {
    el.animate(
      [
        { transform: 'scale(2.4) rotate(-14deg)', opacity: 0 },
        { transform: 'scale(.88) rotate(3deg)', opacity: 1, offset: .45 },
        { transform: 'scale(1.06) rotate(-1deg)', offset: .7 },
        { transform: 'scale(1) rotate(0)' },
      ],
      { duration: 650, easing: 'cubic-bezier(.5,0,.3,1)' },
    );
    w?.animate([{ letterSpacing: '.6em', opacity: 0 }, { letterSpacing: '.16em', opacity: 1 }], { duration: 600, delay: 200, easing: 'ease-out', fill: 'backwards' });
  },
  // split-flap
  (el, w) => {
    el.animate(
      [
        { transform: 'perspective(400px) rotateX(-100deg)', opacity: 0, transformOrigin: '50% 60%' },
        { transform: 'perspective(400px) rotateX(18deg)', opacity: 1, transformOrigin: '50% 60%', offset: .55 },
        { transform: 'perspective(400px) rotateX(-6deg)', transformOrigin: '50% 60%', offset: .8 },
        { transform: 'perspective(400px) rotateX(0)', transformOrigin: '50% 60%' },
      ],
      { duration: 800, easing: 'ease-out' },
    );
    w?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 350, fill: 'backwards' });
  },
  // slot machine
  (el, w) => {
    const final = (el.dataset.n ??= el.textContent ?? '');
    let ticks = 0;
    const id = setInterval(() => {
      el.textContent = String(1 + Math.floor(Math.random() * 31));
      if (++ticks > 9) { clearInterval(id); el.textContent = final; }
    }, 45);
    el.animate(
      [
        { transform: 'translateY(-.15em)', filter: 'blur(3px)' },
        { transform: 'translateY(.1em)', filter: 'blur(2px)', offset: .55 },
        { transform: 'translateY(-.06em)', filter: 'blur(0)', offset: .8 },
        { transform: 'none' },
      ],
      { duration: 750, easing: 'ease-out' },
    );
    w?.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 450, easing: 'ease-out', fill: 'backwards' });
  },
  // jelly squash
  (el, w) => {
    el.animate(
      [
        { transform: 'scale(.2, 1.6)', opacity: 0, transformOrigin: '50% 100%' },
        { transform: 'scale(1.25, .75)', opacity: 1, transformOrigin: '50% 100%', offset: .35 },
        { transform: 'scale(.9, 1.12)', transformOrigin: '50% 100%', offset: .6 },
        { transform: 'scale(1.04, .97)', transformOrigin: '50% 100%', offset: .8 },
        { transform: 'scale(1)', transformOrigin: '50% 100%' },
      ],
      { duration: 850, easing: 'ease-out' },
    );
    w?.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, delay: 300, easing: SPRING, fill: 'backwards' });
  },
  // coin spin
  (el, w) => {
    el.animate(
      [
        { transform: 'perspective(500px) rotateY(-540deg) scale(.4)', opacity: 0 },
        { transform: 'perspective(500px) rotateY(20deg) scale(1.08)', opacity: 1, offset: .75 },
        { transform: 'perspective(500px) rotateY(0) scale(1)' },
      ],
      { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' },
    );
    w?.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 500, easing: 'ease-out', fill: 'backwards' });
  },
];
let fxIndex = Math.floor(Math.random() * NUM_FX.length);
function animateNumber(delay = 0) {
  if (reduced.matches) return;
  const page = stage.querySelector<HTMLElement>('.is-active');
  const num = page?.querySelector<HTMLElement>('.page__daynum');
  if (!num) return;
  const week = page!.querySelector<HTMLElement>('.page__weekday');
  const fx = NUM_FX[fxIndex++ % NUM_FX.length];
  num.style.opacity = '0';
  setTimeout(() => { num.style.opacity = ''; fx(num, week); }, delay);
}

function tearOff(outgoing: HTMLElement, from = 0) {
  const ghost = outgoing.cloneNode(true) as HTMLElement;
  ghost.classList.remove('is-active');
  ghost.classList.add('ghost');
  ghost.style.transform = '';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  ghost.querySelectorAll('a,button,[tabindex]').forEach((n) => n.setAttribute('tabindex', '-1'));
  const shade = document.createElement('i');
  shade.className = 'ghost__shade';
  ghost.append(shade);
  stage.append(ghost);
  const sway = (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 3);
  const frames: Keyframe[] = from > 0
    ? [{ transform: `rotateX(${from}deg)` }]
    : [
        { transform: 'rotateX(0) rotateZ(0)' },
        { transform: 'rotateX(-9deg) rotateZ(0) translateY(4px)', offset: .16 },
      ];
  frames.push(
    { transform: `rotateX(95deg) rotateZ(${sway * .5}deg) translateY(-8px)`, offset: .55 },
    { transform: `rotateX(150deg) rotateZ(${sway}deg) translateY(-30px)`, opacity: 1, offset: .8 },
    { transform: `rotateX(178deg) rotateZ(${sway * 1.4}deg) translateY(-60px)`, opacity: 0 },
  );
  ghost.animate(frames, { duration: from > 0 ? 650 : 950, easing: EASE_FLIP, fill: 'forwards' }).finished.then(() => ghost.remove());
  shade.animate([{ opacity: 0 }, { opacity: .55, offset: .55 }, { opacity: .8 }], { duration: 950, fill: 'forwards' });
}

function dropIn(incoming: HTMLElement) {
  incoming.animate(
    [
      { transform: 'rotateX(170deg)', opacity: 0, filter: 'brightness(.7)' },
      { transform: 'rotateX(90deg)', opacity: 1, offset: .3 },
      { transform: 'rotateX(-16deg)', filter: 'brightness(1)', offset: .62 },
      { transform: 'rotateX(7deg)', offset: .78 },
      { transform: 'rotateX(-2.5deg)', offset: .9 },
      { transform: 'rotateX(0)' },
    ],
    { duration: 1100, easing: 'cubic-bezier(.3,.1,.3,1)' },
  );
}

const yearGrid = document.querySelector<HTMLElement>('[data-year-grid]')!;
const yearPct = document.querySelector<HTMLElement>('[data-year-pct]')!;
const yearNum = document.querySelector<HTMLElement>('[data-year-num]')!;
const yearSub = document.querySelector<HTMLElement>('[data-year-sub]')!;
const weeks = [...yearGrid.querySelectorAll<HTMLElement>('[data-week]')];
let shownPct = 100;

function updateYear(iso: string) {
  const year = Number(iso.slice(0, 4));
  const start = Date.UTC(year, 0, 1);
  const daysIn = (Date.UTC(year + 1, 0, 1) - start) / 864e5;
  const dayIndex = Math.round((Date.parse(`${iso}T00:00:00Z`) - start) / 864e5);
  const daysLeft = daysIn - dayIndex;
  const pct = Math.max(1, Math.floor((daysLeft / daysIn) * 100));
  const week = Math.min(weeks.length - 1, Math.floor(dayIndex / 7));
  weeks.forEach((el, i) => {
    el.style.setProperty('--i', String(i));
    el.classList.toggle('is-spent', i < week);
    el.classList.toggle('is-now', i === week);
  });
  yearNum.textContent = String(year);
  yearSub.textContent = `Week ${week + 1} of ${weeks.length} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;
  yearGrid.setAttribute('aria-valuenow', String(pct));
  yearGrid.setAttribute('aria-valuetext', `${pct}% of ${year} left, week ${week + 1} of ${weeks.length}`);
  const from = shownPct;
  shownPct = pct;
  if (reduced.matches || from === pct) {
    yearPct.textContent = String(pct);
    return;
  }
  const t0 = performance.now();
  const tick = (t: number) => {
    const k = Math.min(1, (t - t0) / 600);
    yearPct.textContent = String(Math.round(from + (pct - from) * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function show(iso: string, opts: { push?: boolean; dir?: 'next' | 'prev'; announce?: boolean; from?: number } = {}) {
  if (!ISO.test(iso) || iso === current) return;
  const outgoing = stage.querySelector<HTMLElement>('.is-active');
  const animate = outgoing && opts.dir && !reduced.matches;
  if (animate && opts.dir === 'next') tearOff(outgoing!, opts.from);
  if (outgoing) outgoing.style.transform = '';
  outgoing?.classList.remove('is-active');
  current = iso;
  const browserLink = document.querySelector<HTMLAnchorElement>('[data-calendar-browser]')!;
  const browserUrl = new URL(browserLink.href);
  browserUrl.searchParams.set('d', iso);
  browserLink.href = browserUrl.href;
  picker.value = iso;
  updateYear(iso);
  const card = cards.find((c) => c.dataset.date === iso);
  let label: string;
  if (card) {
    card.classList.add('is-active');
    label = card.dataset.label!;
  } else {
    const prelaunch = iso < runStart;
    const near = prelaunch ? runStart : nearest(iso);
    const jump = empty.querySelector<HTMLButtonElement>('[data-jump]')!;
    const title = empty.querySelector<HTMLElement>('[data-empty-title]')!;
    const text = empty.querySelector<HTMLElement>('[data-empty-text]')!;
    const kicker = empty.querySelector<HTMLElement>('[data-empty-kicker]')!;
    jump.dataset.target = near;
    empty.classList.toggle('is-cover', prelaunch);
    kicker.hidden = !prelaunch;
    empty.querySelector<HTMLElement>('[data-warm-up-link]')!.hidden = !prelaunch;
    if (prelaunch) {
      const days = Math.round((Date.parse(runStart) - Date.parse(iso)) / 864e5);
      kicker.textContent = `Day one drops ${fmtLong(runStart)}`;
      title.textContent = days === 1 ? 'Starts tomorrow.' : `${days} days to go.`;
      text.textContent = 'Build model habits. Gain token skills.';
      jump.textContent = 'Peek at day one';
      label = `${title.textContent} ${kicker.textContent}`;
    } else {
      title.textContent = 'No run scheduled';
      text.innerHTML = `Nothing is cooking for <span>${fmtLong(iso)}</span> yet.`;
      jump.textContent = `Jump to ${fmtLong(near)}`;
      label = `No run scheduled for ${fmtLong(iso)}`;
    }
    empty.classList.add('is-active');
  }
  if (!card) empty.classList.add('is-active');
  else empty.classList.remove('is-active');
  if (animate && opts.dir === 'prev') dropIn(stage.querySelector<HTMLElement>('.is-active')!);
  if (card && opts.dir) animateNumber(!animate ? 0 : opts.dir === 'prev' ? 520 : (opts.from ?? 0) > 0 ? 150 : 380);

  prevBtn.disabled = !dates.some((d) => d < iso);
  nextBtn.disabled = !dates.some((d) => d > iso);
  todayBtn.disabled = iso === today;

  const url = new URL(location.href);
  url.searchParams.set('d', iso);
  if (opts.push) history.pushState({ d: iso }, '', url);
  else history.replaceState({ d: iso }, '', url);
  if (opts.announce) {
    live.textContent = label;
    (window as Window & { drTrack?: (name: string, params?: Record<string, unknown>) => void }).drTrack?.('view_day', { day: iso, has_run: Boolean(card) });
  }
}

function step(dir: 'next' | 'prev', from?: number) {
  const target = dir === 'next' ? dates.find((d) => d > current) : [...dates].reverse().find((d) => d < current);
  if (target) show(target, { push: true, dir, announce: true, from });
  return Boolean(target);
}

for (const c of cards) {
  if (c.dataset.date === today) c.querySelector<HTMLElement>('.page__today')!.hidden = false;
}

prevBtn.addEventListener('click', () => step('prev'));
nextBtn.addEventListener('click', () => step('next'));
todayBtn.addEventListener('click', () => show(today, { push: true, dir: today > current ? 'next' : 'prev', announce: true }));
empty.querySelector<HTMLButtonElement>('[data-jump]')!.addEventListener('click', (e) => {
  const t = (e.currentTarget as HTMLElement).dataset.target!;
  show(t, { push: true, dir: t > current ? 'next' : 'prev', announce: true });
});
addEventListener('popstate', (e) => {
  const d = (e.state && e.state.d) || new URL(location.href).searchParams.get('d') || today;
  show(d, { dir: d > current ? 'next' : 'prev', announce: true });
});
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof Element && e.target.closest('input,textarea,select,.picker'))) return;
  if (e.key === 'ArrowRight') step('next');
  else if (e.key === 'ArrowLeft') step('prev');
  else if (e.key.toLowerCase() === 't') todayBtn.click();
});

// Grab the page and lift it over the coil (mouse/pen), or swipe sideways (touch).
let drag: { x: number; y: number; el: HTMLElement; angle: number; id: number } | null = null;
stage.addEventListener('pointerdown', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.is-active');
  if (!el || (e.target as HTMLElement).closest('a,button,input,.qr')) return;
  drag = { x: e.clientX, y: e.clientY, el, angle: 0, id: e.pointerId };
});
stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || e.pointerType === 'touch' || reduced.matches) return;
  const dy = drag.y - e.clientY;
  if (dy < 6 && drag.angle === 0) return;
  if (drag.angle === 0) { stage.setPointerCapture(e.pointerId); drag.el.classList.add('is-lifting'); }
  drag.angle = Math.max(0.01, Math.min(120, (dy / drag.el.offsetHeight) * 190));
  drag.el.style.transform = `rotateX(${drag.angle}deg)`;
  drag.el.style.setProperty('--lift', String(drag.angle / 120));
  e.preventDefault();
});
const endDrag = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { el, angle, x } = drag;
  drag = null;
  el.classList.remove('is-lifting');
  el.style.removeProperty('--lift');
  if (angle > 0) {
    if (angle > 35 && step('next', angle)) return;
    el.style.transform = '';
    el.animate(
      [{ transform: `rotateX(${angle}deg)` }, { transform: 'rotateX(-6deg)', offset: .6 }, { transform: 'rotateX(2deg)', offset: .82 }, { transform: 'rotateX(0)' }],
      { duration: 650, easing: 'cubic-bezier(.3,.1,.3,1)' },
    );
    return;
  }
  const dx = e.clientX - x;
  if (e.pointerType !== 'mouse' && Math.abs(dx) > 60) step(dx < 0 ? 'next' : 'prev');
};
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

const initial = new URL(location.href).searchParams.get('d');
show(initial && ISO.test(initial) ? initial : today);
