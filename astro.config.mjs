import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { chapters } from './src/data/chapters.js';

const chapter = (number) => {
  const item = chapters.find((entry) => entry.n === number);
  if (!item) throw new Error(`Bilinmeyen bölüm numarası: ${number}`);
  const label = item.label.replace(/^\d+\.\s*/, '');
  return {
    label,
    badge: { text: item.n, class: 'chapter-number' },
    link: `/bolumler/${item.n}-${item.slug}/`,
  };
};

const group = (label, items) => ({ label, collapsed: true, items });

// Starlight injects its sitemap integration automatically; with no `site` it only warns and skips.
const noSiteSitemap = { name: '@astrojs/sitemap', hooks: {} };

export default defineConfig({
  integrations: [
    noSiteSitemap,
    starlight({
      title: 'CNC Rehberi',
      defaultLocale: 'root',
      locales: {
        root: {
          label: 'Türkçe',
          lang: 'tr',
        },
      },
      customCss: ['./src/styles/custom.css'],
      components: {
        Footer: './src/components/Footer.astro',
        Head: './src/components/Head.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        ThemeSelect: './src/components/ThemeToggle.astro',
        SocialIcons: './src/components/HeaderLinks.astro',
      },
      sidebar: [
        { label: 'Yenilikler', link: '/yenilikler/' },
        group('Görsel eğitim', [
          { label: 'Parça atlası ve dokümanlar', link: '/egitim/parca-atlasi/' },
          { label: 'Eksenler ve kod önizlemesi', link: '/egitim/takim-yolu/' },
          { label: 'G/M kodları ve teknik sözlük', link: '/egitim/kod-sozlugu/' },
        ]),
        group('Başlangıç ve Parçalar', [
          { label: 'Motorlu CNC kurulumu', link: '/baslangic/sihirbaz/' },
          { label: 'RS-775 motor parçaları', link: '/baslangic/parcalar-motor/' },
          { label: 'Ortak parçalar', link: '/baslangic/parcalar-ortak/' },
        ]),
        group('Kurulum', [
          chapter('01'),
          chapter('02'),
          chapter('03'),
          chapter('04'),
        ]),
        group('GRBL', [
          chapter('05'),
          chapter('06'),
          chapter('07'),
          chapter('08'),
        ]),
        group('Yazılım', [
          chapter('09'),
          chapter('10'),
          chapter('11'),
        ]),
        group('Elektrik ve EMI', [
          chapter('12'),
          chapter('13'),
          chapter('14'),
          chapter('15'),
        ]),
        group('Hata ve Sorun Giderme', [
          chapter('16'),
          chapter('17'),
        ]),
        group('Kazıma ve PCB', [
          chapter('18'),
          chapter('19'),
        ]),
        group('Firmware', [
          chapter('20'),
        ]),
        group('Mekanik ve Güvenlik', [
          chapter('21'),
          chapter('22'),
          chapter('24'),
          chapter('25'),
          chapter('26'),
        ]),
        {
          label: 'Proje Çalışma Alanı',
          items: [{ label: 'Atölye · panel, bütçe, günlük', link: '/atolye/' }],
        },
      ],
      editLink: {
        willBeDisplayed: false,
      },
      lastUpdated: false,
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
      expressiveCode: {
        themes: ['github-light', 'github-dark'],
      },
    }),
  ],
});
