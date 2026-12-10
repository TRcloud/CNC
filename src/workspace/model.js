// Alan sözlükleri ve türetilmiş metrikler (panel, rapor ve dışa aktarım ortak kullanır).
import parts from '../data/parts.json';
import { chapters } from '../data/chapters.js';
import { store, readLegacy } from './store.js';
import { sum, todayISO, daysBetween, parseISODate, groupBy } from './util.js';

export { parts, chapters };

export const INVENTORY_STATUS = [
  ['gerekli', 'Alınacak', 'warn'],
  ['siparis', 'Siparişte', 'info'],
  ['stokta', 'Elde', 'ok'],
  ['takili', 'Makinede', 'accent'],
];
export const PURCHASE_STATUS = [
  ['planlandi', 'Planlandı', 'neutral'],
  ['siparis', 'Sipariş verildi', 'info'],
  ['teslim', 'Teslim alındı', 'ok'],
  ['iade', 'İade / iptal', 'danger'],
];
export const TASK_STATUS = [
  ['yapilacak', 'Yapılacak'],
  ['devam', 'Devam ediyor'],
  ['engel', 'Engellendi'],
  ['bitti', 'Tamamlandı'],
];
export const PRIORITY = [
  ['dusuk', 'Düşük', 'neutral'],
  ['orta', 'Orta', 'info'],
  ['yuksek', 'Yüksek', 'danger'],
];
export const ISSUE_STATUS = [
  ['acik', 'Açık', 'danger'],
  ['inceleniyor', 'İnceleniyor', 'warn'],
  ['cozuldu', 'Çözüldü', 'ok'],
];
export const SEVERITY = [
  ['dusuk', 'Düşük', 'neutral'],
  ['orta', 'Orta', 'warn'],
  ['kritik', 'Kritik', 'danger'],
];
export const TEST_TYPES = [
  ['kalibrasyon', 'Eksen kalibrasyonu (steps/mm)'],
  ['vref', 'Vref ölçümü'],
  ['olcum', 'Boyut / hassasiyet ölçümü'],
  ['kazima', 'Kazıma / kesim denemesi'],
  ['elektrik', 'Elektriksel test'],
  ['guvenlik', 'Güvenlik testi (E-Stop, limit)'],
  ['diger', 'Diğer'],
];
export const TEST_RESULT = [
  ['gecti', 'Geçti', 'ok'],
  ['kaldi', 'Kaldı', 'danger'],
  ['kayit', 'Kayıt', 'neutral'],
];
export const CATEGORIES = [
  'Elektronik', 'Step motor & sürücü', 'Mekanik', 'Güç & kablolama', 'İş mili', 'Kesici takım',
  'Malzeme / sarf', 'Güvenlik', 'Kargo', 'Diğer',
];
export const ISSUE_CATEGORIES = ['Mekanik', 'Elektrik / EMI', 'Firmware / GRBL', 'Yazılım / CAM', 'Güvenlik', 'Diğer'];
export const AXES = [['', '—'], ['X', 'X'], ['Y', 'Y'], ['Z', 'Z'], ['A', 'A']];

export const SUGGESTED_PHASES = [
  'Tasarım ve planlama',
  'Parça temini',
  'Mekanik montaj',
  'Elektronik ve kablolama',
  'Sürücü (Vref) ve mikro adım ayarı',
  'GRBL kurulumu ve kalibrasyon',
  'Güvenlik ve ilk testler',
  'Kazıma / kesim denemeleri',
  'Rapor ve sunum',
];

export const labelOf = (list, value) => list.find((item) => item[0] === value)?.[1] ?? value ?? '—';
export const toneOf = (list, value) => list.find((item) => item[0] === value)?.[2] ?? 'neutral';

export const chapterOptions = [['', '—'], ...chapters.map((chapter) => [chapter.n, `§${chapter.n} · ${chapter.label.replace(/^\d+\.\s*/, '')}`])];

export function supplierName(id) {
  return store.find('suppliers', id)?.name ?? '';
}

export function purchaseTotal(purchase) {
  const qty = Number(purchase.qty) || 1;
  return (Number(purchase.unitPrice) || 0) * qty + (Number(purchase.shipping) || 0);
}

