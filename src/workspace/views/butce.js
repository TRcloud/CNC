// Bütçe, satın alma ve tedarikçi takibi.
import { h, fmtMoney, fmtNumber, fmtDate, todayISO, daysBetween, sum, groupBy, safeFilename } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { pageHeader, button, card, dataTable, searchInput, selectFilter, toolbar, emptyState, formDialog, deleteWithUndo, badge, segmented, toast } from '../ui.js';
import { donut, barChart, lineChart, meterList } from '../charts.js';
import {
  PURCHASE_STATUS, CATEGORIES, labelOf, toneOf, purchaseTotal, budgetMetrics, spendingByCategory,
  monthlySpending, cumulativeSpending, supplierName,
} from '../model.js';
import { downloadCSV } from '../export.js';

const view = { tab: 'harcamalar', search: '', status: 'all', category: 'all', sort: { key: 'orderDate', dir: 'desc' }, supSort: { key: 'total', dir: 'desc' } };

export async function openPurchaseForm(item, defaults = {}) {
  const currency = store.state.project.currency;
  const suppliers = store.list('suppliers');
  const inventory = store.list('inventory');
  const values = await formDialog({
    title: item ? 'Satın almayı düzenle' : 'Harcama / satın alma ekle',
    wide: true,
    values: item ?? { status: 'teslim', qty: 1, orderDate: todayISO(), ...defaults },
    fields: [
      { name: 'title', label: 'Ne alındı?', required: true, span: 2, placeholder: 'ör. 3× A4988 sürücü' },
      { name: 'category', label: 'Kategori', datalist: CATEGORIES, required: true },
      { name: 'status', label: 'Durum', type: 'select', options: PURCHASE_STATUS.map(([value, label]) => [value, label]) },
      { name: 'qty', label: 'Adet', type: 'number', min: 0 },
      { name: 'unitPrice', label: `Birim fiyat (${currency})`, type: 'number', min: 0, required: true },
      { name: 'shipping', label: `Kargo / ek ücret (${currency})`, type: 'number', min: 0 },
      {
        name: 'total',
        label: 'Toplam',
        type: 'computed',
        compute: (v) => {
          const qty = Number.isFinite(v.qty) && v.qty !== null ? v.qty : 1;
          const total = (Number(v.unitPrice) || 0) * qty + (Number(v.shipping) || 0);
          return fmtMoney(total, currency);
        },
      },
      { name: 'supplierId', label: 'Tedarikçi', type: 'select', options: [['', '—'], ...suppliers.map((supplier) => [supplier.id, supplier.name])], help: suppliers.length ? '' : 'Tedarikçiler sekmesinden ekleyebilirsin.' },
      { name: 'inventoryId', label: 'Envanter kalemi', type: 'select', options: [['', '— bağlama'], ...inventory.map((part) => [part.id, part.name])], help: 'Teslim alınınca parça otomatik "Elde" olur.' },
      { name: 'orderDate', label: 'Sipariş tarihi', type: 'date' },
      { name: 'deliveryDate', label: 'Teslim tarihi', type: 'date' },
      { name: 'orderNo', label: 'Sipariş / fatura no' },
      { name: 'url', label: 'Ürün / sipariş bağlantısı', type: 'url', placeholder: 'https://…' },
      { name: 'note', label: 'Not', type: 'textarea', rows: 2, span: 2 },
    ],
    onDelete: item ? () => deleteWithUndo(store, 'purchases', item, item.title) : null,
  });
  if (!values) return null;
  delete values.total;
  if (values.qty === null) values.qty = 1;
  if (values.status === 'teslim' && !values.deliveryDate) values.deliveryDate = todayISO();
  if (item) return store.update('purchases', item.id, values, values.title);
  return store.add('purchases', values, values.title);
}

