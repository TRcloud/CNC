// Proje bilgileri, yedekleme/geri yükleme, otomatik anlık görüntüler, depolama ve sıfırlama.
import { h, fmtDateTime, fmtBytes, parseNumber, download, safeFilename } from '../util.js';
import { icon } from '../icons.js';
import { store, emptyState as emptyData, localStorageUsage, SCHEMA_VERSION, listConflictCopies } from '../store.js';
import { pageHeader, button, card, toast, confirmDialog, formDialog, infoDialog } from '../ui.js';
import { downloadBackup, parseBackup, restoreBackup } from '../export.js';
import { listSnapshots, deleteSnapshot, storageInfo, requestPersistence, listFiles } from '../files.js';
import { GUIDE_SHORTCUTS_KEY, readStoredValue, writeStoredValue } from '../../scripts/guide/storage.js';

const PROJECT_FIELDS = [
  ['name', 'Proje adı', 'text', 2],
  ['description', 'Kısa açıklama (rapor kapağında)', 'textarea', 2],
  ['owner', 'Öğrenci / hazırlayan', 'text'],
  ['team', 'Ekip üyeleri', 'text'],
  ['university', 'Üniversite', 'text'],
  ['department', 'Bölüm', 'text'],
  ['course', 'Ders / proje kodu', 'text'],
  ['advisor', 'Danışman', 'text'],
  ['setup', 'Kurulum', 'select'],
  ['currency', 'Para birimi', 'select'],
  ['startDate', 'Başlangıç tarihi', 'date'],
  ['targetDate', 'Hedef teslim tarihi', 'date'],
  ['budgetLimit', 'Bütçe sınırı', 'number'],
];

function projectForm() {
  const { project } = store.state;
  const form = h('form', { class: 'form-grid settings-form', novalidate: true });
  for (const [name, label, type, span] of PROJECT_FIELDS) {
    let input;
    if (type === 'textarea') {
      input = h('textarea', { name, rows: 2 });
      input.value = project[name] ?? '';
    } else if (name === 'setup') {
      input = h('select', { name }, [['', '—'], ['RS-775 motorlu spindle', 'RS-775 motorlu spindle'], ['Diğer motorlu iş mili', 'Diğer motorlu iş mili']]
        .map(([value, text]) => h('option', { value, selected: project.setup === value }, text)));
      if (project.setup && ![...input.options].some((option) => option.value === project.setup)) {
        input.append(h('option', { value: project.setup, selected: true }, 'Önceki kayıtlı kurulum'));
      }
    } else if (name === 'currency') {
      input = h('select', { name }, [['TRY', '₺ Türk lirası'], ['USD', '$ ABD doları'], ['EUR', '€ Euro']].map(([value, text]) => h('option', { value, selected: project.currency === value }, text)));
    } else {
      input = h('input', { name, type: type === 'number' ? 'text' : type, inputmode: type === 'number' ? 'decimal' : undefined, value: project[name] === null || project[name] === undefined ? '' : String(project[name]).replace('.', type === 'number' ? ',' : '.') });
    }
    input.id = `p-${name}`;
    form.append(h('div', { class: ['field', span === 2 && 'field--wide'] }, h('label', { for: input.id }, label), input));
  }
  const status = h('span', { class: 'muted small', 'aria-live': 'polite' });
  form.append(h('div', { class: 'field field--wide form-actions' }, status, button('Kaydet', { iconName: 'save', variant: 'primary', type: 'submit' })));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const budget = parseNumber(data.budgetLimit);
    if (Number.isNaN(budget) || (budget !== null && budget < 0)) {
      toast('Bütçe sınırı geçerli bir pozitif sayı olmalı.', { type: 'error' });
      form.elements.budgetLimit.focus();
      return;
    }
    if (!String(data.name).trim()) {
      toast('Proje adı boş olamaz.', { type: 'error' });
      form.elements.name.focus();
      return;
    }
    if (data.targetDate && data.startDate && data.targetDate < data.startDate) {
      toast('Hedef teslim, başlangıçtan önce olamaz.', { type: 'error' });
      return;
    }
    store.setProject({ ...data, name: String(data.name).trim(), budgetLimit: budget });
    toast('Proje bilgileri kaydedildi.', { type: 'success' });
  });
  return form;
}

