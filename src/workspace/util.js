/**
 * Küçük DOM kurucu. attrs: class, dataset, style (nesne), on<Olay>, aria-*, boolean özellikler.
 * Çocuklar: string (metin düğümü olur, HTML yorumlanmaz), Node, dizi, null/false (atlanır).
 */
export function h(tag, attrs = {}, ...children) {
  const el = tag === 'frag' ? document.createDocumentFragment() : document.createElement(tag);
  if (tag !== 'frag') {
    for (const [key, value] of Object.entries(attrs ?? {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'class') el.className = Array.isArray(value) ? value.filter(Boolean).join(' ') : value;
      else if (key === 'dataset') Object.assign(el.dataset, value);
      else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
      else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
      else if (key === 'value' || key === 'checked' || key === 'selected' || key === 'disabled' || key === 'hidden' || key === 'open') el[key] = value;
      else if (value === true) el.setAttribute(key, '');
      else el.setAttribute(key, String(value));
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === true) continue;
    if (Array.isArray(child)) append(el, child);
    else if (child instanceof Node) el.append(child);
    else el.append(document.createTextNode(String(child)));
  }
}

export const svgNS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else el.setAttribute(key, String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

export function uid(prefix = '') {
  const random = crypto.getRandomValues(new Uint32Array(2));
  return `${prefix}${Date.now().toString(36)}${random[0].toString(36)}${random[1].toString(36).slice(0, 4)}`;
}

export function normalize(value) {
  return String(value ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');
}

export function matches(item, query, fields) {
  if (!query) return true;
  const haystack = normalize(fields.map((field) => {
    const value = typeof field === 'function' ? field(item) : item[field];
    return Array.isArray(value) ? value.join(' ') : value;
  }).join(' '));
  return normalize(query).split(/\s+/).filter(Boolean).every((term) => haystack.includes(term));
}

/** Virgül veya nokta ondalık ayırıcıyı kabul eder. Boş → null, geçersiz → NaN. */
export function parseNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  const text = String(value).trim();
  if (!text) return null;
  const cleaned = /,\d{1,}$/.test(text) && text.includes('.')
    ? text.replace(/\./g, '').replace(',', '.') // 1.250,50
    : text.replace(',', '.');
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : Number.NaN;
}

const numberFormatters = new Map();
export function fmtNumber(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const key = String(digits);
  if (!numberFormatters.has(key)) {
    numberFormatters.set(key, new Intl.NumberFormat('tr-TR', { maximumFractionDigits: digits }));
  }
  return numberFormatters.get(key).format(value);
}

const moneyFormatters = new Map();
export function fmtMoney(value, currency = 'TRY', compact = false) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const key = `${currency}-${compact}`;
  if (!moneyFormatters.has(key)) {
    moneyFormatters.set(key, new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency,
      maximumFractionDigits: compact ? 0 : 2,
      notation: compact && Math.abs(value) >= 100000 ? 'compact' : 'standard',
    }));
  }
  return moneyFormatters.get(key).format(value);
}

export function todayISO() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function parseISODate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function toISODate(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
const shortDateFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short' });
const dateTimeFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export function fmtDate(value, short = false) {
  const date = parseISODate(value);
  if (!date) return '—';
  return (short ? shortDateFmt : dateFmt).format(date);
}

export function fmtDateTime(ts) {
  if (!ts) return '—';
  return dateTimeFmt.format(new Date(ts));
}

export function daysBetween(a, b) {
  const start = parseISODate(a);
  const end = parseISODate(b);
  if (!start || !end) return null;
  return Math.round((end - start) / 86400000);
}

export function relativeDays(value) {
  const diff = daysBetween(todayISO(), value);
  if (diff === null) return '';
  if (diff === 0) return 'bugün';
  if (diff === 1) return 'yarın';
  if (diff === -1) return 'dün';
  return diff > 0 ? `${diff} gün sonra` : `${-diff} gün gecikti`;
}

export function fmtBytes(bytes) {
  if (!Number.isFinite(bytes)) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  return `${fmtNumber(value, index === 0 ? 0 : 1)} ${units[index]}`;
}

export function fmtHours(minutes) {
  if (!minutes) return '0 sa';
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest} dk`;
  return rest ? `${hours} sa ${rest} dk` : `${hours} sa`;
}

export function debounce(fn, wait = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function sum(items, fn) {
  return items.reduce((total, item) => total + (Number(fn(item)) || 0), 0);
}

export function groupBy(items, fn) {
  const map = new Map();
  for (const item of items) {
    const key = fn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

export function download(filename, data, type = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: filename, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function safeFilename(value) {
  return normalize(value || 'cnc-proje').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cnc-proje';
}

export function isTyping(target) {
  return target instanceof HTMLElement
    && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}
