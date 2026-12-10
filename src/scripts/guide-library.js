import { GUIDE_LIBRARY_KEY } from './guide/storage.js';

export { GUIDE_LIBRARY_KEY };

export function readGuideLibrary() {
  try {
    const data = JSON.parse(localStorage.getItem(GUIDE_LIBRARY_KEY) || '{}');
    const valid = (items) => Array.isArray(items) ? items.filter((item) =>
      !/\/(?:23-lazer-modulu-guvenlik|parcalar-lazer|motor-lazer-gecis)\//.test(item?.path ?? '') && typeof item?.title === 'string' && typeof item.path === 'string' && /^\/(bolumler|egitim|baslangic)\/[a-z0-9/-]*$/.test(item.path)) : [];
    return { favorites: valid(data.favorites), recent: valid(data.recent) };
  } catch {
    return { favorites: [], recent: [] };
  }
}

export function writeGuideLibrary(data) {
  try {
    localStorage.setItem(GUIDE_LIBRARY_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
