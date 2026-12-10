// Sorun ve çözüm kayıtları: belirti → neden → çözüm, GRBL kodu, ilgili rehber bölümü.
import { h, fmtDate, fmtNumber, todayISO, daysBetween, safeFilename } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { pageHeader, button, dataTable, searchInput, selectFilter, toolbar, emptyState, formDialog, deleteWithUndo, badge, infoDialog, toast } from '../ui.js';
import { ISSUE_STATUS, SEVERITY, ISSUE_CATEGORIES, labelOf, toneOf, chapterOptions, issueMetrics } from '../model.js';
import { renderMarkdown } from '../markdown.js';
import { chapterUrl } from '../../data/chapters.js';
import { downloadCSV } from '../export.js';

const view = { search: '', status: 'open', category: 'all', sort: { key: 'date', dir: 'desc' } };

export async function openIssueForm(issue, defaults = {}) {
  const values = await formDialog({
    title: issue ? 'Sorunu düzenle' : 'Sorun kaydı',
    wide: true,
    values: issue ?? { date: todayISO(), status: 'acik', severity: 'orta', ...defaults },
    fields: [
      { name: 'title', label: 'Kısa başlık', required: true, span: 2, placeholder: 'ör. Homing sırasında ALARM:9' },
      { name: 'status', label: 'Durum', type: 'select', options: ISSUE_STATUS.map(([v, l]) => [v, l]) },
      { name: 'severity', label: 'Önem', type: 'select', options: SEVERITY.map(([v, l]) => [v, l]) },
      { name: 'category', label: 'Alan', datalist: ISSUE_CATEGORIES },
      { name: 'grblCode', label: 'GRBL kodu', placeholder: 'ALARM:1, error:9…', help: 'Anlamı için rehberdeki §16 sözlüğüne bakılır.' },
      { name: 'date', label: 'Fark edildiği tarih', type: 'date' },
      { name: 'resolvedDate', label: 'Çözüldüğü tarih', type: 'date', validate: (value, all) => (value && all.date && value < all.date ? 'Çözüm tarihi, fark edilme tarihinden önce olamaz.' : '') },
      { name: 'chapter', label: 'İlgili rehber bölümü', type: 'select', options: chapterOptions },
      { name: 'symptom', label: 'Belirti — ne oldu?', type: 'textarea', rows: 3, span: 2, required: true },
      { name: 'cause', label: 'Kök neden', type: 'textarea', rows: 2, span: 2 },
      { name: 'solution', label: 'Çözüm / yapılan işlem (Markdown)', type: 'markdown', rows: 4, span: 2 },
      { name: 'prevention', label: 'Tekrarlanmaması için', type: 'textarea', rows: 2, span: 2 },
    ],
    onDelete: issue ? () => deleteWithUndo(store, 'issues', issue, issue.title) : null,
  });
  if (!values) return null;
  if (values.status === 'cozuldu' && !values.resolvedDate) values.resolvedDate = todayISO();
  if (values.status !== 'cozuldu') values.resolvedDate = values.resolvedDate || '';
  if (issue) return store.update('issues', issue.id, values, values.title);
  return store.add('issues', values, values.title);
}

function showIssue(issue) {
  const block = (title, content) => (content ? h('section', { class: 'issue-block' }, h('h3', {}, title), content) : null);
  const { close } = infoDialog(issue.title, h('div', { class: 'issue-detail' },
    h('div', { class: 'tag-row' },
      badge(labelOf(ISSUE_STATUS, issue.status), toneOf(ISSUE_STATUS, issue.status)),
      badge(`Önem: ${labelOf(SEVERITY, issue.severity)}`, toneOf(SEVERITY, issue.severity)),
      issue.category ? badge(issue.category) : null,
      issue.grblCode ? h('a', { class: 'badge badge--info', href: chapterUrl(16) }, issue.grblCode) : null,
      issue.chapter ? h('a', { class: 'badge badge--neutral', href: chapterUrl(issue.chapter) }, `§${issue.chapter}`) : null,
    ),
    h('p', { class: 'muted small' }, `Fark edildi: ${fmtDate(issue.date)}${issue.resolvedDate ? ` · Çözüldü: ${fmtDate(issue.resolvedDate)} (${daysBetween(issue.date, issue.resolvedDate)} gün)` : ''}`),
    block('Belirti', h('p', {}, issue.symptom)),
    block('Kök neden', issue.cause ? h('p', {}, issue.cause) : null),
    block('Çözüm', issue.solution ? renderMarkdown(issue.solution) : null),
    block('Önleme', issue.prevention ? h('p', {}, issue.prevention) : null),
  ), {
    footer: [
      issue.status !== 'cozuldu' ? button('Çözüldü olarak işaretle', {
        iconName: 'check',
        onClick: () => {
          store.update('issues', issue.id, { status: 'cozuldu', resolvedDate: issue.resolvedDate || todayISO() }, issue.title);
          toast('Sorun çözüldü olarak işaretlendi.', { type: 'success' });
          close();
        },
      }) : null,
      h('span', { class: 'spacer' }),
      button('Düzenle', { iconName: 'edit', variant: 'primary', onClick: () => {
        close();
        openIssueForm(issue);
      } }),
    ].filter(Boolean),
  });
}

