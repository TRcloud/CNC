// Üniversite sunumuna uygun proje raporu: yazdır / PDF olarak kaydet, Excel çalışma kitabı.
import { h, fmtMoney, fmtNumber, fmtDate, fmtHours, todayISO, safeFilename, sum } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { pageHeader, button, toast } from '../ui.js';
import { donut, lineChart, barChart, gantt } from '../charts.js';
import { prepareMarkdownForPrint, renderMarkdown } from '../markdown.js';
import {
  budgetMetrics, spendingByCategory, cumulativeSpending, monthlySpending, inventoryMetrics, overallProgress, phaseProgress,
  logMetrics, testMetrics, issueMetrics, purchaseTotal, inventoryEstimate, supplierName, labelOf,
  INVENTORY_STATUS, PURCHASE_STATUS, TASK_STATUS, PRIORITY, TEST_TYPES, TEST_RESULT, ISSUE_STATUS, SEVERITY, evaluateTest,
} from '../model.js';
import { downloadXLSX } from '../export.js';

const SECTIONS = [
  ['ozet', 'Proje özeti'],
  ['ilerleme', 'İlerleme ve aşamalar'],
  ['butce', 'Bütçe ve maliyet'],
  ['envanter', 'Malzeme listesi (BOM)'],
  ['testler', 'Test ve ölçüm sonuçları'],
  ['sorunlar', 'Sorunlar ve çözümler'],
  ['revizyonlar', 'Revizyon geçmişi'],
  ['gunluk', 'Mühendislik günlüğü'],
];
const view = { include: new Set(SECTIONS.map(([key]) => key)), logFull: false, showEmpty: false, from: '', to: '' };

function table(headers, rows, { numeric = [] } = {}) {
  if (!rows.length) return h('p', { class: 'muted' }, 'Kayıt yok.');
  return h('div', { class: 'r-table' }, h('table', {},
    h('thead', {}, h('tr', {}, headers.map((head, i) => h('th', { scope: 'col', class: numeric.includes(i) ? 'ta-right' : '' }, head)))),
    h('tbody', {}, rows.map((row) => h('tr', {}, row.map((cell, i) => h('td', { class: numeric.includes(i) ? 'ta-right num' : '' }, cell ?? '—'))))),
  ));
}

function inRange(date) {
  if (!date) return !view.from && !view.to;
  return (!view.from || date >= view.from) && (!view.to || date <= view.to);
}