export async function openSupplierForm(item) {
  const values = await formDialog({
    title: item ? 'Tedarikçiyi düzenle' : 'Tedarikçi ekle',
    values: item ?? {},
    fields: [
      { name: 'name', label: 'Ad', required: true, span: 2 },
      { name: 'url', label: 'Web sitesi', type: 'url', placeholder: 'https://…' },
      { name: 'contact', label: 'İletişim', placeholder: 'telefon, e-posta, mağaza' },
      { name: 'rating', label: 'Değerlendirme', type: 'select', options: [['', '—'], ['5', '★★★★★ Çok iyi'], ['4', '★★★★ İyi'], ['3', '★★★ Orta'], ['2', '★★ Zayıf'], ['1', '★ Kötü']] },
      { name: 'note', label: 'Not', type: 'textarea', rows: 3, span: 2, placeholder: 'Kargo süresi, ürün kalitesi, iade deneyimi…' },
    ],
    onDelete: item ? () => deleteWithUndo(store, 'suppliers', item, item.name) : null,
  });
  if (!values) return null;
  if (item) return store.update('suppliers', item.id, values, values.name);
  return store.add('suppliers', values, values.name);
}

async function editBudget() {
  const { project } = store.state;
  const values = await formDialog({
    title: 'Bütçe sınırı',
    values: { budgetLimit: project.budgetLimit, currency: project.currency },
    fields: [
      { name: 'budgetLimit', label: 'Toplam bütçe', type: 'number', min: 0, help: 'Boş bırakırsan sınır takibi yapılmaz.' },
      { name: 'currency', label: 'Para birimi', type: 'select', options: [['TRY', '₺ Türk lirası'], ['USD', '$ ABD doları'], ['EUR', '€ Euro']] },
    ],
  });
  if (values) store.setProject(values);
}

function overview(currency) {
  const money = (value) => fmtMoney(value, currency, true);
  const b = budgetMetrics();
  const tone = b.usage === null ? 'neutral' : b.usage > 1 ? 'danger' : b.usage > 0.85 ? 'warn' : 'ok';
  const wrap = h('div', { class: 'budget-hero' });
  const gauge = h('div', { class: 'budget-gauge' },
    h('div', { class: 'budget-gauge-head' },
      h('div', {}, h('p', { class: 'eyebrow' }, 'HARCANAN (SİPARİŞ + TESLİM)'), h('p', { class: 'hero-number' }, fmtMoney(b.spent, currency))),
      h('div', { class: 'ta-right' },
        h('p', { class: 'eyebrow' }, 'BÜTÇE SINIRI'),
        h('button', { type: 'button', class: 'link-btn', onclick: editBudget }, b.limit ? fmtMoney(b.limit, currency) : 'Sınır belirle', icon('edit', 14))),
    ),
    b.limit
      ? h('div', { class: 'stack-bar', role: 'img', 'aria-label': `Bütçenin %${fmtNumber((b.usage ?? 0) * 100, 0)} kullanıldı` },
        h('span', { class: 'seg seg--delivered', style: { width: `${Math.min(100, (b.delivered / b.limit) * 100)}%` }, title: `Teslim: ${money(b.delivered)}` }),
        h('span', { class: 'seg seg--ordered', style: { width: `${Math.min(100, (b.ordered / b.limit) * 100)}%` }, title: `Siparişte: ${money(b.ordered)}` }),
        h('span', { class: 'seg seg--planned', style: { width: `${Math.min(100, ((b.planned + b.inventoryPending) / b.limit) * 100)}%` }, title: `Planlanan: ${money(b.planned + b.inventoryPending)}` }),
      )
      : null,
    h('ul', { class: 'budget-legend' },
      h('li', {}, h('i', { class: 'seg--delivered' }), 'Teslim alındı ', h('strong', {}, money(b.delivered))),
      h('li', {}, h('i', { class: 'seg--ordered' }), 'Siparişte ', h('strong', {}, money(b.ordered))),
      h('li', {}, h('i', { class: 'seg--planned' }), 'Planlanan + alınacak parça ', h('strong', {}, money(b.planned + b.inventoryPending))),
    ),
  );
  wrap.append(gauge, h('div', { class: 'budget-facts' },
    fact('Kalan', b.limit ? money(b.remaining) : '—', b.remaining < 0 ? 'danger' : 'ok'),
    fact('Öngörülen toplam', money(b.forecast), b.forecastUsage > 1 ? 'danger' : 'neutral'),
    fact('Kullanım', b.usage === null ? '—' : `%${fmtNumber(b.usage * 100, 0)}`, tone),
    fact('Satın alma', String(store.list('purchases').length), 'neutral'),
  ));
  return wrap;
}

