import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate, pageNumbers } from '../src/utils/pagination.js';
const rows = Array.from({ length: 23 }, (_, index) => ({ id: index + 1 }));
test('pages preserve record ordering and never repeat or omit records', () => {
  const all = [1, 2, 3].flatMap(page => paginate(rows, page, 10).items);
  assert.deepEqual(all, rows);
  assert.deepEqual(paginate(rows, 3, 10).items.map(row => row.id), [21, 22, 23]);
});
test('deleting the last page falls back to the last valid page', () => {
  const result = paginate(rows.slice(0, 20), 3, 10);
  assert.equal(result.page, 2);
  assert.equal(result.start, 11);
  assert.equal(result.end, 20);
});
test('empty and invalid pagination requests are safe', () => {
  assert.deepEqual(paginate([], 50, 10), { items: [], page: 1, pageSize: 10, pageCount: 1, total: 0, start: 0, end: 0 });
  assert.equal(paginate(rows, -5, 0).page, 1);
  assert.equal(paginate(rows, 999, 10).page, 3);
});
test('filtering the whole collection can find records outside the first page', () => {
  const matches = rows.filter(row => row.id > 20);
  assert.deepEqual(paginate(matches, 1, 10).items.map(row => row.id), [21, 22, 23]);
});
test('large page sets use a bounded navigation window with end points', () => {
  assert.deepEqual(pageNumbers(50, 100), [1, 'gap-49', 49, 50, 51, 'gap-100', 100]);
  assert.deepEqual(pageNumbers(1, 1), [1]);
});
