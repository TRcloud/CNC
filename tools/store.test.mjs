import assert from 'node:assert/strict';
import test from 'node:test';

const entries = new Map();
globalThis.window = new EventTarget();
globalThis.document = new EventTarget();
globalThis.localStorage = {
  get length() { return entries.size; },
  key: (index) => [...entries.keys()][index],
  getItem: (key) => entries.get(key) ?? null,
  setItem: (key, value) => entries.set(key, value),
  removeItem: (key) => entries.delete(key),
};

const {
  emptyState, normalizeState, store, STORAGE_KEY, LOCAL_STORAGE_LIMIT, localStorageUsage, isStorageNearLimit,
} = await import('../src/workspace/store.js');

test('localStorage warning uses the fixed character threshold', () => {
  entries.clear();
  assert.equal(localStorageUsage(), 0);
  assert.equal(isStorageNearLimit(localStorageUsage()), false);

  const key = 'atolye-verisi';
  entries.set(key, 'x'.repeat(LOCAL_STORAGE_LIMIT * 0.9 - key.length));
  assert.equal(localStorageUsage(), LOCAL_STORAGE_LIMIT * 0.9);
  assert.equal(isStorageNearLimit(localStorageUsage()), true);
});

test('emptyState initializes independent empty collections', () => {
  const first = emptyState();
  const second = emptyState();
  assert.deepEqual(first.inventory, []);
  assert.deepEqual(first.tasks, []);
  assert.notEqual(first.inventory, second.inventory);
});

test('normalizeState replaces malformed collections and preserves valid items', () => {
  const normalized = normalizeState({
    inventory: { id: 'invalid' },
    tasks: [{ id: 'task-1', title: 'Test' }, { title: 'Missing ID' }, null],
    activity: [{ type: 'saved' }, null],
  });
  assert.deepEqual(normalized.inventory, []);
  assert.deepEqual(normalized.tasks, [{ id: 'task-1', title: 'Test' }]);
  assert.deepEqual(normalized.activity, [{ type: 'saved' }]);
});

test('replaceAll rejects an external storage change instead of overwriting it', () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ project: { name: 'Diğer sekme' } }));
  assert.throws(() => store.replaceAll(emptyState()), /başka bir sekmede/);
  assert.equal(JSON.parse(localStorage.getItem(STORAGE_KEY)).project.name, 'Diğer sekme');
});
