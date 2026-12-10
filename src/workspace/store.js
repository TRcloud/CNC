// Atölye veri deposu: localStorage'da şema sürümlü JSON, otomatik kayıt, sekmeler arası eşitleme,
// otomatik değişiklik geçmişi. Rehberin eski anahtarları (parça işaretleri vb.) okunur ve korunur.
import { uid, todayISO } from './util.js';
import { GUIDE_LIBRARY_KEY } from '../scripts/guide-library.js';

export const STORAGE_KEY = 'cnc-atolye-v1';
export const LOCAL_STORAGE_LIMIT = 5 * 1024 * 1024;
const CONFLICT_PREFIX = `${STORAGE_KEY}-sekme-`;
export const SCHEMA_VERSION = 1;
export const LEGACY_KEYS = {
  partsOwned: 'cnc-parts-owned-v1',
  checklist: 'cnc-guide-checklist',
  // Eski sürümden kalma; geriye dönük uyumluluk için okunur.
  transition: 'cnc-motor-laser-transition-v1',
  wizard: 'cnc-setup-wizard-v1',
  setupChoice: 'cnc-guide-setup-choice',
  theme: 'starlight-theme',
  guideLibrary: GUIDE_LIBRARY_KEY,
};

export const COLLECTIONS = [
  'inventory', 'purchases', 'suppliers', 'log', 'tasks', 'phases', 'tests', 'issues', 'revisions', 'grbl',
];

export const COLLECTION_LABELS = {
  inventory: 'Envanter', purchases: 'Satın alma', suppliers: 'Tedarikçi', log: 'Günlük', tasks: 'Görev',
  phases: 'Aşama', tests: 'Test', issues: 'Sorun', revisions: 'Revizyon', grbl: 'GRBL ayarı', project: 'Proje',
  files: 'Dosya', backup: 'Yedek',
};

const ACTIVITY_LIMIT = 400;

export function localStorageUsage(storage = globalThis.localStorage) {
  if (!storage) throw new Error('localStorage kullanılamıyor.');
  let characters = 0;
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key === null) continue;
    characters += key.length + (storage.getItem(key) ?? '').length;
  }
  return characters;
}

export function isStorageNearLimit(usage) {
  return Number.isFinite(usage) && usage >= LOCAL_STORAGE_LIMIT * 0.8;
}

export function emptyState() {
  return {
    schema: SCHEMA_VERSION,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    project: {
      name: 'CNC Makinesi Projesi',
      owner: '',
      university: '',
      department: '',
      course: '',
      advisor: '',
      team: '',
      startDate: todayISO(),
      targetDate: '',
      description: '',
      setup: '',
      budgetLimit: null,
      currency: 'TRY',
    },
    inventory: [],
    purchases: [],
    suppliers: [],
    log: [],
    tasks: [],
    phases: [],
    tests: [],
    issues: [],
    revisions: [],
    grbl: [],
    activity: [],
    prefs: { lastBackupAt: null, dismissedBackupHint: null },
  };
}

/** Bilinmeyen/eksik alanları güvenle tamamlar; bozuk koleksiyonları boş diziye çevirir. */
export function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const state = { ...base, ...raw };
  state.project = { ...base.project, ...(raw.project && typeof raw.project === 'object' ? raw.project : {}) };
  state.prefs = { ...base.prefs, ...(raw.prefs && typeof raw.prefs === 'object' ? raw.prefs : {}) };
  for (const key of [...COLLECTIONS, 'activity']) {
    state[key] = Array.isArray(raw[key])
      ? raw[key].filter((item) => item && typeof item === 'object' && (key === 'activity' || typeof item.id === 'string'))
      : [];
  }
  state.schema = SCHEMA_VERSION;
  return state;
}

function readJSON(key) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error(`"${key}" kaydı okunamadı.`, error);
    return undefined;
  }
}

export function readLegacy() {
  const owned = readJSON(LEGACY_KEYS.partsOwned);
  const checklist = readJSON(LEGACY_KEYS.checklist);
  const transition = readJSON(LEGACY_KEYS.transition);
  let setupChoice = null;
  try {
    setupChoice = localStorage.getItem(LEGACY_KEYS.setupChoice);
  } catch {
    setupChoice = null;
  }
  const isMap = (value) => value && typeof value === 'object' && !Array.isArray(value);
  return {
    owned: isMap(owned) ? owned : {},
    checklist: isMap(checklist) ? checklist : {},
    transition: isMap(transition) ? transition : {},
    setupChoice,
  };
}

function writeLegacyOwned(map) {
  try {
    localStorage.setItem(LEGACY_KEYS.partsOwned, JSON.stringify(map));
  } catch (error) {
    console.error('Parça işaretleri rehbere yazılamadı.', error);
  }
}

