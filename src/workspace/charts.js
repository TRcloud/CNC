// Bağımlılıksız SVG grafikler. Renkler CSS değişkenlerinden (--s1…--s8, doğrulanmış kategorik palet).
// Her grafikte: üzerine gelince ipucu, ekran okuyucu için gizli veri tablosu, temaya uyum.
import { h, s, fmtNumber, toISODate, parseISODate } from './util.js';

export const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];

let tip;
function tooltip() {
  tip ??= document.body.appendChild(h('div', { class: 'chart-tip', role: 'presentation', hidden: true }));
  return tip;
}

export function showTip(event, lines) {
  const el = tooltip();
  el.replaceChildren(...lines.map((line, index) => h(index === 0 ? 'strong' : 'span', {}, line)));
  el.hidden = false;
  const x = event.clientX ?? 0;
  const y = event.clientY ?? 0;
  const rect = el.getBoundingClientRect();
  const left = Math.min(window.innerWidth - rect.width - 8, x + 14);
  const top = y - rect.height - 12 < 8 ? y + 16 : y - rect.height - 12;
  el.style.transform = `translate(${Math.max(8, left)}px, ${top}px)`;
}

export function hideTip() {
  if (tip) tip.hidden = true;
}

function chartTable(caption, headers, rows, className = 'sr-only') {
  return h('table', { class: className },
    h('caption', {}, caption),
    h('thead', {}, h('tr', {}, headers.map((head) => h('th', { scope: 'col' }, head)))),
    h('tbody', {}, rows.map((row) => h('tr', {}, row.map((cell) => h('td', {}, cell))))),
  );
}

function niceMax(value) {
  if (value <= 0) return 1;
  const exponent = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
}

function legend(items) {
  return h('ul', { class: 'legend' }, items.map((item) => h('li', {},
    h('span', { class: 'legend-swatch', style: { background: item.color, borderStyle: item.dashed ? 'dashed' : 'solid' } }),
    h('span', {}, item.label),
    item.value !== undefined ? h('span', { class: 'legend-value' }, item.value) : null,
  )));
}

/* ---------------- Halka (donut) ---------------- */

export function donut(items, { title, format = (v) => fmtNumber(v), centerLabel = 'Toplam', centerValue } = {}) {
  const data = items.filter((item) => item.value > 0);
  const total = data.reduce((acc, item) => acc + item.value, 0);
  const size = 180;
  const r = 70;
  const stroke = 22;
  const circumference = 2 * Math.PI * r;
  const svg = s('svg', { viewBox: `0 0 ${size} ${size}`, class: 'donut', role: 'img', 'aria-label': title });
  svg.append(s('circle', { cx: size / 2, cy: size / 2, r, class: 'donut-track', 'stroke-width': stroke }));
  let offset = 0;
  const gap = data.length > 1 ? 2.5 : 0;
  data.forEach((item, index) => {
    const length = (item.value / total) * circumference;
    const color = item.color ?? SERIES[index % SERIES.length];
    const arc = s('circle', {
      cx: size / 2,
      cy: size / 2,
      r,
      fill: 'none',
      stroke: color,
      'stroke-width': stroke,
      'stroke-dasharray': `${Math.max(0, length - gap)} ${circumference}`,
      'stroke-dashoffset': -offset,
      transform: `rotate(-90 ${size / 2} ${size / 2})`,
      class: 'donut-arc',
      style: `--i:${index}`,
      tabindex: 0,
      onpointermove: (event) => showTip(event, [item.label, `${format(item.value)} · %${fmtNumber((item.value / total) * 100, 1)}`]),
      onpointerleave: hideTip,
      onfocus: (event) => {
        const box = event.target.getBoundingClientRect();
        showTip({ clientX: box.left + box.width / 2, clientY: box.top }, [item.label, format(item.value)]);
      },
      onblur: hideTip,
    });
    svg.append(arc);
    offset += length;
  });
  svg.append(
    s('text', { x: size / 2, y: size / 2 - 6, class: 'donut-label', 'text-anchor': 'middle' }, centerLabel),
    s('text', { x: size / 2, y: size / 2 + 16, class: 'donut-value', 'text-anchor': 'middle' }, centerValue ?? format(total)),
  );
  return h('figure', { class: 'chart chart--donut' },
    h('div', { class: 'donut-wrap' }, svg),
    legend(data.map((item, index) => ({ label: item.label, color: item.color ?? SERIES[index % SERIES.length], value: format(item.value) }))),
    chartTable(title, ['Kategori', 'Değer'], data.map((item) => [item.label, format(item.value)])),
  );
}

/* ---------------- Dikey çubuk ---------------- */

