// Atölye uygulama kabuğu: hash yönlendirme, gezinme, kayıt durumu, komut paleti, kısayollar.
import { h, isTyping, matches, fmtDate, fmtDateTime, debounce } from './util.js';
import { icon } from './icons.js';
import { chapters } from '../data/chapters.js';
import { readGuideLibrary } from '../scripts/guide-library.js';
import { store, snapshotAll } from './store.js';
import { toast } from './ui.js';
import { hideTip } from './charts.js';
import { listSnapshots, saveSnapshot, onFilesChange, listFiles } from './files.js';
import panel from './views/panel.js';
import envanter, { openInventoryForm } from './views/envanter.js';
import butce, { openPurchaseForm } from './views/butce.js';
import gunluk, { openLogEditor } from './views/gunluk.js';
import gorevler, { openTaskForm } from './views/gorevler.js';
import testler, { openTestForm } from './views/testler.js';
import sorunlar, { openIssueForm } from './views/sorunlar.js';
import revizyonlar, { openRevisionForm } from './views/revizyonlar.js';
import arsiv from './views/arsiv.js';
import araclar from './views/araclar.js';
import rapor from './views/rapor.js';
import ayarlar from './views/ayarlar.js';

const VIEWS = [panel, envanter, butce, gunluk, gorevler, testler, sorunlar, revizyonlar, arsiv, araclar, rapor, ayarlar];
const NAV_GROUPS = [
  ['Proje', ['panel', 'gorevler', 'gunluk']],
  ['Kaynaklar', ['envanter', 'butce', 'arsiv']],
  ['Mühendislik', ['testler', 'sorunlar', 'revizyonlar', 'araclar']],
  ['Çıktı', ['rapor', 'ayarlar']],
];
const NEW_ACTIONS = {
  envanter: () => openInventoryForm(),
  butce: () => openPurchaseForm(),
  gunluk: () => openLogEditor(),
  gorevler: () => openTaskForm(),
  testler: () => openTestForm(),
  sorunlar: () => openIssueForm(),
  revizyonlar: () => openRevisionForm(),
};

const main = document.querySelector('[data-main]');
const nav = document.querySelector('[data-nav]');
const saveStatus = document.querySelector('[data-save-status]');
let current = null;

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const id = VIEWS.some((v) => v.id === path) ? path : 'panel';
  return { id, params: Object.fromEntries(new URLSearchParams(query)) };
}

export function navigate(id, params = {}) {
  const query = new URLSearchParams(params).toString();
  const target = `#/${id}${query ? `?${query}` : ''}`;
  if (location.hash === target) render();
  else location.hash = target;
}

function buildNav() {
  nav.replaceChildren(...NAV_GROUPS.map(([label, ids]) => h('div', { class: 'nav-group' },
    h('p', { class: 'nav-label' }, label),
    ids.map((id) => {
      const viewDef = VIEWS.find((v) => v.id === id);
      return h('a', { href: `#/${id}`, class: 'nav-link', 'data-view': id }, icon(viewDef.icon, 18), h('span', {}, viewDef.title), h('span', { class: 'nav-badge', 'data-badge': id }));
    }),
  )));
}

function updateNavBadges() {
  const openIssues = store.list('issues').filter((i) => i.status !== 'cozuldu').length;
  const openTasks = store.list('tasks').filter((t) => t.status !== 'bitti').length;
  const toBuy = store.list('inventory').filter((i) => i.status === 'gerekli').length;
  const values = { sorunlar: openIssues, gorevler: openTasks, envanter: toBuy };
  nav.querySelectorAll('[data-badge]').forEach((el) => {
    const value = values[el.dataset.badge];
    el.textContent = value ? String(value) : '';
    el.hidden = !value;
  });
}

