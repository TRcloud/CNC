function normalizePartSearch(value) {
  return value
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c');
}

const pinDetails = {
  'D2–D4': {
    title: 'D2–D4 · STEP',
    description: 'X, Y ve Z step sinyalleridir: D2 = X STEP, D3 = Y STEP, D4 = Z STEP. Yükselen kenar mikro adımı tetikler.',
    modes: ['motor'],
  },
  'D5–D7': {
    title: 'D5–D7 · DIR',
    description: 'X, Y ve Z yön çıkışlarıdır: D5 = X DIR, D6 = Y DIR, D7 = Z DIR. `$3` yön mantığını tersleyebilir.',
    modes: ['motor'],
  },
  D8: {
    title: 'D8 · EN',
    description: 'Sürücü enable pinidir ve active-LOW çalışır: LOW sürücüleri kilitler, HIGH serbest bırakır.',
    modes: ['motor'],
  },
  'D9–D10': {
    title: 'D9–D10 · X/Y LIMIT',
    description: 'D9 = X limit, D10 = Y limit girişidir. Normalde HIGH, tetiklenince LOW olur.',
    modes: ['motor'],
  },
  D11: {
    title: 'D11 · PWM / Z+',
    description: 'Varsayılan GRBL v1.1h derlemesinde iş mili PWM sinyalidir ve CNC Shield üzerindeki Z+ başlığına denk gelir. D11 yük beslemez; motor sürücüsünü harici kaynaktan besle.',
    modes: ['motor'],
  },
  D12: {
    title: 'D12 · Z LIMIT / SpnEn',
    description: 'GRBL v1.1 varsayılan pin haritasında Z limit girişidir; Shield üzerinde SpnEn pinine denk gelir. Z limit switch\'i Z+ başlığına bağlama.',
    modes: ['motor'],
  },
  D13: {
    title: 'D13 · SPINDLE DIRECTION',
    description: 'Varsayılan v1.1h derlemesinde spindle yön çıkışıdır. Basit, tek yönlü MOSFET modülünde gerekmez; H-köprü yön kontrolünde veya USE_SPINDLE_DIR_AS_ENABLE_PIN yapılandırmasında farklı görev alabilir.',
    modes: ['motor'],
  },
  'A0–A3': {
    title: 'A0–A3 · KONTROL / COOLANT',
    description: 'A0 = Reset/Abort, A1 = Feed Hold, A2 = Cycle Start/Resume, A3 = Coolant çıkışıdır.',
    modes: ['motor'],
  },
  A5: {
    title: 'A5 · Z-PROBE',
    description: 'Z-Probe girişi normalde HIGH, prob teması olduğunda LOW olur.',
    modes: ['motor'],
  },
};

