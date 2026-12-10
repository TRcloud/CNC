// Malzeme ve parça envanteri. Rehberin parça listesiyle ("Bende var") iki yönlü eşitlenir.
import { h, fmtMoney, fmtNumber, sum, todayISO, safeFilename } from '../util.js';
import { icon } from '../icons.js';
import { store, readLegacy } from '../store.js';
import { pageHeader, button, dataTable, searchInput, selectFilter, toolbar, emptyState, formDialog, deleteWithUndo, toast, badge } from '../ui.js';
import { INVENTORY_STATUS, CATEGORIES, labelOf, toneOf, parts, inventoryEstimate, supplierName } from '../model.js';
import { downloadCSV } from '../export.js';
import { openPurchaseForm } from './butce.js';

const view = { search: '', status: 'all', category: 'all', sort: { key: 'status', dir: 'asc' } };
const statusOrder = Object.fromEntries(INVENTORY_STATUS.map(([key], index) => [key, index]));

const guessCategory = (part) => {
  const text = `${part.id} ${part.ad}`.toLowerCase();
  if (/arduino|shield|kondansat|mosfet|diyot|pwm/.test(text)) return 'Elektronik';
  if (/step|nema|sürücü|driver/.test(text)) return 'Step motor & sürücü';
  if (/güç|kaynak|sigorta|kablo|supply|fuse/.test(text)) return 'Güç & kablolama';
  if (/rs-775|motor|spindle|mandren|er11/.test(text)) return 'İş mili';
  if (/gözlük|e-stop|acil|söndür|key/.test(text)) return 'Güvenlik';
  if (/uç|freze|v-bit|matkap/.test(text)) return 'Kesici takım';
  return 'Diğer';
};

export async function openInventoryForm(item) {
  const suppliers = store.list('suppliers');
  const values = await formDialog({
    title: item ? 'Parçayı düzenle' : 'Parça ekle',
    wide: true,
    values: item ?? { status: 'gerekli', qty: 1, category: '' },
    fields: [
      { name: 'name', label: 'Parça adı', required: true, span: 2, placeholder: 'ör. NEMA 17 step motor' },
      { name: 'category', label: 'Kategori', datalist: CATEGORIES, placeholder: 'Kategori seç veya yaz' },
      { name: 'status', label: 'Durum', type: 'select', options: INVENTORY_STATUS.map(([value, label]) => [value, label]) },
      { name: 'qty', label: 'Adet', type: 'number', min: 0 },
      { name: 'unit', label: 'Birim', placeholder: 'adet, m, takım…' },
      { name: 'unitPrice', label: `Birim fiyat (${store.state.project.currency})`, type: 'number', min: 0, help: 'Bütçe tahmini için; kesin harcamayı Satın alma kaydına gir.' },
      { name: 'supplierId', label: 'Tedarikçi', type: 'select', options: [['', '—'], ...suppliers.map((supplier) => [supplier.id, supplier.name])] },
      { name: 'spec', label: 'Teknik özellik', span: 2, placeholder: 'ör. 1,5 A · 200 adım/tur · 42 mm' },
      { name: 'location', label: 'Konum / kutu', placeholder: 'ör. Kutu 2' },
      { name: 'url', label: 'Ürün bağlantısı', type: 'url', placeholder: 'https://…' },
      { name: 'note', label: 'Not', type: 'textarea', rows: 3, span: 2 },
    ],
    onDelete: item ? () => deleteWithUndo(store, 'inventory', item, item.name) : null,
  });
  if (!values) return null;
  if (item) return store.update('inventory', item.id, values, values.name);
  return store.add('inventory', values, values.name);
}

