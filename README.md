# Arduino Uno + CNC Shield v3.0 + GRBL Kılavuzu

Arduino Uno, CNC Shield v3.0 ve GRBL v1.1h ile motorlu CNC yapımını anlatan Türkçe teknik rehber. Projede ayrıca hesaplayıcılar, aranabilir tablolar ve tarayıcıda çalışan Atölye çalışma alanı bulunur.

## Proje içeriği

- GRBL kurulumu, sürücü ayarları, kablolama, güvenlik, kalibrasyon ve sorun giderme kılavuzu.
- Alarm/hata tabloları için filtreleme, genel arama ve CNC hesaplayıcıları.
- Atölye'de kontrol listeleri, envanter, görevler, bütçe ve günlük kayıtları.
- Atölye verileri bu tarayıcının yerel depolamasında tutulur; yedekleme ve geri yükleme Ayarlar bölümündedir.

23 numaralı bölüm (lazer modülü) bu sürümde yoktur; bölüm numaraları orijinal rehberle uyumlu kalsın diye atlanmıştır.

## Gereksinimler

- Node.js 22 veya üzeri
- npm

## Geliştirme

```sh
npm ci
npm run dev
```

Astro geliştirme sunucusu varsayılan olarak `http://localhost:4321` adresinde açılır.

## Doğrulama

```sh
npm test
npm run check:content
npm run build
```

Tarayıcı testleri için Playwright Chromium'u bir kez kurun:

```sh
npx playwright install chromium
npm run test:e2e
```

## Derleme ve yayınlama

```sh
npm run build
npm run preview
```

Statik yayın çıktısı `dist/` klasörüne üretilir ve GitHub Pages, Netlify, Cloudflare Pages gibi statik barındırma servislerinde yayınlanabilir. CI ortamında `npm ci` ardından `npm run build` çalıştırıp `dist/` klasörünü yayınlayın.

Windows'ta `baslat.bat` projeyi derleyip önizleme sunucusunu başlatır; `durdur.bat` yalnızca bu projeye ait sunucuyu durdurur. Başka bir uygulama 4321 portunu kullanıyorsa o sürece dokunulmaz.

## İçerik ve görseller

Rehber içeriği `src/content/docs/` altındadır. Fotoğraf eklemek için görselleri `public/images/` altına koyup ilgili bölümde erişilebilir alt metinli bir görsel bağlantısı kullanın.
