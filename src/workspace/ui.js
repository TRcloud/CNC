// Atölye arayüz bileşenleri: form penceresi, onay, bildirim, veri tablosu, boş durum, sayfa başlığı.
import { h, matches, normalize, parseNumber, uid } from './util.js';
import { icon } from './icons.js';

/* ---------------- Bildirimler ---------------- */

let toastRegion;
export function toast(message, { type = 'info', action, timeout = 4200 } = {}) {
  toastRegion ??= document.querySelector('[data-toasts]');
  const item = h('div', { class: ['toast', `toast--${type}`], role: type === 'error' ? 'alert' : 'status' },
    icon(type === 'error' ? 'alert' : type === 'success' ? 'ok' : 'activity', 16),
    h('span', {}, message),
  );
  if (action) {
    item.append(h('button', {
      type: 'button',
      class: 'toast-action',
      onclick: () => {
        action.fn();
        close();
      },
    }, action.label));
  }
  const close = () => {
    item.classList.add('is-leaving');
    setTimeout(() => item.remove(), 220);
  };
  item.append(h('button', { type: 'button', class: 'toast-close', 'aria-label': 'Bildirimi kapat', onclick: close }, icon('x', 14)));
  toastRegion.append(item);
  if (timeout) setTimeout(close, action ? timeout + 2500 : timeout);
}

/* ---------------- İletişim kutuları ---------------- */

function openDialog({ title, body, footer, wide = false, onClose, label }) {
  const dialog = h('dialog', { class: ['modal', wide && 'modal--wide'], 'aria-labelledby': `${label}-title` });
  const closeButton = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Kapat' }, icon('x'));
  dialog.append(
    h('header', { class: 'modal-head' }, h('h2', { id: `${label}-title` }, title), closeButton),
    h('div', { class: 'modal-body' }, body),
    footer ? h('footer', { class: 'modal-foot' }, footer) : null,
  );
  document.body.append(dialog);
  const close = (value) => {
    if (dialog.classList.contains('is-closing')) return;
    dialog.classList.add('is-closing');
    setTimeout(() => {
      dialog.close();
      dialog.remove();
    }, 160);
    onClose?.(value);
  };
  closeButton.addEventListener('click', () => close(null));
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close(null);
  });
  dialog.addEventListener('mousedown', (event) => {
    if (event.target === dialog) close(null);
  });
  dialog.showModal();
  return { dialog, close };
}

export function confirmDialog(message, { title = 'Emin misin?', confirmText = 'Onayla', danger = false, detail } = {}) {
  return new Promise((resolve) => {
    const ok = h('button', { type: 'button', class: ['btn', danger ? 'btn--danger' : 'btn--primary'] }, confirmText);
    const cancel = h('button', { type: 'button', class: 'btn' }, 'Vazgeç');
    const { close } = openDialog({
      title,
      label: uid('c'),
      body: h('div', {}, h('p', {}, message), detail ? h('p', { class: 'muted small' }, detail) : null),
      footer: [cancel, ok],
      onClose: (value) => resolve(value === true),
    });
    ok.addEventListener('click', () => close(true));
    cancel.addEventListener('click', () => close(false));
    setTimeout(() => (danger ? cancel : ok).focus(), 30);
  });
}

export function infoDialog(title, body, { wide = true, footer, onClose } = {}) {
  return openDialog({ title, body, wide, footer, onClose, label: uid('i') });
}

/**
 * Alan tanımına göre form penceresi. Promise: kaydedilen değerler veya null.
 * alan: { name, label, type, options, required, placeholder, help, span, min, max, step, rows, datalist, compute }
 */
