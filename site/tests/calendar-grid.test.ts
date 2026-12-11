import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthCells, publishedPosts, validDate } from '../src/lib/calendar-grid.ts';

test('only explicitly published posts have direct detail links', () => {
  const entries = [
    { date: '2027-01-01', question: 'Tokens?', notebookHref: '/daily-run/notebooks/tokens.html', published: true },
    { date: '2027-01-02', question: 'Placeholder?', notebookHref: '/daily-run/notebooks/draft.html', published: false },
    { date: '2026-12-21', question: 'Warm-up?', notebookHref: '/daily-run/warm-ups/draft.html' },
  ];
  assert.deepEqual([...publishedPosts(entries).keys()], ['2027-01-01']);
  assert.equal(publishedPosts(entries).get('2027-01-01')?.notebookHref, '/daily-run/notebooks/tokens.html');
  assert.throws(() => publishedPosts([entries[0], entries[0]]), /Multiple published/);
});

test('month grids align dates to weekdays across leap years and year boundaries', () => {
  const january = monthCells(2027, 0);
  assert.equal(january.indexOf('2027-01-01'), 5);
  assert.equal(january.filter(Boolean).length, 31);
  assert.equal(monthCells(2026, 11).filter(Boolean).at(-1), '2026-12-31');
  assert.equal(monthCells(2028, 1).filter(Boolean).length, 29);
  assert.equal(monthCells(2027, 1).filter(Boolean).length, 28);
  assert.equal(monthCells(2028, 1).length % 7, 0);
});

test('invalid URL dates cannot roll over into another month', () => {
  assert.equal(validDate('2028-02-29'), true);
  for (const date of ['2027-02-29', '2027-13-01', '2027-01-32', 'not-a-date', null]) {
    assert.equal(validDate(date), false);
  }
});