async function importFromGuide() {
  const existing = new Set(store.list('inventory').map((item) => item.partId).filter(Boolean));
  const { owned } = readLegacy();
  const values = await formDialog({
    title: 'Rehberdeki parça listesinden aktar',
    submitText: 'Aktar',
    values: { mode: 'motor', onlyRequired: false },
    fields: [
      { name: 'mode', label: 'Kurulum türü', type: 'select', options: [['all', 'Tüm parçalar'], ['motor', 'RS-775 motor + ortak'], ['ortak', 'Yalnızca ortak']] },
      { name: 'onlyRequired', label: 'Yalnızca zorunlu parçalar', type: 'checkbox' },
    ],
    extra: h('p', { class: 'muted small' }, `Rehberde "Bende var" işaretli parçalar "Elde" olarak gelir. Zaten envanterde olan ${existing.size} parça atlanır. Fiyat bilgisi rehberde yoktur; kendin girersin.`),
  });
  if (!values) return;
  const selected = parts.filter((part) => {
    if (existing.has(part.id)) return false;
    if (values.onlyRequired && !part.zorunlu) return false;
    if (values.mode === 'all') return true;
    return part.mod.includes(values.mode) || (values.mode !== 'ortak' && part.mod.includes('ortak'));
  });
  if (!selected.length) {
    toast('Aktarılacak yeni parça yok.', { type: 'info' });
    return;
  }
  for (const part of [...selected].reverse()) {
    const qtyMatch = String(part.adet).match(/\d+/);
    store.add('inventory', {
      partId: part.id,
      name: part.ad,
      category: guessCategory(part),
      qty: qtyMatch ? Number(qtyMatch[0]) : 1,
      qtyNote: part.adet,
      unit: 'adet',
      status: owned[part.id] === true ? 'stokta' : 'gerekli',
      required: part.zorunlu,
      note: part.not,
      guideRefs: part.bagliBolum,
    }, part.ad);
  }
  toast(`${selected.length} parça envantere aktarıldı.`, { type: 'success' });
}