export function barChart(items, { title, format = (v) => fmtNumber(v), height = 220, color = 'var(--s1)', refLine } = {}) {
  const width = 640;
  const pad = { top: 14, right: 12, bottom: 34, left: 56 };
  const max = niceMax(Math.max(...items.map((item) => item.value), refLine?.value ?? 0, 0));
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const band = innerW / Math.max(1, items.length);
  const barW = Math.max(4, Math.min(40, band * 0.62));
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, class: 'bars', role: 'img', 'aria-label': title });
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + innerH - (innerH * i) / 4;
    svg.append(
      s('line', { x1: pad.left, x2: width - pad.right, y1: y, y2: y, class: i === 0 ? 'axis' : 'grid' }),
      s('text', { x: pad.left - 8, y: y + 4, class: 'tick', 'text-anchor': 'end' }, format((max * i) / 4)),
    );
  }
  const labelEvery = Math.ceil(items.length / 12);
  items.forEach((item, index) => {
    const x = pad.left + band * index + (band - barW) / 2;
    const barH = (item.value / max) * innerH;
    const y = pad.top + innerH - barH;
    const r = Math.min(4, barW / 2, barH);
    const path = barH > 0
      ? `M${x},${pad.top + innerH} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${pad.top + innerH} Z`
      : '';
    if (path) svg.append(s('path', { d: path, fill: item.color ?? color, class: 'bar', style: `--i:${index}` }));
    svg.append(s('rect', {
      x: pad.left + band * index,
      y: pad.top,
      width: band,
      height: innerH,
      class: 'hit',
      onpointermove: (event) => showTip(event, [item.tipLabel ?? item.label, format(item.value), ...(item.extra ?? [])]),
      onpointerleave: hideTip,
    }));
    if (index % labelEvery === 0) {
      svg.append(s('text', { x: pad.left + band * index + band / 2, y: height - 12, class: 'tick', 'text-anchor': 'middle' }, item.label));
    }
  });
  if (refLine && refLine.value > 0) {
    const y = pad.top + innerH - (refLine.value / max) * innerH;
    svg.append(
      s('line', { x1: pad.left, x2: width - pad.right, y1: y, y2: y, class: 'ref-line' }),
      s('text', { x: width - pad.right, y: y - 6, class: 'ref-label', 'text-anchor': 'end' }, refLine.label),
    );
  }
  return h('figure', { class: 'chart chart--bars' }, svg,
    chartTable(title, ['Etiket', 'Değer'], items.map((item) => [item.tipLabel ?? item.label, format(item.value)])));
}

/* ---------------- Zaman serisi (kümülatif çizgi + alan) ---------------- */