export function workbookSheets() {
  const { project, inventory, purchases, suppliers, log, tasks, phases, tests, issues, revisions } = store.state;
  const c = project.currency;
  const phaseName = new Map(phases.map((p) => [p.id, p.name]));
  const b = budgetMetrics();
  return [
    {
      name: 'Özet',
      columns: [{ label: 'Alan', value: (r) => r[0] }, { label: 'Değer', value: (r) => r[1] }],
      rows: [
        ['Proje', project.name], ['Öğrenci / ekip', [project.owner, project.team].filter(Boolean).join(', ')], ['Üniversite', project.university],
        ['Bölüm', project.department], ['Ders', project.course], ['Danışman', project.advisor], ['Başlangıç', project.startDate], ['Hedef teslim', project.targetDate],
        ['Genel ilerleme (%)', overallProgress() === null ? '' : Math.round(overallProgress() * 100)],
        [`Bütçe sınırı (${c})`, b.limit || ''], [`Harcanan (${c})`, b.spent], [`Öngörülen toplam (${c})`, b.forecast],
        ['Toplam çalışma (saat)', Math.round((logMetrics().totalMinutes / 60) * 10) / 10], ['Rapor tarihi', todayISO()],
      ],
    },
    {
      name: 'Envanter',
      columns: [
        { label: 'Parça', value: (r) => r.name }, { label: 'Kategori', value: (r) => r.category }, { label: 'Adet', value: (r) => r.qty },
        { label: 'Durum', value: (r) => labelOf(INVENTORY_STATUS, r.status) }, { label: `Birim fiyat (${c})`, value: (r) => r.unitPrice ?? null, money: true },
        { label: `Tutar (${c})`, value: (r) => (r.unitPrice ? inventoryEstimate(r) : null), money: true }, { label: 'Tedarikçi', value: (r) => supplierName(r.supplierId) },
        { label: 'Teknik özellik', value: (r) => r.spec }, { label: 'Not', value: (r) => r.note },
      ],
      rows: inventory,
    },
    {
      name: 'Satın alma',
      columns: [
        { label: 'Sipariş tarihi', value: (r) => r.orderDate }, { label: 'Kalem', value: (r) => r.title }, { label: 'Kategori', value: (r) => r.category },
        { label: 'Tedarikçi', value: (r) => supplierName(r.supplierId) }, { label: 'Adet', value: (r) => r.qty ?? 1 },
        { label: `Birim fiyat (${c})`, value: (r) => r.unitPrice, money: true }, { label: `Kargo (${c})`, value: (r) => r.shipping ?? null, money: true },
        { label: `Toplam (${c})`, value: purchaseTotal, money: true }, { label: 'Durum', value: (r) => labelOf(PURCHASE_STATUS, r.status) },
        { label: 'Teslim tarihi', value: (r) => r.deliveryDate }, { label: 'Sipariş no', value: (r) => r.orderNo }, { label: 'Not', value: (r) => r.note },
      ],
      rows: [...purchases].sort((x, y) => String(x.orderDate).localeCompare(String(y.orderDate))),
    },
    {
      name: 'Tedarikçiler',
      columns: [{ label: 'Ad', value: (r) => r.name }, { label: 'Web', value: (r) => r.url }, { label: 'İletişim', value: (r) => r.contact }, { label: 'Puan', value: (r) => (r.rating ? Number(r.rating) : null) }, { label: 'Not', value: (r) => r.note }],
      rows: suppliers,
    },
    {
      name: 'Görevler',
      columns: [
        { label: 'Görev', value: (r) => r.title }, { label: 'Aşama', value: (r) => phaseName.get(r.phaseId) }, { label: 'Durum', value: (r) => labelOf(TASK_STATUS, r.status) },
        { label: 'Öncelik', value: (r) => labelOf(PRIORITY, r.priority) }, { label: 'Bitiş', value: (r) => r.due }, { label: 'Tamamlanma', value: (r) => r.doneAt }, { label: 'Not', value: (r) => r.note },
      ],
      rows: tasks,
    },
    {
      name: 'Aşamalar',
      columns: [{ label: 'Aşama', value: (r) => r.name }, { label: 'Başlangıç', value: (r) => r.start }, { label: 'Hedef', value: (r) => r.end }, { label: 'İlerleme (%)', value: (r) => Math.round(phaseProgress(r).fraction * 100) }],
      rows: phases,
    },
    {
      name: 'Testler',
      columns: [
        { label: 'Tarih', value: (r) => r.date }, { label: 'Test', value: (r) => r.title }, { label: 'Tür', value: (r) => labelOf(TEST_TYPES, r.type) }, { label: 'Eksen', value: (r) => r.axis },
        { label: 'Hedef', value: (r) => r.expected ?? null }, { label: 'Ölçülen', value: (r) => r.measured ?? null }, { label: 'Birim', value: (r) => r.unit },
        { label: 'Tolerans', value: (r) => r.tolerance ?? null }, { label: 'Sapma', value: (r) => evaluateTest(r).deviation }, { label: 'Sonuç', value: (r) => labelOf(TEST_RESULT, r.result) },
        { label: 'Önerilen steps/mm', value: (r) => r.suggestedSteps ?? null }, { label: 'Not', value: (r) => r.note },
      ],
      rows: tests,
    },
    {
      name: 'Sorunlar',
      columns: [
        { label: 'Tarih', value: (r) => r.date }, { label: 'Başlık', value: (r) => r.title }, { label: 'Durum', value: (r) => labelOf(ISSUE_STATUS, r.status) },
        { label: 'Önem', value: (r) => labelOf(SEVERITY, r.severity) }, { label: 'GRBL kodu', value: (r) => r.grblCode }, { label: 'Belirti', value: (r) => r.symptom },
        { label: 'Neden', value: (r) => r.cause }, { label: 'Çözüm', value: (r) => r.solution }, { label: 'Çözüm tarihi', value: (r) => r.resolvedDate },
      ],
      rows: issues,
    },
    {
      name: 'Revizyonlar',
      columns: [{ label: 'Kod', value: (r) => r.code }, { label: 'Tarih', value: (r) => r.date }, { label: 'Başlık', value: (r) => r.title }, { label: 'Neden', value: (r) => r.reason }, { label: 'Değişiklikler', value: (r) => r.changes }, { label: 'Etkilenen', value: (r) => r.affected }],
      rows: revisions,
    },
    {
      name: 'Günlük',
      columns: [{ label: 'Tarih', value: (r) => r.date }, { label: 'Başlık', value: (r) => r.title }, { label: 'Süre (saat)', value: (r) => (r.minutes ? Math.round((r.minutes / 60) * 100) / 100 : null) }, { label: 'Aşama', value: (r) => phaseName.get(r.phaseId) }, { label: 'Etiketler', value: (r) => r.tags }, { label: 'İçerik', value: (r) => r.body }],
      rows: [...log].sort((x, y) => String(x.date).localeCompare(String(y.date))),
    },
  ];
}

