import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesFilter } from '../src/scripts/guide/table-filter.js';

const errorRows = [
  { firstCell: '36', text: '36 Kullanılmayan değer sözcükleri' },
  { firstCell: '9', text: '9 G-Code kilidi' },
];

test('error-code filters match the exact first-column code', () => {
  assert.equal(errorRows.filter((row) => matchesFilter(row, 'error:36', 'error')).length, 1);
  assert.equal(errorRows.filter((row) => matchesFilter(row, 'hata 9', 'error')).length, 1);
  assert.equal(errorRows.filter((row) => matchesFilter(row, 'zzzz', 'error')).length, 0);
});

test('alarm-code filters retain ALARM:N matching', () => {
  assert.equal(matchesFilter({ firstCell: 'ALARM:2', text: 'ALARM:2 Soft limit' }, 'alarm 2', 'alarm'), true);
});
