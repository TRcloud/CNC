# İnceleme Raporu

## 1. Özet

Önceki düzeltme çalışmasında CNC rehberi, hesaplayıcılar, erişilebilirlik, Atölye ve içerik doğrulama iyileştirildi. Build ve içerik denetimi başarılı oldu; yedi otomatik test geçti. `fflate` kullanan Node betiğiyle 299 dosyalı inceleme ZIP'i oluşturuldu, açılarak doğrulandı ve 20 MB üzeri dosya atlanmadı. Önceki düzeltme promptu çalışma alanında bulunmadığından 1–16 tablosunun konu başlıkları önceki oturum notlarından yeniden oluşturuldu; birebir madde eşlemesi doğrulanamıyor.

## 2. Ortam

- Node.js: `v26.14.0`
- npm: `11.21.3`
- Astro: `7.4.14` (`package.json`: `^7.4.14`)
- Starlight: `0.43.2` (`package.json`: `^0.43.2`)
- `npm ci`: `node_modules/` ve `package-lock.json` bulunduğu, kilit dosyası bu çalışmada değiştirilmediği için çalıştırılmadı.

## 3. Madde madde durum tablosu

> Not: `CNC_VSCode_Copilot_Prompt_Inceleme_ve_Duzeltme.md` mevcut çalışma alanında ve üst klasörde bulunamadı. Aşağıdaki 16 konu önceki oturum özeti ve değişiklik kayıtlarından çıkarılmıştır; orijinal başlıkların aynısı olduğu iddia edilmemektedir.

| # | Konu özeti | Durum | Dosyalar ve doğrulama |
|---:|---|---|---|
| 1 | GRBL yükleme bölümüne 5.4–5.6 eklenmesi | Yapıldı | `src/content/docs/bolumler/05-grbl-yukleme-ve-ayarlar.md`; build ve `check:content` geçti, üç başlık dosyada mevcut. |
| 2 | Üst çubuğun opak olması | Yapıldı | `src/styles/custom.css`; tarayıcıda açık/koyu modda arka plan opak, `backdrop-filter: none` ölçüldü. |
| 3 | Duyarlı sayfa düzeni ve geniş ekranlar | Yapıldı | `src/styles/tokens.css`, `src/styles/custom.css`; 390/1280/1920/2560 px tarayıcı kontrollerinde yatay taşma görülmedi. |
| 4 | Geniş/uzun tabloların erişilebilir kaydırma ve açma davranışı | Yapıldı | `src/scripts/guide/tables.js`; 36 satırlı tabloda daralt/aç durumu ve `aria-expanded` tarayıcıda kontrol edildi. |
| 5 | Alarm/hata tablosu filtresi ve boş sonuç bildirimi | Yapıldı | `src/scripts/guide/tables.js`; “hatalı sayı biçimi” araması 1 satır buldu, eşleşmeyen arama boş sonuç mesajı gösterdi. |
| 6 | Birden fazla kontrol listesi ve eski ilerleme kaydı | Yapıldı | `src/scripts/guide/checklist.js`, `src/scripts/guide/storage.js`; eski anahtar korunarak 1/8 ilerlemenin yenileme sonrası kaldığı ve sıfırlama çalıştığı görüldü. İki listenin bağımsızlığı ayrıca tarayıcıda sınanmadı. |
| 7 | Kısayol tercihinin ayarlardan yönetilmesi | Yapıldı | `src/scripts/guide/shortcuts.js`, `src/workspace/views/ayarlar.js`; kapalıyken `d` temayı değiştirmedi, `/` aramayı açtı. |
| 8 | Büyük rehber betiğinin modüllere ayrılması | Yapıldı | `src/scripts/guide/`; Astro build başarılı, eski `src/scripts/guide.js` kaldırıldı. |
| 9 | Steps/mm ve sürücü formüllerinin saf hesap fonksiyonları | Yapıldı | `src/scripts/guide/calc.js`, `tools/calc.test.mjs`; `npm test` geçti, ayrıca gerçek fonksiyon çıktıları Bölüm 7’de verildi. |
| 10 | Hesaplayıcı doğrulaması, güvenli Vref ve kopyalama düğmeleri | Yapıldı | `src/scripts/guide/calculators.js`; A4988 için 0.800/0.600 V ve geçersiz giriş bildirimi tarayıcıda kontrol edildi. Panoya gerçek kopyalama ayrıca uçtan uca denenmedi. |
| 11 | Atölye ikonlarının bağımsızlaştırılması | Yapıldı | `src/workspace/icons.js` ve ilgili Atölye modülleri; Astro build başarılı. |
| 12 | Otomatik birim ve içerik denetimleri | Yapıldı | `tools/*.test.mjs`, `tools/check-content.mjs`, `tools/content-allowlist.json`; yedi test ve içerik denetimi başarılı. |
| 13 | Sidebar bölüm numaralarının rozet olarak gösterilmesi | Yapıldı | `astro.config.mjs`; build başarılı, tarayıcı gezinmesinde numaralı bölüm bağlantıları görüldü. |
| 14 | 23. bölümün atlandığının belgelenmesi ve sitemap yapılandırması | Yapıldı | `README.md`, `src/content/docs/yenilikler.mdx`, `astro.config.mjs`; build başarılı ve 23. bölüm rotası üretilmedi. |
| 15 | Atölye depolama kotasına yaklaşınca uyarı | Yapıldı | `src/workspace/views/panel.js`; build başarılı. Gerçek tarayıcı kotasını doldurarak uyarı eşiği ayrıca sınanmadı. |
| 16 | Projeye ait sunucuyu güvenli başlatma/durdurma | Kısmen | `baslat.bat`, `durdur.bat`, `README.md`; mevcut sunucu sahipliği doğrulanamayınca iki betiğin de sürece dokunmadığı doğrulandı. Temiz portta başarılı başlat/durdur döngüsü, mevcut Astro süreci nedeniyle tamamlanmadı. |

