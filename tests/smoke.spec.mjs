import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const routes = [
  '/',
  '/bolumler/16-grbl-alarm-hata-durum-kodlari/',
  '/bolumler/05-grbl-yukleme-ve-ayarlar/',
  '/atolye/',
];
const widths = [360, 390, 768, 1280, 1920, 2560];

test('target pages fit mobile and desktop widths in both themes', async ({ page }) => {
  const consoleErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  for (const theme of ['light', 'dark']) {
    await page.addInitScript((selectedTheme) => {
      localStorage.setItem('starlight-theme', selectedTheme);
    }, theme);

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await page.goto(route);
        const heading = page.locator('main h1').first();
        await expect(heading).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        expect((await heading.boundingBox()).y).toBeLessThan(300);

        if (route === '/' || route === '/atolye/') {
          const headerSelector = route === '/' ? 'header.header' : '.ws-top';
          const header = page.locator(headerSelector);
          const styles = await header.evaluate((element) => {
            const computed = getComputedStyle(element);
            const channels = computed.backgroundColor.match(/[\d.]+/g) ?? [];
            return {
              alpha: channels.length === 4 ? Number(channels[3]) : 1,
              backdropFilter: computed.backdropFilter,
            };
          });
          expect(styles.alpha).toBe(1);
          expect(styles.backdropFilter).toBe('none');
        }
      }
    }
  }
  expect(consoleErrors).toEqual([]);
});

test('mobile menu and theme controls are visible and theme persists', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/bolumler/16-grbl-alarm-hata-durum-kodlari/');

  const menuButton = page.locator('.sl-menu-button');
  await expect(menuButton).toBeVisible();
  await menuButton.click();
  await expect(page.locator('#starlight__sidebar')).toHaveAttribute('popover', 'auto');
  await expect.poll(() => page.locator('#starlight__sidebar').evaluate((element) => element.matches(':popover-open'))).toBe(true);

  await expect(page.locator('.mobile-preferences .theme-toggle')).toBeVisible();
  await menuButton.click();
  const themeButton = page.locator('header .theme-toggle');
  await expect(themeButton).toBeVisible();
  await expect(themeButton).toHaveCount(1);
  await themeButton.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(themeButton).toHaveAttribute('aria-pressed', 'true');
  expect(await themeButton.locator('svg').evaluateAll((icons) => icons.filter((icon) => Number(getComputedStyle(icon).opacity) > 0.5).length)).toBe(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('.sl-menu-button').click();
  await expect(page.locator('.mobile-preferences .theme-toggle')).toBeVisible();
});

test('alarm and error table filters find the requested codes', async ({ page }) => {
  await page.goto('/bolumler/16-grbl-alarm-hata-durum-kodlari/');

  await page.getByRole('searchbox', { name: 'Alarm kodlarında ara' }).fill('alarm:2');
  const alarmTable = page.getByRole('heading', { name: '16.1 Alarm kodları' }).locator('xpath=following::table[1]');
  await expect(alarmTable.locator('tbody tr:not([hidden])')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Hata kodlarında ara' }).fill('error:36');
  const errorTable = page.getByRole('heading', { name: /16\.2 Hata kodları/ }).locator('xpath=following::table[1]');
  await expect(errorTable.locator('tbody tr:not([hidden])')).toHaveCount(1);
});

test('8 mm leadscrew calculates to 400 step/mm', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-calculator="steps"] output')).toContainText('400.000 step/mm');
});

test('checklist deep link stays valid and keeps checklist row content together', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#checklist-title');

  const checklist = page.locator('#checklist-title');
  await expect(checklist).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'İlk çalıştırma kontrol listesi' })).toBeVisible();
  await expect(checklist).toHaveAttribute('aria-label', 'İlk çalıştırma kontrol listesi');

  const fourthStep = checklist.locator('li').nth(3).locator('label span');
  await expect(fourthStep).toContainText('115200 baud');
  await expect(fourthStep.locator('code')).toHaveText('Grbl 1.1h');
  expect(await fourthStep.evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThan(300);
});

test('table of contents marks the heading that was clicked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/bolumler/16-grbl-alarm-hata-durum-kodlari/');

  const clickedLink = page.locator('.right-sidebar-panel a').filter({ hasText: '16.2 Hata kodları' });
  const clickedHash = await clickedLink.evaluate((link) => link.hash);
  await clickedLink.click();

  await expect.poll(() => page.locator('.right-sidebar-panel a[aria-current="true"]').evaluate((link) => link.hash))
    .toBe(clickedHash);
});

test('Atölye header links back to the guide on mobile and desktop', async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/atolye/');
    const guideLink = page.locator('.ws-guide-link');
    await expect(guideLink).toBeVisible();
    await expect(guideLink).toHaveAttribute('href', '/');
    await guideLink.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('main h1').first()).toBeVisible();
  }
});

test('Tümünde Ara opens the centered wide site search without leaving the home page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.locator('site-search button[data-open-modal]')).toBeEnabled();
  await page.locator('header.header .header-links [data-search-trigger]').click();

  const dialog = page.locator('site-search dialog');
  await expect(dialog).toHaveAttribute('open', '');
  await expect(page).toHaveURL(/\/$/);
  const bounds = await dialog.boundingBox();
  expect(Math.abs(bounds.x + bounds.width / 2 - 640)).toBeLessThan(2);
  expect(Math.abs(bounds.y + bounds.height / 2 - 450)).toBeLessThan(2);
  expect(bounds.width).toBeGreaterThan(700);
});

test('capture mobile and widescreen theme screenshots', async ({ page }) => {
  await mkdir('ekran', { recursive: true });
  for (const [width, height, name] of [
    [390, 844, '390'],
    [1920, 1080, '1920'],
  ]) {
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width, height });
      await page.addInitScript((selectedTheme) => {
        localStorage.setItem('starlight-theme', selectedTheme);
      }, theme);
      await page.goto('/');
      await page.screenshot({
        path: join('ekran', `${name}-${theme}.png`),
        fullPage: true,
      });
    }
  }
});
