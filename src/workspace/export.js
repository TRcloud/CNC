// Yedekleme / geri yükleme (JSON), CSV ve gerçek .xlsx (Office Open XML, fflate ile zip) dışa aktarımı.
import { zipSync, strToU8 } from 'fflate';
import { store, snapshotAll, restoreLegacy, normalizeState, SCHEMA_VERSION } from './store.js';
import { listFiles, replaceFiles, blobToBase64, base64ToBlob, saveSnapshot } from './files.js';
import { download, safeFilename, todayISO } from './util.js';

const BACKUP_FORMAT = 'cnc-atolye-yedek';

export async function buildBackup({ includeFiles = true } = {}) {
  const { atolye, legacy } = snapshotAll();
  const backup = {
    format: BACKUP_FORMAT,
    schema: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    app: 'CNC Rehberi · Atölye',
    data: structuredClone(atolye),
    legacy,
    includesFiles: includeFiles,
    files: [],
  };
  if (includeFiles) {
    const files = await listFiles();
    for (const file of files) {
      backup.files.push({
        id: file.id,
        name: file.name,
        type: file.type,
        size: file.size,
        tags: file.tags,
        note: file.note,
        link: file.link,
        createdAt: file.createdAt,
        base64: await blobToBase64(file.blob),
      });
    }
  }
  return backup;
}

export async function downloadBackup(options) {
  const backup = await buildBackup(options);
  const name = `${safeFilename(store.state.project.name)}-yedek-${todayISO()}.json`;
  download(name, JSON.stringify(backup), 'application/json');
  store.setPrefs({ lastBackupAt: Date.now() });
  return { name, files: backup.files.length };
}

/** Yedek dosyasını doğrular; içerik özetini döner. Hatalıysa anlaşılır bir hata fırlatır. */
export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Dosya geçerli bir JSON değil.');
  }
  if (!parsed || parsed.format !== BACKUP_FORMAT || !parsed.data || typeof parsed.data !== 'object'
      || Array.isArray(parsed.data) || !Array.isArray(parsed.data.log) || !Array.isArray(parsed.data.inventory)
      || ((parsed.includesFiles || parsed.files != null) && !Array.isArray(parsed.files))) {
    throw new Error('Bu dosya bir Atölye yedeği değil (biçim alanı eşleşmiyor).');
  }
  if (Number(parsed.schema) > SCHEMA_VERSION) {
    throw new Error('Yedek, bu uygulamadan daha yeni bir sürümle alınmış.');
  }
  const fileIds = new Set();
  for (const file of parsed.files ?? []) {
    if (!file || typeof file.id !== 'string' || !file.id || fileIds.has(file.id) || typeof file.base64 !== 'string') {
      throw new Error('Yedekte geçersiz veya tekrarlanan bir arşiv kaydı var.');
    }
    fileIds.add(file.id);
  }
  const data = normalizeState(parsed.data);
  const counts = {
    'Envanter': data.inventory.length,
    'Satın alma': data.purchases.length,
    'Tedarikçi': data.suppliers.length,
    'Günlük': data.log.length,
    'Görev': data.tasks.length,
    'Aşama': data.phases.length,
    'Test': data.tests.length,
    'Sorun': data.issues.length,
    'Revizyon': data.revisions.length,
    'GRBL ayarı': data.grbl.length,
    'Dosya': Array.isArray(parsed.files) ? parsed.files.length : 0,
  };
  return { backup: parsed, data, counts };
}

let restoring = false;

export async function restoreBackup({ backup, data, fileRecords }, { restoreFiles = true } = {}) {
  if (restoring) throw new Error('Başka bir geri yükleme sürüyor.');
  const records = restoreFiles ? fileRecords ?? ((backup.includesFiles || backup.files?.length) ? backup.files.map((file) => {
    const type = file.type ?? 'application/octet-stream';
    const blob = base64ToBlob(file.base64, type);
    return {
      id: file.id,
      name: file.name ?? 'dosya',
      type,
      size: blob.size,
      tags: Array.isArray(file.tags) ? file.tags : [],
      note: file.note ?? '',
      link: file.link ?? null,
      createdAt: file.createdAt ?? Date.now(),
      blob,
    };
  }) : null) : null;
  restoring = true;
  try {
    if (!store.flush()) throw new Error('Mevcut kayıtlar diske yazılamadı.');
    const previous = structuredClone(snapshotAll());
    if (records) previous.files = await listFiles();
    await saveSnapshot(previous, 'geri yükleme öncesi');
    if (records) await replaceFiles(records);
    restoreLegacy(backup.legacy);
    try {
      store.replaceAll(data, `Yedek (${typeof backup.createdAt === 'string' ? backup.createdAt.slice(0, 10) : 'tarih yok'})`);
    } catch (error) {
      restoreLegacy(previous.legacy, { removeMissing: true });
      if (previous.files) await replaceFiles(previous.files);
      throw error;
    }
  } finally {
    restoring = false;
  }
}