## 4. Değişen dosyalar

Aşağıdaki liste önceki oturumun değişiklik kaydı ve bu paketleme çalışmasındaki değişikliklere dayanır.

**Yeni dosyalar**

- `RAPOR.md`
- `durdur.bat`
- `src/scripts/guide/article-actions.js`
- `src/scripts/guide/calc.js`
- `src/scripts/guide/calculators.js`
- `src/scripts/guide/checklist.js`
- `src/scripts/guide/index.js`
- `src/scripts/guide/shortcuts.js`
- `src/scripts/guide/storage.js`
- `src/scripts/guide/tables.js`
- `src/workspace/icons.js`
- `tools/calc.test.mjs`
- `tools/check-content.mjs`
- `tools/content-allowlist.json`
- `tools/pack-for-review.mjs`
- `tools/store.test.mjs`
- `tools/test-workspace-conflict.mjs`

**Değiştirilen dosyalar**

- `.gitignore`, `package.json`, `README.md`, `astro.config.mjs`, `baslat.bat`
- `src/components/Footer.astro`, `src/components/Head.astro`, `src/components/ThemeToggle.astro`
- `src/content/docs/index.md`, `src/content/docs/yenilikler.mdx`
- `src/content/docs/bolumler/05-grbl-yukleme-ve-ayarlar.md`
- `src/scripts/guide-library.js`
- `src/styles/custom.css`, `src/styles/tokens.css`
- `src/workspace/main.js`, `src/workspace/markdown.js`, `src/workspace/store.js`, `src/workspace/ui.js`, `src/workspace/util.js`
- `src/workspace/views/ayarlar.js`, `araclar.js`, `arsiv.js`, `butce.js`, `envanter.js`, `gorevler.js`, `gunluk.js`, `panel.js`, `rapor.js`, `revizyonlar.js`, `sorunlar.js`

**Silinen dosya**

- `src/scripts/guide.js` — sorumlulukları `src/scripts/guide/` modüllerine taşındı.

## 5. Komut sonuçları

Çıktılar, her komutun son 60 satırıyla sınırlıdır.

### `node -v` — çıkış kodu 0

```text
v26.14.0
```

### `npm -v` — çıkış kodu 0

```text
11.21.3
```

### `npm ci` — çalıştırılmadı

```text
SKIPPED: node_modules and package-lock.json are present; the lockfile was not changed in this task.
EXIT_CODE=N/A (conditional command not required)
```

