// Kontrol paneli: projenin tek bakışta durumu.
import { h, fmtMoney, fmtNumber, fmtDate, fmtHours, relativeDays, fmtDateTime, todayISO } from '../util.js';
import { icon } from '../icons.js';
import { store, COLLECTION_LABELS, localStorageUsage, isStorageNearLimit } from '../store.js';
import { pageHeader, card, button, emptyState } from '../ui.js';
import { ring, meterList, donut, lineChart, heatmap } from '../charts.js';
import {
  budgetMetrics, spendingByCategory, cumulativeSpending, inventoryMetrics, overallProgress, phaseProgress,
  taskMetrics, logMetrics, testMetrics, issueMetrics, guideChecklistMetrics, labelOf, PRIORITY, toneOf,
} from '../model.js';
import { excerpt } from '../markdown.js';

function kpi({ label, value, sub, iconName, tone = 'neutral', href }) {
  const content = [
    h('div', { class: 'kpi-top' }, h('span', { class: 'kpi-label' }, label), h('span', { class: ['kpi-icon', `tone-${tone}`] }, icon(iconName, 16))),
    h('p', { class: 'kpi-value' }, value),
    sub ? h('p', { class: 'kpi-sub' }, sub) : null,
  ];
  return href ? h('a', { class: 'kpi', href }, content) : h('div', { class: 'kpi' }, content);
}