class Store extends EventTarget {
  constructor() {
    super();
    this.saveTimer = null;
    this.status = 'idle';
    this.lastSavedAt = null;
    this.loadError = null;
    this.conflictKey = null;
    try { this.baseValue = localStorage.getItem(STORAGE_KEY); } catch { this.baseValue = null; }
    this.state = this.load();
    this.syncLegacyOwned();
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const latest = localStorage.getItem(STORAGE_KEY);
          if (latest === this.baseValue) return;
          if (['pending', 'error', 'conflict'].includes(this.status)) {
            this.flush();
            return;
          }
          this.state = normalizeState(JSON.parse(latest));
          this.baseValue = latest;
          this.emit('external');
        } catch (error) {
          console.error('Başka sekmedeki değişiklik okunamadı.', error);
        }
      } else if (event.key === LEGACY_KEYS.partsOwned) {
        this.syncLegacyOwned();
        this.emit('external');
      }
    });
    window.addEventListener('beforeunload', (event) => {
      if (!this.flush() && this.status === 'error') {
        event.preventDefault();
        event.returnValue = true;
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flush();
    });
  }

  load() {
    const raw = readJSON(STORAGE_KEY);
    if (raw === undefined) {
      // Bozuk veri: üzerine yazmadan önce kurtarma kopyası bırak.
      try {
        const broken = localStorage.getItem(STORAGE_KEY);
        localStorage.setItem(`${STORAGE_KEY}-bozuk-${Date.now()}`, broken ?? '');
      } catch (error) {
        console.error('Bozuk kayıt yedeklenemedi.', error);
      }
      this.loadError = 'Kayıtlı Atölye verisi okunamadı. Ham veri "-bozuk" anahtarıyla saklandı; yedekten geri yükleyebilirsin.';
      return emptyState();
    }
    return normalizeState(raw);
  }

  emit(reason, detail = {}) {
    this.dispatchEvent(new CustomEvent('change', { detail: { reason, ...detail } }));
  }

  setStatus(status) {
    this.status = status;
    this.dispatchEvent(new CustomEvent('status', { detail: { status, at: this.lastSavedAt } }));
  }

  scheduleSave() {
    this.state.updatedAt = Date.now();
    if (this.status === 'conflict') {
      this.flush();
      return;
    }
    this.setStatus('pending');
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 300);
  }

  flush() {
    if (!['pending', 'error', 'conflict'].includes(this.status)) return true;
    clearTimeout(this.saveTimer);
    try {
      const serialized = JSON.stringify(this.state);
      if (localStorage.getItem(STORAGE_KEY) !== this.baseValue) {
        this.conflictKey ??= `${CONFLICT_PREFIX}${uid()}`;
        localStorage.setItem(this.conflictKey, JSON.stringify({ createdAt: new Date().toISOString(), data: this.state }));
        if (this.status !== 'conflict') this.setStatus('conflict');
        return false;
      }
      localStorage.setItem(STORAGE_KEY, serialized);
      this.baseValue = serialized;
      this.lastSavedAt = Date.now();
      this.setStatus('saved');
      return true;
    } catch (error) {
      console.error('Atölye verisi kaydedilemedi.', error);
      this.setStatus('error');
      return false;
    }
  }

  log(coll, action, label, id) {
    this.state.activity.unshift({ ts: Date.now(), coll, action, label: String(label ?? '').slice(0, 140), id });
    if (this.state.activity.length > ACTIVITY_LIMIT) this.state.activity.length = ACTIVITY_LIMIT;
  }

  list(coll) {
    return this.state[coll];
  }

  find(coll, id) {
    return this.state[coll].find((item) => item.id === id) ?? null;
  }

  add(coll, data, label) {
    const now = Date.now();
    const item = { ...data, id: data.id ?? uid(coll.slice(0, 2)), createdAt: now, updatedAt: now };
    this.state[coll].unshift(item);
    this.log(coll, 'ekledi', label ?? item.title ?? item.name, item.id);
    this.afterChange(coll, item);
    return item;
  }

  update(coll, id, patch, label, { silent = false } = {}) {
    const index = this.state[coll].findIndex((item) => item.id === id);
    if (index < 0) return null;
    const previous = this.state[coll][index];
    const item = { ...previous, ...patch, id, updatedAt: Date.now() };
    this.state[coll][index] = item;
    if (!silent) this.log(coll, 'güncelledi', label ?? item.title ?? item.name, id);
    this.afterChange(coll, item, previous);
    return item;
  }

  remove(coll, id, label) {
    const index = this.state[coll].findIndex((item) => item.id === id);
    if (index < 0) return null;
    const [item] = this.state[coll].splice(index, 1);
    this.log(coll, 'sildi', label ?? item.title ?? item.name, id);
    this.scheduleSave();
    this.emit('remove', { coll, id });
    return { item, index };
  }

  restore(coll, removed) {
    if (!removed) return;
    this.state[coll].splice(Math.min(removed.index, this.state[coll].length), 0, removed.item);
    this.log(coll, 'geri aldı', removed.item.title ?? removed.item.name, removed.item.id);
    this.scheduleSave();
    this.emit('restore', { coll });
  }

  reorder(coll, ids) {
    const byId = new Map(this.state[coll].map((item) => [item.id, item]));
    const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
    const rest = this.state[coll].filter((item) => !ids.includes(item.id));
    this.state[coll] = [...ordered, ...rest];
    this.scheduleSave();
    this.emit('reorder', { coll });
  }

  setProject(patch) {
    this.state.project = { ...this.state.project, ...patch };
    this.log('project', 'güncelledi', 'Proje bilgileri');
    this.scheduleSave();
    this.emit('project');
  }

  setPrefs(patch) {
    this.state.prefs = { ...this.state.prefs, ...patch };
    this.scheduleSave();
  }

  replaceAll(next, label = 'Yedekten geri yüklendi') {
    if (!this.flush() || localStorage.getItem(STORAGE_KEY) !== this.baseValue) {
      throw new Error('Atölye başka bir sekmede değişti. Geri yüklemeden önce bu sekmeyi yenile.');
    }
    const previous = this.state;
    this.state = normalizeState(next);
    this.log('backup', 'geri yükledi', label);
    this.scheduleSave();
    if (!this.flush()) {
      this.state = previous;
      throw new Error('Yeni Atölye verisi tarayıcıya kaydedilemedi.');
    }
    this.syncLegacyOwned();
    this.emit('replace');
  }

  /** Envanter ↔ rehber "Bende var" işaretleri iki yönlü eşitlenir. */
  afterChange(coll, item, previous) {
    if (coll === 'inventory' && item.partId) {
      const owned = readLegacy().owned;
      const isOwned = item.status === 'stokta' || item.status === 'takili';
      if (owned[item.partId] !== isOwned) {
        owned[item.partId] = isOwned;
        writeLegacyOwned(owned);
      }
    }
    if (coll === 'purchases' && item.inventoryId) {
      const linked = this.find('inventory', item.inventoryId);
      const statusChanged = !previous || previous.status !== item.status;
      if (linked && statusChanged) {
        const patch = {};
        if (item.status === 'siparis' && linked.status === 'gerekli') patch.status = 'siparis';
        if (item.status === 'teslim' && (linked.status === 'gerekli' || linked.status === 'siparis')) patch.status = 'stokta';
        if (item.status === 'teslim' && !linked.unitPrice && item.unitPrice) patch.unitPrice = item.unitPrice;
        if (item.status === 'teslim' && !linked.supplierId && item.supplierId) patch.supplierId = item.supplierId;
        if (Object.keys(patch).length) this.update('inventory', linked.id, patch, linked.name, { silent: true });
      }
    }
    this.scheduleSave();
    this.emit('update', { coll, id: item.id });
  }

  syncLegacyOwned() {
    const { owned } = readLegacy();
    let changed = false;
    for (const item of this.state.inventory) {
      if (!item.partId || !(item.partId in owned)) continue;
      const isOwned = item.status === 'stokta' || item.status === 'takili';
      if (owned[item.partId] === true && !isOwned) {
        item.status = 'stokta';
        changed = true;
      } else if (owned[item.partId] === false && isOwned) {
        item.status = 'gerekli';
        changed = true;
      }
    }
    if (changed) this.scheduleSave();
  }
}

export const store = new Store();

export function listConflictCopies() {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter((key) => key?.startsWith(CONFLICT_PREFIX))
      .map((key) => readJSON(key))
      .filter((copy) => copy?.data && typeof copy.createdAt === 'string')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

/** Yedek ve rapor için: Atölye verisi + rehberin tarayıcı kayıtları. */
export function snapshotAll() {
  store.flush();
  const legacy = {};
  for (const key of Object.values(LEGACY_KEYS)) {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) legacy[key] = value;
    } catch {
      /* okunamayan anahtar atlanır */
    }
  }
  return { atolye: store.state, legacy };
}

export function restoreLegacy(legacy, { removeMissing = false } = {}) {
  if (!legacy || typeof legacy !== 'object') return;
  const allowed = new Set(Object.values(LEGACY_KEYS));
  for (const key of allowed) {
    const value = legacy[key];
    try {
      if (typeof value === 'string') localStorage.setItem(key, value);
      else if (removeMissing) localStorage.removeItem(key);
    } catch (error) {
      console.error(`${key} geri yüklenemedi.`, error);
    }
  }
}
