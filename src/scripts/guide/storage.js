export const GUIDE_CHECKLIST_KEY = 'cnc-guide-checklist';
export const GUIDE_SHORTCUTS_KEY = 'cnc-guide-shortcuts';
export const GUIDE_LIBRARY_KEY = 'cnc-guide-library-v1';

export function readStoredJSON(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return fallback;
    const value = JSON.parse(stored);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;
  } catch (error) {
    console.error(`"${key}" kaydı okunamadı.`, error);
    return fallback;
  }
}

export function writeStoredJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`"${key}" kaydı yazılamadı.`, error);
    return false;
  }
}

export function readStoredValue(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`"${key}" tercihi okunamadı.`, error);
    return null;
  }
}

export function writeStoredValue(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`"${key}" tercihi kaydedilemedi.`, error);
    return false;
  }
}
