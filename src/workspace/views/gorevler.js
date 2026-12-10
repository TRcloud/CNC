// Görev yönetimi (kanban) ve proje aşamaları (ilerleme + zaman çizelgesi).
import { h, fmtDate, relativeDays, todayISO } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { pageHeader, button, card, emptyState, formDialog, deleteWithUndo, toast, segmented, searchInput, toolbar, selectFilter, badge, confirmDialog } from '../ui.js';
import { gantt, meterList } from '../charts.js';
import { TASK_STATUS, PRIORITY, labelOf, toneOf, phaseProgress, overallProgress, SUGGESTED_PHASES, chapterOptions } from '../model.js';
import { chapterUrl } from '../../data/chapters.js';

const view = { tab: 'pano', search: '', phase: 'all' };

export async function openTaskForm(task, defaults = {}) {
  const phases = store.list('phases');
  const values = await formDialog({
    title: task ? 'Görevi düzenle' : 'Görev ekle',
    wide: true,
    values: task ?? { status: 'yapilacak', priority: 'orta', ...defaults },
    fields: [
      { name: 'title', label: 'Görev', required: true, span: 2, placeholder: 'ör. X ekseni sürücüsünün Vref değerini ayarla' },
      { name: 'status', label: 'Durum', type: 'select', options: TASK_STATUS },
      { name: 'priority', label: 'Öncelik', type: 'select', options: PRIORITY.map(([v, l]) => [v, l]) },
      { name: 'phaseId', label: 'Aşama', type: 'select', options: [['', '—'], ...phases.map((p) => [p.id, p.name])] },
      { name: 'due', label: 'Bitiş tarihi', type: 'date' },
      { name: 'chapter', label: 'İlgili rehber bölümü', type: 'select', options: chapterOptions },
      { name: 'estimate', label: 'Tahmini süre (saat)', type: 'number', min: 0 },
      { name: 'note', label: 'Not / alt adımlar', type: 'textarea', rows: 4, span: 2, placeholder: '- [ ] alt adım' },
    ],
    onDelete: task ? () => deleteWithUndo(store, 'tasks', task, task.title) : null,
  });
  if (!values) return null;
  if (task) {
    const patch = { ...values };
    if (values.status === 'bitti' && task.status !== 'bitti') patch.doneAt = todayISO();
    if (values.status !== 'bitti') patch.doneAt = null;
    return store.update('tasks', task.id, patch, values.title);
  }
  return store.add('tasks', { ...values, doneAt: values.status === 'bitti' ? todayISO() : null }, values.title);
}

export async function openPhaseForm(phase) {
  const values = await formDialog({
    title: phase ? 'Aşamayı düzenle' : 'Aşama ekle',
    values: phase ?? {},
    fields: [
      { name: 'name', label: 'Aşama adı', required: true, span: 2 },
      { name: 'start', label: 'Başlangıç', type: 'date' },
      { name: 'end', label: 'Hedef bitiş', type: 'date', validate: (value, all) => (value && all.start && value < all.start ? 'Hedef, başlangıçtan önce olamaz.' : '') },
      { name: 'done', label: 'Bu aşama tamamlandı (görevlerden bağımsız)', type: 'checkbox', span: 2 },
      { name: 'note', label: 'Açıklama / teslimat', type: 'textarea', rows: 3, span: 2 },
    ],
    onDelete: phase ? async () => {
      const linked = store.list('tasks').filter((task) => task.phaseId === phase.id);
      const removed = await deleteWithUndo(store, 'phases', phase, phase.name);
      if (removed && linked.length) toast(`${linked.length} görev aşamasız kaldı.`, { type: 'info' });
    } : null,
  });
  if (!values) return null;
  if (phase) return store.update('phases', phase.id, values, values.name);
  return store.add('phases', { ...values, order: store.list('phases').length }, values.name);
}