function buildReport() {
  const { project, inventory, purchases, log, phases, tasks, tests, issues, revisions } = store.state;
  const c = project.currency;
  const money = (v) => fmtMoney(v, c);
  const b = budgetMetrics();
  const inv = inventoryMetrics();
  const progress = overallProgress();
  const lm = logMetrics();
  const tm = testMetrics();
  const im = issueMetrics();
  const doc = h('article', { class: 'report' });
  const hasContent = {
    ozet: true, ilerleme: phases.length || tasks.length, butce: b.limit || purchases.length,
    envanter: inventory.length, testler: tests.some((item) => inRange(item.date)),
    sorunlar: issues.some((item) => inRange(item.date)), revizyonlar: revisions.length,
    gunluk: log.some((item) => inRange(item.date)),
  };
  let n = 0;
  const section = (key, title, ...content) => {
    if (!view.include.has(key) || (!view.showEmpty && !hasContent[key])) return;
    n++;
    doc.append(h('section', { class: 'r-section' }, h('h2', {}, h('span', { class: 'r-num' }, String(n).padStart(2, '0')), title), content));
  };

  doc.append(h('header', { class: 'r-cover' },
    h('div', { class: 'r-cover-band' }, h('span', {}, 'PROJE RAPORU'), h('span', {}, fmtDate(todayISO()))),
    h('h1', {}, project.name || 'CNC Makinesi Projesi'),
    project.description ? h('p', { class: 'r-lead' }, project.description) : null,
    h('dl', { class: 'r-meta' },
      [['Hazırlayan', project.owner], ['Ekip', project.team], ['Üniversite', project.university], ['Bölüm', project.department], ['Ders', project.course], ['Danışman', project.advisor],
        ['Kurulum', project.setup], ['Proje süresi', [project.startDate && fmtDate(project.startDate), project.targetDate && fmtDate(project.targetDate)].filter(Boolean).join(' → ')]]
        .filter(([, value]) => value)
        .map(([label, value]) => h('div', {}, h('dt', {}, label), h('dd', {}, value))),
    ),
  ));

  section('ozet', 'Proje özeti',
    h('div', { class: 'r-kpis' },
      [['Genel ilerleme', progress === null ? '—' : `%${Math.round(progress * 100)}`],
        ['Harcanan', money(b.spent)],
        ['Bütçe kullanımı', b.usage === null ? '—' : `%${fmtNumber(b.usage * 100, 0)}`],
        ['Parça hazırlığı', inv.readiness === null ? '—' : `%${Math.round(inv.readiness * 100)}`],
        ['Toplam çalışma', fmtHours(lm.totalMinutes)],
        ['Test başarısı', tm.passRate === null ? '—' : `%${Math.round(tm.passRate * 100)} (${tm.passed}/${tm.judged})`],
        ['Sorunlar', `${im.total - im.open} çözüldü / ${im.open} açık`],
        ['Revizyon', String(revisions.length)]].map(([label, value]) => h('div', {}, h('span', {}, label), h('strong', {}, value))),
    ),
  );

  section('ilerleme', 'İlerleme ve aşamalar',
    phases.length ? gantt(phases.map((p) => ({ label: p.name, start: p.start, end: p.end, progress: phaseProgress(p).fraction, done: phaseProgress(p).fraction >= 1 }))) : null,
    table(['Aşama', 'Başlangıç', 'Hedef', 'Görev', 'İlerleme'], phases.map((p) => {
      const pp = phaseProgress(p);
      return [p.name, p.start ? fmtDate(p.start) : '—', p.end ? fmtDate(p.end) : '—', pp.total ? `${pp.done}/${pp.total}` : '—', `%${Math.round(pp.fraction * 100)}`];
    }), { numeric: [3, 4] }),
  );

  const categories = spendingByCategory();
  section('butce', 'Bütçe ve maliyet',
    h('div', { class: 'r-kpis r-kpis--4' },
      [['Bütçe sınırı', b.limit ? money(b.limit) : '—'], ['Teslim alınan', money(b.delivered)], ['Siparişte', money(b.ordered)], ['Öngörülen toplam', money(b.forecast)]]
        .map(([label, value]) => h('div', {}, h('span', {}, label), h('strong', {}, value)))),
    categories.length ? h('div', { class: 'r-charts' },
      donut(categories, { title: 'Kategoriye göre harcama', format: money }),
      lineChart([{ label: 'Kümülatif harcama', points: cumulativeSpending(), area: true }], { title: 'Kümülatif harcama', format: (v) => fmtMoney(v, c, true), formatValue: (v) => fmtMoney(v, c), refLine: b.limit ? { value: b.limit, label: 'Bütçe' } : null, height: 220 }),
    ) : null,
    monthlySpending().length > 1 ? barChart(monthlySpending(), { title: 'Aylık harcama', format: (v) => fmtMoney(v, c, true), height: 180 }) : null,
    table(['Tarih', 'Kalem', 'Kategori', 'Tedarikçi', 'Durum', 'Tutar'],
      purchases.filter((p) => p.status !== 'iade' && inRange(p.orderDate)).sort((x, y) => String(x.orderDate).localeCompare(String(y.orderDate)))
        .map((p) => [fmtDate(p.orderDate, true), p.title, p.category, supplierName(p.supplierId), labelOf(PURCHASE_STATUS, p.status), money(purchaseTotal(p))]), { numeric: [5] }),
    purchases.length ? h('p', { class: 'r-total' }, 'Toplam (iade hariç): ', h('strong', {}, money(sum(purchases.filter((p) => p.status !== 'iade' && inRange(p.orderDate)), purchaseTotal)))) : null,
  );

  section('envanter', 'Malzeme listesi (BOM)',
    table(['Parça', 'Kategori', 'Adet', 'Durum', 'Birim', 'Tutar'],
      inventory.map((i) => [i.name, i.category, fmtNumber(i.qty ?? 0), labelOf(INVENTORY_STATUS, i.status), i.unitPrice ? money(i.unitPrice) : '—', i.unitPrice ? money(inventoryEstimate(i)) : '—']), { numeric: [2, 4, 5] }),
  );

  section('testler', 'Test ve ölçüm sonuçları',
    table(['Tarih', 'Test', 'Eksen', 'Hedef', 'Ölçülen', 'Sapma', 'Sonuç'],
      tests.filter((t) => inRange(t.date)).sort((x, y) => String(x.date).localeCompare(String(y.date))).map((t) => {
        const e = evaluateTest(t);
        return [fmtDate(t.date, true), t.title, t.axis || '—', t.expected ?? '—', t.measured ?? '—', e.deviation === null ? '—' : `${fmtNumber(e.deviation, 4)} ${t.unit ?? ''}`, labelOf(TEST_RESULT, t.result)];
      }), { numeric: [3, 4, 5] }),
  );

  section('sorunlar', 'Sorunlar ve çözümler',
    issues.filter((i) => inRange(i.date)).length
      ? issues.filter((i) => inRange(i.date)).map((i) => h('div', { class: 'r-issue' },
        h('h3', {}, i.title, h('small', {}, ` · ${labelOf(ISSUE_STATUS, i.status)} · ${labelOf(SEVERITY, i.severity)}${i.grblCode ? ` · ${i.grblCode}` : ''}`)),
        h('p', {}, h('strong', {}, 'Belirti: '), i.symptom),
        i.cause ? h('p', {}, h('strong', {}, 'Neden: '), i.cause) : null,
        i.solution ? h('div', {}, h('strong', {}, 'Çözüm:'), renderMarkdown(i.solution)) : null,
      ))
      : h('p', { class: 'muted' }, 'Kayıt yok.'),
  );

  section('revizyonlar', 'Revizyon geçmişi',
    table(['Kod', 'Tarih', 'Başlık', 'Neden'], [...revisions].sort((x, y) => String(x.date).localeCompare(String(y.date))).map((r) => [r.code, fmtDate(r.date, true), r.title, r.reason])),
  );

  const entries = log.filter((e) => inRange(e.date)).sort((x, y) => String(x.date).localeCompare(String(y.date)));
  section('gunluk', 'Mühendislik günlüğü',
    h('p', { class: 'muted' }, `${entries.length} kayıt · ${fmtHours(sum(entries, (e) => e.minutes))}`),
    view.logFull
      ? entries.map((e) => h('div', { class: 'r-log' }, h('h3', {}, `${fmtDate(e.date)} · ${e.title}`, e.minutes ? h('small', {}, ` · ${fmtHours(e.minutes)}`) : null), renderMarkdown(e.body)))
      : table(['Tarih', 'Başlık', 'Süre', 'Etiketler'], entries.map((e) => [fmtDate(e.date, true), e.title, e.minutes ? fmtHours(e.minutes) : '—', (e.tags ?? []).join(', ')])),
  );

  doc.append(h('footer', { class: 'r-foot' }, `${project.name} · CNC Rehberi Atölye ile oluşturuldu · ${fmtDate(todayISO())}`));
  return doc;
}

