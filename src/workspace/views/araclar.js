// Teknik hesaplama araçları — YALNIZCA rehberde yazan formüller; her araç kaynağını (§) gösterir.
import { h, fmtNumber, parseNumber, todayISO } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../store.js';
import { pageHeader, toast } from '../ui.js';
import { chapterUrl } from '../../data/chapters.js';
import { calibratedSteps } from '../model.js';

const memory = {}; // oturum boyunca girilen değerler korunur

function field(id, label, { value = '', type = 'number', options, suffix, help } = {}) {
  const key = id;
  const current = memory[key] ?? value;
  let input;
  if (options) {
    input = h('select', { name: id }, options.map(([v, l]) => h('option', { value: v, selected: String(v) === String(current) }, l)));
  } else {
    input = h('input', { name: id, type: 'text', inputmode: type === 'number' ? 'decimal' : 'text', value: String(current), autocomplete: 'off' });
  }
  input.addEventListener('input', () => (memory[key] = input.value));
  input.addEventListener('change', () => (memory[key] = input.value));
  return h('label', { class: 'calc-field', 'data-field': id },
    h('span', {}, label),
    suffix ? h('span', { class: 'input-suffix' }, input, h('span', {}, suffix)) : input,
    help ? h('small', {}, help) : null);
}

function tool({ id, title, source, formula, fields, compute, actions }) {
  const out = h('output', { class: 'calc-out', 'aria-live': 'polite' });
  const form = h('form', { class: 'calc', id: `calc-${id}`, onsubmit: (event) => event.preventDefault() },
    h('header', { class: 'calc-head' },
      h('div', {}, h('p', { class: 'eyebrow' }, 'HESAPLAYICI'), h('h2', {}, title)),
      h('a', { class: 'src-link', href: source.url, title: 'Formülün kaynağı' }, icon('book', 14), source.label),
    ),
    h('pre', { class: 'calc-formula' }, formula),
    h('div', { class: 'calc-grid' }, fields),
    out,
    actions ? h('div', { class: 'calc-actions' }, actions(() => lastResult)) : null,
  );
  let lastResult = null;
  const read = (name) => {
    const el = form.elements.namedItem(name);
    return el?.tagName === 'SELECT' ? el.value : parseNumber(el?.value);
  };
  const update = () => {
    const result = compute(read, form);
    lastResult = result?.ok ? result : null;
    out.replaceChildren(...(result?.ok
      ? [h('span', { class: 'calc-main' }, result.main), result.sub ? h('span', { class: 'calc-sub' }, result.sub) : null]
      : [h('span', { class: 'calc-warn' }, icon('alert', 14), result?.error ?? 'Geçerli değer gir.')]));
    form.querySelectorAll('[data-copy]').forEach((btn) => (btn.disabled = !lastResult));
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  queueMicrotask(update);
  return form;
}

const copyButton = (getResult) => h('button', {
  type: 'button',
  class: 'btn btn--sm',
  'data-copy': '',
  onclick: async () => {
    const result = getResult();
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.copy ?? result.main);
      toast('Sonuç panoya kopyalandı.', { type: 'success', timeout: 1500 });
    } catch {
      toast('Panoya kopyalanamadı.', { type: 'error' });
    }
  },
}, icon('copy', 14), 'Kopyala');

const positive = (...values) => values.every((v) => Number.isFinite(v) && v > 0);