function fact(label, value, tone) {
  return h('div', { class: ['fact', `tone-${tone}`] }, h('span', {}, label), h('strong', {}, value));
}

export default {
  id: 'butce',
  title: 'Bütçe',
  icon: 'wallet',
  render(root, { params, refresh }) {
    const currency = store.state.project.currency;
    const money = (value) => fmtMoney(value, currency, true);
    const purchases = store.list('purchases');
    const suppliers = store.list('suppliers');

    root.append(pageHeader({
      eyebrow: 'MALİYET YÖNETİMİ',
      title: 'Bütçe ve satın alma',
      description: 'Her harcamayı kaydet; bütçe kullanımı, kategori dağılımı ve tedarikçi performansı otomatik hesaplanır.',
      actions: [
        button('CSV', {
          iconName: 'download',
          title: 'Satın almaları CSV indir',
          onClick: () => downloadCSV(`${safeFilename(store.state.project.name)}-harcamalar-${todayISO()}.csv`, [
            { label: 'Tarih', value: (row) => row.orderDate },
            { label: 'Kalem', value: (row) => row.title },
            { label: 'Kategori', value: (row) => row.category },
            { label: 'Tedarikçi', value: (row) => supplierName(row.supplierId) },
            { label: 'Adet', value: (row) => row.qty },
            { label: `Birim fiyat (${currency})`, value: (row) => row.unitPrice },
            { label: `Kargo (${currency})`, value: (row) => row.shipping },
            { label: `Toplam (${currency})`, value: (row) => purchaseTotal(row) },
            { label: 'Durum', value: (row) => labelOf(PURCHASE_STATUS, row.status) },
            { label: 'Teslim', value: (row) => row.deliveryDate },
            { label: 'Sipariş no', value: (row) => row.orderNo },
            { label: 'Not', value: (row) => row.note },
          ], purchases),
        }),
        button('Tedarikçi', { iconName: 'truck', onClick: () => openSupplierForm() }),
        button('Harcama ekle', { iconName: 'plus', variant: 'primary', onClick: () => openPurchaseForm() }),
      ],
    }));

    root.append(overview(currency));

    root.append(h('div', { class: 'tabs-row' }, segmented([
      ['harcamalar', `Harcamalar (${purchases.length})`],
      ['grafikler', 'Grafikler'],
      ['tedarikciler', `Tedarikçiler (${suppliers.length})`],
    ], view.tab, (tab) => {
      view.tab = tab;
      refresh();
    }, 'Bütçe görünümü')));

    if (view.tab === 'grafikler') {
      const categories = spendingByCategory();
      const monthly = monthlySpending();
      const cumulative = cumulativeSpending();
      const b = budgetMetrics();
      if (!categories.length) {
        root.append(emptyState({ iconName: 'wallet', title: 'Grafik için harcama yok', text: '"Sipariş verildi" veya "Teslim alındı" durumundaki harcamalar grafiklere yansır.' }));
      } else {
        const grid = h('div', { class: 'dash-grid' });
        grid.append(
          card({ title: 'Kümülatif harcama', eyebrow: 'ZAMAN İÇİNDE', className: 'span-7', body: lineChart([{ label: 'Kümülatif harcama', points: cumulative, area: true }], { title: 'Kümülatif harcama', format: money, formatValue: (value) => fmtMoney(value, currency), refLine: b.limit ? { value: b.limit, label: 'Bütçe sınırı' } : null }) }),
          card({ title: 'Kategoriye göre', eyebrow: 'DAĞILIM', className: 'span-5', body: donut(categories.slice(0, 7).concat(categories.length > 7 ? [{ label: 'Diğer', value: sum(categories.slice(7), (c) => c.value) }] : []), { title: 'Kategoriye göre harcama', format: money }) }),
          card({ title: 'Aylık harcama', eyebrow: 'AY AY', className: 'span-7', body: barChart(monthly, { title: 'Aylık harcama', format: money }) }),
          card({
            title: 'Tedarikçiye göre',
            eyebrow: 'İLK 6',
            className: 'span-5',
            body: (() => {
              const bySupplier = [...groupBy(purchases.filter((p) => p.status === 'teslim' || p.status === 'siparis'), (p) => supplierName(p.supplierId) || 'Belirtilmemiş')]
                .map(([label, list]) => ({ label, value: sum(list, purchaseTotal) }))
                .sort((x, y) => y.value - x.value)
                .slice(0, 6);
              const max = Math.max(...bySupplier.map((item) => item.value), 1);
              return meterList(bySupplier.map((item) => ({ label: item.label, value: item.value, max, text: money(item.value), color: 'var(--s3)' })));
            })(),
          }),
        );
        root.append(grid);
      }
    } else if (view.tab === 'tedarikciler') {
      const stats = (supplier) => {
        const list = purchases.filter((purchase) => purchase.supplierId === supplier.id && purchase.status !== 'iade');
        const delivered = list.filter((purchase) => purchase.orderDate && purchase.deliveryDate);
        return {
          count: list.length,
          total: sum(list.filter((p) => p.status !== 'planlandi'), purchaseTotal),
          lead: delivered.length ? sum(delivered, (p) => Math.max(0, daysBetween(p.orderDate, p.deliveryDate))) / delivered.length : null,
          last: list.map((p) => p.orderDate).filter(Boolean).sort().at(-1),
        };
      };
      root.append(dataTable({
        caption: 'Tedarikçiler',
        rows: suppliers,
        sortState: view.supSort,
        onSort: (sort) => {
          view.supSort = sort;
          refresh();
        },
        onRowClick: (row) => openSupplierForm(row),
        columns: [
          { key: 'name', label: 'Tedarikçi', className: 'col-main', render: (row) => h('div', { class: 'cell-main' }, h('strong', {}, row.name), row.contact ? h('span', { class: 'cell-sub' }, row.contact) : null) },
          { key: 'rating', label: 'Puan', render: (row) => (row.rating ? h('span', { class: 'stars', 'aria-label': `${row.rating}/5` }, '★'.repeat(Number(row.rating)) + '☆'.repeat(5 - Number(row.rating))) : null) },
          { key: 'count', label: 'Sipariş', align: 'right', sort: (row) => stats(row).count, render: (row) => h('span', { class: 'num' }, String(stats(row).count)) },
          { key: 'total', label: 'Toplam', align: 'right', sort: (row) => stats(row).total, render: (row) => h('span', { class: 'num' }, fmtMoney(stats(row).total, currency)) },
          { key: 'lead', label: 'Ort. teslim', align: 'right', hideSm: true, sort: (row) => stats(row).lead, render: (row) => (stats(row).lead === null ? null : h('span', { class: 'num' }, `${fmtNumber(stats(row).lead, 1)} gün`)) },
          { key: 'last', label: 'Son sipariş', hideSm: true, sort: (row) => stats(row).last, render: (row) => (stats(row).last ? fmtDate(stats(row).last) : null) },
          { key: 'url', label: '', sortable: false, className: 'col-actions', render: (row) => (row.url ? h('a', { class: 'btn btn--ghost btn--sm btn--icon', href: row.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${row.name} web sitesi` }, icon('external', 16)) : null) },
        ],
        empty: emptyState({ iconName: 'truck', title: 'Tedarikçi yok', text: 'Tedarikçi ekleyince sipariş sayısı, toplam tutar ve ortalama teslim süresi hesaplanır.', actions: [button('Tedarikçi ekle', { iconName: 'plus', variant: 'primary', onClick: () => openSupplierForm() })] }),
      }));
    } else {
      const categories = [...new Set(purchases.map((p) => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
      root.append(toolbar(
        searchInput(view.search, (value) => {
          view.search = value;
          refresh();
        }, 'Kalem, tedarikçi, sipariş no ara…'),
        selectFilter('Durum', [['all', 'Tüm durumlar'], ...PURCHASE_STATUS.map(([value, label]) => [value, label])], view.status, (value) => {
          view.status = value;
          refresh();
        }),
        selectFilter('Kategori', [['all', 'Tüm kategoriler'], ...categories.map((c) => [c, c])], view.category, (value) => {
          view.category = value;
          refresh();
        }),
      ));
      const rows = purchases.filter((p) => (view.status === 'all' || p.status === view.status) && (view.category === 'all' || p.category === view.category));
      const visibleTotal = sum(rows.filter((p) => p.status !== 'iade'), purchaseTotal);
      root.append(dataTable({
        caption: 'Satın almalar',
        rows,
        search: view.search,
        searchFields: ['title', 'category', 'note', 'orderNo', (row) => supplierName(row.supplierId)],
        sortState: view.sort,
        onSort: (sort) => {
          view.sort = sort;
          refresh();
        },
        onRowClick: (row) => openPurchaseForm(row),
        rowClass: (row) => [row.id === params.id && 'is-highlight', row.status === 'iade' && 'is-muted'].filter(Boolean).join(' '),
        columns: [
          { key: 'orderDate', label: 'Tarih', render: (row) => h('span', { class: 'num nowrap' }, fmtDate(row.orderDate, true)) },
          { key: 'title', label: 'Kalem', className: 'col-main', render: (row) => h('div', { class: 'cell-main' }, h('strong', {}, row.title), h('span', { class: 'cell-sub' }, [row.category, supplierName(row.supplierId)].filter(Boolean).join(' · '))) },
          { key: 'qty', label: 'Adet', align: 'right', hideSm: true, render: (row) => h('span', { class: 'num' }, fmtNumber(row.qty ?? 1)) },
          { key: 'total', label: 'Tutar', align: 'right', sort: purchaseTotal, render: (row) => h('span', { class: 'num strong' }, fmtMoney(purchaseTotal(row), currency)) },
          { key: 'status', label: 'Durum', sort: (row) => PURCHASE_STATUS.findIndex(([key]) => key === row.status), render: (row) => badge(labelOf(PURCHASE_STATUS, row.status), toneOf(PURCHASE_STATUS, row.status)) },
          {
            key: 'actions',
            label: '',
            sortable: false,
            className: 'col-actions',
            render: (row) => h('div', { class: 'row-actions' },
              row.status === 'siparis' ? button('', {
                iconName: 'check',
                variant: 'ghost',
                size: 'sm',
                title: 'Teslim alındı olarak işaretle',
                onClick: () => {
                  store.update('purchases', row.id, { status: 'teslim', deliveryDate: row.deliveryDate || todayISO() }, row.title);
                  toast(`${row.title} teslim alındı.`, { type: 'success' });
                },
              }) : null,
              button('', { iconName: 'edit', variant: 'ghost', size: 'sm', title: 'Düzenle', onClick: () => openPurchaseForm(row) }),
            ),
          },
        ],
        empty: emptyState({ iconName: 'cart', title: 'Henüz harcama yok', text: 'Aldığın her parçayı kaydet: tutar, tedarikçi, sipariş ve teslim tarihi.', actions: [button('Harcama ekle', { iconName: 'plus', variant: 'primary', onClick: () => openPurchaseForm() })] }),
      }));
      if (rows.length) root.append(h('p', { class: 'table-total' }, 'Görünen toplam (iade hariç): ', h('strong', {}, fmtMoney(visibleTotal, currency))));
    }

    if (params.yeni) {
      openPurchaseForm();
      history.replaceState(null, '', '#/butce');
    }
  },
};
