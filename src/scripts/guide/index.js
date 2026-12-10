import { setTableBehaviors } from './tables.js';
import { setCalculators } from './calculators.js';
import { setChecklist, setGuideResume } from './checklist.js';
import { setArticleActions } from './article-actions.js';
import { setKeyboardShortcuts } from './shortcuts.js';

function init() {
  setTableBehaviors();
  setCalculators();
  setChecklist();
  setArticleActions();
  setGuideResume();
  setKeyboardShortcuts();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
