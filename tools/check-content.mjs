import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const referencePath = join(root, 'docs', 'CNC_Rehberi_Son.md');
const allowlistPath = join(root, 'tools', 'content-allowlist.json');

function normalize(value) {
  return value
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c')
    .replace(/\\\|/g, '|')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readMarkdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return readMarkdownFiles(path);
    return /\.(md|mdx)$/i.test(entry.name) ? [path] : [];
  });
}

function extractFeatures(markdown) {
  const headings = [...markdown.matchAll(/^#{2,3}\s+(.+)$/gm)]
    .map((match) => normalize(match[1]))
    .filter((heading) => !/^\d{1,2}\.\s/.test(heading));
  const tableRows = [...markdown.matchAll(/^\s*\|.*\|\s*$/gm)]
    .map((match) => normalize(match[0]))
    .filter((row) => !/^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?$/.test(row));
  const codeBlocks = [...markdown.matchAll(/```[^\n]*\n([\s\S]*?)```/g)]
    .map((match) => normalize(match[1]));
  const codes = [...markdown.matchAll(/\b(?:ALARM|error):\d+\b/gi)]
    .map((match) => normalize(match[0]));
  return { headings, tableRows, codeBlocks, codes };
}

try {
  readFileSync(referencePath, 'utf8');
} catch (error) {
  if (error.code === 'ENOENT') {
    console.warn(`İçerik karşılaştırması yapılamadı: ${referencePath} bulunamadı.`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}

if (process.exitCode !== 1) {
  const reference = readFileSync(referencePath, 'utf8');
  const source = readMarkdownFiles(join(root, 'src', 'content', 'docs'))
    .map((path) => readFileSync(path, 'utf8'))
    .join('\n');
  const allowlist = JSON.parse(readFileSync(allowlistPath, 'utf8'));
  const expected = extractFeatures(reference);
  const actual = extractFeatures(source);
  const allowedPatterns = {
    headings: allowlist.headings ?? [],
    tableRows: allowlist.tableRows ?? [],
    codeBlocks: allowlist.codeBlocks ?? [],
    codes: allowlist.codes ?? [],
  };
  let allowedCount = 0;
  let failureCount = 0;

  for (const [type, values] of Object.entries(expected)) {
    const actualValues = new Set(actual[type]);
    const patterns = allowedPatterns[type].map((pattern) => new RegExp(pattern, 'i'));
    for (const value of new Set(values)) {
      if (actualValues.has(value)) continue;
      if (patterns.some((pattern) => pattern.test(value))) {
        allowedCount++;
        continue;
      }
      failureCount++;
      console.error(`Eksik ${type}: ${value}`);
    }
  }

  if (failureCount) {
    console.error(`${failureCount} allowlist dışı içerik eksik.`);
    process.exitCode = 1;
  } else {
    console.log(`İçerik denetimi başarılı. Kasıtlı lazer eksikleri: ${allowedCount}.`);
  }
}