function render({ keepScroll = false } = {}) {
  const { id, params } = parseRoute();
  const viewDef = VIEWS.find((v) => v.id === id);
  const changed = current !== id;
  current = id;
  hideTip();
  nav.querySelectorAll('.nav-link').forEach((link) => {
    const active = link.dataset.view === id;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const scroll = window.scrollY;
  const focusedSelector = !changed && document.activeElement?.matches?.('input[type=search]') ? document.activeElement.getAttribute('placeholder') : null;
  const caret = focusedSelector ? document.activeElement.selectionStart : null;
  const root = h('div', { class: ['view', `view--${id}`, changed && 'is-entering'] });
  try {
    viewDef.render(root, { params, navigate, refresh: () => render({ keepScroll: true }) });
  } catch (error) {
    console.error(error);
    root.replaceChildren(h('div', { class: 'alert alert--danger' }, icon('alert', 18), h('span', {}, `Bu sayfa görüntülenirken bir hata oluştu: ${error.message}. Verilerin güvende; sayfayı yenilemeyi dene.`)));
  }
  main.replaceChildren(root);
  document.title = `${viewDef.title} · Atölye · ${store.state.project.name}`;
  if (changed && !keepScroll) {
    window.scrollTo({ top: 0 });
    main.focus({ preventScroll: true });
    document.body.classList.remove('nav-open');
  } else {
    window.scrollTo({ top: scroll });
  }
  if (focusedSelector) {
    const input = main.querySelector(`input[type=search][placeholder="${CSS.escape(focusedSelector)}"]`);
    if (input) {
      input.focus();
      input.setSelectionRange(caret, caret);
    }
  }
  updateNavBadges();
}

/* ---------------- Kayıt durumu ---------------- */

function setSaveStatus(status) {
  const map = {
    pending: ['Kaydediliyor…', 'pending'],
    saved: [`Kaydedildi · ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`, 'saved'],
    error: ['Kaydedilemedi! Depolama dolu olabilir — yedek indir.', 'error'],
    conflict: ['Sekme çakışması · bu düzenleme kurtarma kopyasında', 'error'],
    idle: ['Tüm değişiklikler kayıtlı', 'saved'],
  };
  const [text, tone] = map[status] ?? map.idle;
  saveStatus.dataset.tone = tone;
  saveStatus.querySelector('span').textContent = text;
  if (status === 'error') toast('Veri kaydedilemedi. Tarayıcı depolaması dolu veya kapalı olabilir; hemen yedek indir.', { type: 'error', timeout: 9000 });
  if (status === 'conflict') toast('Diğer sekmenin kaydı korundu. Bu sekmedeki düzenleme için Ayarlar’da bir kurtarma kopyası oluşturuldu.', {
    type: 'error', action: { label: 'Kurtarma kopyaları', fn: () => navigate('ayarlar') }, timeout: 11000,
  });
}

/* ---------------- Komut paleti / genel arama ---------------- */

function searchIndex() {
  const s = store.state;
  const items = [];
  const push = (coll, route, list, title, sub, fields) => list.forEach((item) => items.push({ coll, route, id: item.id, title: title(item), sub: sub(item), item, fields }));
  push('Envanter', 'envanter', s.inventory, (i) => i.name, (i) => i.category ?? '', ['name', 'note', 'spec', 'category']);
  push('Satın alma', 'butce', s.purchases, (i) => i.title, (i) => fmtDate(i.orderDate, true), ['title', 'note', 'orderNo', 'category']);
  push('Günlük', 'gunluk', s.log, (i) => i.title, (i) => fmtDate(i.date, true), ['title', 'body', 'tags']);
  push('Görev', 'gorevler', s.tasks, (i) => i.title, (i) => (i.due ? fmtDate(i.due, true) : ''), ['title', 'note']);
  push('Test', 'testler', s.tests, (i) => i.title, (i) => fmtDate(i.date, true), ['title', 'note', 'conditions']);
  push('Sorun', 'sorunlar', s.issues, (i) => i.title, (i) => i.grblCode ?? '', ['title', 'symptom', 'cause', 'solution', 'grblCode']);
  push('Revizyon', 'revizyonlar', s.revisions, (i) => `${i.code} ${i.title}`, (i) => fmtDate(i.date, true), ['code', 'title', 'changes', 'reason']);
  return items;
}

function openPalette() {
  if (document.querySelector('.palette')) return;
  const input = h('input', { type: 'search', class: 'palette-input', placeholder: 'Rehber, Atölye kaydı veya komut ara…', 'aria-label': 'Ara', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list' });
  const list = h('ul', { class: 'palette-list', id: 'palette-list', role: 'listbox' });
  const dialog = h('dialog', { class: 'palette', 'aria-label': 'Komut paleti' },
    h('div', { class: 'palette-field' }, icon('search', 18), input, h('kbd', {}, 'Esc')), list);
  document.body.append(dialog);
  dialog.showModal();
  let active = 0;
  let results = [];
  let guideMatches = [];
  let archiveMatches = [];
  let searchGeneration = 0;
  let inputTimer;
  let pagefind;
  let archiveIndex;
  const library = readGuideLibrary();
  const guideEntry = (item, kind = 'Rehber') => ({
    kind, title: item.title, icon: 'book', run: () => { location.href = item.path; },
  });
  const pages = [
    ...chapters.map((chapter) => ({ title: chapter.label, path: `/bolumler/${chapter.n}-${chapter.slug}/` })),
    { title: 'Parça atlası ve dokümanlar', path: '/egitim/parca-atlasi/' },
    { title: 'Eksenler ve G kodu önizlemesi', path: '/egitim/takim-yolu/' },
    { title: 'G ve M kodları ile CNC sözlüğü', path: '/egitim/kod-sozlugu/' },
    { title: 'Motorlu CNC kurulumu', path: '/baslangic/sihirbaz/' },
    { title: 'Yenilikler', path: '/yenilikler/' },
  ];
  const commands = [
    ...VIEWS.map((v) => ({ kind: 'Sayfa', title: v.title, icon: v.icon, run: () => navigate(v.id) })),
    { kind: 'Komut', title: 'Yeni günlük kaydı', icon: 'notebook', run: () => openLogEditor() },
    { kind: 'Komut', title: 'Yeni harcama', icon: 'wallet', run: () => openPurchaseForm() },
    { kind: 'Komut', title: 'Yeni görev', icon: 'kanban', run: () => openTaskForm() },
    { kind: 'Komut', title: 'Yeni parça', icon: 'package', run: () => openInventoryForm() },
    { kind: 'Komut', title: 'Yeni test / ölçüm', icon: 'flask', run: () => openTestForm() },
    { kind: 'Komut', title: 'Yeni sorun kaydı', icon: 'bug', run: () => openIssueForm() },
    { kind: 'Komut', title: 'Yedek indir', icon: 'download', run: () => navigate('ayarlar') },
    { kind: 'Komut', title: 'Rehbere dön', icon: 'book', run: () => (location.href = '/') },
  ];
  const close = () => {
    dialog.close();
    dialog.remove();
  };
  const draw = () => {
    const q = input.value.trim();
    const cmd = commands.filter((c) => matches(c, q, ['title', 'kind']));
    const records = q.length >= 2 ? searchIndex().filter((r) => matches(r.item, q, r.fields)).slice(0, 30) : [];
    const references = q
      ? [...new Map([...pages.filter((item) => matches(item, q, ['title'])), ...guideMatches].map((item) => [item.path, item])).values()].slice(0, 10).map((item) => guideEntry(item))
      : [...library.favorites.slice(0, 6).map((item) => guideEntry(item, 'Favori')),
        ...library.recent.filter((item) => !library.favorites.some((favorite) => favorite.path === item.path)).slice(0, 5).map((item) => guideEntry(item, 'Son bakılan'))];
    const attachments = archiveMatches.map((file) => ({
      kind: 'Arşiv', title: file.name, icon: 'file', run: () => navigate('arsiv', { id: file.id }),
    }));
    results = [...cmd.slice(0, 8), ...references, ...attachments, ...records.map((r) => ({
      kind: r.coll, title: r.title, sub: r.sub, icon: 'right', run: () => navigate(r.route, { id: r.id }),
    }))];
    active = Math.min(active, Math.max(0, results.length - 1));
    list.replaceChildren(...(results.length ? results.map((r, index) => h('li', {
      role: 'option',
      id: `pal-${index}`,
      'aria-selected': String(index === active),
      class: index === active ? 'is-active' : '',
      onpointermove: () => {
        if (active !== index) {
          active = index;
          draw();
        }
      },
      onclick: () => {
        close();
        r.run();
      },
    }, icon(r.icon, 16), h('span', { class: 'pal-title' }, r.title), r.sub ? h('span', { class: 'pal-sub' }, r.sub) : null, h('span', { class: 'pal-kind' }, r.kind))) : [h('li', { class: 'pal-empty' }, 'Sonuç yok')]));
    input.setAttribute('aria-activedescendant', results.length ? `pal-${active}` : '');
    list.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', () => {
    const generation = ++searchGeneration;
    const query = input.value.trim();
    clearTimeout(inputTimer);
    active = 0;
    guideMatches = [];
    archiveMatches = [];
    draw();
    if (query.length < 2) return;
    inputTimer = setTimeout(async () => {
      archiveIndex ??= listFiles().then((files) => files.map(({ id, name, tags, note }) => ({ id, name, tags, note }))).catch(() => []);
      archiveIndex.then((files) => {
        if (generation !== searchGeneration || !dialog.open) return;
        archiveMatches = files.filter((file) => matches(file, query, ['name', 'tags', 'note'])).slice(0, 6);
        draw();
      });
      try {
        const url = '/pagefind/pagefind.js';
        pagefind ??= import(/* @vite-ignore */ url);
        const api = await pagefind;
        const result = await api.search(query);
        const found = await Promise.all(result.results.slice(0, 8).map((item) => item.data()));
        if (generation !== searchGeneration || !dialog.open) return;
        guideMatches = found.filter((item) => item.url.startsWith('/') && !item.url.startsWith('//') && !item.url.startsWith('/atolye'))
          .map((item) => ({ title: item.meta.title || item.url, path: item.url }));
        draw();
      } catch {
        // Geliştirme sunucusunda tam metin dizini yoksa bölüm başlıkları aranır.
      }
    }, 160);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      active = (active + 1) % Math.max(1, results.length);
      draw();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      active = (active - 1 + results.length) % Math.max(1, results.length);
      draw();
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      const r = results[active];
      close();
      r.run();
    }
  });
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('mousedown', (event) => {
    if (event.target === dialog) close();
  });
  draw();
  input.focus();
}

/* ---------------- Kısayollar ---------------- */

let gPending = false;
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && key === 'k') {
    event.preventDefault();
    openPalette();
    return;
  }
  if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
  if (key === '/') {
    event.preventDefault();
    openPalette();
  } else if (gPending) {
    gPending = false;
    const map = { p: 'panel', e: 'envanter', b: 'butce', l: 'gunluk', g: 'gunluk', t: 'gorevler', s: 'sorunlar', r: 'rapor', a: 'araclar' };
    if (map[key]) navigate(map[key]);
  } else if (key === 'g') {
    gPending = true;
    setTimeout(() => (gPending = false), 1200);
  } else if (key === 'n' && NEW_ACTIONS[current]) {
    event.preventDefault();
    NEW_ACTIONS[current]();
  }
});

