import { GUIDE_CHECKLIST_KEY, readStoredJSON, writeStoredJSON } from './storage.js';

function setChecklist() {
  const lists = [...document.querySelectorAll('[data-checklist]')];
  const stored = readStoredJSON(GUIDE_CHECKLIST_KEY, {});

  lists.forEach((list, listIndex) => {
    if (list.dataset.initialized === 'true') return;
    list.dataset.initialized = 'true';
    const listId = list.dataset.checklist.trim() || `checklist-${listIndex + 1}`;
    list.dataset.checklist = listId;
    const legacyList = listId === 'startup';
    const checkboxes = [...list.querySelectorAll('input[type="checkbox"]')];

    if (!legacyList) {
      checkboxes.forEach((checkbox, index) => {
        const oldId = checkbox.id;
        const newId = `${listId}-${index + 1}`;
        if (oldId === newId) return;
        list.querySelectorAll('label[for]').forEach((label) => {
          if (label.htmlFor === oldId) label.htmlFor = newId;
        });
        checkbox.id = newId;
      });
    }

    const storageId = (checkbox) => legacyList ? checkbox.id : `${listId}:${checkbox.id}`;
    const progress = list.querySelector('progress[data-checklist-progress]');
    const count = list.querySelector('[data-checklist-count]');
    const reset = list.querySelector('[data-checklist-reset]');

    const update = () => {
      const completed = checkboxes.filter((checkbox) => checkbox.checked).length;
      progress.value = completed;
      progress.max = checkboxes.length;
      count.textContent = `${completed}/${checkboxes.length}`;
      progress.setAttribute('aria-label', `${completed}/${checkboxes.length} adım tamamlandı`);
      const latest = readStoredJSON(GUIDE_CHECKLIST_KEY, {});
      checkboxes.forEach((checkbox) => {
        latest[storageId(checkbox)] = checkbox.checked;
      });
      writeStoredJSON(GUIDE_CHECKLIST_KEY, latest);
      setGuideResume();
    };

    checkboxes.forEach((checkbox) => {
      checkbox.checked = stored[storageId(checkbox)] === true;
      checkbox.addEventListener('change', update);
    });
    reset?.addEventListener('click', () => {
      checkboxes.forEach((checkbox) => {
        checkbox.checked = false;
      });
      update();
    });
    update();
  });
}

export function setGuideResume() {
  const panel = document.querySelector('[data-guide-resume]');
  if (!panel) return;
  const message = 'Motorlu CNC kurulumu.';
  const checks = [...document.querySelectorAll('[data-checklist] input[type="checkbox"]')];
  const done = checks.filter((checkbox) => checkbox.checked).length;
  if (!done) {
    panel.hidden = true;
    return;
  }
  const link = panel.querySelector('[data-guide-resume-link]');
  panel.querySelector('[data-guide-resume-detail]').textContent = `${message} İlk çalıştırma kontrolü ${done}/${checks.length}.`;
  link.href = done === checks.length ? '/bolumler/11-ilk-calistirma-kalibrasyon/' : '#checklist-title';
  link.textContent = done === checks.length ? 'Kalibrasyon rehberini aç' : 'Kontrol listesine dön';
  panel.hidden = false;
  const setup = document.querySelector('.setup-choice-banner');
  if (setup) setup.hidden = true;
}

export { setChecklist };
