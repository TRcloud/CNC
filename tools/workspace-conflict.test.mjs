import assert from 'node:assert/strict';
import test from 'node:test';

test('a pending edit keeps its own recovery copy when another tab saves', async () => {
  const entries = new Map();
  const tab = new EventTarget();
  globalThis.window = tab;
  globalThis.document = new EventTarget();
  globalThis.localStorage = {
    get length() { return entries.size; },
    key: (index) => [...entries.keys()][index],
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
  const { emptyState, store, STORAGE_KEY, listConflictCopies } = await import('../src/workspace/store.js');
  store.setProject({ name: 'Bu sekmedeki düzenleme' });
  const remote = emptyState();
  remote.project.name = 'Diğer sekmenin kaydı';
  localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
  tab.dispatchEvent(Object.assign(new Event('storage'), { key: STORAGE_KEY, newValue: localStorage.getItem(STORAGE_KEY) }));

  assert.equal(store.status, 'conflict');
  assert.equal(store.state.project.name, 'Bu sekmedeki düzenleme');
  assert.equal(JSON.parse(localStorage.getItem(STORAGE_KEY)).project.name, 'Diğer sekmenin kaydı');
  assert.equal(listConflictCopies()[0].data.project.name, 'Bu sekmedeki düzenleme');

  store.setProject({ name: 'Kurtarma kopyasındaki güncelleme' });
  assert.equal(listConflictCopies().length, 1);
  assert.equal(listConflictCopies()[0].data.project.name, 'Kurtarma kopyasındaki güncelleme');
  assert.throws(() => store.replaceAll(emptyState()), /başka bir sekmede/);
  assert.equal(JSON.parse(localStorage.getItem(STORAGE_KEY)).project.name, 'Diğer sekmenin kaydı');
});
