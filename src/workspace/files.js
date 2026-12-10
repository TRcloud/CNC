// Fotoğraf ve dosya arşivi: IndexedDB (tarayıcıda yerel; hiçbir yere yüklenmez).
// "snapshots" deposu otomatik günlük yedekleri tutar.
import { uid } from './util.js';

const DB_NAME = 'cnc-atolye-files';
const DB_VERSION = 1;
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Bu tarayıcı IndexedDB desteklemiyor; dosya arşivi kullanılamaz.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('files')) {
        const files = db.createObjectStore('files', { keyPath: 'id' });
        files.createIndex('createdAt', 'createdAt');
      }
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Veritabanı başka bir sekmede kilitli. Diğer Atölye sekmelerini kapatıp tekrar dene.'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function tx(storeName, mode, run) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const objectStore = transaction.objectStore(storeName);
    let result;
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error('İşlem iptal edildi.'));
    try {
      run(objectStore, (value) => { result = value; });
    } catch (error) {
      reject(error);
      transaction.abort();
    }
  }));
}

const fileEvents = new EventTarget();
export const onFilesChange = (fn) => fileEvents.addEventListener('change', fn);
const notify = () => fileEvents.dispatchEvent(new Event('change'));

export async function addFile(file, meta = {}) {
  const record = {
    id: uid('f'),
    name: file.name || 'dosya',
    type: file.type || 'application/octet-stream',
    size: file.size,
    blob: file,
    tags: meta.tags ?? [],
    note: meta.note ?? '',
    link: meta.link ?? null, // { coll, id }
    createdAt: Date.now(),
  };
  await tx('files', 'readwrite', (os) => os.put(record));
  notify();
  return record;
}

export async function replaceFiles(records) {
  await tx('files', 'readwrite', (os) => {
    os.clear();
    for (const record of records) os.put(record);
  });
  for (const id of urlCache.keys()) forgetURL(id);
  notify();
}

export function getFile(id) {
  return tx('files', 'readonly', (os, done) => {
    const request = os.get(id);
    request.onsuccess = () => done(request.result ?? null);
  });
}

export function listFiles() {
  return tx('files', 'readonly', (os, done) => {
    const request = os.getAll();
    request.onsuccess = () => done((request.result ?? []).sort((a, b) => b.createdAt - a.createdAt));
  });
}

export async function updateFile(id, patch) {
  const record = await getFile(id);
  if (!record) return null;
  const next = { ...record, ...patch, id };
  await tx('files', 'readwrite', (os) => os.put(next));
  notify();
  return next;
}

export async function deleteFile(id) {
  await tx('files', 'readwrite', (os) => os.delete(id));
  notify();
}

export async function clearFiles() {
  await replaceFiles([]);
}

const urlCache = new Map();
/** Blob URL'lerini önbelleğe alır; aynı dosya için tekrar tekrar URL üretmez. */
export async function fileURL(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const record = await getFile(id);
  if (!record) return null;
  const url = URL.createObjectURL(record.blob);
  urlCache.set(id, url);
  return url;
}

export function forgetURL(id) {
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
}

export async function storageInfo() {
  const info = { usage: null, quota: null, persisted: null };
  try {
    if (navigator.storage?.estimate) Object.assign(info, await navigator.storage.estimate());
    if (navigator.storage?.persisted) info.persisted = await navigator.storage.persisted();
  } catch (error) {
    console.error('Depolama bilgisi alınamadı.', error);
  }
  return info;
}

export async function requestPersistence() {
  try {
    return navigator.storage?.persist ? await navigator.storage.persist() : false;
  } catch {
    return false;
  }
}

/* ---------- Otomatik yerel anlık görüntüler ---------- */

const SNAPSHOT_LIMIT = 7;

export function listSnapshots() {
  return tx('snapshots', 'readonly', (os, done) => {
    const request = os.getAll();
    request.onsuccess = () => done((request.result ?? []).sort((a, b) => b.createdAt - a.createdAt));
  });
}

export async function saveSnapshot(data, reason = 'otomatik') {
  const record = { id: uid('s'), createdAt: Date.now(), reason, data };
  await tx('snapshots', 'readwrite', (os) => os.put(record));
  const all = await listSnapshots();
  const extra = all.slice(SNAPSHOT_LIMIT);
  if (extra.length) {
    await tx('snapshots', 'readwrite', (os) => extra.forEach((item) => os.delete(item.id)));
  }
  return record;
}

export async function deleteSnapshot(id) {
  await tx('snapshots', 'readwrite', (os) => os.delete(id));
}

/* ---------- Yedek için base64 dönüşümü ---------- */

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(base64, type) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}
