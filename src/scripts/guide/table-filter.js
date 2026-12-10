export function normalizeSearch(value) {
  return value
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

export function matchesFilter(row, query, kind) {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return true;

  const codeQuery = normalizedQuery.match(/^(error|hata|alarm)(\d+)$/);
  if (codeQuery && kind === 'error' && codeQuery[1] !== 'alarm') {
    return normalizeSearch(row.firstCell) === codeQuery[2];
  }
  if (codeQuery && kind === 'alarm' && codeQuery[1] === 'alarm') {
    return normalizeSearch(row.firstCell) === `alarm${codeQuery[2]}`;
  }
  return normalizeSearch(row.text).includes(normalizedQuery);
}