export default {
  id: 'envanter',
  title: 'Envanter',
  icon: 'package',
  render(root, { params, refresh }) {
    const items = store.list('inventory');
    const currency = store.state.project.currency;
    const total = sum(items, inventoryEstimate);
    const missingPrice = items.filter((item) => !item.unitPrice).length;

    root.append(pageHeader({
      eyebrow: 'MALZEME VE PARÇA',
      title: 'Envanter',
      description: 'Makinedeki her parçanın durumu, tedarikçisi ve tahmini maliyeti. Rehberdeki "Bende var" işaretleriyle eşitlenir.',
      actions: [
        button('Rehberden aktar', { iconName: 'book', onClick: importFromGuide }),
        button('CSV', {
          iconName: 'download',
          title: 'CSV olarak indir',
          onClick: () => downloadCSV(`${safeFilename(store.state.project.name)}-envanter-${todayISO()}.csv`, [
            { label: 'Parça', value: (row) => row.name },
            { label: 'Kategori', value: (row) => row.category },
            { label: 'Adet', value: (row) => row.qty },
            { label: 'Birim', value: (row) => row.unit },
            { label: 'Durum', value: (row) => labelOf(INVENTORY_STATUS, row.status) },
            { label: `Birim fiyat (${currency})`, value: (row) => row.unitPrice },
            { label: `Tahmini tutar (${currency})`, value: (row) => inventoryEstimate(row) },
            { label: 'Tedarikçi', value: (row) => supplierName(row.supplierId) },
            { label: 'Teknik özellik', value: (row) => row.spec },
            { label: 'Konum', value: (row) => row.location },
            { label: 'Not', value: (row) => row.note },
          ], items),
        }),
        button('Parça ekle', { iconName: 'plus', variant: 'primary', onClick: () => openInventoryForm() }),
      ],
    }));

    // Durum şeridi = filtre çipleri
    const counts = Object.fromEntries(INVENTORY_STATUS.map(([key]) => [key, items.filter((item) => item.status === key).length]));
    root.append(h('div', { class: 'status-strip', role: 'group', 'aria-label': 'Duruma göre filtrele' },
      [['all', 'Tümü', 'neutral', items.length], ...INVENTORY_STATUS.map(([key, label, tone]) => [key, label, tone, counts[key]])].map(([key, label, tone, count]) => h('button', {
        type: 'button',
        class: ['status-chip', `tone-${tone}`, view.status === key && 'is-active'],
        'aria-pressed': String(view.status === key),
        onclick: () => {
          view.status = key;
          refresh();
        },
      }, h('span', { class: 'status-count' }, String(count)), h('span', {}, label))),
      h('div', { class: 'status-total' },
        h('span', {}, 'Tahmini toplam'),
        h('strong', {}, fmtMoney(total, currency)),
        missingPrice ? h('small', {}, `${missingPrice} kalemde fiyat yok`) : null),
    ));

    const categories = [...new Set(items.map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    const filterBar = toolbar(
      searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Parça, not, özellik ara…'),
      selectFilter('Kategori', [['all', 'Tüm kategoriler'], ...categories.map((category) => [category, category])], view.category, (value) => {
        view.category = value;
        refresh();
      }),
    );
    root.append(filterBar);

    const rows = items.filter((item) => (view.status === 'all' || item.status === view.status)
      && (view.category === 'all' || item.category === view.category));

    const statusSelect = (item) => {
      const select = h('select', {
        class: ['inline-select', `tone-${toneOf(INVENTORY_STATUS, item.status)}`],
        'aria-label': `${item.name} durumu`,
        onchange: () => {
          store.update('inventory', item.id, { status: select.value }, item.name);
          toast(`${item.name}: ${labelOf(INVENTORY_STATUS, select.value)}`, { type: 'success', timeout: 1800 });
        },
      }, INVENTORY_STATUS.map(([value, label]) => h('option', { value, selected: value === item.status }, label)));
      return select;
    };

    root.append(dataTable({
      caption: 'Envanter',
      rows,
      search: view.search,
      searchFields: ['name', 'category', 'note', 'spec', 'location', (row) => supplierName(row.supplierId)],
      sortState: view.sort,
      onSort: (sort) => {
        view.sort = sort;
        refresh();
      },
      onRowClick: (row) => openInventoryForm(row),
      rowClass: (row) => (row.id === params.id ? 'is-highlight' : ''),
      columns: [
        {
          key: 'name',
          label: 'Parça',
          className: 'col-main',
          render: (row) => h('div', { class: 'cell-main' },
            h('strong', {}, row.name),
            row.required === false ? badge('isteğe bağlı', 'neutral') : null,
            row.spec ? h('span', { class: 'cell-sub' }, row.spec) : null,
            row.guideRefs?.length ? h('span', { class: 'cell-refs' }, row.guideRefs.map((ref) => h('a', { href: ref.url }, ref.etiket))) : null,
          ),
        },
        { key: 'category', label: 'Kategori', hideSm: true },
        { key: 'qty', label: 'Adet', align: 'right', render: (row) => h('span', { class: 'num' }, `${fmtNumber(row.qty ?? 0, 2)}${row.unit && row.unit !== 'adet' ? ` ${row.unit}` : ''}`) },
        { key: 'status', label: 'Durum', sort: (row) => statusOrder[row.status] ?? 9, render: statusSelect },
        { key: 'unitPrice', label: 'Birim', align: 'right', hideSm: true, render: (row) => (row.unitPrice ? h('span', { class: 'num' }, fmtMoney(row.unitPrice, currency)) : null) },
        { key: 'estimate', label: 'Tutar', align: 'right', sort: inventoryEstimate, render: (row) => (row.unitPrice ? h('span', { class: 'num' }, fmtMoney(inventoryEstimate(row), currency)) : null) },
        { key: 'supplier', label: 'Tedarikçi', hideSm: true, sort: (row) => supplierName(row.supplierId), render: (row) => supplierName(row.supplierId) || null },
        {
          key: 'actions',
          label: '',
          sortable: false,
          className: 'col-actions',
          render: (row) => h('div', { class: 'row-actions' },
            row.status === 'gerekli' ? button('', {
              iconName: 'cart',
              variant: 'ghost',
              size: 'sm',
              title: 'Satın alma kaydı oluştur',
              onClick: () => openPurchaseForm(null, {
                title: row.name, inventoryId: row.id, qty: row.qty, unitPrice: row.unitPrice, category: row.category, supplierId: row.supplierId, status: 'planlandi',
              }),
            }) : null,
            row.url ? h('a', { class: 'btn btn--ghost btn--sm btn--icon', href: row.url, target: '_blank', rel: 'noopener noreferrer', title: 'Ürün sayfası', 'aria-label': 'Ürün sayfası' }, icon('external', 16)) : null,
            button('', { iconName: 'edit', variant: 'ghost', size: 'sm', title: 'Düzenle', onClick: () => openInventoryForm(row) }),
          ),
        },
      ],
      empty: emptyState({
        iconName: 'package',
        title: 'Envanter boş',
        text: 'Rehberdeki parça listesini tek tıkla aktarabilir veya kendi parçalarını ekleyebilirsin.',
        actions: [
          button('Rehberden aktar', { iconName: 'book', variant: 'primary', onClick: importFromGuide }),
          button('Parça ekle', { iconName: 'plus', onClick: () => openInventoryForm() }),
        ],
      }),
    }));

    if (items.length && view.status === 'all' && view.category === 'all' && !view.search) {
      root.append(h('p', { class: 'muted small foot-note' },
        'İpucu: "Alınacak" satırındaki ', icon('cart', 13), ' düğmesi bu parça için satın alma kaydı açar; teslim alındığında parça otomatik "Elde" olur.'));
    }
    if (params.yeni) {
      openInventoryForm();
      history.replaceState(null, '', '#/envanter');
    }
  },
};
