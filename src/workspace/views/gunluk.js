// Kişisel mühendislik günlüğü: Markdown not editörü, etiketler, süre, aşama, ek dosyalar.
import { h, fmtDate, fmtHours, todayISO, parseNumber, matches, groupBy, sum, safeFilename, download } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { pageHeader, button, emptyState, searchInput, selectFilter, toolbar, infoDialog, deleteWithUndo, toast, confirmDialog } from '../ui.js';
import { markdownEditor, renderMarkdown, excerpt } from '../markdown.js';
import { heatmap } from '../charts.js';
import { logMetrics } from '../model.js';

const DRAFT_KEY = 'cnc-atolye-gunluk-taslak';
const view = { search: '', tag: 'all', phase: 'all', selected: null };

function readDraft(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

export async function openLogEditor(entry, defaults = {}) {
  const draftKey = defaults.part ? `${DRAFT_KEY}-${encodeURIComponent(defaults.part)}` : DRAFT_KEY;
  const draft = !entry ? readDraft(draftKey) : null;
  let initial = entry ?? { date: todayISO(), title: '', minutes: null, tags: [], body: '', phaseId: '', ...defaults };
  if (draft && !entry && (draft.title || draft.body)) {
    const useDraft = await confirmDialog('Kaydedilmemiş bir günlük taslağın var. Kaldığın yerden devam edilsin mi?', {
      title: 'Taslak bulundu',
      confirmText: 'Taslağa devam et',
    });
    if (useDraft) initial = { ...initial, ...draft };
  }
  if (defaults.attachment && !String(initial.body ?? '').includes(defaults.attachment)) {
    initial.body = [initial.body, defaults.attachment].filter(Boolean).join('\n\n');
  }

  const phases = store.list('phases');
  const knownTags = [...new Set(store.list('log').flatMap((item) => item.tags ?? []))];
  const title = h('input', { type: 'text', class: 'log-title-input', placeholder: 'Başlık — ör. "Z ekseni steps/mm kalibrasyonu"', value: initial.title ?? '', 'aria-label': 'Başlık', required: true });
  const date = h('input', { type: 'date', value: initial.date ?? todayISO(), 'aria-label': 'Tarih' });
  const hours = h('input', { type: 'text', inputmode: 'decimal', placeholder: '1,5', value: initial.hours ?? (initial.minutes ? String(Math.round((initial.minutes / 60) * 100) / 100).replace('.', ',') : ''), 'aria-label': 'Süre (saat)' });
  const phase = h('select', { 'aria-label': 'Aşama' }, h('option', { value: '' }, 'Aşama yok'), phases.map((item) => h('option', { value: item.id, selected: item.id === initial.phaseId }, item.name)));
  const tagListId = `tags-${Date.now()}`;
  const tags = h('input', { type: 'text', placeholder: 'etiketler, virgülle', value: (initial.tags ?? []).join(', '), list: tagListId, 'aria-label': 'Etiketler' });
  const status = h('span', { class: 'draft-status', 'aria-live': 'polite' });

  let draftTimer;
  let draftPending = false;
  const saveDraft = () => {
    clearTimeout(draftTimer);
    if (!draftPending) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ title: title.value, date: date.value, hours: hours.value, body: editor.get(), tags: tags.value.split(',').map((t) => t.trim()).filter(Boolean), phaseId: phase.value }));
      draftPending = false;
      status.textContent = 'Taslak kaydedildi';
    } catch {
      status.textContent = 'Taslak kaydedilemedi';
    }
  };
  const scheduleDraft = () => {
    if (entry) return;
    draftPending = true;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 600);
  };

  const editor = markdownEditor({ value: initial.body ?? '', onChange: scheduleDraft, rows: 16, link: entry ? { coll: 'log', id: entry.id } : null });
  [title, date, hours, phase, tags].forEach((input) => input.addEventListener('input', scheduleDraft));

  const templates = [
    ['Çalışma oturumu', '## Amaç\n\n## Yapılanlar\n- \n\n## Ölçümler\n| Ölçüm | Hedef | Ölçülen | Not |\n|---|---|---|---|\n|  |  |  |  |\n\n## Sorunlar / gözlemler\n\n## Sonraki adım\n- [ ] \n'],
    ['Kalibrasyon', '## Eksen\n\n## Mevcut ayar\n`$100=`\n\n## Ölçüm\n- Hedef mesafe: \n- Ölçülen mesafe: \n\n## Sonuç (§5.5 formülü)\n\n'],
    ['Toplantı / danışman', '## Katılanlar\n\n## Konuşulanlar\n- \n\n## Kararlar\n- \n\n## Yapılacaklar\n- [ ] \n'],
  ];
  const templateBar = h('div', { class: 'template-bar' }, h('span', { class: 'muted small' }, 'Şablon:'),
    templates.map(([label, text]) => h('button', {
      type: 'button',
      class: 'chip',
      onclick: () => {
        editor.set(editor.get() ? `${editor.get()}\n\n${text}` : text);
        scheduleDraft();
        editor.focus();
      },
    }, label)));

  const body = h('div', { class: 'log-editor' },
    title,
    h('div', { class: 'log-meta-row' },
      h('label', {}, h('span', {}, 'Tarih'), date),
      h('label', {}, h('span', {}, 'Süre (saat)'), hours),
      h('label', {}, h('span', {}, 'Aşama'), phase),
      h('label', { class: 'grow' }, h('span', {}, 'Etiketler'), tags, h('datalist', { id: tagListId }, knownTags.map((tag) => h('option', { value: tag })))),
    ),
    templateBar,
    editor.element,
  );

  return new Promise((resolve) => {
    const saveBtn = button(entry ? 'Kaydet' : 'Günlüğe ekle', { iconName: 'save', variant: 'primary' });
    const cancelBtn = button('Kapat', {});
    const footer = [status, h('span', { class: 'spacer' }), cancelBtn, saveBtn];
    if (entry) footer.unshift(button('Sil', { iconName: 'trash', variant: 'ghost-danger', onClick: async () => {
      close();
      await deleteWithUndo(store, 'log', entry, entry.title);
      resolve(null);
    } }));
    const { close, dialog } = infoDialog(entry ? 'Günlük kaydını düzenle' : 'Yeni günlük kaydı', body, {
      footer,
      onClose: (value) => {
        saveDraft();
        window.removeEventListener('pagehide', saveDraft);
        resolve(value);
      },
    });
    window.addEventListener('pagehide', saveDraft);
    if (defaults.attachment) scheduleDraft();
    dialog.classList.add('modal--editor');
    setTimeout(() => (entry ? editor.focus() : title.focus()), 50);
    cancelBtn.addEventListener('click', () => {
      close();
      resolve(null);
    });
    saveBtn.addEventListener('click', () => {
      const minutesValue = parseNumber(hours.value);
      if (!title.value.trim()) {
        title.focus();
        title.setAttribute('aria-invalid', 'true');
        toast('Başlık gerekli.', { type: 'error' });
        return;
      }
      if (minutesValue !== null && (!Number.isFinite(minutesValue * 60) || minutesValue < 0)) {
        hours.focus();
        toast('Süreyi saat olarak gir (ör. 1,5).', { type: 'error' });
        return;
      }
      const data = {
        title: title.value.trim(),
        date: date.value || todayISO(),
        minutes: minutesValue ? Math.round(minutesValue * 60) : null,
        phaseId: phase.value,
        tags: [...new Set(tags.value.split(',').map((tag) => tag.trim()).filter(Boolean))],
        body: editor.get(),
      };
      const saved = entry ? store.update('log', entry.id, data, data.title) : store.add('log', data, data.title);
      if (!saved) {
        toast('Kayıt bulunamadı. Metni kopyalayarak yeni bir kayıt oluşturabilirsin.', { type: 'error' });
        return;
      }
      if (!store.flush()) {
        saveDraft();
        close(saved);
        return;
      }
      if (!entry) {
        draftPending = false;
        try { localStorage.removeItem(draftKey); } catch { /* Kayıt zaten saklandı. */ }
      }
      toast(entry ? 'Günlük kaydı güncellendi.' : 'Günlüğe eklendi.', { type: 'success' });
      view.selected = saved.id;
      close(saved);
    });
  });
}

