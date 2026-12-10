import { matchesFilter, normalizeSearch } from './table-filter.js';

function findTableAfter(heading) {
  let sibling = heading.closest('.sl-heading-wrapper')?.nextElementSibling
    ?? heading.nextElementSibling;
  while (sibling && !/^H[23]$/.test(sibling.tagName)) {
    if (sibling.matches('table')) return sibling;
    const table = sibling.querySelector?.('table');
    if (table) return table;
    sibling = sibling.nextElementSibling;
  }
  return null;
}

function findHeadingBefore(element) {
  let previous = element.previousElementSibling;
  while (previous) {
    if (previous.classList.contains('table-filter')) {
      previous = previous.previousElementSibling;
      continue;
    }
    if (previous.classList.contains('sl-heading-wrapper')) {
      return previous.querySelector('h2, h3');
    }
    if (/^H[23]$/.test(previous.tagName)) return previous;
    previous = previous.previousElementSibling;
  }
  return null;
}

const tableFilterState = new WeakMap();
let resizeObserver;
let resizeFallbackReady = false;

function updateWrapperFocus(wrapper) {
  const needsFocus = wrapper.classList.contains('wide-table--long')
    || wrapper.scrollWidth > wrapper.clientWidth + 1;
  if (needsFocus) wrapper.tabIndex = 0;
  else wrapper.removeAttribute('tabindex');
}

function trackWrapper(wrapper) {
  updateWrapperFocus(wrapper);
  if (typeof ResizeObserver === 'function') {
    resizeObserver ??= new ResizeObserver((entries) => {
      entries.forEach(({ target }) => updateWrapperFocus(target));
    });
    resizeObserver.observe(wrapper);
  } else if (!resizeFallbackReady) {
    resizeFallbackReady = true;
    window.addEventListener('resize', () => {
      document.querySelectorAll('.sl-markdown-content .wide-table').forEach(updateWrapperFocus);
    });
  }
}

function syncExpandedState(wrapper, button, rowCount, state) {
  const compact = !state.userExpanded && !state.filtering;
  wrapper.classList.toggle('wide-table--long', compact);
  button.setAttribute('aria-expanded', String(!compact));
  button.textContent = compact ? `Tüm tabloyu göster (${rowCount} satır)` : 'Tabloyu daralt';
  updateWrapperFocus(wrapper);
}

export function setTableBehaviors() {
  resizeObserver?.disconnect();
  const tables = [...document.querySelectorAll('.sl-markdown-content table')];

  tables.forEach((table, index) => {
    if (!table.parentElement?.classList.contains('wide-table')) {
      const wrapper = document.createElement('div');
      wrapper.className = 'wide-table';
      wrapper.id = `guide-table-${index + 1}`;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', `Kaydırılabilir tablo ${index + 1}`);
      table.before(wrapper);
      wrapper.append(table);
    }

    table.querySelectorAll('thead th').forEach((cell) => cell.setAttribute('scope', 'col'));
    if (!table.querySelector('caption')) {
      const heading = findHeadingBefore(table.parentElement);
      if (heading && /^H[23]$/.test(heading.tagName)) {
        const caption = document.createElement('caption');
        caption.textContent = heading.textContent;
        table.prepend(caption);
        table.parentElement.setAttribute('aria-label', caption.textContent);
      }
    }

    const wrapper = table.parentElement;
    const rowCount = table.querySelectorAll('tbody tr').length;
    if (rowCount >= 12 && !wrapper.nextElementSibling?.matches('.table-expand')) {
      wrapper.classList.add('wide-table--expandable');
      const expand = document.createElement('button');
      expand.type = 'button';
      expand.className = 'guide-button table-expand';
      expand.setAttribute('aria-expanded', 'false');
      expand.setAttribute('aria-controls', wrapper.id);
      const state = { userExpanded: false, filtering: false };
      syncExpandedState(wrapper, expand, rowCount, state);
      expand.addEventListener('click', () => {
        state.userExpanded = !state.userExpanded;
        syncExpandedState(wrapper, expand, rowCount, state);
        if (!state.userExpanded && !state.filtering) expand.scrollIntoView({ block: 'nearest' });
      });
      wrapper.after(expand);
      tableFilterState.set(table, (filtering) => {
        state.filtering = filtering;
        syncExpandedState(wrapper, expand, rowCount, state);
      });
    }
    trackWrapper(wrapper);
  });

  for (const heading of document.querySelectorAll('h2, h3')) {
    const title = normalizeSearch(heading.textContent);
    if (!title.includes('alarmkodlari') && !title.includes('hatakodlari')) continue;
    if (heading.dataset.filterReady === 'true') continue;

    const table = findTableAfter(heading);
    if (!table) continue;

    heading.dataset.filterReady = 'true';
    const filter = document.createElement('label');
    filter.className = 'table-filter';
    const kind = title.includes('alarm') ? 'alarm' : 'error';
    const label = document.createElement('span');
    label.textContent = kind === 'alarm' ? 'Alarm kodlarında ara' : 'Hata kodlarında ara';
    const input = document.createElement('input');
    input.type = 'search';
    input.setAttribute('aria-label', label.textContent);
    input.placeholder = 'Kod, anlam veya çözüm';
    const count = document.createElement('output');
    count.setAttribute('aria-live', 'polite');
    filter.append(label, input, count);
    heading.after(filter);

    const rows = [...table.querySelectorAll('tbody tr')];
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'table-empty';
    emptyMessage.setAttribute('role', 'status');
    emptyMessage.setAttribute('aria-live', 'polite');
    emptyMessage.textContent = 'Sonuç bulunamadı.';
    emptyMessage.hidden = true;
    table.parentElement.after(emptyMessage);

    const updateRows = () => {
      const rawQuery = input.value.trim();
      let visibleRows = 0;
      rows.forEach((row) => {
        const rowMatches = matchesFilter({
          firstCell: row.cells[0]?.textContent ?? '',
          text: row.textContent ?? '',
        }, rawQuery, kind);
        row.hidden = !rowMatches;
        if (rowMatches) visibleRows++;
      });
      count.textContent = rawQuery
        ? `${visibleRows} / ${rows.length} sonuç`
        : `${rows.length} sonuç`;
      table.dataset.empty = String(visibleRows === 0);
      emptyMessage.hidden = visibleRows !== 0;
      tableFilterState.get(table)?.(Boolean(rawQuery));
    };
    input.addEventListener('input', updateRows);
    updateRows();
  }
}