async function restoreFromFile(file) {
  let parsed;
  try {
    parsed = parseBackup(await file.text());
  } catch (error) {
    toast(`Yedek okunamadı: ${error.message}`, { type: 'error', timeout: 7000 });
    return;
  }
  const values = await formDialog({
    title: 'Yedekten geri yükle',
    submitText: 'Geri yükle',
    values: { restoreFiles: true },
    fields: [{ name: 'restoreFiles', label: `Arşiv dosyalarını da geri yükle (${parsed.counts.Dosya} dosya; mevcut arşiv değiştirilir)`, type: 'checkbox', span: 2 }],
    extra: h('div', {},
      h('p', {}, `Yedek tarihi: ${parsed.backup.createdAt ? fmtDateTime(Date.parse(parsed.backup.createdAt)) : 'bilinmiyor'}`),
      h('ul', { class: 'count-list' }, Object.entries(parsed.counts).map(([label, count]) => h('li', {}, h('span', {}, label), h('strong', {}, String(count))))),
      h('p', { class: 'alert alert--warn' }, icon('alert', 16), h('span', {}, 'Mevcut Atölye verisi yedektekiyle değiştirilecek. Geri yüklemeden önce mevcut durumun otomatik anlık görüntüsü alınır; gerekirse aşağıdan geri dönebilirsin.')),
    ),
  });
  if (!values) return;
  try {
    await restoreBackup(parsed, { restoreFiles: values.restoreFiles });
    toast('Yedek geri yüklendi.', { type: 'success' });
  } catch (error) {
    console.error(error);
    toast(`Geri yükleme tamamlanamadı: ${error.message}`, { type: 'error', timeout: 8000 });
  }
}

async function resetAll() {
  const input = h('input', { type: 'text', placeholder: 'SİL', 'aria-label': 'Onay metni', autocomplete: 'off' });
  const ok = await new Promise((resolve) => {
    const confirmBtn = button('Tüm verileri sil', { iconName: 'trash', variant: 'danger' });
    confirmBtn.disabled = true;
    input.addEventListener('input', () => (confirmBtn.disabled = input.value.trim().toLocaleUpperCase('tr') !== 'SİL'));
    const cancel = button('Vazgeç', {});
    const { close } = infoDialog('Atölyeyi sıfırla', h('div', {},
      h('p', {}, 'Bu işlem Atölye\'deki tüm kayıtları (envanter, bütçe, günlük, görev, test, sorun, revizyon) ve arşiv dosyalarını bu tarayıcıdan kalıcı olarak siler.'),
      h('p', { class: 'muted small' }, 'Rehberin kontrol listesi ve "Bende var" işaretleri silinmez. Silmeden önce otomatik bir anlık görüntü alınır.'),
      h('label', { class: 'field' }, h('span', {}, 'Onaylamak için SİL yaz'), input),
    ), { wide: false, footer: [cancel, confirmBtn] });
    cancel.addEventListener('click', () => {
      close();
      resolve(false);
    });
    confirmBtn.addEventListener('click', () => {
      close();
      resolve(true);
    });
    setTimeout(() => input.focus(), 50);
  });
  if (!ok) return;
  try {
    await restoreBackup({ backup: { createdAt: new Date().toISOString() }, data: emptyData(), fileRecords: [] });
    toast('Atölye sıfırlandı. Önceki durum ve dosyalar anlık görüntüler listesinde.', { type: 'success', timeout: 7000 });
  } catch (error) {
    toast(`Atölye sıfırlanamadı: ${error.message}`, { type: 'error' });
  }
}

