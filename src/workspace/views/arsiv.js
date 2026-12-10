// Fotoğraf ve dosya arşivi (IndexedDB). Sürükle-bırak yükleme, etiket, önizleme, kayıt bağlantısı.
import { h, fmtBytes, fmtDateTime, matches, download } from '../util.js';
import { icon } from '../icons.js';
import { store, COLLECTION_LABELS } from '../store.js';
import { pageHeader, button, emptyState, searchInput, selectFilter, toolbar, toast, confirmDialog, formDialog, infoDialog } from '../ui.js';
import { listFiles, addFile, deleteFile, updateFile, fileURL, forgetURL, requestPersistence } from '../files.js';
import { openLogEditor } from './gunluk.js';

const view = { search: '', type: 'all', files: null, loading: false, error: null };
const MAX_FILE = 50 * 1024 * 1024;

const kindOf = (file) => (file.type.startsWith('image/') ? 'image'
  : file.type === 'application/pdf' ? 'pdf'
    : /\.(nc|gcode|ngc|tap)$/i.test(file.name) ? 'gcode'
      : /\.(stl|step|stp|dxf|svg|kicad_pcb|f3d|fcstd)$/i.test(file.name) ? 'cad'
        : 'other');
const KIND_LABELS = { image: 'Fotoğraf', pdf: 'PDF', gcode: 'G-code', cad: 'CAD / çizim', other: 'Diğer' };

async function load(refresh) {
  if (view.loading) return;
  view.loading = true;
  try {
    view.files = await listFiles();
    view.error = null;
  } catch (error) {
    console.error(error);
    view.error = error.message;
    view.files = [];
  }
  view.loading = false;
  refresh();
}

async function upload(fileList, refresh) {
  const files = [...fileList];
  let ok = 0;
  for (const file of files) {
    if (file.size > MAX_FILE) {
      toast(`${file.name} 50 MB'tan büyük; arşive eklenmedi.`, { type: 'error' });
      continue;
    }
    try {
      await addFile(file);
      ok++;
    } catch (error) {
      console.error(error);
      toast(`${file.name} eklenemedi: ${error.name === 'QuotaExceededError' ? 'tarayıcı depolama alanı dolu' : error.message}`, { type: 'error' });
    }
  }
  if (ok) {
    toast(`${ok} dosya arşive eklendi.`, { type: 'success' });
    requestPersistence();
  }
  view.files = null;
  load(refresh);
}

async function editMeta(file, refresh) {
  const linkOptions = [['', '— bağlantı yok'],
    ...store.list('log').slice(0, 80).map((item) => [`log:${item.id}`, `Günlük · ${item.title}`]),
    ...store.list('issues').slice(0, 80).map((item) => [`issues:${item.id}`, `Sorun · ${item.title}`]),
    ...store.list('tests').slice(0, 80).map((item) => [`tests:${item.id}`, `Test · ${item.title}`]),
    ...store.list('purchases').slice(0, 80).map((item) => [`purchases:${item.id}`, `Satın alma · ${item.title}`]),
    ...store.list('revisions').slice(0, 80).map((item) => [`revisions:${item.id}`, `Revizyon · ${item.code} ${item.title}`])];
  const values = await formDialog({
    title: 'Dosya bilgileri',
    values: { name: file.name, tags: file.tags, note: file.note, link: file.link ? `${file.link.coll}:${file.link.id}` : '' },
    fields: [
      { name: 'name', label: 'Dosya adı', required: true, span: 2 },
      { name: 'tags', label: 'Etiketler', type: 'tags', span: 2, placeholder: 'montaj, z ekseni, fatura' },
      { name: 'link', label: 'İlgili kayıt', type: 'select', options: linkOptions, span: 2 },
      { name: 'note', label: 'Açıklama', type: 'textarea', rows: 3, span: 2 },
    ],
  });
  if (!values) return;
  const [coll, id] = values.link ? values.link.split(':') : [];
  await updateFile(file.id, { name: values.name, tags: values.tags, note: values.note, link: coll ? { coll, id } : null });
  toast('Dosya bilgileri güncellendi.', { type: 'success' });
  view.files = null;
  load(refresh);
}

