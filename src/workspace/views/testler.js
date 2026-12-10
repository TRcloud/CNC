// Test ve ölçüm sonuçları: hedef/ölçülen/tolerans, otomatik geçti-kaldı, kalibrasyon önerisi (§5.5).
import { h, fmtDate, fmtNumber, todayISO, parseISODate, safeFilename, groupBy } from '../util.js';
import { store } from '../store.js';
import { pageHeader, button, card, dataTable, searchInput, selectFilter, toolbar, emptyState, formDialog, deleteWithUndo, badge } from '../ui.js';
import { lineChart, SERIES } from '../charts.js';
import { TEST_TYPES, TEST_RESULT, AXES, labelOf, toneOf, evaluateTest, calibratedSteps, testMetrics } from '../model.js';
import { downloadCSV } from '../export.js';

const view = { search: '', type: 'all', result: 'all', sort: { key: 'date', dir: 'desc' } };

export async function openTestForm(test, defaults = {}) {
  const values = await formDialog({
    title: test ? 'Testi düzenle' : 'Test / ölçüm kaydı',
    wide: true,
    values: test ?? { date: todayISO(), type: 'olcum', unit: 'mm', ...defaults },
    fields: [
      { name: 'title', label: 'Test adı', required: true, span: 2, placeholder: 'ör. X ekseni 100 mm hareket ölçümü' },
      { name: 'type', label: 'Tür', type: 'select', options: TEST_TYPES },
      { name: 'date', label: 'Tarih', type: 'date', required: true },
      { name: 'axis', label: 'Eksen', type: 'select', options: AXES },
      { name: 'unit', label: 'Birim', datalist: ['mm', 'V', 'A', '°', 'mm/dk', 'RPM', 'step/mm', '°C', 's'] },
      { name: 'expected', label: 'Hedef değer', type: 'number' },
      { name: 'measured', label: 'Ölçülen değer', type: 'number' },
      { name: 'tolerance', label: 'Tolerans (±)', type: 'number', min: 0, help: 'Girersen sonuç otomatik belirlenir.' },
      { name: 'currentSetting', label: 'Mevcut steps/mm ($100–$102)', type: 'number', min: 0, help: 'Kalibrasyon testlerinde öneri için.' },
      {
        name: 'preview',
        label: 'Hesaplanan',
        type: 'computed',
        span: 2,
        compute: (v) => {
          const evaluation = evaluateTest(v);
          const parts = [];
          if (evaluation.deviation !== null) parts.push(`Sapma: ${fmtNumber(evaluation.deviation, 4)} ${v.unit || ''}${evaluation.percent !== null ? ` (%${fmtNumber(evaluation.percent, 3)})` : ''}`);
          if (evaluation.auto) parts.push(`Sonuç: ${labelOf(TEST_RESULT, evaluation.auto)}`);
          const suggestion = v.type === 'kalibrasyon' ? calibratedSteps(v.currentSetting, v.expected, v.measured) : null;
          if (suggestion) parts.push(`Önerilen steps/mm: ${fmtNumber(suggestion, 3)} (§5.5)`);
          return parts.join(' · ') || 'Hedef ve ölçülen değeri gir.';
        },
      },
      { name: 'result', label: 'Sonuç (tolerans yoksa)', type: 'select', options: [['', 'Otomatik / belirtilmedi'], ...TEST_RESULT.map(([v, l]) => [v, l])] },
      { name: 'conditions', label: 'Koşullar / parametreler', placeholder: 'ör. F500, 1/16 mikro adım, 12 V' },
      { name: 'note', label: 'Not / gözlem', type: 'textarea', rows: 3, span: 2 },
    ],
    onDelete: test ? () => deleteWithUndo(store, 'tests', test, test.title) : null,
  });
  if (!values) return null;
  delete values.preview;
  const evaluation = evaluateTest(values);
  values.result = evaluation.auto ?? (values.result || 'kayit');
  const suggestion = values.type === 'kalibrasyon' ? calibratedSteps(values.currentSetting, values.expected, values.measured) : null;
  values.suggestedSteps = suggestion ? Number(suggestion.toFixed(3)) : null;
  if (test) return store.update('tests', test.id, values, values.title);
  return store.add('tests', values, values.title);
}

