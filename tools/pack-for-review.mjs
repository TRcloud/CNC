import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { unzipSync, zipSync } from 'fflate';

const root = resolve(process.cwd());
const outputDirectory = join(root, 'inceleme');
const reportPath = join(root, 'RAPOR.md');
const maxFileSize = 20 * 1024 * 1024;
const force = process.argv.includes('--force');
const includePaths = [
  'dist',
  'src',
  'public',
  'tools',
  'tests',
  'docs/CNC_Rehberi_Son.md',
  '.github/skills',
  'astro.config.mjs',
  'playwright.config.mjs',
  'package.json',
  'package-lock.json',
  'README.md',
  'baslat.bat',
  'durdur.bat',
  'RAPOR.md',
  'ekran',
];
const excludedNames = new Set(['node_modules', '.git', '.astro', 'inceleme']);
const reportStart = '<!-- pack-for-review:large-files:start -->';
const reportEnd = '<!-- pack-for-review:large-files:end -->';

function localTimestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

function relativePosix(path) {
  return relative(root, path).split(sep).join('/');
}

function isExcluded(path) {
  return path.split(/[\\/]/).some((part) => {
    const name = part.toLowerCase();
    return excludedNames.has(name)
      || name.startsWith('.env')
      || name.endsWith('.zip')
      || name === '.ds_store'
      || name === 'thumbs.db';
  });
}

function collectFile(filePath, files, oversized) {
  const path = relativePosix(filePath);
  if (isExcluded(path)) return;
  const size = statSync(filePath).size;
  if (size > maxFileSize) {
    oversized.push(path);
    return;
  }
  files.set(path, filePath);
}

function collectPath(path, files, oversized) {
  const absolutePath = join(root, path);
  if (!existsSync(absolutePath) || isExcluded(path)) return;
  const stat = statSync(absolutePath);
  if (stat.isFile()) {
    collectFile(absolutePath, files, oversized);
    return;
  }
  if (!stat.isDirectory()) return;

  for (const entry of readdirSync(absolutePath, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))) {
    const childPath = join(absolutePath, entry.name);
    if (isExcluded(relativePosix(childPath))) continue;
    if (entry.isFile()) collectFile(childPath, files, oversized);
    else if (entry.isDirectory()) collectPath(relative(root, childPath), files, oversized);
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function updateReport(oversized) {
  if (!existsSync(reportPath)) return;
  const list = oversized.length
    ? oversized.map((path) => `- \`${path}\``).join('\n')
    : '- Yok.';
  const section = `${reportStart}\n\n### Paketleme sırasında atlanan 20 MB üzeri dosyalar\n\n${list}\n\n${reportEnd}`;
  const markerPattern = new RegExp(`${escapeRegExp(reportStart)}[\\s\\S]*?${escapeRegExp(reportEnd)}`);
  const current = readFileSync(reportPath, 'utf8');
  const updated = markerPattern.test(current)
    ? current.replace(markerPattern, section)
    : `${current.trimEnd()}\n\n${section}\n`;
  if (updated !== current) writeFileSync(reportPath, updated, 'utf8');
}

function main() {
  if (!existsSync(join(root, 'package.json'))) {
    throw new Error('Paketleme proje kökünden çalıştırılmalı (package.json bulunamadı).');
  }

  const missingRequired = ['dist', 'RAPOR.md'].filter((path) => !existsSync(join(root, path)));
  if (missingRequired.length) {
    console.warn(`Uyarı: gerekli paket girdileri eksik: ${missingRequired.join(', ')}.`);
    if (!force) throw new Error('Eksik girdilerle devam etmek için --force kullanın.');
  }

  const files = new Map();
  const oversized = [];
  for (const path of includePaths.filter((item) => item !== 'RAPOR.md')) {
    collectPath(path, files, oversized);
  }

  updateReport(oversized);
  if (existsSync(reportPath)) collectPath('RAPOR.md', files, oversized);

  const payload = {};
  let totalInputBytes = 0;
  for (const [path, filePath] of [...files.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const bytes = readFileSync(filePath);
    payload[path] = bytes;
    totalInputBytes += bytes.byteLength;
  }

  const archive = zipSync(payload, { level: 6 });
  mkdirSync(outputDirectory, { recursive: true });
  const archivePath = join(outputDirectory, `CNC-Kontrol-${localTimestamp()}.zip`);
  writeFileSync(archivePath, archive, { flag: 'wx' });

  const contents = unzipSync(readFileSync(archivePath));
  const paths = Object.keys(contents).sort();
  const requiredFiles = ['package.json', 'src/content/docs/index.md', 'dist/index.html'];
  const missingFiles = requiredFiles.filter((path) => !Object.hasOwn(contents, path));

  console.log(`Eklenen dosya sayısı: ${paths.length}`);
  console.log(`Kaynak toplamı: ${(totalInputBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Zip boyutu: ${(statSync(archivePath).size / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Zip yolu: ${archivePath}`);
  console.log(`Atlanan 20 MB üzeri dosyalar: ${oversized.length ? oversized.join(', ') : 'yok'}`);
  console.log('İlk 40 yol:');
  paths.slice(0, 40).forEach((path) => console.log(path));

  if (missingFiles.length) {
    console.error(`Zip doğrulaması başarısız; eksik dosyalar: ${missingFiles.join(', ')}.`);
    process.exitCode = 1;
    return;
  }
  console.log('Zip doğrulaması başarılı; arşiv açıldı ve zorunlu dosyalar bulundu.');
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
