import { GUIDE_SHORTCUTS_KEY, readStoredValue } from './storage.js';

function shortcutsEnabled() {
  return readStoredValue(GUIDE_SHORTCUTS_KEY) !== 'off';
}

function isTyping(target) {
  return target instanceof HTMLElement
    && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

function setKeyboardShortcuts() {
  if (document.documentElement.dataset.keyboardShortcutsReady === 'true') return;
  document.documentElement.dataset.keyboardShortcutsReady = 'true';
  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-search-trigger]')
      : null;
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    document.querySelector('site-search button[data-open-modal]')?.click();
  });
  document.addEventListener('keydown', (event) => {
    if (isTyping(event.target) || event.altKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey && key === 'k') {
      event.preventDefault();
      document.querySelector('site-search button')?.click();
      return;
    }
    if (key === 'escape') {
      document.querySelector('site-search dialog[open]')?.close();
      return;
    }
    if (!shortcutsEnabled()) {
      if (key === '/') {
        event.preventDefault();
        document.querySelector('site-search button')?.click();
      }
      return;
    }
    if (key === '/') {
      event.preventDefault();
      document.querySelector('site-search button')?.click();
    } else if (!event.ctrlKey && key === 'j') {
      document.querySelector('.pagination-links a[rel="next"]')?.click();
    } else if (!event.ctrlKey && key === 'k') {
      document.querySelector('.pagination-links a[rel="prev"]')?.click();
    } else if (!event.ctrlKey && key === 'd') {
      document.querySelector('[data-theme-toggle]')?.click();
    }
  });
}

export { setKeyboardShortcuts };