export function inventoryEstimate(item) {
  return (Number(item.unitPrice) || 0) * (Number(item.qty) || 1);
}

/* ---------------- Metrikler ---------------- */

export function budgetMetrics() {
  const { purchases, inventory, project } = store.state;
  const active = purchases.filter((purchase) => purchase.status !== 'iade');
  const spent = sum(active.filter((purchase) => purchase.status === 'teslim' || purchase.status === 'siparis'), purchaseTotal);
  const delivered = sum(active.filter((purchase) => purchase.status === 'teslim'), purchaseTotal);
  const ordered = sum(active.filter((purchase) => purchase.status === 'siparis'), purchaseTotal);
  const planned = sum(active.filter((purchase) => purchase.status === 'planlandi'), purchaseTotal);
  // Henüz satın alma kaydı olmayan, fiyatı girilmiş "Alınacak" envanter kalemleri
  const linked = new Set(active.map((purchase) => purchase.inventoryId).filter(Boolean));
  const inventoryPending = sum(inventory.filter((item) => item.status === 'gerekli' && !linked.has(item.id)), inventoryEstimate);
  const limit = Number(project.budgetLimit) || 0;
  const forecast = spent + planned + inventoryPending;
  return {
    spent, delivered, ordered, planned, inventoryPending, forecast, limit,
    remaining: limit ? limit - spent : null,
    usage: limit ? spent / limit : null,
    forecastUsage: limit ? forecast / limit : null,
  };
}

export function spendingByCategory() {
  const active = store.state.purchases.filter((purchase) => purchase.status === 'teslim' || purchase.status === 'siparis');
  return [...groupBy(active, (purchase) => purchase.category || 'Diğer')]
    .map(([label, items]) => ({ label, value: sum(items, purchaseTotal) }))
    .sort((a, b) => b.value - a.value);
}

export function cumulativeSpending() {
  const active = store.state.purchases
    .filter((purchase) => (purchase.status === 'teslim' || purchase.status === 'siparis') && parseISODate(purchase.orderDate || purchase.date))
    .sort((a, b) => String(a.orderDate || a.date).localeCompare(String(b.orderDate || b.date)));
  let running = 0;
  return active.map((purchase) => {
    running += purchaseTotal(purchase);
    return { x: parseISODate(purchase.orderDate || purchase.date), y: running };
  });
}

export function monthlySpending() {
  const active = store.state.purchases.filter((purchase) => (purchase.status === 'teslim' || purchase.status === 'siparis') && (purchase.orderDate || purchase.date));
  const byMonth = groupBy(active, (purchase) => String(purchase.orderDate || purchase.date).slice(0, 7));
  const months = [...byMonth.keys()].sort();
  if (!months.length) return [];
  const [startY, startM] = months[0].split('-').map(Number);
  const [endY, endM] = months.at(-1).split('-').map(Number);
  const result = [];
  const fmt = new Intl.DateTimeFormat('tr-TR', { month: 'short', year: '2-digit' });
  const longFmt = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
  for (let y = startY, m = startM; y < endY || (y === endY && m <= endM); m === 12 ? (y++, m = 1) : m++) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const date = new Date(y, m - 1, 1);
    result.push({ label: fmt.format(date), tipLabel: longFmt.format(date), value: sum(byMonth.get(key) ?? [], purchaseTotal) });
  }
  return result;
}

export function inventoryMetrics() {
  const { inventory } = store.state;
  const counts = Object.fromEntries(INVENTORY_STATUS.map(([key]) => [key, 0]));
  for (const item of inventory) counts[item.status] = (counts[item.status] ?? 0) + 1;
  const ready = (counts.stokta ?? 0) + (counts.takili ?? 0);
  return { total: inventory.length, counts, ready, readiness: inventory.length ? ready / inventory.length : null };
}

export function phaseProgress(phase) {
  const tasks = store.state.tasks.filter((task) => task.phaseId === phase.id);
  if (phase.done) return { done: tasks.length, total: tasks.length, fraction: 1 };
  if (!tasks.length) return { done: 0, total: 0, fraction: 0 };
  const done = tasks.filter((task) => task.status === 'bitti').length;
  return { done, total: tasks.length, fraction: done / tasks.length };
}