export default {
  id: 'testler',
  title: 'Testler',
  icon: 'flask',
  render(root, { params, refresh }) {
    const tests = store.list('tests');
    const metrics = testMetrics();

    root.append(pageHeader({
      eyebrow: 'ÖLÇÜM VE DOĞRULAMA',
      title: 'Test ve ölçüm sonuçları',
      description: metrics.total ? `${metrics.total} kayıt · başarı oranı ${metrics.passRate === null ? '—' : `%${fmtNumber(metrics.passRate * 100, 0)}`}` : 'Kalibrasyon, Vref, boyut ve güvenlik testlerini kaydet.',
      actions: [
        tests.length ? button('CSV', {
          iconName: 'download',
          onClick: () => downloadCSV(`${safeFilename(store.state.project.name)}-testler-${todayISO()}.csv`, [
            { label: 'Tarih', value: (r) => r.date },
            { label: 'Test', value: (r) => r.title },
            { label: 'Tür', value: (r) => labelOf(TEST_TYPES, r.type) },
            { label: 'Eksen', value: (r) => r.axis },
            { label: 'Hedef', value: (r) => r.expected },
            { label: 'Ölçülen', value: (r) => r.measured },
            { label: 'Birim', value: (r) => r.unit },
            { label: 'Tolerans', value: (r) => r.tolerance },
            { label: 'Sapma', value: (r) => evaluateTest(r).deviation },
            { label: 'Sapma %', value: (r) => evaluateTest(r).percent },
            { label: 'Sonuç', value: (r) => labelOf(TEST_RESULT, r.result) },
            { label: 'Önerilen steps/mm', value: (r) => r.suggestedSteps },
            { label: 'Koşullar', value: (r) => r.conditions },
            { label: 'Not', value: (r) => r.note },
          ], tests),
        }) : null,
        button('Kalibrasyon', { iconName: 'ruler', onClick: () => openTestForm(null, { type: 'kalibrasyon', unit: 'mm', axis: 'X', expected: 100 }) }),
        button('Test ekle', { iconName: 'plus', variant: 'primary', onClick: () => openTestForm() }),
      ].filter(Boolean),
    }));

    // Eksen bazında sapma grafiği (yüzde, ortak eksen)
    const precision = tests.filter((t) => t.axis && evaluateTest(t).percent !== null && parseISODate(t.date));
    if (precision.length >= 2) {
      const series = [...groupBy(precision, (t) => t.axis)].map(([axis, list]) => ({
        label: `${axis} ekseni`,
        color: SERIES[['X', 'Y', 'Z', 'A'].indexOf(axis)] ?? SERIES[4],
        points: list.map((t) => ({ x: parseISODate(t.date), y: Math.abs(evaluateTest(t).percent) })),
      }));
      root.append(card({
        title: 'Eksen sapması zaman içinde',
        eyebrow: '|SAPMA| %',
        body: lineChart(series, { title: 'Eksen bazında mutlak yüzde sapma', format: (v) => `%${fmtNumber(v, 3)}` }),
      }));
    }

    root.append(toolbar(
      searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Test ara…'),
      selectFilter('Tür', [['all', 'Tüm türler'], ...TEST_TYPES], view.type, (value) => {
        view.type = value;
        refresh();
      }),
      selectFilter('Sonuç', [['all', 'Tüm sonuçlar'], ...TEST_RESULT.map(([v, l]) => [v, l])], view.result, (value) => {
        view.result = value;
        refresh();
      }),
    ));

    const rows = tests.filter((t) => (view.type === 'all' || t.type === view.type) && (view.result === 'all' || t.result === view.result));
    root.append(dataTable({
      caption: 'Testler',
      rows,
      search: view.search,
      searchFields: ['title', 'note', 'conditions', 'axis', (r) => labelOf(TEST_TYPES, r.type)],
      sortState: view.sort,
      onSort: (sort) => {
        view.sort = sort;
        refresh();
      },
      onRowClick: (row) => openTestForm(row),
      rowClass: (row) => (row.id === params.id ? 'is-highlight' : ''),
      columns: [
        { key: 'date', label: 'Tarih', render: (r) => h('span', { class: 'num nowrap' }, fmtDate(r.date, true)) },
        { key: 'title', label: 'Test', className: 'col-main', render: (r) => h('div', { class: 'cell-main' }, h('strong', {}, r.title), h('span', { class: 'cell-sub' }, [labelOf(TEST_TYPES, r.type), r.axis && `${r.axis} ekseni`, r.conditions].filter(Boolean).join(' · '))) },
        { key: 'expected', label: 'Hedef', align: 'right', hideSm: true, render: (r) => (r.expected === null || r.expected === undefined ? null : h('span', { class: 'num' }, `${fmtNumber(r.expected, 4)} ${r.unit ?? ''}`)) },
        { key: 'measured', label: 'Ölçülen', align: 'right', render: (r) => (r.measured === null || r.measured === undefined ? null : h('span', { class: 'num' }, `${fmtNumber(r.measured, 4)} ${r.unit ?? ''}`)) },
        {
          key: 'deviation',
          label: 'Sapma',
          align: 'right',
          sort: (r) => Math.abs(evaluateTest(r).percent ?? 0),
          render: (r) => {
            const e = evaluateTest(r);
            if (e.deviation === null) return null;
            return h('span', { class: 'num' }, `${e.deviation > 0 ? '+' : ''}${fmtNumber(e.deviation, 4)}`, e.percent !== null ? h('small', { class: 'faint' }, ` %${fmtNumber(e.percent, 2)}`) : null);
          },
        },
        { key: 'result', label: 'Sonuç', render: (r) => badge(labelOf(TEST_RESULT, r.result), toneOf(TEST_RESULT, r.result)) },
        { key: 'suggestedSteps', label: 'Öneri', align: 'right', hideSm: true, render: (r) => (r.suggestedSteps ? h('code', { class: 'num', title: '§5.5: Mevcut × (Hedef ÷ Ölçülen)' }, `$10${['X', 'Y', 'Z'].indexOf(r.axis) >= 0 ? ['X', 'Y', 'Z'].indexOf(r.axis) : 'x'}=${fmtNumber(r.suggestedSteps, 3)}`) : null) },
      ],
      empty: emptyState({
        iconName: 'flask',
        title: 'Test kaydı yok',
        text: 'Örneğin 100 mm hareket komutu verip ölçtüğün gerçek mesafeyi gir; sapma ve yeni steps/mm değeri rehberdeki §5.5 formülüyle hesaplanır.',
        actions: [button('Kalibrasyon kaydı', { iconName: 'ruler', variant: 'primary', onClick: () => openTestForm(null, { type: 'kalibrasyon', unit: 'mm', axis: 'X', expected: 100 }) })],
      }),
    }));

    if (params.yeni) {
      openTestForm(null, params.yeni === 'kalibrasyon' ? { type: 'kalibrasyon', unit: 'mm', axis: 'X', expected: 100 } : {});
      history.replaceState(null, '', '#/testler');
    }
  },
};
