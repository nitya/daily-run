export interface CalendarPost {
  date: string;
  question: string;
  notebookHref: string;
  published?: boolean;
}

export function publishedPosts(entries: CalendarPost[]): Map<string, CalendarPost> {
  const posts = new Map<string, CalendarPost>();
  for (const entry of entries) {
    if (entry.published !== true) continue;
    if (posts.has(entry.date)) throw new Error(`Multiple published posts on ${entry.date}`);
    posts.set(entry.date, entry);
  }
  return posts;
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function validDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function monthCells(year: number, month: number): (string | null)[] {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const start = new Date(`${prefix}01T12:00:00Z`).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array(start).fill(null);
  for (let day = 1; day <= days; day++) cells.push(`${prefix}${String(day).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}