export function overallProgress() {
  const { phases, tasks } = store.state;
  if (phases.length) {
    return phases.reduce((acc, phase) => acc + phaseProgress(phase).fraction, 0) / phases.length;
  }
  if (tasks.length) return tasks.filter((task) => task.status === 'bitti').length / tasks.length;
  return null;
}

export function taskMetrics() {
  const { tasks } = store.state;
  const today = todayISO();
  const open = tasks.filter((task) => task.status !== 'bitti');
  const overdue = open.filter((task) => task.due && task.due < today);
  const dueSoon = open.filter((task) => task.due && task.due >= today && daysBetween(today, task.due) <= 7);
  return { total: tasks.length, open: open.length, done: tasks.length - open.length, overdue, dueSoon };
}

export function logMetrics() {
  const { log } = store.state;
  const byDay = new Map();
  for (const entry of log) {
    if (!entry.date) continue;
    byDay.set(entry.date, (byDay.get(entry.date) ?? 0) + (Number(entry.minutes) || 0));
  }
  const today = parseISODate(todayISO());
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const thisWeek = sum(log.filter((entry) => parseISODate(entry.date) >= weekStart), (entry) => entry.minutes);
  const totalMinutes = sum(log, (entry) => entry.minutes);
  // Ardışık gün serisi (bugün veya dünden geriye)
  let streak = 0;
  const cursor = new Date(today);
  if (!byDay.has(todayISO())) cursor.setDate(cursor.getDate() - 1);
  while (byDay.has(localISO(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { entries: log.length, totalMinutes, thisWeek, byDay, streak };
}

function localISO(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function testMetrics() {
  const { tests } = store.state;
  const judged = tests.filter((test) => test.result === 'gecti' || test.result === 'kaldi');
  const passed = judged.filter((test) => test.result === 'gecti').length;
  return { total: tests.length, judged: judged.length, passed, passRate: judged.length ? passed / judged.length : null };
}

export function issueMetrics() {
  const { issues } = store.state;
  const open = issues.filter((issue) => issue.status !== 'cozuldu');
  const resolved = issues.filter((issue) => issue.status === 'cozuldu' && issue.date && issue.resolvedDate);
  const avgDays = resolved.length ? sum(resolved, (issue) => Math.max(0, daysBetween(issue.date, issue.resolvedDate))) / resolved.length : null;
  return { total: issues.length, open: open.length, critical: open.filter((issue) => issue.severity === 'kritik').length, avgDays };
}

export function guideChecklistMetrics() {
  const legacy = readLegacy();
  const checklistDone = Object.values(legacy.checklist).filter((value) => value === true).length;
  return {
    checklistDone,
    checklistTotal: 8,
    ownedParts: Object.values(legacy.owned).filter((value) => value === true).length,
  };
}

/* ---------------- Hesaplamalar (yalnızca rehberdeki formüller) ---------------- */

/** §5.5: Yeni Değer = Mevcut Değer × (Hedef mesafe ÷ Ölçülen mesafe) */
export function calibratedSteps(current, target, measured) {
  if (![current, target, measured].every((value) => Number.isFinite(value) && value > 0)) return null;
  return current * (target / measured);
}

/** Test sonucu: tolerans verilmişse |ölçülen − hedef| ≤ tolerans → geçti. */
export function evaluateTest(test) {
  const expected = Number(test.expected);
  const measured = Number(test.measured);
  const tolerance = Number(test.tolerance);
  const hasValues = Number.isFinite(expected) && Number.isFinite(measured) && test.expected !== null && test.measured !== null;
  const deviation = hasValues ? measured - expected : null;
  const percent = hasValues && expected !== 0 ? (deviation / expected) * 100 : null;
  let auto = null;
  if (hasValues && Number.isFinite(tolerance) && test.tolerance !== null && tolerance >= 0) {
    auto = Math.abs(deviation) <= tolerance ? 'gecti' : 'kaldi';
  }
  return { deviation, percent, auto };
}