async function preview(file, refresh) {
  const url = await fileURL(file.id);
  const kind = kindOf(file);
  const body = h('div', { class: 'preview' },
    kind === 'image' ? h('img', { src: url, alt: file.note || file.name, class: 'preview-img' })
      : kind === 'pdf' && file.blob.type === 'application/pdf' ? h('iframe', { src: url, title: file.name, class: 'preview-pdf' })
        : h('p', { class: 'muted' }, 'Bu dosya türü tarayıcıda önizlenemiyor; indirip ilgili programla açabilirsin.'),
    h('dl', { class: 'meta-list' },
      h('dt', {}, 'Boyut'), h('dd', {}, fmtBytes(file.size)),
      h('dt', {}, 'Eklenme'), h('dd', {}, fmtDateTime(file.createdAt)),
      file.tags?.length ? [h('dt', {}, 'Etiketler'), h('dd', {}, file.tags.join(', '))] : null,
      file.link ? [h('dt', {}, 'Bağlı kayıt'), h('dd', {}, linkLabel(file.link))] : null,
      file.note ? [h('dt', {}, 'Açıklama'), h('dd', {}, file.note)] : null,
      h('dt', {}, 'Not içinde kullan'), h('dd', {}, h('code', { class: 'select-all' }, kind === 'image' ? `![${file.name}](dosya:${file.id})` : `[${file.name}](dosya:${file.id})`)),
    ),
  );
  const { close } = infoDialog(file.name, body, {
    footer: [
      button('Sil', { iconName: 'trash', variant: 'ghost-danger', onClick: async () => {
        close();
        await remove(file, refresh);
      } }),
      h('span', { class: 'spacer' }),
      button('Günlüğe ekle', { iconName: 'notebook', onClick: async () => {
        close();
        const caption = String(file.name).replace(/[\[\]\\\r\n]/g, ' ');
        const markdown = `${kind === 'image' ? '!' : ''}[${caption}](dosya:${file.id})`;
        const saved = await openLogEditor(null, { title: file.name, attachment: markdown });
        if (saved) location.hash = `#/gunluk?id=${encodeURIComponent(saved.id)}`;
      } }),
      button('Bilgiler', { iconName: 'edit', onClick: () => {
        close();
        editMeta(file, refresh);
      } }),
      button('İndir', { iconName: 'download', variant: 'primary', onClick: () => download(file.name, file.blob) }),
    ],
  });
}

function linkLabel(link) {
  const item = store.find(link.coll, link.id);
  if (!item) return `${COLLECTION_LABELS[link.coll] ?? link.coll} (silinmiş)`;
  const route = { log: 'gunluk', issues: 'sorunlar', tests: 'testler', purchases: 'butce', revisions: 'revizyonlar' }[link.coll];
  return h('a', { href: `#/${route}?id=${link.id}` }, `${COLLECTION_LABELS[link.coll]} · ${item.title ?? item.name}`);
}

async function remove(file, refresh) {
  const ok = await confirmDialog(`“${file.name}” arşivden kalıcı olarak silinsin mi?`, {
    title: 'Dosyayı sil',
    danger: true,
    confirmText: 'Kalıcı olarak sil',
    detail: 'Dosya silindikten sonra geri alınamaz (yedeğin varsa oradan geri yükleyebilirsin). Günlükte bu dosyaya verilen bağlantılar çalışmaz hale gelir.',
  });
  if (!ok) return;
  await deleteFile(file.id);
  forgetURL(file.id);
  toast(`${file.name} silindi.`);
  view.files = null;
  load(refresh);
}