### `npm run build` — çıkış kodu 0

```text
> cnc-grbl-kilavuzu@1.0.0 build
> astro build

22:57:44 [content] Syncing content
22:57:44 [content] Synced content
22:57:44 [types] Generated 580ms
22:57:44 [build] output: "static"
22:57:44 [build] mode: "static"
22:57:44 [build] directory: <project>/dist/
22:57:44 [build] Collecting build info...
22:57:44 [build] ✓ Completed in 703ms.
22:57:44 [build] Building static entrypoints...
22:57:44 [vite] ✓ built in 498ms
22:57:45 [vite] ✓ built in 571ms
22:57:45 [build] Rearranging server assets...

 generating static routes
22:57:45   ├─ /404.html (+17ms)
22:57:45   ├─ /atolye/index.html (+4ms)
22:57:45   ├─ /baslangic/parcalar-motor/index.html (+24ms)
22:57:45   ├─ /baslangic/parcalar-ortak/index.html (+14ms)
22:57:45   ├─ /baslangic/sihirbaz/index.html (+5ms)
22:57:45   ├─ /bolumler/01-donanim-kurulumu/index.html (+9ms)
22:57:45   ├─ /bolumler/02-a4988-vref-akim-sinirlama/index.html (+6ms)
22:57:45   ├─ /bolumler/03-mikro-adim-jumper-ayarlari/index.html (+5ms)
22:57:45   ├─ /bolumler/04-cnc-shield-pinout-lojik-yapi/index.html (+5ms)
22:57:46   ├─ /bolumler/05-grbl-yukleme-ve-ayarlar/index.html (+3ms)
22:57:46   ├─ /bolumler/06-motorsuz-guvenlik-test/index.html (+3ms)
22:57:46   ├─ /bolumler/07-z-probe-candle-height-map/index.html (+3ms)
22:57:46   ├─ /bolumler/08-firmware-ekosistemi/index.html (+3ms)
22:57:46   ├─ /bolumler/09-g-code-gonderici-yazilimlar/index.html (+3ms)
22:57:46   ├─ /bolumler/10-cad-cam-yazilimlari/index.html (+4ms)
22:57:46   ├─ /bolumler/11-ilk-calistirma-kalibrasyon/index.html (+7ms)
22:57:46   ├─ /bolumler/12-usb-seri-ve-baud/index.html (+3ms)
22:57:46   ├─ /bolumler/13-emi-limit-switch/index.html (+6ms)
22:57:46   ├─ /bolumler/14-spindle-mosfet-diyot/index.html (+6ms)
22:57:46   ├─ /bolumler/15-induktif-kapasitif-sensor/index.html (+6ms)
22:57:46   ├─ /bolumler/16-grbl-alarm-hata-durum-kodlari/index.html (+5ms)
22:57:46   ├─ /bolumler/17-belirtiye-gore-sorun-giderme/index.html (+4ms)
22:57:46   ├─ /bolumler/18-kazima-parametreleri/index.html (+4ms)
22:57:46   ├─ /bolumler/19-pcb-kazima-is-akisi/index.html (+4ms)
22:57:46   ├─ /bolumler/20-firmware-derleme-ayarlari/index.html (+6ms)
22:57:46   ├─ /bolumler/21-mekanik-gonye-spindle-backlash/index.html (+12ms)
22:57:46   ├─ /bolumler/22-fiziksel-acil-durdurma/index.html (+5ms)
22:57:46   ├─ /bolumler/24-offline-kontrolcu-bluetooth/index.html (+2ms)
22:57:46   ├─ /bolumler/25-ek-guvenlik-atolye-notlari/index.html (+2ms)
22:57:46   ├─ /bolumler/26-kaynaklar/index.html (+2ms)
22:57:46   ├─ /egitim/kod-sozlugu/index.html (+4ms)
22:57:46   ├─ /egitim/parca-atlasi/index.html (+13ms)
22:57:46   ├─ /egitim/takim-yolu/index.html (+14ms)
22:57:46   ├─ /index.html (+4ms)
22:57:46   ├─ /yenilikler/index.html (+16ms)
22:57:46 ✓ Completed in 320ms.

22:57:46 [build] ✓ Completed in 2.09s.
22:57:46 [starlight:pagefind] Building search index with Pagefind...
22:57:47 [starlight:pagefind] Found 35 HTML files.
22:57:48 [starlight:pagefind] Finished building search index in 1.88s.
22:57:48 [build] 35 page(s) built in 4.71s
22:57:48 [build] Complete!
EXIT_CODE=0
```