/* ---------------- CSV ---------------- */

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = Array.isArray(value) ? value.join(', ') : String(value);
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Türkçe Excel ile uyumlu: noktalı virgül ayraç + UTF-8 BOM. */
export function downloadCSV(filename, columns, rows) {
  const lines = [columns.map((column) => csvCell(column.label)).join(';')];
  for (const row of rows) {
    lines.push(columns.map((column) => {
      const value = column.value(row);
      return typeof value === 'number' ? String(value).replace('.', ',') : csvCell(value);
    }).join(';'));
  }
  download(filename, `﻿${lines.join('\r\n')}`, 'text/csv;charset=utf-8');
}

/* ---------------- XLSX ---------------- */

const xmlEscape = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  // XML 1.0'da geçersiz kontrol karakterlerini temizle
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

function columnName(index) {
  let name = '';
  let n = index + 1;
  while (n > 0) {
    const rest = (n - 1) % 26;
    name = String.fromCharCode(65 + rest) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

function sheetXML(sheet) {
  const widths = sheet.columns.map((column) => {
    const lengths = [column.label.length, ...sheet.rows.slice(0, 200).map((row) => String(column.value(row) ?? '').length)];
    return Math.min(60, Math.max(8, Math.max(...lengths) + 2));
  });
  const cols = widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('');
  const cell = (ref, value, style) => {
    if (value === null || value === undefined || value === '') return '';
    if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${ref}"${style ? ` s="${style}"` : ''}><v>${value}</v></c>`;
    const text = Array.isArray(value) ? value.join(', ') : value;
    return `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xmlEscape(text)}</t></is></c>`;
  };
  const header = `<row r="1">${sheet.columns.map((column, index) => cell(`${columnName(index)}1`, column.label, 1)).join('')}</row>`;
  const body = sheet.rows.map((row, rowIndex) => {
    const r = rowIndex + 2;
    return `<row r="${r}">${sheet.columns.map((column, index) => cell(`${columnName(index)}${r}`, column.value(row), column.money ? 2 : 0)).join('')}</row>`;
  }).join('');
  const lastRef = `${columnName(Math.max(0, sheet.columns.length - 1))}${sheet.rows.length + 1}`;
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + `<cols>${cols}</cols><sheetData>${header}${body}</sheetData>`
    + (sheet.rows.length ? `<autoFilter ref="A1:${lastRef}"/>` : '')
    + '</worksheet>';
}

function sheetName(name, used) {
  let base = String(name).replace(/[[\]:*?/\\]/g, ' ').slice(0, 31) || 'Sayfa';
  let candidate = base;
  let i = 2;
  while (used.has(candidate)) candidate = `${base.slice(0, 28)} ${i++}`;
  used.add(candidate);
  return candidate;
}

/** sheets: [{ name, columns: [{label, value(row), money}], rows }] */
export function buildXLSX(sheets) {
  const used = new Set();
  const names = sheets.map((sheet) => sheetName(sheet.name, used));
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
      + sheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
      + '</Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'
      + '</Relationships>'),
    'docProps/core.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
      + `<dc:title>${xmlEscape(store.state.project.name)}</dc:title><dc:creator>${xmlEscape(store.state.project.owner || 'CNC Atölye')}</dc:creator>`
      + `<dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created>`
      + '</cp:coreProperties>'),
    'xl/workbook.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
      + names.map((name, index) => `<sheet name="${xmlEscape(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')
      + '</sheets></workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + sheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')
      + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
      + '</Relationships>'),
    'xl/styles.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + '<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>'
      + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
      + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
      + '<fill><patternFill patternType="solid"><fgColor rgb="FFFFE9BF"/><bgColor indexed="64"/></patternFill></fill></fills>'
      + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
      + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
      + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
      + '</styleSheet>'),
  };
  sheets.forEach((sheet, index) => {
    files[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(sheetXML(sheet));
  });
  return zipSync(files, { level: 6 });
}

export function downloadXLSX(filename, sheets) {
  const bytes = buildXLSX(sheets);
  download(filename, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