export function formDialog({ title, fields, values = {}, submitText = 'Kaydet', wide = false, extra, onDelete }) {
  return new Promise((resolve) => {
    const form = h('form', { class: 'form-grid', novalidate: true });
    const controls = new Map();
    for (const field of fields) {
      if (field.type === 'section') {
        form.append(h('p', { class: 'form-section' }, field.label));
        continue;
      }
      const control = buildControl(field, values[field.name]);
      controls.set(field.name, { field, control });
      const id = `f-${field.name}-${uid()}`;
      control.input.id = id;
      const wrapper = h('div', { class: ['field', field.span === 2 && 'field--wide', field.type === 'checkbox' && 'field--check'] });
      if (field.type === 'checkbox') {
        wrapper.append(h('label', { for: id, class: 'check' }, control.input, h('span', {}, field.label)));
      } else {
        wrapper.append(
          h('label', { for: id }, field.label, field.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
          control.element,
        );
      }
      if (field.help) wrapper.append(h('p', { class: 'field-help' }, field.help));
      const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
      wrapper.append(error);
      control.error = error;
      form.append(wrapper);
    }
    if (extra) form.append(h('div', { class: 'field field--wide' }, typeof extra === 'function' ? extra(readValues) : extra));

    function readValues() {
      const result = {};
      for (const [name, { field, control }] of controls) result[name] = control.get(field);
      return result;
    }

    const computed = fields.filter((field) => field.compute);
    const refreshComputed = () => {
      const current = readValues();
      for (const field of computed) controls.get(field.name).control.set(field.compute(current));
    };
    if (computed.length) {
      form.addEventListener('input', refreshComputed);
      form.addEventListener('change', refreshComputed);
      refreshComputed();
    }

    const submit = h('button', { type: 'submit', class: 'btn btn--primary' }, icon('save', 16), submitText);
    const cancel = h('button', { type: 'button', class: 'btn' }, 'Vazgeç');
    const footer = [h('span', { class: 'spacer' }), cancel, submit];
    if (onDelete) {
      footer.unshift(h('button', {
        type: 'button',
        class: 'btn btn--ghost-danger',
        onclick: () => {
          close(null);
          onDelete();
        },
      }, icon('trash', 16), 'Sil'));
    }
    submit.setAttribute('form', form.id = uid('form'));
    const { close } = openDialog({ title, body: form, footer, wide, label: form.id, onClose: (value) => resolve(value) });
    cancel.addEventListener('click', () => close(null));

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      let valid = true;
      let firstInvalid = null;
      for (const [, { field, control }] of controls) {
        const value = control.get(field);
        let message = '';
        if (field.required && (value === null || value === '' || (Array.isArray(value) && !value.length))) message = 'Bu alan zorunlu.';
        else if (field.type === 'number' && Number.isNaN(value)) message = 'Geçerli bir sayı gir (ondalık için virgül veya nokta).';
        else if (field.type === 'number' && value !== null && field.min !== undefined && value < field.min) message = `En az ${field.min} olmalı.`;
        else if (field.validate) message = field.validate(value, readValues()) || '';
        control.error.textContent = message;
        control.input.setAttribute('aria-invalid', message ? 'true' : 'false');
        if (message) {
          valid = false;
          firstInvalid ??= control.input;
        }
      }
      if (!valid) {
        firstInvalid.focus();
        return;
      }
      close(readValues());
    });
    setTimeout(() => form.querySelector('input:not([type=checkbox]), textarea, select')?.focus(), 40);
  });
}