### `npm test` — çıkış kodu 0

```text
> cnc-grbl-kilavuzu@1.0.0 test
> node --test tools/

✔ steps/mm supports leadscrews and GT2 belts (0.5097ms)
✔ Vref formulas match supported drivers (0.1333ms)
✔ calculators reject nonpositive and unsupported values (0.0765ms)
✔ emptyState initializes independent empty collections (0.7246ms)
✔ normalizeState replaces malformed collections and preserves valid items (0.1796ms)
✔ replaceAll rejects an external storage change instead of overwriting it (0.8598ms)
✔ a pending edit keeps its own recovery copy when another tab saves (17.0802ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 139.1571
EXIT_CODE=0
```

### `npm run check:content` — çıkış kodu 0

```text
> cnc-grbl-kilavuzu@1.0.0 check:content
> node tools/check-content.mjs

İçerik denetimi başarılı. Kasıtlı lazer eksikleri: 9.
EXIT_CODE=0
```

### `npm ls astro @astrojs/starlight` — çıkış kodu 0

```text
cnc-grbl-kilavuzu@1.0.0 <project>
+-- @astrojs/starlight@0.43.2
| +-- @astrojs/mdx@8.1.6
| | `-- astro@7.4.14 deduped
| +-- astro-expressive-code@0.44.4
| | `-- astro@7.4.14 deduped
| `-- astro@7.4.14 deduped
`-- astro@7.4.14
EXIT_CODE=0
```

## 6. İçerik bütünlüğü

`npm run check:content` başarılı oldu. Referans rehbere göre allowlist dışında eksik başlık, tablo satırı, kod bloğu veya GRBL kodu bildirilmedi; dokuz kasıtlı lazer içeriği farkı allowlist'te. `src/content/docs/bolumler/05-grbl-yukleme-ve-ayarlar.md` içinde 5.4 Yedek alma, 5.5 Steps/mm kalibrasyonu ve 5.6 Faydalı `$` komutları mevcut.

## 7. Hesap doğrulaması

Değerler `src/scripts/guide/calc.js` fonksiyonlarıyla Node üzerinden hesaplandı. Vref ekranında değerler üç ondalık basamağa biçimlenir.

| Hesap | Beklenen | Gerçek çıkan |
|---|---:|---:|
| 8 mm vida, 200 step/tur, 1/16 | 400 step/mm | 400 step/mm (`400.000` gösterim) |
| GT2, 20 diş, 200 step/tur, 1/16 | 80 step/mm | 80 step/mm (`80.000` gösterim) |
| A4988, 1.5 A, R100 (0.10 Ω) | 1.200 V | Ham JS: `1.2000000000000002`; ekranda `1.200 V` |
| DRV8825, 1.5 A, R100 (0.10 Ω) | 0.750 V | 0.750 V (`0.75` ham sayı) |
| TMC2100, 1 A | 1.410 V | 1.410 V (`1.41` ham sayı) |

## 8. Bilinen sorunlar ve açık kalanlar

- Önceki düzeltme promptu bu çalışma alanında bulunamadı. 1–16 tablosu önceki oturum notlarından çıkarıldı; madde numaraları ve başlıkları kaynak belgeyle birebir teyit edilemedi.
- Port 4321 dolu olduğundan temiz portta başlat/durdur döngüsü tamamlanamadı; mevcut sürece müdahale edilmedi.
- Clipboard kopyalama, iki ayrı checklist'in bağımsız ilerlemesi ve depolama kotasının %80 eşiği gerçek tarayıcı koşullarında ayrıca sınanmadı.

## 9. Ekran görüntüleri

Playwright ile 390 px ve 1920 px genişliklerde açık/koyu tema ekran görüntüleri `ekran/` klasörüne kaydedildi. Ekran görüntüleri otomatik tarayıcı testlerinde yeniden üretilir.

