// Revizyon geçmişi: tasarım revizyonları, GRBL $$ ayar anlık görüntüleri (karşılaştırmalı) ve otomatik değişiklik akışı.
import { h, fmtDate, fmtDateTime, todayISO, matches } from '../util.js';
import { icon } from '../icons.js';
import { store, COLLECTION_LABELS } from '../store.js';
import { pageHeader, button, emptyState, formDialog, deleteWithUndo, segmented, searchInput, toolbar, toast, badge } from '../ui.js';
import { renderMarkdown } from '../markdown.js';
import grblChapter from '../../content/docs/bolumler/05-grbl-yukleme-ve-ayarlar.md?raw';

const view = { tab: 'revizyonlar', search: '', compareA: null, compareB: null };

/** GRBL ayar adları rehberin §5.3 tablosundan okunur (tek kaynak). */
const GRBL_NAMES = (() => {
  const names = {};
  for (const match of grblChapter.matchAll(/^\| `\$(\d+)(?:–\$(\d+))?` \| ([^|]+)\|/gm)) {
    const [, from, to, label] = match;
    if (to) {
      const axes = ['X', 'Y', 'Z'];
      for (let n = Number(from), i = 0; n <= Number(to); n++, i++) names[n] = `${axes[i] ?? ''} ${label.trim().replace(/^X\/Y\/Z\s*/, '')}`.trim();
    } else {
      names[Number(from)] = label.trim();
    }
  }
  return names;
})();

export function parseGrblSettings(text) {
  const settings = {};
  for (const line of String(text).split(/\r?\n/)) {
    const match = line.trim().match(/^\$(\d+)\s*=\s*([-+]?\d*[.,]?\d+)/);
    if (match) settings[match[1]] = match[2].replace(',', '.');
  }
  return settings;
}

function nextRevisionCode() {
  const codes = store.list('revisions').map((r) => r.code).filter(Boolean);
  const letters = codes.map((code) => code.match(/REV\.?\s*([A-Z])/i)?.[1]?.toUpperCase()).filter(Boolean).sort();
  const last = letters.at(-1);
  return `REV ${last ? String.fromCharCode(Math.min(90, last.charCodeAt(0) + 1)) : 'A'}`;
}

export async function openRevisionForm(revision) {
  const values = await formDialog({
    title: revision ? 'Revizyonu düzenle' : 'Yeni revizyon',
    wide: true,
    values: revision ?? { code: nextRevisionCode(), date: todayISO() },
    fields: [
      { name: 'code', label: 'Kod', required: true, placeholder: 'REV B' },
      { name: 'date', label: 'Tarih', type: 'date', required: true },
      { name: 'title', label: 'Başlık', required: true, span: 2, placeholder: 'ör. Z ekseni T8 vidaya geçiş' },
      { name: 'reason', label: 'Neden?', type: 'textarea', rows: 2, span: 2 },
      { name: 'changes', label: 'Değişiklikler (Markdown)', type: 'markdown', rows: 6, span: 2, placeholder: '- Eski: …\n- Yeni: …\n- Etkilenen ayarlar: $102' },
      { name: 'affected', label: 'Etkilenen parçalar / ayarlar', type: 'tags', span: 2, placeholder: 'Z ekseni, $102, kaplin' },
    ],
    onDelete: revision ? () => deleteWithUndo(store, 'revisions', revision, `${revision.code} ${revision.title}`) : null,
  });
  if (!values) return null;
  if (revision) return store.update('revisions', revision.id, values, `${values.code} ${values.title}`);
  return store.add('revisions', values, `${values.code} ${values.title}`);
}