/* ---------------- Tema ---------------- */

function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const button = document.querySelector('[data-ws-theme]');
  button.replaceChildren(icon(dark ? 'sun' : 'moon', 18));
  button.setAttribute('aria-label', dark ? 'Açık temaya geç' : 'Koyu temaya geç');
  button.title = button.getAttribute('aria-label');
}

document.querySelector('[data-ws-theme]').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('starlight-theme', next);
  } catch {
    /* tercih kaydedilemedi */
  }
  syncThemeButton();
  render({ keepScroll: true });
});

/* ---------------- Başlatma ---------------- */

async function dailySnapshot() {
  try {
    const snapshots = await listSnapshots();
    const today = new Date().toDateString();
    const hasData = ['inventory', 'purchases', 'log', 'tasks', 'tests', 'issues', 'revisions'].some((key) => store.state[key].length);
    if (hasData && !snapshots.some((snap) => new Date(snap.createdAt).toDateString() === today)) {
      await saveSnapshot(snapshotAll(), 'günlük otomatik');
    }
  } catch (error) {
    console.warn('Günlük anlık görüntü alınamadı.', error);
  }
}

function backupReminder() {
  const { prefs } = store.state;
  const records = ['inventory', 'purchases', 'log', 'tasks', 'tests', 'issues'].reduce((acc, key) => acc + store.state[key].length, 0);
  const week = 7 * 86400000;
  if (records >= 10 && (!prefs.lastBackupAt || Date.now() - prefs.lastBackupAt > week)
    && (!prefs.dismissedBackupHint || Date.now() - prefs.dismissedBackupHint > 2 * 86400000)) {
    toast(prefs.lastBackupAt ? `Son yedek ${fmtDateTime(prefs.lastBackupAt)} tarihinde alındı.` : 'Henüz yedek almadın. Veriler yalnızca bu tarayıcıda.', {
      action: { label: 'Yedek al', fn: () => navigate('ayarlar') },
      timeout: 9000,
    });
    store.setPrefs({ dismissedBackupHint: Date.now() });
  }
}

buildNav();
syncThemeButton();
store.addEventListener('status', (event) => setSaveStatus(event.detail.status));
const rerender = debounce(() => render({ keepScroll: true }), 30);
store.addEventListener('change', (event) => {
  if (event.detail.reason === 'external') toast('Başka bir sekmedeki değişiklikler yüklendi.', { timeout: 2500 });
  rerender();
});
onFilesChange(() => {
  if (current === 'arsiv') arsiv.invalidate?.();
});
window.addEventListener('hashchange', () => render());
document.querySelector('[data-open-palette]').addEventListener('click', openPalette);
document.querySelector('[data-nav-toggle]').addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  document.querySelector('[data-nav-toggle]').setAttribute('aria-expanded', String(open));
});
document.querySelector('[data-nav-scrim]').addEventListener('click', () => document.body.classList.remove('nav-open'));
if (store.loadError) toast(store.loadError, { type: 'error', timeout: 12000 });
setSaveStatus(store.status);
render();
document.documentElement.dataset.wsReady = 'true';
if (new URLSearchParams(location.search).has('ara')) {
  const url = new URL(location.href);
  url.searchParams.delete('ara');
  history.replaceState(null, '', url);
  openPalette();
}
dailySnapshot();
setTimeout(backupReminder, 1500);