<!-- pack-for-review:large-files:start -->

### Paketleme sırasında atlanan 20 MB üzeri dosyalar

- Yok.

<!-- pack-for-review:large-files:end -->

## 10. 2. Tur düzeltmeleri (2026-12-10)

### Durum

| Madde | Durum | Sonuç |
|---|---|---|
| P0 · Mobilde boş sayfa alanı | Yapıldı | Sağ TOC sütunu 79.999rem altında gizlendi; mobil menü düğmesi görünür, kontrastlı ve tıklanabilir. Tema kontrolü mobil header'da ve menü çekmecesinde erişilebilir. |
| P0 · Mobil/masaüstü görünümü | Doğrulandı | `/`, §16, §05 ve `/atolye/` sayfaları 360/390/768/1280/1920/2560 px ve açık/koyu modda Playwright ile kontrol edildi. Yatay taşma yok; `h1` üst kenarı 300 px altında. Header opak, `backdrop-filter: none`. |
| P1 · Atölye header opaklığı | Yapıldı | `.ws-top` düz `var(--bg)` arka planı kullanıyor; blur kaldırıldı. |
| P1 · Tablo filtresi | Yapıldı | Giriş 16 px ve yaklaşık 40 px yüksekliğinde; etiket/sayaç masaüstünde hizalı, telefonda alt alta. `error:36`, `hata 9`, `alarm:2` ve sonuçsuz arama test edildi. |
| P1 · Depolama uyarısı | Yapıldı | Panel tüm `localStorage` anahtar/değer karakterlerini ölçüyor; 5 MiB sınırının %80'inde uyarıyor. `storage.estimate()` panel kararından çıkarıldı; kota tahmini Ayarlar'da, arşiv boyutu Arşiv görünümünde gösteriliyor. |
| P1 · Node test çalıştırıcısı | Yapıldı | Test globu Node 22 uyumlu hale getirildi, çakışma testi `.test.mjs` adlandırmasına taşındı; `engines.node` `>=22` ve README gereksinimi eklendi. |
| P1 · Anasayfa hero | Yapıldı | Tek cümlelik istenen giriş kullanılıyor; mevcut teknik çizim 1100 px ve üzeri iki sütunda sağda, dar görünümde alt alta. Yinelenen paragraf kaldırıldı. |
| P2 · Playwright duman testleri | Onayla yapıldı | Kullanıcı onayıyla `@playwright/test` ve Chromium kuruldu. Duyarlı görünüm, opak header, menü/tema, filtreler, 8 mm → 400 step/mm, konsol hataları ve ekran görüntüleri denetleniyor. |

### Değişen dosyalar

- `src/styles/custom.css`, `src/styles/workspace.css`
- `src/content/docs/index.md` (yalnızca anasayfa hero/şema düzeni)
- `src/scripts/guide/table-filter.js`, `src/scripts/guide/tables.js`
- `src/workspace/store.js`, `src/workspace/views/panel.js`, `src/workspace/views/ayarlar.js`, `src/workspace/views/arsiv.js`
- `tools/table-filter.test.mjs`, `tools/store.test.mjs`, `tools/workspace-conflict.test.mjs` (eski `test-workspace-conflict.mjs` yeniden adlandırıldı)
- `tools/pack-for-review.mjs` (Playwright yapılandırma ve test klasörü paket içeriğine eklendi)
- `package.json`, `package-lock.json`, `README.md`, `playwright.config.mjs`, `tests/smoke.spec.mjs`
- `ekran/390-light.png`, `ekran/390-dark.png`, `ekran/1920-light.png`, `ekran/1920-dark.png`

### Komut sonuçları