async function openGrblForm(snapshot) {
  const values = await formDialog({
    title: snapshot ? 'Ayar anlık görüntüsü' : 'GRBL ayarlarını kaydet',
    wide: true,
    values: snapshot ?? { date: todayISO() },
    fields: [
      { name: 'title', label: 'Etiket', required: true, placeholder: 'ör. Kalibrasyon sonrası' },
      { name: 'date', label: 'Tarih', type: 'date' },
      {
        name: 'raw',
        label: '$$ çıktısı',
        type: 'textarea',
        rows: 12,
        span: 2,
        required: true,
        placeholder: '$0=10\n$1=25\n$2=0\n…\n$132=…',
        help: 'Gönderici yazılımında (Candle, UGS…) $$ komutunu gönder ve çıktıyı yapıştır.',
        validate: (value) => (Object.keys(parseGrblSettings(value)).length ? '' : 'Metinde $N=değer biçiminde ayar bulunamadı.'),
      },
      { name: 'note', label: 'Not', type: 'textarea', rows: 2, span: 2 },
    ],
    onDelete: snapshot ? () => deleteWithUndo(store, 'grbl', snapshot, snapshot.title) : null,
  });
  if (!values) return null;
  values.settings = parseGrblSettings(values.raw);
  const saved = snapshot ? store.update('grbl', snapshot.id, values, values.title) : store.add('grbl', values, values.title);
  toast(`${Object.keys(values.settings).length} ayar kaydedildi.`, { type: 'success' });
  return saved;
}