export default {
  id: 'panel',
  title: 'Panel',
  icon: 'dashboard',
  render(root, { navigate }) {
    const { project, phases, log, tasks, activity } = store.state;
    const currency = project.currency;
    const money = (value) => fmtMoney(value, currency, true);
    const budget = budgetMetrics();
    const inv = inventoryMetrics();
    const progress = overallProgress();
    const taskM = taskMetrics();
    const logM = logMetrics();
    const testM = testMetrics();
    const issueM = issueMetrics();
    const guide = guideChecklistMetrics();
    const isNew = !log.length && !tasks.length && !store.state.inventory.length && !store.state.purchases.length;

    const daysLeft = project.targetDate ? relativeDays(project.targetDate) : null;
    root.append(pageHeader({
      eyebrow: `PROJE PANELİ · ${fmtDate(todayISO())}`,
      title: project.name || 'CNC Makinesi Projesi',
      description: [project.university, project.course, project.owner].filter(Boolean).join(' · ') || 'Proje bilgilerini Ayarlar sayfasından ekleyebilirsin.',
      actions: [
        button('Günlük kaydı', { iconName: 'notebook', variant: 'primary', onClick: () => navigate('gunluk', { yeni: 1 }) }),
        button('Harcama', { iconName: 'plus', onClick: () => navigate('butce', { yeni: 1 }) }),
        button('Görev', { iconName: 'plus', onClick: () => navigate('gorevler', { yeni: 1 }) }),
      ],
    }));

    const storageWarning = h('div', {
      class: 'alert alert--warn',
      role: 'status',
      hidden: true,
    }, icon('alert', 18), h('span', {}, 'Veri alanı dolmak üzere, yedek al ve eski günlüğü arşivle.'));
    root.append(storageWarning);
    try {
      storageWarning.hidden = !isStorageNearLimit(localStorageUsage());
    } catch (error) {
      console.error('Atölye depolama kullanımı denetlenemedi.', error);
    }

    if (isNew) {
      root.append(h('section', { class: 'onboard' },
        h('div', {},
          h('p', { class: 'eyebrow' }, 'BAŞLARKEN'),
          h('h2', {}, 'Atölyen hazır — verilerin yalnızca bu tarayıcıda saklanır.'),
          h('p', { class: 'muted' }, 'Aşağıdaki adımlarla projeni kur. Rehberde "Bende var" işaretlediğin parçalar envantere aktarılabilir.'),
        ),
        h('ol', { class: 'onboard-steps' },
          h('li', {}, h('a', { href: '#/ayarlar' }, h('strong', {}, 'Proje bilgileri ve bütçe'), h('span', {}, 'Ad, üniversite, ders, danışman, bütçe sınırı'))),
          h('li', {}, h('a', { href: '#/envanter' }, h('strong', {}, 'Parça envanteri'), h('span', {}, `Rehberdeki ${guide.ownedParts ? `${guide.ownedParts} işaretli parçayla` : 'parça listesiyle'} başla`))),
          h('li', {}, h('a', { href: '#/gorevler' }, h('strong', {}, 'Aşamalar ve görevler'), h('span', {}, 'Önerilen proje aşamalarını ekle'))),
          h('li', {}, h('a', { href: '#/gunluk' }, h('strong', {}, 'İlk günlük kaydı'), h('span', {}, 'Bugün ne yaptın, ne ölçtün?'))),
        ),
      ));
    }

    // KPI şeridi
    root.append(h('div', { class: 'kpis' },
      h('a', { class: 'kpi kpi--ring', href: '#/gorevler' },
        ring(progress ?? 0, { label: 'Genel ilerleme' }),
        h('div', {},
          h('span', { class: 'kpi-label' }, 'Genel ilerleme'),
          h('p', { class: 'kpi-sub' }, progress === null ? 'Aşama veya görev ekle' : `${phases.length} aşama · ${taskM.done}/${taskM.total} görev`),
          daysLeft ? h('p', { class: 'kpi-sub' }, `Teslim: ${fmtDate(project.targetDate)} (${daysLeft})`) : null,
        ),
      ),
      kpi({
        label: 'Harcanan bütçe',
        value: money(budget.spent),
        sub: budget.limit ? `${fmtMoney(budget.limit, currency, true)} sınırın %${fmtNumber((budget.usage ?? 0) * 100, 0)}'i` : 'Bütçe sınırı tanımlı değil',
        iconName: 'wallet',
        tone: budget.usage > 1 ? 'danger' : budget.usage > 0.85 ? 'warn' : 'ok',
        href: '#/butce',
      }),
      kpi({
        label: 'Parça hazırlığı',
        value: inv.readiness === null ? '—' : `%${fmtNumber(inv.readiness * 100, 0)}`,
        sub: inv.total ? `${inv.ready}/${inv.total} kalem elde · ${inv.counts.siparis ?? 0} siparişte` : 'Envanter boş',
        iconName: 'package',
        tone: 'info',
        href: '#/envanter',
      }),
      kpi({
        label: 'Bu hafta çalışma',
        value: fmtHours(logM.thisWeek),
        sub: `${logM.entries} kayıt · toplam ${fmtHours(logM.totalMinutes)}${logM.streak > 1 ? ` · ${logM.streak} gün seri` : ''}`,
        iconName: 'clock',
        tone: 'accent',
        href: '#/gunluk',
      }),
      kpi({
        label: 'Açık sorunlar',
        value: String(issueM.open),
        sub: issueM.critical ? `${issueM.critical} kritik` : issueM.avgDays !== null ? `Ort. çözüm ${fmtNumber(issueM.avgDays, 1)} gün` : `${issueM.total} kayıt`,
        iconName: 'bug',
        tone: issueM.critical ? 'danger' : issueM.open ? 'warn' : 'ok',
        href: '#/sorunlar',
      }),
      kpi({
        label: 'Test başarı oranı',
        value: testM.passRate === null ? '—' : `%${fmtNumber(testM.passRate * 100, 0)}`,
        sub: `${testM.passed}/${testM.judged} değerlendirilen · ${testM.total} kayıt`,
        iconName: 'flask',
        tone: 'info',
        href: '#/testler',
      }),
    ));

    const grid = h('div', { class: 'dash-grid' });
    root.append(grid);

    // Aşamalar
    grid.append(card({
      title: 'Aşama ilerlemesi',
      eyebrow: 'İLERLEME',
      className: 'span-7',
      actions: button('Görevler', { iconName: 'right', variant: 'ghost', size: 'sm', onClick: () => navigate('gorevler') }),
      body: phases.length
        ? meterList(phases.map((phase, index) => {
          const p = phaseProgress(phase);
          return {
            label: `${String(index + 1).padStart(2, '0')} · ${phase.name}`,
            value: p.fraction * 100,
            max: 100,
            text: phase.done ? 'tamamlandı' : p.total ? `${p.done}/${p.total} görev` : 'görev yok',
            color: p.fraction >= 1 ? 'var(--green)' : 'var(--s1)',
          };
        }))
        : emptyState({ iconName: 'milestone', title: 'Henüz aşama yok', text: 'Projeyi aşamalara böl; görevler aşamaya bağlanınca ilerleme otomatik hesaplanır.', actions: [button('Aşama ekle', { iconName: 'plus', onClick: () => navigate('gorevler', { asama: 1 }) })] }),
    }));

    // Yaklaşan görevler
    const upcoming = tasks
      .filter((task) => task.status !== 'bitti')
      .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (b.priority === 'yuksek') - (a.priority === 'yuksek'))
      .slice(0, 6);
    grid.append(card({
      title: 'Sıradaki işler',
      eyebrow: taskM.overdue.length ? `${taskM.overdue.length} GECİKEN` : 'GÖREVLER',
      className: 'span-5',
      body: upcoming.length
        ? h('ul', { class: 'mini-list' }, upcoming.map((task) => h('li', {},
          h('a', { href: `#/gorevler?id=${task.id}` },
            h('span', { class: ['dot', `tone-${toneOf(PRIORITY, task.priority)}`] }),
            h('span', { class: 'mini-title' }, task.title),
            task.due ? h('span', { class: ['mini-meta', task.due < todayISO() && 'is-late'] }, relativeDays(task.due)) : h('span', { class: 'mini-meta' }, labelOf(PRIORITY, task.priority)),
          ),
        )))
        : emptyState({ iconName: 'kanban', title: 'Açık görev yok', text: 'Yeni görev eklediğinde burada görünür.' }),
    }));

    // Bütçe
    const categories = spendingByCategory();
    const cumulative = cumulativeSpending();
    grid.append(card({
      title: 'Bütçe ve harcama',
      eyebrow: budget.limit ? `KALAN ${fmtMoney(budget.remaining, currency, true)}` : 'BÜTÇE',
      className: 'span-7',
      actions: button('Bütçe', { iconName: 'right', variant: 'ghost', size: 'sm', onClick: () => navigate('butce') }),
      body: cumulative.length
        ? lineChart([{ label: 'Kümülatif harcama', points: cumulative, area: true, color: 'var(--s1)' }], {
          title: 'Kümülatif harcama',
          format: money,
          formatValue: (value) => fmtMoney(value, currency),
          refLine: budget.limit ? { value: budget.limit, label: 'Bütçe sınırı' } : null,
        })
        : emptyState({ iconName: 'wallet', title: 'Harcama kaydı yok', text: 'Satın aldığın parçaları kaydet; grafikler otomatik oluşur.' }),
    }));
    grid.append(card({
      title: 'Kategori dağılımı',
      eyebrow: 'HARCAMA',
      className: 'span-5',
      body: categories.length
        ? donut(categories.slice(0, 7).concat(categories.length > 7 ? [{ label: 'Diğer', value: categories.slice(7).reduce((a, b) => a + b.value, 0) }] : []), { title: 'Harcamanın kategorilere dağılımı', format: money })
        : h('p', { class: 'muted small' }, 'Kategorili harcama olduğunda dağılım burada görünür.'),
    }));

    // Çalışma takvimi
    grid.append(card({
      title: 'Çalışma takvimi',
      eyebrow: `SON 18 HAFTA · ${fmtHours(logM.totalMinutes)}`,
      className: 'span-7',
      body: heatmap(logM.byDay, { title: 'Günlük çalışma süreleri' }),
    }));

    // Rehber kontrol listeleri
    grid.append(card({
      title: 'Rehber kontrol listeleri',
      eyebrow: 'REHBERDEN',
      className: 'span-5',
      body: h('div', {},
        meterList([
          { label: 'İlk çalıştırma kontrol listesi', value: guide.checklistDone, max: guide.checklistTotal, color: 'var(--s3)' },
        ]),
        h('p', { class: 'muted small' },
          h('a', { href: '/#checklist-title' }, 'Kontrol listesine git'), ' · ', h('a', { href: '/baslangic/sihirbaz/' }, 'Motorlu CNC kurulumu')),
      ),
    }));

    // Son günlük kayıtları
    const recentLogs = [...log].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);
    grid.append(card({
      title: 'Son günlük kayıtları',
      eyebrow: 'MÜHENDİSLİK GÜNLÜĞÜ',
      className: 'span-7',
      actions: button('Tümü', { iconName: 'right', variant: 'ghost', size: 'sm', onClick: () => navigate('gunluk') }),
      body: recentLogs.length
        ? h('ul', { class: 'log-mini' }, recentLogs.map((entry) => h('li', {},
          h('a', { href: `#/gunluk?id=${entry.id}` },
            h('time', {}, fmtDate(entry.date, true)),
            h('div', {}, h('strong', {}, entry.title), h('p', {}, excerpt(entry.body, 120))),
            entry.minutes ? h('span', { class: 'mini-meta' }, fmtHours(entry.minutes)) : null,
          ))))
        : emptyState({ iconName: 'notebook', title: 'Günlük boş', text: 'Her çalışma oturumunu kısa bir notla kaydet.' }),
    }));

    // Etkinlik akışı
    grid.append(card({
      title: 'Son değişiklikler',
      eyebrow: 'OTOMATİK GEÇMİŞ',
      className: 'span-5',
      body: activity.length
        ? h('ul', { class: 'activity' }, activity.slice(0, 8).map((event) => h('li', {},
          h('span', { class: 'activity-coll' }, COLLECTION_LABELS[event.coll] ?? event.coll),
          h('span', { class: 'activity-text' }, h('strong', {}, event.label || '—'), ` ${event.action}`),
          h('time', {}, fmtDateTime(event.ts)),
        )))
        : h('p', { class: 'muted small' }, 'Henüz değişiklik yok.'),
    }));

    if (budget.limit && budget.forecastUsage > 1) {
      root.insertBefore(h('div', { class: 'alert alert--warn', role: 'status' }, icon('alert', 18),
        h('span', {}, `Öngörülen toplam maliyet (${fmtMoney(budget.forecast, currency)}) bütçe sınırını aşıyor. Planlanan alımları ve "Alınacak" kalemleri gözden geçir.`)), grid);
    }
    if (taskM.overdue.length) {
      root.insertBefore(h('div', { class: 'alert alert--danger', role: 'status' }, icon('clock', 18),
        h('span', {}, `${taskM.overdue.length} görevin teslim tarihi geçti: ${taskM.overdue.slice(0, 3).map((task) => task.title).join(', ')}${taskM.overdue.length > 3 ? '…' : ''}`)), grid);
    }
  },
};