function exportMarkdown(entries) {
  const phases = new Map(store.list('phases').map((p) => [p.id, p.name]));
  const text = [`# ${store.state.project.name} — Mühendislik günlüğü`, '']
    .concat([...entries].sort((a, b) => String(a.date).localeCompare(String(b.date))).map((entry) => [
      `## ${entry.date} · ${entry.title}`,
      [entry.minutes ? `Süre: ${fmtHours(entry.minutes)}` : '', phases.get(entry.phaseId) ? `Aşama: ${phases.get(entry.phaseId)}` : '', entry.tags?.length ? `Etiketler: ${entry.tags.join(', ')}` : ''].filter(Boolean).join(' · '),
      '',
      entry.body || '',
      '',
    ].join('\n')))
    .join('\n');
  download(`${safeFilename(store.state.project.name)}-gunluk.md`, text, 'text/markdown;charset=utf-8');
}

export default {
  id: 'gunluk',
  title: 'Günlük',
  icon: 'notebook',
  render(root, { params, refresh }) {
    if (params.yeni) {
      const part = params.parca?.trim().slice(0, 80);
      history.replaceState(null, '', '#/gunluk');
      openLogEditor(null, part ? { part, title: part, tags: [part] } : {});
    }
    const entries = [...store.list('log')].sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.createdAt - a.createdAt);
    const phases = store.list('phases');
    const phaseName = new Map(phases.map((p) => [p.id, p.name]));
    const metrics = logMetrics();
    if (params.id) {
      view.selected = params.id;
      view.search = '';
      view.tag = 'all';
      view.phase = 'all';
      history.replaceState(null, '', '#/gunluk');
    }

    root.append(pageHeader({
      eyebrow: 'KİŞİSEL ÇALIŞMA KAYITLARI',
      title: 'Mühendislik günlüğü',
      description: `${entries.length} kayıt · toplam ${fmtHours(metrics.totalMinutes)} çalışma${metrics.streak > 1 ? ` · ${metrics.streak} günlük seri` : ''}`,
      actions: [
        entries.length ? button('Markdown', { iconName: 'download', title: 'Tüm günlüğü .md olarak indir', onClick: () => exportMarkdown(entries) }) : null,
        button('Yeni kayıt', { iconName: 'plus', variant: 'primary', onClick: () => openLogEditor() }),
      ].filter(Boolean),
    }));

    if (!entries.length) {
      root.append(emptyState({
        iconName: 'notebook',
        title: 'Günlüğün boş',
        text: 'Her çalışma oturumunu kaydet: ne yaptın, ne ölçtün, ne öğrendin. Fotoğraf yapıştırabilir, §05 yazarak rehber bölümüne bağlanabilirsin.',
        actions: [button('İlk kaydı yaz', { iconName: 'plus', variant: 'primary', onClick: () => openLogEditor() })],
      }));
      return;
    }

    const tags = [...new Set(entries.flatMap((entry) => entry.tags ?? []))].sort((a, b) => a.localeCompare(b, 'tr'));
    root.append(h('details', { class: 'heat-panel' },
      h('summary', {}, icon('calendar', 16), 'Çalışma takvimi ve dağılım'),
      h('div', { class: 'heat-panel-body' },
        heatmap(metrics.byDay, { title: 'Günlük çalışma süreleri' }),
        h('ul', { class: 'tag-cloud' }, tags.map((tag) => {
          const count = entries.filter((entry) => entry.tags?.includes(tag)).length;
          return h('li', {}, h('button', { type: 'button', class: ['chip', view.tag === tag && 'is-active'], onclick: () => {
            view.tag = view.tag === tag ? 'all' : tag;
            refresh();
          } }, `#${tag}`, h('span', { class: 'chip-count' }, String(count))));
        })),
      ),
    ));

    root.append(toolbar(
      searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Günlükte ara…'),
      selectFilter('Etiket', [['all', 'Tüm etiketler'], ...tags.map((tag) => [tag, `#${tag}`])], view.tag, (value) => {
        view.tag = value;
        refresh();
      }),
      phases.length ? selectFilter('Aşama', [['all', 'Tüm aşamalar'], ...phases.map((p) => [p.id, p.name])], view.phase, (value) => {
        view.phase = value;
        refresh();
      }) : null,
    ));

    const filtered = entries.filter((entry) => matches(entry, view.search, ['title', 'body', 'tags'])
      && (view.tag === 'all' || entry.tags?.includes(view.tag))
      && (view.phase === 'all' || entry.phaseId === view.phase));
    if (!filtered.some((entry) => entry.id === view.selected)) view.selected = filtered[0]?.id ?? null;
    const selected = filtered.find((entry) => entry.id === view.selected);

    const monthFmt = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
    const list = h('nav', { class: 'log-list', 'aria-label': 'Günlük kayıtları' });
    for (const [month, items] of groupBy(filtered, (entry) => String(entry.date).slice(0, 7))) {
      const [y, m] = month.split('-').map(Number);
      list.append(h('p', { class: 'log-month' }, y ? monthFmt.format(new Date(y, m - 1, 1)) : 'Tarihsiz', h('span', {}, fmtHours(sum(items, (i) => i.minutes)))));
      for (const entry of items) {
        list.append(h('button', {
          type: 'button',
          class: ['log-item', entry.id === view.selected && 'is-active'],
          'aria-current': entry.id === view.selected ? 'true' : undefined,
          onclick: () => {
            view.selected = entry.id;
            refresh();
            if (window.matchMedia('(max-width: 900px)').matches) {
              requestAnimationFrame(() => document.querySelector('.log-reader')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
            }
          },
        },
        h('span', { class: 'log-item-date' }, h('b', {}, fmtDate(entry.date, true).split(' ')[0]), fmtDate(entry.date, true).split(' ').slice(1).join(' ')),
        h('span', { class: 'log-item-body' },
          h('strong', {}, entry.title),
          h('span', {}, excerpt(entry.body, 90) || 'İçerik yok'),
        ),
        entry.minutes ? h('span', { class: 'log-item-time' }, fmtHours(entry.minutes)) : null,
        ));
      }
    }
    if (!filtered.length) list.append(h('p', { class: 'muted small pad' }, 'Filtreye uyan kayıt yok.'));

    const reader = h('article', { class: 'log-reader' });
    if (selected) {
      reader.append(
        h('header', { class: 'log-reader-head' },
          h('div', {},
            h('p', { class: 'eyebrow' }, fmtDate(selected.date), selected.minutes ? ` · ${fmtHours(selected.minutes)}` : '', phaseName.get(selected.phaseId) ? ` · ${phaseName.get(selected.phaseId)}` : ''),
            h('h2', {}, selected.title),
            selected.tags?.length ? h('div', { class: 'tag-row' }, selected.tags.map((tag) => h('span', { class: 'chip chip--static' }, `#${tag}`))) : null,
          ),
          h('div', { class: 'row-actions' },
            button('Düzenle', { iconName: 'edit', onClick: () => openLogEditor(selected) }),
            button('', { iconName: 'trash', variant: 'ghost-danger', title: 'Sil', onClick: () => deleteWithUndo(store, 'log', selected, selected.title) }),
          ),
        ),
        renderMarkdown(selected.body),
      );
    } else {
      reader.append(h('p', { class: 'muted' }, 'Bir kayıt seç.'));
    }
    root.append(h('div', { class: 'log-layout' }, list, reader));

  },
};