function compareView(a, b) {
  const keys = [...new Set([...Object.keys(a?.settings ?? {}), ...Object.keys(b?.settings ?? {})])].sort((x, y) => Number(x) - Number(y));
  const changed = keys.filter((key) => a?.settings?.[key] !== b?.settings?.[key]);
  return h('div', { class: 'dt-wrap' },
    h('p', { class: 'muted small pad' }, changed.length ? `${changed.length} ayar farklı · değişenler vurgulandı` : 'İki anlık görüntü aynı.'),
    h('table', { class: 'dt dt--compact' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Ayar'), h('th', { scope: 'col' }, 'Anlamı (§5.3)'), h('th', { scope: 'col', class: 'ta-right' }, a?.title ?? '—'), h('th', { scope: 'col', class: 'ta-right' }, b?.title ?? '—'))),
      h('tbody', {}, keys.map((key) => {
        const diff = a?.settings?.[key] !== b?.settings?.[key];
        return h('tr', { class: diff ? 'is-diff' : '' },
          h('td', { 'data-label': 'Ayar' }, h('code', {}, `$${key}`)),
          h('td', { 'data-label': 'Anlamı' }, GRBL_NAMES[key] ?? h('span', { class: 'faint' }, '—')),
          h('td', { 'data-label': a?.title ?? 'A', class: 'ta-right num' }, a?.settings?.[key] ?? '—'),
          h('td', { 'data-label': b?.title ?? 'B', class: 'ta-right num' }, b?.settings?.[key] ?? '—', diff ? icon('activity', 13) : null),
        );
      })),
    ),
  );
}

export default {
  id: 'revizyonlar',
  title: 'Revizyonlar',
  icon: 'history',
  render(root, { refresh }) {
    const revisions = [...store.list('revisions')].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const snapshots = [...store.list('grbl')].sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.createdAt - a.createdAt);
    const activity = store.state.activity;

    root.append(pageHeader({
      eyebrow: 'REVİZYON GEÇMİŞİ',
      title: 'Revizyonlar ve ayar geçmişi',
      description: 'Tasarım değişikliklerini sürümle, GRBL ayarlarının anlık görüntülerini karşılaştır, tüm veri değişikliklerini izle.',
      actions: [
        button('$$ kaydet', { iconName: 'cpu', onClick: () => openGrblForm() }),
        button('Revizyon', { iconName: 'plus', variant: 'primary', onClick: () => openRevisionForm() }),
      ],
    }));

    root.append(h('div', { class: 'tabs-row' }, segmented([
      ['revizyonlar', `Tasarım revizyonları (${revisions.length})`],
      ['grbl', `GRBL ayarları (${snapshots.length})`],
      ['akis', 'Değişiklik akışı'],
    ], view.tab, (tab) => {
      view.tab = tab;
      refresh();
    }, 'Görünüm')));

    if (view.tab === 'grbl') {
      if (!snapshots.length) {
        root.append(emptyState({ iconName: 'cpu', title: 'Kayıtlı ayar yok', text: '$$ çıktısını yapıştırarak makinenin ayarlarını kaydet. Kalibrasyon öncesi ve sonrası görüntüleri yan yana karşılaştırabilirsin.', actions: [button('$$ çıktısını kaydet', { iconName: 'cpu', variant: 'primary', onClick: () => openGrblForm() })] }));
        return;
      }
      if (!snapshots.some((s) => s.id === view.compareA)) view.compareA = snapshots[1]?.id ?? snapshots[0].id;
      if (!snapshots.some((s) => s.id === view.compareB)) view.compareB = snapshots[0].id;
      const pick = (key, label) => h('label', { class: 'filter-select' }, h('span', { class: 'small muted' }, label),
        h('select', { onchange: (event) => {
          view[key] = event.target.value;
          refresh();
        } }, snapshots.map((s) => h('option', { value: s.id, selected: s.id === view[key] }, `${fmtDate(s.date, true)} · ${s.title}`))));
      root.append(h('div', { class: 'snapshot-row' }, snapshots.map((s) => h('div', { class: 'snapshot' },
        h('div', {}, h('strong', {}, s.title), h('span', { class: 'muted small' }, `${fmtDate(s.date)} · ${Object.keys(s.settings ?? {}).length} ayar`)),
        h('div', { class: 'row-actions' },
          button('', { iconName: 'copy', variant: 'ghost', size: 'sm', title: 'Ayarları panoya kopyala', onClick: async () => {
            try {
              await navigator.clipboard.writeText(Object.entries(s.settings).map(([k, v]) => `$${k}=${v}`).join('\n'));
              toast('Ayarlar panoya kopyalandı.', { type: 'success' });
            } catch {
              toast('Panoya kopyalanamadı.', { type: 'error' });
            }
          } }),
          button('', { iconName: 'edit', variant: 'ghost', size: 'sm', title: 'Düzenle', onClick: () => openGrblForm(s) }),
        ),
      ))));
      root.append(toolbar(icon('compare', 16), pick('compareA', 'Önce'), pick('compareB', 'Sonra')));
      root.append(compareView(store.find('grbl', view.compareA), store.find('grbl', view.compareB)));
      return;
    }

    if (view.tab === 'akis') {
      root.append(toolbar(searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Değişikliklerde ara…')));
      const events = activity.filter((event) => matches(event, view.search, ['label', 'action', (e) => COLLECTION_LABELS[e.coll]]));
      root.append(events.length
        ? h('ol', { class: 'timeline' }, events.slice(0, 200).map((event) => h('li', {},
          h('time', {}, fmtDateTime(event.ts)),
          h('span', { class: 'activity-coll' }, COLLECTION_LABELS[event.coll] ?? event.coll),
          h('span', {}, h('strong', {}, event.label || '—'), ` ${event.action}`),
        )))
        : emptyState({ iconName: 'history', title: 'Kayıt yok', text: 'Her ekleme, düzenleme ve silme burada otomatik listelenir (son 400 olay).' }));
      return;
    }

    if (!revisions.length) {
      root.append(emptyState({ iconName: 'history', title: 'Henüz revizyon yok', text: 'Makinede önemli bir değişiklik yaptığında (parça, eksen, ayar) revizyon aç: neyin, neden değiştiğini sürüm koduyla belgele. Raporda revizyon tablosu oluşur.', actions: [button('İlk revizyonu ekle (REV A)', { iconName: 'plus', variant: 'primary', onClick: () => openRevisionForm() })] }));
      return;
    }
    root.append(h('ol', { class: 'rev-list' }, revisions.map((rev) => h('li', { class: 'rev' },
      h('div', { class: 'rev-code' }, rev.code),
      h('div', { class: 'rev-body' },
        h('div', { class: 'rev-head' },
          h('div', {}, h('p', { class: 'eyebrow' }, fmtDate(rev.date)), h('h3', {}, rev.title)),
          button('', { iconName: 'edit', variant: 'ghost', size: 'sm', title: 'Düzenle', onClick: () => openRevisionForm(rev) }),
        ),
        rev.reason ? h('p', { class: 'muted' }, h('strong', {}, 'Neden: '), rev.reason) : null,
        rev.changes ? renderMarkdown(rev.changes) : null,
        rev.affected?.length ? h('div', { class: 'tag-row' }, rev.affected.map((tag) => badge(tag))) : null,
      ),
    ))));
  },
};
