// Not editörü: Markdown → güvenli HTML (marked + DOMPurify), §NN bölüm bağlantıları,
// arşivdeki dosyalar için "dosya:ID" bağlantıları ve araç çubuklu editör.
import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import { chapterUrl } from '../data/chapters.js';
import { h } from './util.js';
import { icon } from './icons.js';
import { fileURL, addFile, getFile } from './files.js';
import { toast } from './ui.js';

const marked = new Marked({ gfm: true, breaks: true });
const pendingAssets = new WeakMap();

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('href')) {
    const href = node.getAttribute('href');
    if (/^https?:/i.test(href)) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  }
});

export function renderMarkdown(source) {
  if (!source) return h('div', { class: 'md md--empty' }, 'Henüz içerik yok.');
  // §05 veya §5.2 → rehber bölümüne bağlantı (kod blokları dışında)
  const linked = String(source).replace(/(^|[^\w`[])§(\d{1,2})(\.\d+)?(?![\w\]])/g, (match, prefix, number, sub) => {
    const url = chapterUrl(number);
    return url ? `${prefix}[§${number}${sub ?? ''}](${url})` : match;
  });
  const html = DOMPurify.sanitize(marked.parse(linked), {
    ADD_ATTR: ['target'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|dosya):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  });
  const container = h('div', { class: 'md' });
  container.innerHTML = html;
  pendingAssets.set(container, resolveFileLinks(container));
  container.querySelectorAll('input[type=checkbox]').forEach((box) => box.setAttribute('aria-label', 'Yapılacak öğesi'));
  container.querySelectorAll('table').forEach((table) => {
    const wrap = h('div', { class: 'md-table' });
    table.before(wrap);
    wrap.append(table);
  });
  return container;
}

export async function prepareMarkdownForPrint(root) {
  await Promise.all([...root.querySelectorAll('.md')].map((element) => pendingAssets.get(element)));
  const images = [...root.querySelectorAll('.md img[src^="blob:"]')];
  images.forEach((image) => { image.loading = 'eager'; });
  await Promise.allSettled(images.map((image) => image.decode()));
}

async function resolveFileLinks(container) {
  for (const img of container.querySelectorAll('img[src^="dosya:"]')) {
    const id = img.getAttribute('src').slice(6);
    img.removeAttribute('src');
    img.alt ||= 'Arşiv görseli';
    img.loading = 'lazy';
    const url = await fileURL(id).catch(() => null);
    if (url) img.src = url;
    else img.replaceWith(h('span', { class: 'badge badge--danger' }, 'Görsel arşivde bulunamadı'));
  }
  for (const link of container.querySelectorAll('a[href^="dosya:"]')) {
    const id = link.getAttribute('href').slice(6);
    const record = await getFile(id).catch(() => null);
    const url = record && await fileURL(id).catch(() => null);
    if (url) {
      link.href = url;
      link.download = record.name || 'dosya';
    } else {
      link.removeAttribute('href');
      link.classList.add('is-missing');
    }
  }
}

/** Markdown araç çubuklu, canlı önizlemeli editör. Döner: { element, get, set, focus } */
export function markdownEditor({ value = '', placeholder = 'Markdown ile yaz… (§05 yazarsan rehber bölümüne bağlanır)', onChange, rows = 12, link } = {}) {
  const textarea = h('textarea', { class: 'md-input', rows, placeholder, spellcheck: 'true', 'aria-label': 'Not içeriği' });
  textarea.value = value;
  const preview = h('div', { class: 'md-preview', hidden: true });
  let mode = 'write';

  const wrapSelection = (before, after = before, fallback = 'metin') => {
    const { selectionStart: start, selectionEnd: end, value: text } = textarea;
    const selected = text.slice(start, end) || fallback;
    textarea.setRangeText(`${before}${selected}${after}`, start, end, 'select');
    textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const prefixLines = (prefix) => {
    const { selectionStart: start, selectionEnd: end, value: text } = textarea;
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    const block = text.slice(lineStart, end) || '';
    const lines = block.split('\n').map((line, index) => (typeof prefix === 'function' ? prefix(index) : prefix) + line);
    textarea.setRangeText(lines.join('\n'), lineStart, end, 'end');
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const insert = (snippet) => {
    const { selectionStart: start, selectionEnd: end, value: text } = textarea;
    const needsBreak = start > 0 && text[start - 1] !== '\n' ? '\n' : '';
    textarea.setRangeText(`${needsBreak}${snippet}`, start, end, 'end');
    textarea.focus();
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const fileInput = h('input', { type: 'file', multiple: true, hidden: true, accept: 'image/*,.pdf,.txt,.nc,.gcode,.csv,.svg,.dxf,.step,.stl,.kicad_pcb,.zip' });
  fileInput.addEventListener('change', async () => {
    for (const file of fileInput.files) {
      try {
        const record = await addFile(file, { link });
        insert(file.type.startsWith('image/') ? `![${file.name}](dosya:${record.id})\n` : `[📎 ${file.name}](dosya:${record.id})\n`);
      } catch (error) {
        console.error(error);
        toast(`${file.name} arşive eklenemedi: ${error.message}`, { type: 'error' });
      }
    }
    fileInput.value = '';
  });

  const tools = [
    ['bold', 'Kalın (Ctrl+B)', () => wrapSelection('**')],
    ['italic', 'İtalik (Ctrl+I)', () => wrapSelection('_')],
    ['h2', 'Başlık', () => prefixLines('## ')],
    ['list', 'Madde listesi', () => prefixLines('- ')],
    ['checklist', 'Yapılacaklar', () => prefixLines('- [ ] ')],
    ['quote', 'Alıntı / not', () => prefixLines('> ')],
    ['code', 'Kod / G-code', () => wrapSelection('\n```gcode\n', '\n```\n', 'G21 G90')],
    ['table', 'Ölçüm tablosu', () => insert('| Ölçüm | Hedef | Ölçülen | Not |\n|---|---|---|---|\n|  |  |  |  |\n')],
    ['link', 'Bağlantı', () => wrapSelection('[', '](https://)', 'bağlantı')],
    ['book', 'Rehber bölümü bağla (§)', () => insert('§05 ')],
    ['clip', 'Fotoğraf / dosya ekle', () => fileInput.click()],
  ];
  const tabWrite = h('button', { type: 'button', role: 'tab', 'aria-selected': 'true', class: 'is-active' }, 'Yaz');
  const tabPreview = h('button', { type: 'button', role: 'tab', 'aria-selected': 'false' }, 'Önizleme');
  const setMode = (next) => {
    mode = next;
    const isPreview = mode === 'preview';
    preview.hidden = !isPreview;
    textarea.hidden = isPreview;
    tabWrite.classList.toggle('is-active', !isPreview);
    tabPreview.classList.toggle('is-active', isPreview);
    tabWrite.setAttribute('aria-selected', String(!isPreview));
    tabPreview.setAttribute('aria-selected', String(isPreview));
    if (isPreview) preview.replaceChildren(renderMarkdown(textarea.value));
  };
  tabWrite.addEventListener('click', () => setMode('write'));
  tabPreview.addEventListener('click', () => setMode('preview'));

  const toolbarEl = h('div', { class: 'md-toolbar', role: 'toolbar', 'aria-label': 'Biçimlendirme' },
    h('div', { class: 'md-tabs', role: 'tablist' }, tabWrite, tabPreview),
    h('div', { class: 'md-tools' }, tools.map(([iconName, title, run]) => h('button', {
      type: 'button',
      class: 'icon-btn icon-btn--sm',
      title,
      'aria-label': title,
      onclick: () => {
        if (mode === 'preview') setMode('write');
        run();
      },
    }, icon(iconName, 15)))),
  );

  textarea.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey)) {
      // Liste devamı: "- " veya "- [ ] " satırında Enter
      if (event.key === 'Enter' && !event.shiftKey) {
        const { selectionStart: pos, value: text } = textarea;
        const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
        const line = text.slice(lineStart, pos);
        const match = line.match(/^(\s*)(- \[[ x]\] |[-*] |(\d+)\. )/);
        if (match) {
          event.preventDefault();
          if (line.trim() === match[2].trim()) {
            textarea.setRangeText('', lineStart, pos, 'end');
          } else {
            const marker = match[3] ? `${Number(match[3]) + 1}. ` : match[2].replace('[x]', '[ ]');
            textarea.setRangeText(`\n${match[1]}${marker}`, pos, pos, 'end');
          }
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      wrapSelection('**');
    } else if (key === 'i') {
      event.preventDefault();
      wrapSelection('_');
    }
  });
  textarea.addEventListener('input', () => onChange?.(textarea.value));

  // Sürükle-bırak / yapıştır ile görsel ekleme
  const acceptFiles = async (files) => {
    for (const file of files) {
      try {
        const record = await addFile(file, { link });
        insert(file.type.startsWith('image/') ? `![${file.name}](dosya:${record.id})\n` : `[📎 ${file.name}](dosya:${record.id})\n`);
      } catch (error) {
        toast(`${file.name} eklenemedi: ${error.message}`, { type: 'error' });
      }
    }
  };
  textarea.addEventListener('paste', (event) => {
    const files = [...(event.clipboardData?.files ?? [])];
    if (files.length) {
      event.preventDefault();
      acceptFiles(files);
    }
  });
  textarea.addEventListener('dragover', (event) => {
    if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
  });
  textarea.addEventListener('drop', (event) => {
    const files = [...(event.dataTransfer?.files ?? [])];
    if (files.length) {
      event.preventDefault();
      acceptFiles(files);
    }
  });

  const element = h('div', { class: 'md-editor' }, toolbarEl, textarea, preview, fileInput,
    h('p', { class: 'md-hint' }, 'Markdown · Ctrl+B / Ctrl+I · görseli yapıştır veya sürükle · §NN rehbere bağlanır'));
  return {
    element,
    get: () => textarea.value,
    set: (next) => {
      textarea.value = next ?? '';
      if (mode === 'preview') preview.replaceChildren(renderMarkdown(textarea.value));
    },
    focus: () => textarea.focus(),
  };
}

export function excerpt(source, length = 160) {
  const text = String(source ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}
