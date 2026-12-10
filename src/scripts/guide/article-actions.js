import { readGuideLibrary, writeGuideLibrary } from '../guide-library.js';

function setArticleActions() {
  const heading = document.querySelector('.content-panel > .sl-container > h1');
  if (!heading || heading.dataset.actionsReady === 'true') return;
  heading.dataset.actionsReady = 'true';
  const actions = document.createElement('div');
  actions.className = 'article-actions';
  const makeAction = (tag, text, path) => {
    const element = document.createElement(tag);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const shape = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    shape.setAttribute('d', path);
    svg.append(shape);
    const label = document.createElement('span');
    label.textContent = text;
    element.append(svg, label);
    return { element, label };
  };

  const { element: printButton } = makeAction('button', 'Sayfayı yazdır', 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1');
  printButton.type = 'button';
  printButton.addEventListener('click', () => window.print());

  const { element: copyButton, label: copyLabel } = makeAction('button', 'Bağlantıyı kopyala', 'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2');
  copyButton.type = 'button';
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      copyLabel.textContent = 'Kopyalandı';
      window.setTimeout(() => {
        copyLabel.textContent = 'Bağlantıyı kopyala';
      }, 1500);
    } catch (error) {
      copyLabel.textContent = 'Kopyalama başarısız';
      console.error('Sayfa bağlantısı panoya kopyalanamadı.', error);
    }
  });

  actions.append(printButton, copyButton);
  const path = location.pathname;
  if (/^\/(bolumler|egitim|baslangic)\//.test(path)) {
    const item = { title: heading.textContent.trim(), path };
    const { element: saved, label: savedLabel } = makeAction('button', 'Favorilere ekle', 'M6 4h12v17l-6-4-6 4z');
    saved.type = 'button';
    const update = (active) => {
      saved.setAttribute('aria-pressed', String(active));
      savedLabel.textContent = active ? 'Favorilerden çıkar' : 'Favorilere ekle';
    };
    const library = readGuideLibrary();
    library.recent = [item, ...library.recent.filter((entry) => entry.path !== path)].slice(0, 12);
    writeGuideLibrary(library);
    update(library.favorites.some((entry) => entry.path === path));
    saved.addEventListener('click', () => {
      const next = readGuideLibrary();
      const active = next.favorites.some((entry) => entry.path === path);
      next.favorites = active ? next.favorites.filter((entry) => entry.path !== path) : [item, ...next.favorites];
      if (writeGuideLibrary(next)) update(!active);
      else savedLabel.textContent = 'Favori kaydedilemedi';
    });
    const { element: browse } = makeAction('a', 'Favoriler ve arama', 'M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z');
    browse.href = '/atolye/?ara=1';
    actions.append(saved, browse);
  }
  heading.after(actions);
}

export { setArticleActions };