function buildControl(field, value) {
  const type = field.type ?? 'text';
  if (type === 'select') {
    const input = h('select', {}, (field.options ?? []).map((option) => {
      const [optionValue, label] = Array.isArray(option) ? option : [option.value ?? option, option.label ?? option];
      return h('option', { value: optionValue, selected: String(value ?? field.default ?? '') === String(optionValue) }, label);
    }));
    return { input, element: input, get: () => input.value, set: (v) => (input.value = v) };
  }
  if (type === 'textarea' || type === 'markdown') {
    const input = h('textarea', { rows: field.rows ?? 4, placeholder: field.placeholder ?? '', class: type === 'markdown' ? 'mono-input' : '' });
    input.value = value ?? '';
    return { input, element: input, get: () => input.value.trim(), set: (v) => (input.value = v ?? '') };
  }
  if (type === 'checkbox') {
    const input = h('input', { type: 'checkbox', checked: Boolean(value ?? field.default) });
    return { input, element: input, get: () => input.checked, set: (v) => (input.checked = Boolean(v)) };
  }
  if (type === 'tags') {
    const input = h('input', { type: 'text', placeholder: field.placeholder ?? 'virgülle ayır', autocomplete: 'off' });
    input.value = Array.isArray(value) ? value.join(', ') : '';
    return {
      input,
      element: input,
      get: () => [...new Set(input.value.split(',').map((tag) => tag.trim()).filter(Boolean))],
      set: (v) => (input.value = Array.isArray(v) ? v.join(', ') : ''),
    };
  }
  if (type === 'computed') {
    const input = h('output', { class: 'computed' }, '—');
    return { input, element: input, get: () => undefined, set: (v) => (input.textContent = v ?? '—') };
  }
  const attrs = {
    type: type === 'number' ? 'text' : type,
    inputmode: type === 'number' ? 'decimal' : undefined,
    placeholder: field.placeholder ?? '',
    autocomplete: 'off',
  };
  const input = h('input', attrs);
  let element = input;
  if (field.datalist?.length) {
    const listId = uid('dl');
    input.setAttribute('list', listId);
    element = h('frag', {}, input, h('datalist', { id: listId }, field.datalist.map((option) => h('option', { value: option }))));
  }
  if (field.suffix) element = h('div', { class: 'input-suffix' }, element, h('span', {}, field.suffix));
  input.value = value === null || value === undefined ? '' : String(value).replace('.', type === 'number' ? ',' : '.');
  if (type !== 'number') input.value = value ?? '';
  return {
    input,
    element,
    get: () => (type === 'number' ? parseNumber(input.value) : input.value.trim()),
    set: (v) => (input.value = v ?? ''),
  };
}

/* ---------------- Sayfa iskeleti ---------------- */

export function pageHeader({ eyebrow, title, description, actions = [] }) {
  return h('header', { class: 'page-head' },
    h('div', { class: 'page-head-copy' },
      eyebrow ? h('p', { class: 'eyebrow' }, eyebrow) : null,
      h('h1', {}, title),
      description ? h('p', { class: 'page-desc' }, description) : null,
    ),
    actions.length ? h('div', { class: 'page-actions' }, actions) : null,
  );
}

export function button(label, { iconName, variant, onClick, title, type = 'button', size } = {}) {
  return h('button', {
    type,
    class: ['btn', variant && `btn--${variant}`, size && `btn--${size}`, !label && 'btn--icon'],
    title: title ?? undefined,
    'aria-label': !label ? title : undefined,
    onclick: onClick,
  }, iconName ? icon(iconName, 16) : null, label ? h('span', {}, label) : null);
}

export function emptyState({ iconName = 'boxes', title, text, actions = [] }) {
  return h('div', { class: 'empty' },
    h('div', { class: 'empty-icon' }, icon(iconName, 28)),
    h('h3', {}, title),
    text ? h('p', {}, text) : null,
    actions.length ? h('div', { class: 'empty-actions' }, actions) : null,
  );
}

export function badge(text, tone = 'neutral', iconName) {
  return h('span', { class: ['badge', `badge--${tone}`] }, iconName ? icon(iconName, 13) : null, text);
}

export function card({ title, eyebrow, actions, body, className }) {
  return h('section', { class: ['card', className] },
    title || actions ? h('header', { class: 'card-head' },
      h('div', {}, eyebrow ? h('p', { class: 'eyebrow' }, eyebrow) : null, title ? h('h2', {}, title) : null),
      actions ? h('div', { class: 'card-actions' }, actions) : null,
    ) : null,
    body,
  );
}

export function segmented(options, value, onChange, label) {
  const group = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label });
  for (const [optionValue, text] of options) {
    group.append(h('button', {
      type: 'button',
      role: 'radio',
      'aria-checked': String(optionValue === value),
      class: optionValue === value ? 'is-active' : '',
      onclick: () => onChange(optionValue),
    }, text));
  }
  return group;
}

/* ---------------- Veri tablosu ---------------- */

/**
 * columns: { key, label, render(row) → Node|string, sort(row) → değer, align, width, className, hideSm }
 * Arama, sütun sıralama, satır tıklama ve dar ekranda kart görünümü (data-label) sağlar.
 */