| Komut | Sonuç |
|---|---|
| `npm run build` | Geçti; statik build 35 sayfa üretti. |
| `npm test` | Geçti; 10 test, 0 hata. |
| `npm run check:content` | Geçti; kasıtlı lazer içerik farkları allowlist'te. |
| `npm run test:e2e` | Geçti; ilk tur raporunda 5 senaryo vardı, takip düzeltmesiyle son çalıştırmada 6 senaryo geçti. |
| `npm install --save-dev @playwright/test` | Tamamlandı; paket denetimi çıktısında 6 orta seviye uyarı listelendi, bu çalışmada ayrıca araştırılmadı. |
| `npx playwright install chromium` | Geçti. |
| `node -v` | `v26.14.0`; test globu bu sürümde çalıştı. |
| `npm run pack:review` | Geçti; 307 dosyalı ve 3.97 MB boyutlu ZIP üretildi, arşiv açılarak doğrulandı. |

### Açık kalanlar

- Bağımlılık ağacındaki 6 orta seviye npm uyarısı bu UI düzeltme kapsamının dışında bırakıldı.
- Testler Node `v26.14.0` ile çalıştırıldı; bu ortamda ayrıca Node 22 üzerinde çalıştırma yapılmadı.
- Port 4321'deki mevcut önizleme sürecine dokunulmadı; Playwright kendi test sunucusunu 4173 portunda çalıştırdı.

## 11. Atölye uyarısı ve rehbere dönüş (2026-12-10)

- Ekran görüntüsündeki “Veri alanı dolmak üzere” uyarısı, bu origin'deki tüm `localStorage` anahtar/değer karakterlerinin sabit 5 MiB varsayılan sınırının %80'ine (4 Mi karakter) ulaşması demektir. `navigator.storage.estimate()`/IndexedDB kotası değildir. Uyarı metni korunmuştur.
- Atölye üst çubuğuna, telefon ve masaüstünde çalışan doğrudan “Kılavuz” bağlantısı eklendi; mobilde ikon düğmesi ve erişilebilir etiketi bulunur. Kenar çubuğundaki eski bağlantı da korunmuştur.
- `npm run build`, `npm test` (10/10), `npm run check:content` ve `npm run test:e2e` (6/6) geçti. Playwright, dönüş bağlantısını 390 ve 1280 px'te tıklayıp rehber anasayfasına ulaşıldığını doğruladı.
- Değişen dosyalar: `src/pages/atolye/index.astro`, `src/styles/workspace.css`, `tests/smoke.spec.mjs`, `RAPOR.md`.

## 12. Genel arama davranışı (2026-12-10)

- Anasayfadaki “Tümünde ara” bağlantısı artık sayfadan ayrılmadan Starlight arama penceresini açıyor; bağlantı tıklamasının pencereyi aynı olay çevriminde kapatmaması için tıklama yayılımı durduruluyor.
- Masaüstü arama penceresi ekranın ortasında, en fazla ekran genişliğinin %88'i ve 72 rem olacak şekilde genişletildi.
- `npm run build`, `npm test` (10/10), `npm run check:content` ve `npm run test:e2e` (7/7) geçti. E2E testi arama penceresinin açık kaldığını, anasayfada kalındığını, yatay/dikey ortalamayı ve genişliğini doğruluyor.
- Değişen dosyalar: `src/components/HeaderLinks.astro`, `src/scripts/guide/shortcuts.js`, `src/styles/custom.css`, `tests/smoke.spec.mjs`, `RAPOR.md`.

## 13. İçindekiler işaretçisi ve kontrol listesi bağlantısı (2026-12-10)

- “Bu sayfada” bağlantısına tıklanınca önceki başlığın vurgulanmasına, başlıkların Starlight etkin alanıyla çakışan ek `scroll-margin-top` değeri neden oluyordu. Ek pay kaldırıldı; başlık bağlantısı doğru içindekiler öğesini vurguluyor.
- `/#checklist-title` bağlantısı korundu. Kontrol listesi gerçek bir Markdown başlığıyla TOC uyumlu hale getirildi; satır içeriği tek grid öğesine alındığı için metin, kod ve bölüm bağlantısı dikey dar sütunlara bölünmüyor.
- `npm run build`, `npm test` (10/10), `npm run check:content` ve `npm run test:e2e` (9/9) geçti. E2E testleri hedef bağlantıyı, satır genişliğini ve tıklanan TOC başlığının vurgulanmasını doğruluyor.
- Değişen dosyalar: `src/content/docs/index.md`, `src/styles/custom.css`, `tests/smoke.spec.mjs`, `RAPOR.md`.