export default {
  id: 'ayarlar',
  title: 'Ayarlar',
  icon: 'settings',
  render(root, { refresh }) {
    const { prefs } = store.state;
    root.append(pageHeader({
      eyebrow: 'PROJE VE VERİ',
      title: 'Ayarlar ve yedekleme',
      description: 'Tüm veriler yalnızca bu tarayıcıda saklanır ve hiçbir sunucuya gönderilmez. Düzenli yedek alarak başka bilgisayara taşıyabilirsin.',
    }));

    const grid = h('div', { class: 'dash-grid' });
    root.append(grid);
    const conflicts = listConflictCopies();
    if (conflicts.length) grid.append(card({
      title: 'Sekme kurtarma kopyaları',
      className: 'span-12',
      body: h('div', {},
        h('p', {}, 'Birden fazla sekmede düzenleme yapıldığında ayrı saklanan kayıtlar. JSON dosyasını indirip içeriğini kontrol edebilirsin.'),
        h('ul', {}, conflicts.map((copy) => h('li', {}, button(`Kopyayı indir · ${fmtDateTime(Date.parse(copy.createdAt))}`, {
          iconName: 'download',
          onClick: () => download('cnc-sekme-kurtarma.json', JSON.stringify({
            format: 'cnc-atolye-yedek', schema: SCHEMA_VERSION, createdAt: copy.createdAt, data: copy.data, includesFiles: false, files: [],
          }), 'application/json'),
        })))),
      ),
    }));
    grid.append(card({ title: 'Proje bilgileri', eyebrow: 'RAPOR KAPAĞINDA KULLANILIR', className: 'span-7', body: projectForm() }));

    const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: () => {
      if (fileInput.files[0]) restoreFromFile(fileInput.files[0]);
      fileInput.value = '';
    } });
    const lastBackup = prefs.lastBackupAt ? fmtDateTime(prefs.lastBackupAt) : 'hiç alınmadı';
    const includeFiles = h('input', { type: 'checkbox', checked: true });
    grid.append(card({
      title: 'Yedekleme',
      eyebrow: `SON YEDEK: ${lastBackup.toLocaleUpperCase('tr')}`,
      className: 'span-5',
      body: h('div', { class: 'stack' },
        h('p', { class: 'muted small' }, 'Yedek dosyası (.json) Atölye verisini, rehberdeki kontrol listesi/parça işaretlerini ve isteğe bağlı arşiv dosyalarını içerir.'),
        h('label', { class: 'check' }, includeFiles, h('span', {}, 'Arşiv dosyalarını (fotoğraflar vb.) dahil et')),
        h('div', { class: 'btn-row' },
          button('Yedek indir', { iconName: 'download', variant: 'primary', onClick: async () => {
            try {
              const result = await downloadBackup({ includeFiles: includeFiles.checked });
              toast(`Yedek indirildi (${result.files} dosya dahil).`, { type: 'success' });
              refresh();
            } catch (error) {
              console.error(error);
              toast(`Yedek oluşturulamadı: ${error.message}`, { type: 'error' });
            }
          } }),
          button('Yedekten geri yükle', { iconName: 'upload', onClick: () => fileInput.click() }),
          fileInput,
        ),
      ),
    }));

    const snapshotsBody = h('div', {}, h('p', { class: 'muted small' }, 'Yükleniyor…'));
    grid.append(card({ title: 'Otomatik anlık görüntüler', eyebrow: 'GÜNDE BİR · SON 7', className: 'span-7', body: snapshotsBody }));
    listSnapshots().then((snapshots) => {
      snapshotsBody.replaceChildren(snapshots.length
        ? h('ul', { class: 'snap-list' }, snapshots.map((snap) => {
          const data = snap.data?.atolye ?? {};
          const count = ['inventory', 'purchases', 'log', 'tasks', 'tests', 'issues'].reduce((acc, key) => acc + (data[key]?.length ?? 0), 0);
          return h('li', {},
            h('div', {}, h('strong', {}, fmtDateTime(snap.createdAt)), h('span', { class: 'muted small' }, ` · ${snap.reason} · ${count} kayıt`)),
            h('div', { class: 'row-actions' },
              button('', { iconName: 'download', variant: 'ghost', size: 'sm', title: 'JSON olarak indir', onClick: () => download(`${safeFilename(store.state.project.name)}-anlik-${new Date(snap.createdAt).toISOString().slice(0, 10)}.json`, JSON.stringify({ format: 'cnc-atolye-yedek', schema: 1, createdAt: new Date(snap.createdAt).toISOString(), data: snap.data.atolye, legacy: snap.data.legacy, files: [] }), 'application/json') }),
              button('Geri dön', { iconName: 'undo', size: 'sm', onClick: async () => {
                const hasFiles = Array.isArray(snap.data.files);
                const ok = await confirmDialog(`${fmtDateTime(snap.createdAt)} tarihli duruma dönülsün mü?`, { title: 'Anlık görüntüye dön', confirmText: 'Geri dön', detail: hasFiles ? 'Atölye kayıtları ve arşiv bu anlık görüntüden geri yüklenir.' : 'Atölye kayıtları bu anlık görüntüden geri yüklenir.' });
                if (!ok) return;
                try {
                  await restoreBackup({ backup: { legacy: snap.data.legacy, createdAt: new Date(snap.createdAt).toISOString() }, data: snap.data.atolye, fileRecords: snap.data.files }, { restoreFiles: hasFiles });
                  toast('Anlık görüntü geri yüklendi.', { type: 'success' });
                } catch (error) {
                  toast(`Anlık görüntü geri yüklenemedi: ${error.message}`, { type: 'error' });
                }
              } }),
              button('', { iconName: 'trash', variant: 'ghost', size: 'sm', title: 'Sil', onClick: async () => {
                await deleteSnapshot(snap.id);
                refresh();
              } }),
            ),
          );
        }))
        : h('p', { class: 'muted small' }, 'Henüz anlık görüntü yok. Atölye her gün ilk açılışta verinin bir kopyasını tarayıcıda saklar (yedek dosyasının yerini tutmaz).'));
    }).catch((error) => snapshotsBody.replaceChildren(h('p', { class: 'muted small' }, `Anlık görüntüler okunamadı: ${error.message}`)));

    const storageBody = h('div', {}, h('p', { class: 'muted small' }, 'Hesaplanıyor…'));
    grid.append(card({ title: 'Depolama', eyebrow: 'TARAYICI', className: 'span-5', body: storageBody }));
    Promise.all([storageInfo(), listFiles().catch(() => [])]).then(([info, files]) => {
      let dataSize = 0;
      try {
        dataSize = localStorageUsage() * 2;
      } catch {
        dataSize = 0;
      }
      storageBody.replaceChildren(
        h('dl', { class: 'meta-list' },
          h('dt', {}, 'Kayıt verisi'), h('dd', {}, fmtBytes(dataSize)),
          h('dt', {}, 'Arşiv'), h('dd', {}, `${files.length} dosya · ${fmtBytes(files.reduce((a, f) => a + (f.size || 0), 0))}`),
          info.quota ? [h('dt', {}, 'Tarayıcı depolama tahmini'), h('dd', {}, `${fmtBytes(info.usage)} / ${fmtBytes(info.quota)}`)] : null,
          h('dt', {}, 'Kalıcı depolama'), h('dd', {}, info.persisted ? 'Açık — tarayıcı veriyi kendiliğinden silmez' : 'Kapalı'),
        ),
        !info.persisted ? button('Kalıcı depolama iste', { iconName: 'database', size: 'sm', onClick: async () => {
          const granted = await requestPersistence();
          toast(granted ? 'Kalıcı depolama etkin.' : 'Tarayıcı izni vermedi; düzenli yedek almaya devam et.', { type: granted ? 'success' : 'info' });
          refresh();
        } }) : null,
      );
    });

    const guideShortcuts = h('input', {
      type: 'checkbox',
      checked: readStoredValue(GUIDE_SHORTCUTS_KEY) !== 'off',
    });
    guideShortcuts.addEventListener('change', () => {
      const enabled = guideShortcuts.checked;
      if (writeStoredValue(GUIDE_SHORTCUTS_KEY, enabled ? 'on' : 'off')) {
        toast(`Rehber klavye kısayolları ${enabled ? 'açıldı' : 'kapatıldı'}.`, { type: 'success' });
      } else {
        guideShortcuts.checked = !enabled;
        toast('Klavye kısayolu tercihi kaydedilemedi.', { type: 'error' });
      }
    });
    grid.append(card({
      title: 'Klavye kısayolları',
      eyebrow: 'HIZLI ÇALIŞMA',
      className: 'span-7',
      body: h('div', { class: 'stack' },
        h('label', { class: 'check' }, guideShortcuts, h('span', {}, 'Rehberde tek tuşlu j/k gezinme ve d tema kısayollarını etkinleştir')),
        h('dl', { class: 'shortcut-list' },
          [['Ctrl + K  veya  /', 'Komut paleti ve genel arama'], ['J / K', 'Rehberde önceki / sonraki bölüm'], ['D', 'Rehber temasını değiştir'], ['G sonra P / E / B / L / T', 'Panel, Envanter, Bütçe, Günlük, Görevler'], ['N', 'Bu sayfada yeni kayıt'], ['Alt + ← / →', 'Görev kartını sütunlar arasında taşı'], ['Ctrl + B / Ctrl + I', 'Not editöründe kalın / italik'], ['Esc', 'Pencereyi kapat']]
            .map(([key, text]) => [h('dt', {}, h('kbd', {}, key)), h('dd', {}, text)])),
      ),
    }));

    grid.append(card({
      title: 'Tehlikeli bölge',
      eyebrow: 'GERİ DÖNÜŞSÜZ',
      className: 'span-5 card--danger',
      body: h('div', { class: 'stack' },
        h('p', { class: 'muted small' }, 'Atölye verilerini ve arşivi bu tarayıcıdan siler. Önce yedek indirmen önerilir.'),
        button('Atölyeyi sıfırla…', { iconName: 'trash', variant: 'ghost-danger', onClick: resetAll }),
      ),
    }));
  },
};