export function lineChart(series, { title, format = (v) => fmtNumber(v), formatValue = format, height = 240, refLine, yLabel } = {}) {
  const width = 640;
  const pad = { top: 16, right: 16, bottom: 34, left: 60 };
  const all = series.flatMap((serie) => serie.points);
  if (!all.length) return h('p', { class: 'muted small' }, 'Grafik için yeterli veri yok.');
  const sortedSeries = series.map((serie) => ({ ...serie, points: [...serie.points].sort((a, b) => a.x - b.x) }));
  const xs = all.map((point) => point.x.getTime());
  let minX = Math.min(...xs);
  let maxX = Math.max(...xs);
  if (minX === maxX) {
    minX -= 86400000 * 3;
    maxX += 86400000 * 3;
  }
  const max = niceMax(Math.max(...all.map((point) => point.y), refLine?.value ?? 0));
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const sx = (t) => pad.left + ((t - minX) / (maxX - minX)) * innerW;
  const sy = (v) => pad.top + innerH - (v / max) * innerH;
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, class: 'lines', role: 'img', 'aria-label': title });
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + innerH - (innerH * i) / 4;
    svg.append(
      s('line', { x1: pad.left, x2: width - pad.right, y1: y, y2: y, class: i === 0 ? 'axis' : 'grid' }),
      s('text', { x: pad.left - 8, y: y + 4, class: 'tick', 'text-anchor': 'end' }, format((max * i) / 4)),
    );
  }
  const tickCount = 5;
  const tickFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short' });
  for (let i = 0; i <= tickCount; i++) {
    const t = minX + ((maxX - minX) * i) / tickCount;
    svg.append(s('text', { x: sx(t), y: height - 12, class: 'tick', 'text-anchor': i === 0 ? 'start' : i === tickCount ? 'end' : 'middle' }, tickFmt.format(new Date(t))));
  }
  if (refLine && refLine.value > 0) {
    svg.append(
      s('line', { x1: pad.left, x2: width - pad.right, y1: sy(refLine.value), y2: sy(refLine.value), class: 'ref-line' }),
      s('text', { x: width - pad.right, y: sy(refLine.value) - 6, class: 'ref-label', 'text-anchor': 'end' }, refLine.label),
    );
  }
  sortedSeries.forEach((serie, index) => {
    const color = serie.color ?? SERIES[index];
    const { points } = serie;
    if (!points.length) return;
    const d = points.map((point, i) => `${i ? 'L' : 'M'}${sx(point.x.getTime()).toFixed(1)},${sy(point.y).toFixed(1)}`).join(' ');
    if (serie.area) {
      const area = `${d} L${sx(points.at(-1).x.getTime()).toFixed(1)},${sy(0)} L${sx(points[0].x.getTime()).toFixed(1)},${sy(0)} Z`;
      svg.append(s('path', { d: area, fill: color, class: 'area' }));
    }
    svg.append(s('path', { d, stroke: color, class: ['line', serie.dashed && 'line--dashed'].filter(Boolean).join(' ') }));
    if (points.length <= 40) {
      points.forEach((point) => svg.append(s('circle', { cx: sx(point.x.getTime()), cy: sy(point.y), r: 4, fill: color, class: 'dot' })));
    }
  });
  // Artı imleç + ipucu
  const cross = s('line', { y1: pad.top, y2: pad.top + innerH, class: 'crosshair', visibility: 'hidden' });
  svg.append(cross);
  const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
  svg.append(s('rect', {
    x: pad.left,
    y: pad.top,
    width: innerW,
    height: innerH,
    class: 'hit',
    onpointermove: (event) => {
      const box = svg.getBoundingClientRect();
      const t = minX + ((event.clientX - box.left) / box.width * width - pad.left) / innerW * (maxX - minX);
      const lines = [];
      let nearestX = null;
      for (const serie of sortedSeries) {
        let candidate = null;
        for (const point of serie.points) {
          if (point.x.getTime() > t) break;
          candidate = point;
        }
        if (!candidate) continue;
        nearestX ??= candidate.x;
        lines.push(`${serie.label}: ${formatValue(candidate.y)}`);
      }
      if (!lines.length) {
        cross.setAttribute('visibility', 'hidden');
        hideTip();
        return;
      }
      const x = sx(nearestX.getTime());
      cross.setAttribute('x1', x);
      cross.setAttribute('x2', x);
      cross.setAttribute('visibility', 'visible');
      showTip(event, [dateFmt.format(nearestX), ...lines]);
    },
    onpointerleave: () => {
      cross.setAttribute('visibility', 'hidden');
      hideTip();
    },
  }));
  const legendItems = series.map((serie, index) => ({ label: serie.label, color: serie.color ?? SERIES[index], dashed: serie.dashed }));
  if (refLine?.value > 0) legendItems.push({ label: refLine.label, color: 'var(--red)', dashed: true });
  return h('figure', { class: 'chart chart--lines' },
    yLabel ? h('p', { class: 'chart-ylabel' }, yLabel) : null,
    svg,
    legendItems.length > 1 ? legend(legendItems) : null,
    h('details', { class: 'chart-data' },
      h('summary', {}, 'Grafik verileri'),
      h('div', { class: 'md-table' }, chartTable(title, ['Seri', 'Tarih', 'Değer'],
        sortedSeries.flatMap((serie) => serie.points.map((point) => [serie.label, toISODate(point.x), formatValue(point.y)])), 'chart-data-table')),
    ),
  );
}

/* ---------------- İlerleme halkası ---------------- */

export function ring(fraction, { label, size = 112, tone = 'var(--accent)' } = {}) {
  const value = Math.max(0, Math.min(1, fraction || 0));
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  return h('div', { class: 'ring', role: 'img', 'aria-label': `${label ?? 'İlerleme'}: %${Math.round(value * 100)}` },
    s('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size },
      s('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-track' }),
      s('circle', {
        cx: size / 2,
        cy: size / 2,
        r,
        class: 'ring-value',
        stroke: tone,
        'stroke-dasharray': `${c * value} ${c}`,
        transform: `rotate(-90 ${size / 2} ${size / 2})`,
      }),
    ),
    h('span', { class: 'ring-text' }, `%${Math.round(value * 100)}`),
  );
}

/* ---------------- Yatay ilerleme listesi ---------------- */

export function meterList(items, { format = (v) => fmtNumber(v) } = {}) {
  return h('ul', { class: 'meters' }, items.map((item) => {
    const fraction = item.max ? Math.min(1, item.value / item.max) : 0;
    return h('li', {},
      h('div', { class: 'meter-head' },
        h('span', { class: 'meter-label' }, item.label),
        h('span', { class: 'meter-value' }, item.text ?? `${format(item.value)} / ${format(item.max)}`),
      ),
      h('div', { class: 'meter', role: 'progressbar', 'aria-label': item.label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraction * 100) },
        h('span', { style: { width: `${fraction * 100}%`, background: item.color ?? 'var(--s1)' } })),
    );
  }));
}