export function dataTable({ columns, rows, search = '', searchFields = [], sortState, onSort, onRowClick, empty, caption, rowClass }) {
  const filtered = rows.filter((row) => matches(row, search, searchFields));
  if (sortState?.key) {
    const column = columns.find((item) => item.key === sortState.key);
    const get = column?.sort ?? ((row) => row[sortState.key]);
    filtered.sort((a, b) => compare(get(a), get(b)) * (sortState.dir === 'desc' ? -1 : 1));
  }
  if (!filtered.length) {
    return rows.length
      ? h('div', { class: 'empty empty--inline' }, h('p', {}, `“${search}” için sonuç yok.`))
      : empty;
  }
  const table = h('table', { class: 'dt' },
    caption ? h('caption', { class: 'sr-only' }, caption) : null,
    h('thead', {}, h('tr', {}, columns.map((column) => {
      const sortable = column.sortable !== false && onSort;
      const active = sortState?.key === column.key;
      return h('th', {
        scope: 'col',
        class: [column.align && `ta-${column.align}`, column.hideSm && 'hide-sm', column.className],
        style: column.width ? { width: column.width } : undefined,
        'aria-sort': active ? (sortState.dir === 'desc' ? 'descending' : 'ascending') : undefined,
      }, sortable
        ? h('button', {
          type: 'button',
          class: ['th-sort', active && 'is-active'],
          onclick: () => onSort({ key: column.key, dir: active && sortState.dir === 'asc' ? 'desc' : 'asc' }),
        }, column.label, icon(active ? (sortState.dir === 'desc' ? 'down' : 'up') : 'sort', 13))
        : column.label);
    }))),
    h('tbody', {}, filtered.map((row) => h('tr', {
      class: [onRowClick && 'is-clickable', rowClass?.(row)],
      tabindex: onRowClick ? 0 : undefined,
      onclick: onRowClick ? (event) => {
        if (event.target.closest('button, a, input, select, label')) return;
        onRowClick(row);
      } : undefined,
      onkeydown: onRowClick ? (event) => {
        if (event.key === 'Enter' && event.target === event.currentTarget) onRowClick(row);
      } : undefined,
    }, columns.map((column) => {
      const content = column.render ? column.render(row) : row[column.key];
      return h('td', {
        'data-label': column.label,
        class: [column.align && `ta-${column.align}`, column.hideSm && 'hide-sm', column.className],
      }, content === null || content === undefined || content === '' ? h('span', { class: 'faint' }, '—') : content);
    })))),
  );
  return h('div', { class: 'dt-wrap' }, table, h('p', { class: 'dt-count' }, `${filtered.length} / ${rows.length} kayıt`));
}

function compare(a, b) {
  const emptyA = a === null || a === undefined || a === '';
  const emptyB = b === null || b === undefined || b === '';
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return normalize(a).localeCompare(normalize(b), 'tr', { numeric: true });
}

export function searchInput(value, onInput, placeholder = 'Ara…') {
  const input = h('input', { type: 'search', class: 'search-input', placeholder, value, 'aria-label': placeholder });
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => onInput(input.value), 120);
  });
  return h('label', { class: 'search-field' }, icon('search', 16), input);
}

export function selectFilter(label, options, value, onChange) {
  const select = h('select', { 'aria-label': label, onchange: () => onChange(select.value) },
    options.map(([optionValue, text]) => h('option', { value: optionValue, selected: optionValue === value }, text)));
  return h('label', { class: 'filter-select' }, h('span', { class: 'sr-only' }, label), select);
}

export function toolbar(...children) {
  return h('div', { class: 'toolbar' }, children);
}

/** Silme + "Geri al" bildirimi kalıbı. */
export async function deleteWithUndo(store, coll, item, label) {
  const ok = await confirmDialog(`“${label}” silinsin mi?`, {
    title: 'Kaydı sil',
    confirmText: 'Sil',
    danger: true,
    detail: 'Silmeden sonra birkaç saniye içinde geri alabilirsin.',
  });
  if (!ok) return false;
  const removed = store.remove(coll, item.id, label);
  toast(`“${label}” silindi.`, { action: { label: 'Geri al', fn: () => store.restore(coll, removed) } });
  return true;
}