export default {
  id: 'arsiv',
  title: 'Arşiv',
  icon: 'archive',
  render(root, { params, refresh }) {
    const input = h('input', { type: 'file', multiple: true, hidden: true, onchange: () => upload(input.files, refresh) });
    root.append(pageHeader({
      eyebrow: 'FOTOĞRAF VE DOSYA',
      title: 'Arşiv',
      description: 'Montaj fotoğrafları, faturalar, datasheet\'ler, G-code ve CAD dosyaları. Dosyalar yalnızca bu tarayıcıda (IndexedDB) saklanır; yedeğe dahil edilebilir.',
      actions: [button('Dosya yükle', { iconName: 'upload', variant: 'primary', onClick: () => input.click() })],
    }), input);

    if (view.files === null) {
      root.append(h('p', { class: 'muted pad' }, 'Arşiv yükleniyor…'));
      load(refresh);
      return;
    }
    if (view.error) {
      root.append(h('div', { class: 'alert alert--danger' }, icon('alert', 18), h('span', {}, `Arşiv açılamadı: ${view.error}`)));
      return;
    }

    const drop = h('div', {
      class: 'dropzone',
      tabindex: 0,
      role: 'button',
      'aria-label': 'Dosya yüklemek için tıkla veya dosyaları buraya sürükle',
      onclick: () => input.click(),
      onkeydown: (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          input.click();
        }
      },
      ondragover: (event) => {
        event.preventDefault();
        drop.classList.add('is-over');
      },
      ondragleave: () => drop.classList.remove('is-over'),
      ondrop: (event) => {
        event.preventDefault();
        drop.classList.remove('is-over');
        upload(event.dataTransfer.files, refresh);
      },
    }, icon('upload', 22), h('strong', {}, 'Dosyaları buraya bırak'), h('span', {}, 'veya tıklayıp seç · en fazla 50 MB / dosya'));
    root.append(drop);

    const files = view.files;
    if (params.id) {
      const selected = files.find((file) => file.id === params.id);
      history.replaceState(null, '', '#/arsiv');
      if (selected) preview(selected, refresh).catch(() => toast('Dosya önizlemesi açılamadı.', { type: 'error' }));
      else toast('Arşiv kaydı bulunamadı.', { type: 'error' });
    }
    const storage = h('p', { class: 'muted small storage-line' });
    const used = files.reduce((acc, file) => acc + (file.size || 0), 0);
    storage.textContent = `${files.length} dosya · ${fmtBytes(used)} arşiv kullanımı`;
    root.append(storage);

    if (!files.length) {
      root.append(emptyState({ iconName: 'image', title: 'Arşiv boş', text: 'Montaj aşamalarının fotoğraflarını, kablo bağlantılarını ve faturaları ekle; raporda ve günlükte kullanabilirsin.' }));
      return;
    }

    const kinds = [...new Set(files.map(kindOf))];
    root.append(toolbar(
      searchInput(view.search, (value) => {
        view.search = value;
        refresh();
      }, 'Ad, etiket, açıklama ara…'),
      selectFilter('Tür', [['all', 'Tüm türler'], ...kinds.map((kind) => [kind, KIND_LABELS[kind]])], view.type, (value) => {
        view.type = value;
        refresh();
      }),
    ));

    const visible = files.filter((file) => (view.type === 'all' || kindOf(file) === view.type) && matches(file, view.search, ['name', 'note', 'tags']));
    const grid = h('ul', { class: 'file-grid' });
    for (const file of visible) {
      const kind = kindOf(file);
      const thumb = h('div', { class: ['file-thumb', `file-thumb--${kind}`] },
        kind === 'image' ? null : icon(kind === 'pdf' ? 'file' : kind === 'gcode' ? 'code' : kind === 'cad' ? 'ruler' : 'clip', 28),
        kind !== 'image' ? h('span', { class: 'file-ext' }, (file.name.split('.').pop() || '').slice(0, 6)) : null);
      if (kind === 'image') {
        fileURL(file.id).then((url) => url && thumb.append(h('img', { src: url, alt: '', loading: 'lazy', decoding: 'async' })));
      }
      grid.append(h('li', {}, h('button', { type: 'button', class: 'file-card', onclick: () => preview(file, refresh), 'aria-label': `${file.name} önizle` },
        thumb,
        h('span', { class: 'file-name' }, file.name),
        h('span', { class: 'file-meta' }, `${KIND_LABELS[kind]} · ${fmtBytes(file.size)}`),
        file.tags?.length ? h('span', { class: 'file-tags' }, file.tags.slice(0, 3).map((tag) => `#${tag}`).join(' ')) : null,
      )));
    }
    root.append(visible.length ? grid : h('p', { class: 'muted pad' }, 'Filtreye uyan dosya yok.'));
  },
  invalidate() {
    view.files = null;
  },
};
