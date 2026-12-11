import QRCode from 'qrcode';

export interface Entry {
  id: string;
  date: string;
  question: string;
  teaser: string;
  technique: string;
  bannerQuip: string;
  notebook: string;
  published?: boolean;
}
export interface Calendar {
  slug: string;
  title: string;
  description: string;
  template: string;
  entries: Entry[];
}
export interface RenderedEntry extends Entry {
  warmUp: boolean;
  notebookHref: string;
  notebookUrl: string;
  qrSvg: string;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9-]+$/;

function fail(file: string, msg: string): never {
  throw new Error(`[calendar] ${file}: ${msg}`);
}

export function validateCalendar(file: string, data: unknown, templates: string[]): Calendar {
  const cal = data as Calendar;
  if (!cal || typeof cal !== 'object') fail(file, 'must be a JSON object');
  for (const key of ['slug', 'title', 'description', 'template'] as const) {
    if (typeof cal[key] !== 'string' || !cal[key]) fail(file, `missing "${key}"`);
  }
  if (!SLUG.test(cal.slug)) fail(file, `invalid slug "${cal.slug}"`);
  if (!templates.includes(cal.template)) fail(file, `unknown template "${cal.template}"`);
  if (!Array.isArray(cal.entries) || cal.entries.length === 0) fail(file, '"entries" must be a non-empty array');
  const ids = new Set<string>();
  const dates = new Set<string>();
  for (const [i, e] of cal.entries.entries()) {
    const where = `entries[${i}]`;
    for (const key of ['id', 'date', 'question', 'teaser', 'technique', 'bannerQuip', 'notebook'] as const) {
      if (typeof e[key] !== 'string' || !e[key].trim()) fail(file, `${where} missing "${key}"`);
    }
    if (!ISO.test(e.date) || Number.isNaN(Date.parse(`${e.date}T00:00:00Z`)) ||
        new Date(`${e.date}T00:00:00Z`).toISOString().slice(0, 10) !== e.date) {
      fail(file, `${where} invalid date "${e.date}"`);
    }
    if (!SLUG.test(e.notebook)) fail(file, `${where} invalid notebook slug "${e.notebook}"`);
    if (e.published !== undefined && typeof e.published !== 'boolean') {
      fail(file, `${where} "published" must be a boolean`);
    }
    if (ids.has(e.id)) fail(file, `duplicate id "${e.id}"`);
    if (dates.has(e.date)) fail(file, `duplicate date "${e.date}"`);
    ids.add(e.id);
    dates.add(e.date);
  }
  cal.entries.sort((a, b) => a.date.localeCompare(b.date));
  return cal;
}

const files = import.meta.glob('../data/calendars/*.json', { eager: true, import: 'default' });

export function loadCalendars(templates: string[]): Calendar[] {
  const cals = Object.entries(files).map(([file, data]) => validateCalendar(file, data, templates));
  const slugs = new Set<string>();
  for (const c of cals) {
    if (slugs.has(c.slug)) throw new Error(`[calendar] duplicate calendar slug "${c.slug}"`);
    slugs.add(c.slug);
  }
  return cals;
}

export async function renderEntries(cal: Calendar, site: string, base: string): Promise<RenderedEntry[]> {
  const root = base.endsWith('/') ? base : `${base}/`;
  const warmUp = cal.slug === 'warm-ups';
  return Promise.all(
    cal.entries.map(async (e) => {
      const notebookHref = `${root}${warmUp ? 'warm-ups' : 'notebooks'}/${e.notebook}.html`;
      const notebookUrl = new URL(notebookHref, site).href;
      const qrSvg = await QRCode.toString(notebookUrl, {
        type: 'svg',
        margin: 0,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000ff', light: '#0000' },
      });
      return { ...e, warmUp, notebookHref, notebookUrl, qrSvg };
    }),
  );
}