export default {
  id: 'rapor',
  title: 'Rapor',
  icon: 'file',
  render(root, { refresh }) {
    root.append(pageHeader({
      eyebrow: 'RAPORLAMA',
      title: 'Proje raporu',
      description: 'Bölümleri seç, önizle; "Yazdır / PDF" ile tarayıcının "PDF olarak kaydet" seçeneğini kullan. Excel çalışma kitabı tüm verileri ayrı sayfalarda içerir.',
      actions: [
        button('Excel (.xlsx)', {
          iconName: 'sheet',
          onClick: () => {
            try {
              downloadXLSX(`${safeFilename(store.state.project.name)}-rapor-${todayISO()}.xlsx`, workbookSheets());
              toast('Excel çalışma kitabı indirildi.', { type: 'success' });
            } catch (error) {
              console.error(error);
              toast(`Excel oluşturulamadı: ${error.message}`, { type: 'error' });
            }
          },
        }),
        button('Yazdır / PDF', { iconName: 'print', variant: 'primary', onClick: async (event) => {
          const control = event.currentTarget;
          control.disabled = true;
          try {
            await prepareMarkdownForPrint(root);
            if (root.isConnected) window.print();
          } finally {
            control.disabled = false;
          }
        } }),
      ],
    }));

    const { project, tests, log } = store.state;
    const measurements = tests.filter((test) => inRange(test.date) && Number.isFinite(test.measured)).length;
    const photoEntries = log.filter((entry) => inRange(entry.date) && /!\[[^\]]*\]\(dosya:/i.test(entry.body ?? '')).length;
    const preparation = [
      ['Proje adı', project.name?.trim() && project.name !== 'CNC Makinesi Projesi' ? project.name : 'Ayarlar’dan proje adını yazabilirsin.', '#/ayarlar'],
      ['Danışman', project.advisor?.trim() || 'Ayarlar’dan danışman bilgisi ekleyebilirsin.', '#/ayarlar'],
      ['Ölçümler', !view.include.has('testler') ? 'Test ve ölçüm bölümü kapalı.' : measurements ? `${measurements} ölçüm bu tarih aralığında.` : 'Bu tarih aralığında ölçüm kaydı yok.', '#/testler'],
      ['Günlük fotoğrafları', !view.include.has('gunluk') || !view.logFull ? 'Fotoğraflar için günlük bölümünü ve tam metin seçeneğini aç.' : photoEntries ? `${photoEntries} günlük kaydında arşiv fotoğrafı bağlantısı var.` : 'Bu tarih aralığında fotoğraflı kayıt yok.', '#/gunluk'],
    ];
    root.append(h('details', { class: 'report-preparation no-print', open: true },
      h('summary', {}, 'Sunum öncesi kontrol'),
      h('ul', {}, preparation.map(([label, description, href]) =>
        h('li', {}, h('a', { href }, label), h('span', {}, description)))),
    ));

    root.append(h('div', { class: 'report-options no-print' },
      h('fieldset', {}, h('legend', {}, 'Bölümler'),
        h('div', { class: 'option-grid' }, SECTIONS.map(([key, label]) => h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: view.include.has(key), onchange: (event) => {
            if (event.target.checked) view.include.add(key);
            else view.include.delete(key);
            refresh();
          } }),
          h('span', {}, label))))),
      h('fieldset', {}, h('legend', {}, 'Seçenekler'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: view.showEmpty, onchange: (event) => {
          view.showEmpty = event.target.checked;
          refresh();
        } }), h('span', {}, 'Boş bölümleri göster')),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: view.logFull, onchange: (event) => {
          view.logFull = event.target.checked;
          refresh();
        } }), h('span', {}, 'Günlük metni ve ekli fotoğraflar')),
        h('div', { class: 'date-range' },
          h('label', {}, h('span', {}, 'Başlangıç'), h('input', { type: 'date', value: view.from, onchange: (event) => {
            view.from = event.target.value;
            refresh();
          } })),
          h('label', {}, h('span', {}, 'Bitiş'), h('input', { type: 'date', value: view.to, onchange: (event) => {
            view.to = event.target.value;
            refresh();
          } })),
        ),
        h('p', { class: 'muted small' }, icon('alert', 12), ' Tarih aralığı günlük, test, sorun ve harcama tablolarına uygulanır.'),
      ),
    ));

    root.append(h('div', { class: 'report-paper' }, buildReport()));
  },
};