export default {
  id: 'sorunlar',
  title: 'Sorunlar',
  icon: 'bug',
  render(root, { params, refresh }) {
    const issues = store.list('issues');
    const metrics = issueMetrics();
    root.append(pageHeader({
      eyebrow: 'SORUN VE ÇÖZÜM KAYITLARI',
      title: 'Sorun defteri',
      description: issues.length
        ? `${metrics.open} açık · ${issues.length - metrics.open} çözüldü${metrics.avgDays !== null ? ` · ortalama çözüm süresi ${fmtNumber(metrics.avgDays, 1)} gün` : ''}`
        : 'Karşılaştığın her arızayı belirti, neden ve çözümüyle kaydet; aynı hatayı ikinci kez araştırma.',
      actions: [
        h('a', { class: 'btn', href: chapterUrl(17) }, icon('book', 16), h('span', {}, 'Sorun giderme §17')),
        issues.length ? button('CSV', {
          iconName: 'download',
          onClick: () => downloadCSV(`${safeFilename(store.state.project.name)}-sorunlar-${todayISO()}.csv`, [
            { label: 'Tarih', value: (r) => r.date },
            { label: 'Başlık', value: (r) => r.title },
            { label: 'Durum', value: (r) => labelOf(ISSUE_STATUS, r.status) },
            { label: 'Önem', value: (r) => labelOf(SEVERITY, r.severity) },
            { label: 'Alan', value: (r) => r.category },
            { label: 'GRBL kodu', value: (r) => r.grblCode },
            { label: 'Belirti', value: (r) => r.symptom },
            { label: 'Neden', value: (r) => r.cause },
            { label: 'Çözüm', value: (r) => r.solution },
            { label: 'Çözüm tarihi', value: (r) => r.resolvedDate },
          ], issues),
        }) : null,
        button('Sorun kaydet', { iconName: 'plus', variant: 'primary', onClick: () => openIssueForm() }),
      ].filter(Boolean),
    }));

    const categories = [...new Set(issues.map((i) => i.category).filter(Boolean))];
    root.append(toolbar(
      searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Belirti, kod, çözüm ara…'),
      selectFilter('Durum', [['open', 'Açık + inceleniyor'], ['all', 'Tümü'], ...ISSUE_STATUS.map(([v, l]) => [v, l])], view.status, (value) => {
        view.status = value;
        refresh();
      }),
      categories.length ? selectFilter('Alan', [['all', 'Tüm alanlar'], ...categories.map((c) => [c, c])], view.category, (value) => {
        view.category = value;
        refresh();
      }) : null,
    ));

    const rows = issues.filter((issue) => (view.status === 'all' || (view.status === 'open' ? issue.status !== 'cozuldu' : issue.status === view.status))
      && (view.category === 'all' || issue.category === view.category));
    const severityRank = { kritik: 0, orta: 1, dusuk: 2 };
    root.append(dataTable({
      caption: 'Sorunlar',
      rows,
      search: view.search,
      searchFields: ['title', 'symptom', 'cause', 'solution', 'grblCode', 'category'],
      sortState: view.sort,
      onSort: (sort) => {
        view.sort = sort;
        refresh();
      },
      onRowClick: showIssue,
      rowClass: (row) => (row.id === params.id ? 'is-highlight' : ''),
      columns: [
        { key: 'date', label: 'Tarih', render: (r) => h('span', { class: 'num nowrap' }, fmtDate(r.date, true)) },
        { key: 'title', label: 'Sorun', className: 'col-main', render: (r) => h('div', { class: 'cell-main' }, h('strong', {}, r.title), h('span', { class: 'cell-sub clamp-2' }, r.symptom)) },
        { key: 'grblCode', label: 'Kod', hideSm: true, render: (r) => (r.grblCode ? h('code', {}, r.grblCode) : null) },
        { key: 'severity', label: 'Önem', sort: (r) => severityRank[r.severity] ?? 3, render: (r) => badge(labelOf(SEVERITY, r.severity), toneOf(SEVERITY, r.severity)) },
        { key: 'status', label: 'Durum', render: (r) => badge(labelOf(ISSUE_STATUS, r.status), toneOf(ISSUE_STATUS, r.status)) },
      ],
      empty: issues.length
        ? emptyState({ iconName: 'ok', title: 'Açık sorun yok', text: 'Tüm kayıtlı sorunlar çözülmüş. "Durum: Tümü" ile geçmişi görebilirsin.' })
        : emptyState({ iconName: 'bug', title: 'Sorun kaydı yok', text: 'Bir alarm veya beklenmedik davranışla karşılaştığında kaydet. GRBL kodunu yazarsan §16 sözlüğüne bağlanır.', actions: [button('Sorun kaydet', { iconName: 'plus', variant: 'primary', onClick: () => openIssueForm() })] }),
    }));

    if (params.id) {
      const issue = store.find('issues', params.id);
      if (issue) showIssue(issue);
      history.replaceState(null, '', '#/sorunlar');
    }
    if (params.yeni) {
      openIssueForm();
      history.replaceState(null, '', '#/sorunlar');
    }
  },
};