/* ---------------- Takvim ısı haritası ---------------- */

export function heatmap(valuesByDay, { weeks = 18, title = 'Çalışma takvimi', format = (v) => `${fmtNumber(v / 60, 1)} sa` } = {}) {
  const cell = 13;
  const gapPx = 3;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dow = (today.getDay() + 6) % 7; // Pazartesi = 0
  const start = new Date(today);
  start.setDate(today.getDate() - dow - (weeks - 1) * 7);
  const max = Math.max(1, ...valuesByDay.values());
  const width = 28 + weeks * (cell + gapPx);
  const height = 18 + 7 * (cell + gapPx);
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, class: 'heatmap', role: 'img', 'aria-label': title });
  const dayNames = ['Pzt', '', 'Çar', '', 'Cum', '', ''];
  dayNames.forEach((name, i) => name && svg.append(s('text', { x: 0, y: 18 + i * (cell + gapPx) + 10, class: 'tick' }, name)));
  const monthFmt = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
  const dayFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      if (date > today) continue;
      if (d === 0 && date.getMonth() !== lastMonth) {
        lastMonth = date.getMonth();
        svg.append(s('text', { x: 28 + w * (cell + gapPx), y: 10, class: 'tick' }, monthFmt.format(date)));
      }
      const iso = toISODate(date);
      const value = valuesByDay.get(iso) ?? 0;
      const level = value ? Math.min(4, Math.ceil((value / max) * 4)) : 0;
      svg.append(s('rect', {
        x: 28 + w * (cell + gapPx),
        y: 18 + d * (cell + gapPx),
        width: cell,
        height: cell,
        rx: 3,
        class: `heat heat-${level}`,
        onpointermove: (event) => showTip(event, [dayFmt.format(date), value ? format(value) : 'kayıt yok']),
        onpointerleave: hideTip,
      }));
    }
  }
  return h('figure', { class: 'chart chart--heat' }, svg,
    h('div', { class: 'heat-legend' }, h('span', {}, 'Az'), [0, 1, 2, 3, 4].map((level) => h('i', { class: `heat-${level}` })), h('span', {}, 'Çok')),
    chartTable(title, ['Tarih', 'Süre'], [...valuesByDay.entries()].sort().map(([day, value]) => [day, format(value)])),
  );
}

/* ---------------- Aşama zaman çizelgesi (Gantt) ---------------- */

export function gantt(rows, { title = 'Aşama zaman çizelgesi' } = {}) {
  const dated = rows.filter((row) => parseISODate(row.start) && parseISODate(row.end));
  if (!dated.length) return h('p', { class: 'muted small' }, 'Zaman çizelgesi için aşamalara başlangıç ve hedef tarihi gir.');
  const minT = Math.min(...dated.map((row) => parseISODate(row.start).getTime()));
  const maxT = Math.max(...dated.map((row) => parseISODate(row.end).getTime()), Date.now());
  const span = Math.max(86400000, maxT - minT);
  const todayPct = ((Date.now() - minT) / span) * 100;
  return h('figure', { class: 'chart gantt', 'aria-label': title },
    h('div', { class: 'gantt-rows' }, dated.map((row) => {
      const left = ((parseISODate(row.start).getTime() - minT) / span) * 100;
      const width = Math.max(1.5, ((parseISODate(row.end).getTime() - parseISODate(row.start).getTime()) / span) * 100);
      return h('div', { class: 'gantt-row' },
        h('span', { class: 'gantt-label' }, row.label),
        h('div', { class: 'gantt-track' },
          h('span', {
            class: ['gantt-bar', row.done && 'is-done', row.late && 'is-late'],
            style: { left: `${left}%`, width: `${width}%`, '--p': `${(row.progress ?? 0) * 100}%` },
            onpointermove: (event) => showTip(event, [row.label, `${row.start} → ${row.end}`, `%${Math.round((row.progress ?? 0) * 100)} tamam`]),
            onpointerleave: hideTip,
          }),
          todayPct >= 0 && todayPct <= 100 ? h('i', { class: 'gantt-today', style: { left: `${todayPct}%` }, title: 'Bugün' }) : null,
        ),
      );
    })),
    chartTable(title, ['Aşama', 'Başlangıç', 'Hedef', 'İlerleme'], dated.map((row) => [row.label, row.start, row.end, `%${Math.round((row.progress ?? 0) * 100)}`])),
  );
}