export default {
  id: 'araclar',
  title: 'Araçlar',
  icon: 'calculator',
  render(root, { navigate }) {
    root.append(pageHeader({
      eyebrow: 'TEKNİK HESAPLAMA',
      title: 'Hesaplama araçları',
      description: 'Tüm formüller rehberin ilgili bölümünden alınmıştır; sonuçlar başlangıç değeridir. Kartının ve motorunun datasheet\'iyle doğrula.',
    }));

    const grid = h('div', { class: 'calc-list' });
    root.append(grid);

    grid.append(tool({
      id: 'vref',
      title: 'Sürücü Vref',
      source: { label: '§02 · §03', url: chapterUrl(3) },
      formula: 'A4988:   Vref = Imax × 8 × Rsense\nDRV8825: Vref = Imax × 5 × Rsense\nTMC2100: Vref ≈ Irms × 1,41 (rehberdeki modül varsayımı)',
      fields: [
        field('driver', 'Sürücü', { value: 'a4988', options: [['a4988', 'A4988'], ['drv8825', 'DRV8825'], ['tmc2100', 'TMC2100']] }),
        field('current', 'Hedef akım (TMC2100: Irms)', { value: '1,5', suffix: 'A' }),
        field('sense', 'Rsense (A4988 / DRV8825)', { value: '0,1', suffix: 'Ω', help: 'Kartın üretici belgesinden doğrula.' }),
      ],
      compute: (read, form) => {
        const driver = read('driver');
        const current = read('current');
        const sense = read('sense');
        form.querySelector('[data-field="sense"]').hidden = driver === 'tmc2100';
        if (!positive(current) || (driver !== 'tmc2100' && !positive(sense))) return { error: 'Akım ve Rsense sıfırdan büyük olmalı.' };
        const vref = driver === 'a4988' ? current * 8 * sense : driver === 'drv8825' ? current * 5 * sense : current * 1.41;
        if (!Number.isFinite(vref)) return { error: 'Vref hesaplanamadı.' };
        const sub = driver === 'tmc2100'
          ? 'Bu yaklaşık bağıntı modüle bağlıdır. Kartın referans devresini doğrula.'
          : 'Hesaplanan referansı kullanmadan önce kart ve motor sınırlarını üretici belgesinden doğrula.';
        return { ok: true, main: `Vref = ${fmtNumber(vref, 3)} V`, sub, copy: vref.toFixed(3) };
      },
      actions: (get) => [copyButton(get)],
    }));

    grid.append(tool({
      id: 'steps',
      title: 'Steps/mm',
      source: { label: '§05.2', url: chapterUrl(5) },
      formula: 'Vidalı mil: steps/mm = adım/tur × mikroadım ÷ vida adımı\nGT2 kayış:  steps/mm = adım/tur × mikroadım ÷ (2 mm × diş sayısı)',
      fields: [
        field('drive', 'Tahrik', { value: 'leadscrew', options: [['leadscrew', 'Vidalı mil'], ['belt', 'GT2 kayış']] }),
        field('pitch', 'Bir turdaki vida ilerlemesi', { value: '8', suffix: 'mm/tur' }),
        field('teeth', 'Kasnak diş sayısı', { value: '20' }),
        field('spr', 'Motor adımı/tur', { value: '200' }),
        field('micro', 'Mikro adım', { value: '16', options: [1, 2, 4, 8, 16, 32].map((n) => [n, `1/${n}`]) }),
        field('axis', 'Eksen', { value: '100', options: [['100', 'X ($100)'], ['101', 'Y ($101)'], ['102', 'Z ($102)']] }),
      ],
      compute: (read, form) => {
        const belt = read('drive') === 'belt';
        form.querySelector('[data-field="pitch"]').hidden = belt;
        form.querySelector('[data-field="teeth"]').hidden = !belt;
        const spr = read('spr');
        const micro = Number(read('micro'));
        const distance = belt ? 2 * read('teeth') : read('pitch');
        if (!positive(spr, micro, distance)) return { error: 'Sıfırdan büyük değerler gir.' };
        const steps = (spr * micro) / distance;
        return { ok: true, main: `$${read('axis')}=${fmtNumber(steps, 3)}`, sub: `${fmtNumber(steps, 3)} adım/mm · 1 adım = ${fmtNumber(1000 / steps, 2)} µm`, copy: `$${read('axis')}=${steps.toFixed(3)}` };
      },
      actions: (get) => [copyButton(get)],
    }));

    grid.append(tool({
      id: 'cal',
      title: 'Kalibrasyon düzeltmesi',
      source: { label: '§05.5', url: chapterUrl(5) },
      formula: 'Yeni değer = Mevcut değer × (Hedef mesafe ÷ Ölçülen mesafe)',
      fields: [
        field('calAxis', 'Eksen', { value: 'X', options: [['X', 'X ($100)'], ['Y', 'Y ($101)'], ['Z', 'Z ($102)']] }),
        field('current', 'Mevcut steps/mm', { value: '80' }),
        field('target', 'Komut verilen mesafe', { value: '100', suffix: 'mm' }),
        field('measured', 'Ölçülen mesafe', { value: '', suffix: 'mm', help: 'Kumpas veya cetvelle ölç' }),
      ],
      compute: (read) => {
        const current = read('current');
        const target = read('target');
        const measured = read('measured');
        const result = calibratedSteps(current, target, measured);
        if (!result) return { error: 'Mevcut değer, hedef ve ölçülen mesafeyi gir.' };
        const setting = { X: 100, Y: 101, Z: 102 }[read('calAxis')];
        const error = ((measured - target) / target) * 100;
        return { ok: true, main: `$${setting}=${fmtNumber(result, 3)}`, sub: `Ölçüm hatası %${fmtNumber(error, 3)} · değişim ${fmtNumber(result - current, 3)}`, copy: `$${setting}=${result.toFixed(3)}`, current, target, measured, axis: read('calAxis'), result };
      },
      actions: (get) => [
        copyButton(get),
        h('button', {
          type: 'button',
          class: 'btn btn--sm',
          'data-copy': '',
          onclick: () => {
            const r = get();
            if (!r) return;
            store.add('tests', {
              title: `${r.axis} ekseni ${fmtNumber(r.target)} mm kalibrasyonu`,
              type: 'kalibrasyon', date: todayISO(), axis: r.axis, unit: 'mm',
              expected: r.target, measured: r.measured, currentSetting: r.current,
              suggestedSteps: Number(r.result.toFixed(3)), result: 'kayit', tolerance: null,
            }, 'Kalibrasyon testi');
            toast('Test kaydı oluşturuldu.', { type: 'success', action: { label: 'Testlere git', fn: () => navigate('testler') } });
          },
        }, icon('flask', 14), 'Teste kaydet'),
      ],
    }));

    grid.append(tool({
      id: 'dir',
      title: '$3 yön ters maskesi',
      source: { label: '§05.3 · §11', url: chapterUrl(5) },
      formula: '$3 = X(1) + Y(2) + Z(4)   — ters dönen eksenlerin toplamı',
      fields: [
        h('div', { class: 'calc-checks' }, ['X', 'Y', 'Z'].map((axis) => h('label', { class: 'check' },
          h('input', { type: 'checkbox', name: `inv${axis}`, checked: memory[`inv${axis}`] === true, onchange: (event) => (memory[`inv${axis}`] = event.target.checked) }),
          h('span', {}, `${axis} ekseni ters`)))),
      ],
      compute: (read, form) => {
        const mask = (form.elements.invX.checked ? 1 : 0) + (form.elements.invY.checked ? 2 : 0) + (form.elements.invZ.checked ? 4 : 0);
        return { ok: true, main: `$3=${mask}`, sub: mask ? 'Göndericide 1 mm adımlarla yeniden doğrula (§11).' : 'Hiçbir eksen terslenmiyor.', copy: `$3=${mask}` };
      },
      actions: (get) => [copyButton(get)],
    }));

    grid.append(tool({
      id: 'vbit',
      title: 'V-bit efektif kesim genişliği',
      source: { label: '§18.1', url: chapterUrl(18) },
      formula: 'genişlik = uç çapı + 2 × derinlik × tan(açı ÷ 2)',
      fields: [
        field('angle', 'Uç açısı', { value: '60', suffix: '°' }),
        field('tip', 'Uç çapı', { value: '0,127', suffix: 'mm' }),
        field('depth', 'Kesme derinliği', { value: '0,10', suffix: 'mm' }),
      ],
      compute: (read) => {
        const angle = read('angle');
        const tip = read('tip');
        const depth = read('depth');
        if (!(angle > 0 && angle < 180) || !(tip >= 0) || !(depth >= 0) || tip === null || depth === null) return { error: 'Açı 0–180° arası; uç çapı ve derinlik ≥ 0 olmalı.' };
        const width = tip + 2 * depth * Math.tan(((angle / 2) * Math.PI) / 180);
        return { ok: true, main: `${fmtNumber(width, 3)} mm`, sub: 'FlatCAM\'de bu değeri "tool diameter" olarak gir (§18).', copy: width.toFixed(3) };
      },
      actions: (get) => [copyButton(get)],
    }));

    grid.append(tool({
      id: 'feed',
      title: 'İlerleme hızı',
      source: { label: '§18.2', url: chapterUrl(18) },
      formula: 'İlerleme (mm/dk) = devir (RPM) × diş sayısı × diş başına yük (mm)',
      fields: [
        field('rpm', 'Devir', { value: '10000', suffix: 'RPM' }),
        field('flutes', 'Diş (ağız) sayısı', { value: '2' }),
        field('chip', 'Diş başına yük', { value: '', suffix: 'mm', help: 'Değeri freze üreticisinin tablosundan al (§18.2).' }),
      ],
      compute: (read) => {
        const rpm = read('rpm');
        const flutes = read('flutes');
        const chip = read('chip');
        if (!positive(rpm, flutes, chip)) return { error: 'Devir, diş sayısı ve üreticinin diş başına yük değerini gir.' };
        const feed = rpm * flutes * chip;
        return { ok: true, main: `F${fmtNumber(feed, 1)} mm/dk`, sub: 'Rijitliği düşük hobi makinelerinde rehber daha temkinli başlamayı önerir; motor akımı ve sıcaklığını izle.', copy: `F${Math.round(feed)}` };
      },
      actions: (get) => [copyButton(get)],
    }));

    root.append(h('p', { class: 'foot-note muted small' }, icon('alert', 13), ' Bu araçlar rehberdeki formüllerin birebir uygulamasıdır; ek varsayım veya önerilen değer içermez. Ölçüm ve kart değerleri her zaman önceliklidir.'));
  },
};