function initPartsList(root) {
  if (root.dataset.initialized === 'true') return;
  root.dataset.initialized = 'true';
  const rows = [...root.querySelectorAll('[data-part-row]')];
  const modeSelect = root.querySelector('[data-parts-mode]');
  const search = root.querySelector('[data-parts-search]');
  const required = root.querySelector('[data-parts-required]');
  const progress = root.querySelector('[data-parts-progress]');
  const count = root.querySelector('[data-parts-count]');
  const message = root.querySelector('[data-parts-message]');
  const copy = root.querySelector('[data-parts-copy]');
  const map = document.querySelector('[data-pin-map]');
  const storageKey = 'cnc-parts-owned-v1';
  let owned = {};

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      owned = JSON.parse(saved);
      if (!owned || typeof owned !== 'object' || Array.isArray(owned)) {
        throw new TypeError('Parça listesi kaydı nesne biçiminde değil.');
      }
    }
  } catch (error) {
    console.error('Parça listesi kaydı okunamadı.', error);
    message.textContent = 'Kayıtlı parça işaretleri okunamadı; liste bu oturumda yeniden başlatıldı.';
    owned = {};
  }

  function belongsToMode(row, mode) {
    const modes = row.dataset.partModes.split(',');
    return mode === 'all' || modes.includes(mode) || (mode !== 'ortak' && modes.includes('ortak'));
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(owned));
    } catch (error) {
      console.error('Parça işaretleri kaydedilemedi.', error);
      message.textContent = 'Tarayıcı parça işaretlerini kaydedemedi.';
    }
  }

  function updatePinMap(mode) {
    if (!map) return;
    const effectiveModes = mode === 'all' || mode === 'ortak' ? ['motor'] : [mode];
    map.dataset.pinMode = mode;
    map.querySelectorAll('[data-pin]').forEach((node) => {
      const relevantModes = node.dataset.modes.split(',');
      node.classList.toggle('is-relevant', relevantModes.some((item) => effectiveModes.includes(item)));
    });
    map.querySelector('[data-pin-mode-note]').textContent = mode === 'all'
      ? 'Tüm kurulum kipleri gösteriliyor.'
      : `Vurgulanan pinler: ${mode === 'ortak' ? 'ortak CNC işlevleri' : mode}.`;
  }

  function update() {
    const mode = modeSelect.value;
    const query = normalizePartSearch(search.value.trim());
    const visibleRows = [];
    const activeRows = rows.filter((row) => belongsToMode(row, mode));

    rows.forEach((row) => {
      const checkbox = row.querySelector('[data-part-owned]');
      checkbox.checked = owned[row.dataset.partId] === true;
      const matchesMode = belongsToMode(row, mode);
      const matchesRequired = !required.checked || row.dataset.partRequired === 'true';
      const matchesSearch = normalizePartSearch(row.textContent).includes(query);
      row.hidden = !(matchesMode && matchesRequired && matchesSearch);
      if (!row.hidden) visibleRows.push(row);
    });

    const complete = activeRows.filter((row) => owned[row.dataset.partId] === true).length;
    progress.max = activeRows.length || 1;
    progress.value = complete;
    progress.setAttribute('aria-label', `${complete}/${activeRows.length} parça tamam`);
    count.textContent = `${complete}/${activeRows.length} parça tamam`;
    updatePinMap(mode);
    return visibleRows;
  }

  rows.forEach((row) => {
    const checkbox = row.querySelector('[data-part-owned]');
    checkbox.checked = owned[row.dataset.partId] === true;
    checkbox.addEventListener('change', () => {
      owned[row.dataset.partId] = checkbox.checked;
      persist();
      update();
    });
  });
  modeSelect.addEventListener('change', update);
  search.addEventListener('input', update);
  required.addEventListener('change', update);
  copy.addEventListener('click', async () => {
    const shoppingList = update()
      .filter((row) => !row.querySelector('[data-part-owned]').checked)
      .map((row) => `- ${row.querySelector('[data-label="Parça"]').textContent.trim()} (${row.querySelector('[data-label="Adet"]').textContent.trim()})`);
    if (!shoppingList.length) {
      message.textContent = 'Seçili görünümde alınacak parça yok.';
      return;
    }
    try {
      await navigator.clipboard.writeText(`Alışveriş listesi\n${shoppingList.join('\n')}`);
      message.textContent = `${shoppingList.length} parça alışveriş listesine kopyalandı.`;
    } catch (error) {
      console.error('Alışveriş listesi panoya kopyalanamadı.', error);
      message.textContent = 'Alışveriş listesi panoya kopyalanamadı.';
    }
  });

  if (map) {
    const title = map.querySelector('[data-pin-title]');
    const description = map.querySelector('[data-pin-description]');
    const nodes = [...map.querySelectorAll('[data-pin]')];
    const selectPin = (node) => {
      const details = pinDetails[node.dataset.pin];
      if (!details) {
        console.error(`Pin açıklaması bulunamadı: ${node.dataset.pin}`);
        return;
      }
      nodes.forEach((item) => item.classList.toggle('is-selected', item === node));
      title.textContent = details.title;
      description.textContent = details.description;
    };
    nodes.forEach((node) => {
      node.addEventListener('click', () => selectPin(node));
      node.addEventListener('pointerenter', () => selectPin(node));
      node.addEventListener('focus', () => selectPin(node));
      node.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectPin(node);
        }
      });
    });
  }

  modeSelect.value = root.dataset.initialMode;
  update();
}

function init() {
  document.querySelectorAll('[data-parts-list]').forEach(initPartsList);
}

document.addEventListener('DOMContentLoaded', init);
document.addEventListener('astro:page-load', init);