async function addSuggestedPhases() {
  const existing = new Set(store.list('phases').map((p) => p.name));
  const missing = SUGGESTED_PHASES.filter((name) => !existing.has(name));
  if (!missing.length) {
    toast('Önerilen aşamaların hepsi zaten ekli.');
    return;
  }
  const ok = await confirmDialog(`${missing.length} aşama eklenecek: ${missing.join(', ')}.`, {
    title: 'Önerilen aşamalar',
    confirmText: 'Ekle',
    detail: 'Rehberin kurulum sırasına göre hazırlanmıştır; adlarını ve tarihlerini sonradan düzenleyebilirsin.',
  });
  if (!ok) return;
  // add() başa eklediği için ters sırada ekle → liste doğru sırada kalır
  const base = store.list('phases').length;
  [...missing].reverse().forEach((name, i) => store.add('phases', { name, order: base + missing.length - 1 - i }, name));
  sortPhases();
  toast(`${missing.length} aşama eklendi.`, { type: 'success' });
}

function sortPhases() {
  const ordered = [...store.list('phases')].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  store.reorder('phases', ordered.map((p) => p.id));
}

function movePhase(phase, direction) {
  const list = [...store.list('phases')];
  const index = list.findIndex((p) => p.id === phase.id);
  const target = index + direction;
  if (target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
  list.forEach((p, i) => (p.order = i));
  store.reorder('phases', list.map((p) => p.id));
}

function taskCard(task, phaseName, { onMove }) {
  const today = todayISO();
  const late = task.due && task.status !== 'bitti' && task.due < today;
  const checklist = (task.note ?? '').match(/- \[( |x)\]/gi) ?? [];
  const checked = checklist.filter((item) => /x/i.test(item)).length;
  const el = h('article', {
    class: ['task', `prio-${task.priority}`, task.status === 'bitti' && 'is-done'],
    draggable: 'true',
    tabindex: 0,
    'data-id': task.id,
    'aria-label': `${task.title}, ${labelOf(TASK_STATUS, task.status)}`,
    ondragstart: (event) => {
      event.dataTransfer.setData('text/plain', task.id);
      event.dataTransfer.effectAllowed = 'move';
      el.classList.add('is-dragging');
    },
    ondragend: () => el.classList.remove('is-dragging'),
    onclick: (event) => {
      if (!event.target.closest('button, a')) openTaskForm(task);
    },
    onkeydown: (event) => {
      if (event.key === 'Enter') openTaskForm(task);
      if (event.altKey && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault();
        onMove(task, event.key === 'ArrowRight' ? 1 : -1);
      }
    },
  },
  h('div', { class: 'task-top' },
    h('span', { class: ['prio-dot', `tone-${toneOf(PRIORITY, task.priority)}`], title: `Öncelik: ${labelOf(PRIORITY, task.priority)}` }),
    h('strong', {}, task.title),
  ),
  h('div', { class: 'task-meta' },
    phaseName ? h('span', { class: 'chip chip--static' }, phaseName) : null,
    task.chapter ? h('a', { class: 'chip chip--static chip--link', href: chapterUrl(task.chapter) }, `§${task.chapter}`) : null,
    checklist.length ? h('span', { class: 'task-check' }, icon('checklist', 13), `${checked}/${checklist.length}`) : null,
    task.due ? h('span', { class: ['task-due', late && 'is-late'] }, icon('calendar', 13), task.status === 'bitti' ? fmtDate(task.due, true) : relativeDays(task.due)) : null,
  ),
  h('div', { class: 'task-move' },
    h('button', { type: 'button', class: 'icon-btn icon-btn--xs', 'aria-label': 'Önceki sütuna taşı', title: 'Önceki sütun (Alt+←)', onclick: () => onMove(task, -1) }, icon('left', 14)),
    h('button', { type: 'button', class: 'icon-btn icon-btn--xs', 'aria-label': 'Sonraki sütuna taşı', title: 'Sonraki sütun (Alt+→)', onclick: () => onMove(task, 1) }, icon('right', 14)),
  ));
  return el;
}

function setStatus(task, status) {
  if (task.status === status) return;
  store.update('tasks', task.id, { status, doneAt: status === 'bitti' ? todayISO() : null }, task.title);
  if (status === 'bitti') toast(`✓ ${task.title}`, { type: 'success', timeout: 2000 });
}

export default {
  id: 'gorevler',
  title: 'Görevler',
  icon: 'kanban',
  render(root, { params, refresh }) {
    const tasks = store.list('tasks');
    const phases = store.list('phases');
    const phaseName = new Map(phases.map((p) => [p.id, p.name]));
    const progress = overallProgress();

    root.append(pageHeader({
      eyebrow: 'İLERLEME TAKİBİ',
      title: 'Görevler ve aşamalar',
      description: progress === null ? 'Projeyi aşamalara böl, görevleri sürükleyerek ilerlet.' : `Genel ilerleme %${Math.round(progress * 100)} · ${tasks.filter((t) => t.status === 'bitti').length}/${tasks.length} görev tamamlandı`,
      actions: [
        button('Aşama', { iconName: 'milestone', onClick: () => openPhaseForm() }),
        button('Görev ekle', { iconName: 'plus', variant: 'primary', onClick: () => openTaskForm(null, view.phase !== 'all' ? { phaseId: view.phase } : {}) }),
      ],
    }));

    root.append(h('div', { class: 'tabs-row' }, segmented([
      ['pano', 'Pano'],
      ['asamalar', `Aşamalar (${phases.length})`],
    ], view.tab, (tab) => {
      view.tab = tab;
      refresh();
    }, 'Görünüm')));

    if (view.tab === 'asamalar') {
      if (!phases.length) {
        root.append(emptyState({
          iconName: 'milestone',
          title: 'Henüz aşama yok',
          text: 'Aşamalar ilerlemeyi ölçmenin temelidir. Rehberin kurulum sırasına göre hazırlanmış aşamaları ekleyebilir veya kendin oluşturabilirsin.',
          actions: [button('Önerilen aşamaları ekle', { iconName: 'milestone', variant: 'primary', onClick: addSuggestedPhases }), button('Boş aşama', { iconName: 'plus', onClick: () => openPhaseForm() })],
        }));
        return;
      }
      const today = todayISO();
      root.append(card({
        title: 'Zaman çizelgesi',
        eyebrow: 'GANTT',
        body: gantt(phases.map((phase) => {
          const p = phaseProgress(phase);
          return { label: phase.name, start: phase.start, end: phase.end, progress: p.fraction, done: p.fraction >= 1, late: phase.end && phase.end < today && p.fraction < 1 };
        })),
      }));
      const list = h('ol', { class: 'phase-list' });
      phases.forEach((phase, index) => {
        const p = phaseProgress(phase);
        const late = phase.end && phase.end < today && p.fraction < 1;
        list.append(h('li', { class: ['phase', p.fraction >= 1 && 'is-done', late && 'is-late'] },
          h('span', { class: 'phase-num' }, String(index + 1).padStart(2, '0')),
          h('div', { class: 'phase-body' },
            h('div', { class: 'phase-head' },
              h('strong', {}, phase.name),
              p.fraction >= 1 ? badge('Tamamlandı', 'ok', 'check') : late ? badge('Gecikti', 'danger', 'clock') : null,
            ),
            h('p', { class: 'phase-dates' }, phase.start || phase.end ? `${phase.start ? fmtDate(phase.start) : '?'} → ${phase.end ? fmtDate(phase.end) : '?'}` : 'Tarih yok', ' · ', p.total ? `${p.done}/${p.total} görev` : 'görev yok'),
            meterList([{ label: 'İlerleme', value: p.fraction * 100, max: 100, text: `%${Math.round(p.fraction * 100)}`, color: p.fraction >= 1 ? 'var(--green)' : 'var(--s1)' }]),
            phase.note ? h('p', { class: 'muted small' }, phase.note) : null,
          ),
          h('div', { class: 'phase-actions' },
            button('', { iconName: 'up', variant: 'ghost', size: 'sm', title: 'Yukarı taşı', onClick: () => movePhase(phase, -1) }),
            button('', { iconName: 'down', variant: 'ghost', size: 'sm', title: 'Aşağı taşı', onClick: () => movePhase(phase, 1) }),
            button('', { iconName: 'plus', variant: 'ghost', size: 'sm', title: 'Bu aşamaya görev ekle', onClick: () => openTaskForm(null, { phaseId: phase.id }) }),
            button('', { iconName: 'edit', variant: 'ghost', size: 'sm', title: 'Düzenle', onClick: () => openPhaseForm(phase) }),
          ),
        ));
      });
      root.append(list);
      root.append(h('p', { class: 'foot-note' }, button('Önerilen aşamalardan eksikleri ekle', { iconName: 'milestone', variant: 'ghost', size: 'sm', onClick: addSuggestedPhases })));
      return;
    }

    // Pano
    root.append(toolbar(
      searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Görev ara…'),
      phases.length ? selectFilter('Aşama', [['all', 'Tüm aşamalar'], ...phases.map((p) => [p.id, p.name]), ['none', 'Aşamasız']], view.phase, (value) => {
        view.phase = value;
        refresh();
      }) : null,
    ));

    if (!tasks.length) {
      root.append(emptyState({
        iconName: 'kanban',
        title: 'Görev yok',
        text: 'Görevleri dört sütunlu panoda sürükleyerek veya Alt+←/→ ile taşıyabilirsin.',
        actions: [button('Görev ekle', { iconName: 'plus', variant: 'primary', onClick: () => openTaskForm() }), !phases.length ? button('Önerilen aşamalar', { iconName: 'milestone', onClick: addSuggestedPhases }) : null].filter(Boolean),
      }));
    } else {
      const query = view.search.toLocaleLowerCase('tr');
      const visible = tasks.filter((task) => (!query || `${task.title} ${task.note ?? ''}`.toLocaleLowerCase('tr').includes(query))
        && (view.phase === 'all' || (view.phase === 'none' ? !task.phaseId : task.phaseId === view.phase)));
      const onMove = (task, direction) => {
        const index = TASK_STATUS.findIndex(([key]) => key === task.status);
        const next = TASK_STATUS[Math.max(0, Math.min(TASK_STATUS.length - 1, index + direction))][0];
        setStatus(task, next);
        requestAnimationFrame(() => document.querySelector(`.task[data-id="${task.id}"]`)?.focus());
      };
      const prioRank = { yuksek: 0, orta: 1, dusuk: 2 };
      const board = h('div', { class: 'board' });
      for (const [status, label] of TASK_STATUS) {
        const columnTasks = visible.filter((task) => task.status === status)
          .sort((a, b) => (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1) || (a.due || '9999').localeCompare(b.due || '9999'));
        const column = h('section', {
          class: ['column', `column--${status}`],
          'aria-label': label,
          ondragover: (event) => {
            event.preventDefault();
            column.classList.add('is-over');
          },
          ondragleave: (event) => {
            if (!column.contains(event.relatedTarget)) column.classList.remove('is-over');
          },
          ondrop: (event) => {
            event.preventDefault();
            column.classList.remove('is-over');
            const task = store.find('tasks', event.dataTransfer.getData('text/plain'));
            if (task) setStatus(task, status);
          },
        },
        h('header', { class: 'column-head' }, h('span', { class: 'column-title' }, label), h('span', { class: 'column-count' }, String(columnTasks.length)),
          h('button', { type: 'button', class: 'icon-btn icon-btn--xs', 'aria-label': `${label} sütununa görev ekle`, title: 'Görev ekle', onclick: () => openTaskForm(null, { status, ...(view.phase !== 'all' && view.phase !== 'none' ? { phaseId: view.phase } : {}) }) }, icon('plus', 14))),
        h('div', { class: 'column-body' }, columnTasks.length ? columnTasks.map((task) => taskCard(task, phaseName.get(task.phaseId), { onMove })) : h('p', { class: 'column-empty' }, 'Buraya sürükle')),
        );
        board.append(column);
      }
      root.append(board);
      root.append(h('p', { class: 'foot-note muted small' }, icon('keyboard', 13), ' Kartı sürükle-bırak ya da odaklanıp Alt+← / Alt+→ ile taşı. Enter: düzenle.'));
    }

    if (params.id) {
      const task = store.find('tasks', params.id);
      if (task) openTaskForm(task);
      history.replaceState(null, '', '#/gorevler');
    }
    if (params.yeni) {
      openTaskForm();
      history.replaceState(null, '', '#/gorevler');
    }
    if (params.asama) {
      view.tab = 'asamalar';
      history.replaceState(null, '', '#/gorevler');
      refresh();
    }
  },
};
