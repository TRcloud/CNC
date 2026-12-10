const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)/;

/** Sınırlı eğitim alt kümesi. Bir satır doğrulanmadan konum değiştirilmez. */
export function previewGcode(source) {
  if (source.length > 100_000) throw new Error('Önizleme en fazla 100.000 karakter kabul eder.');
  let point = [0, 0, 0];
  let mode = 0;
  let absolute = true;
  let scale = 1;
  let ended = false;
  const moves = [];

  for (const [index, raw] of source.split(/\r?\n/).entries()) {
    let line = raw.replace(/\([^()]*\)/g, '').split(';')[0].replace(/\s/g, '').toUpperCase();
    if (!line) continue;
    const fail = (message) => { throw new Error(`Satır ${index + 1}: ${message}`); };
    if (ended) fail('Program sonundan sonra komut var.');
    const groups = new Set();
    const coordinates = new Map();
    while (line) {
      const letter = line[0];
      const match = line.slice(1).match(number);
      if (!match) fail('Geçersiz sözcük.');
      const value = Number(match[0]);
      if (!Number.isFinite(value)) fail('Sayı sonlu olmalı.');
      line = line.slice(1 + match[0].length);

      if (letter === 'G') {
        let group;
        switch (value) {
          case 0: case 1: group = 'hareket'; mode = value; break;
          case 20: case 21: group = 'birim'; scale = value === 20 ? 25.4 : 1; break;
          case 90: case 91: group = 'mesafe'; absolute = value === 90; break;
          default: fail(`G${value} bu önizlemede desteklenmiyor.`);
        }
        if (groups.has(group)) fail(`Bir satırda iki ${group} kipi olamaz.`);
        groups.add(group);
      } else if ('XYZ'.includes(letter)) {
        if (coordinates.has(letter)) fail(`${letter} aynı satırda iki kez belirtilmiş.`);
        coordinates.set(letter, value);
      } else if (letter === 'F' && value > 0 && !groups.has('F')) {
        groups.add('F'); // Yalnızca sözdizimi. Geçişler gerçek zamanı temsil etmez.
      } else if (letter === 'M' && (value === 2 || value === 30) && !ended) {
        ended = true;
      } else {
        fail(`${letter}${value} bu önizlemede desteklenmiyor.`);
      }
    }
    if (!coordinates.size) continue;
    if (ended) fail('Program sonu ayrı satırda olmalı.');
    const target = point.map((previous, axis) => {
      const value = coordinates.get('XYZ'[axis]);
      return value === undefined ? previous : value * scale + (absolute ? 0 : previous);
    });
    if (target.some((value) => !Number.isFinite(value))) fail('Konum hesaplanamadı.');
    moves.push({ from: point, to: target, rapid: mode === 0, line: index + 1 });
    point = target;
  }
  return moves;
}
