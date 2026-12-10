---
name: atolye-hmi-ui
description: Astro Starlight tabanlı CNC/GRBL rehberi ve Atölye paneli için "Atölye HMI" tasarım dili, dosya yerleşimi, güvenli kodlama ve test kuralları. Header, sidebar, tema, kartlar, tablolar, hesaplayıcılar, kontrol listeleri, Atölye (workspace) görünümleri, localStorage/IndexedDB verisi, erişilebilirlik ve içerik koruma işlerinde kullan.
---

# Atölye HMI: proje kuralları

Bu projede arayüz, bileşen, stil, veri, içerik veya test işi yapmadan önce bu dosyayı oku. Çelişki olursa sıra: bu dosya > kullanıcının son isteği > genel alışkanlıkların. Eski "Blueprint" (sert gölge, 0 yarıçap) dili artık **kullanılmıyor**.

## 0. Çalışma biçimi

1. Küçük adımlarla ilerle; her adımdan sonra `npm run build` ve `npm test`.
2. Arayüz değiştirince `npm run dev` ile **açık ve koyu modda**, **360 / 390 / 768 / 1280 / 1920 / 2560 px** genişlikte ekran görüntüsü al ve gerçekten bak. **Telefon genişliğini (360–390 px) mutlaka kontrol et**: ilk ekranda `h1` görünmeli, boş blok olmamalı. Görmeden "tamam" deme.
3. Hatanın nedenini bul (ör. saydam header → arka plan değişkenine bak), üstüne yama yapma (`z-index` artırma, `!important` yığma yok).
4. Emin olmadığın teknik değeri (pin, akım, formül, hata kodu) uydurma; `docs/CNC_Rehberi_Son.md` veya mevcut rehber sayfalarından al, yoksa `<!-- TODO -->` bırak.
5. Yeni npm bağımlılığı ekleme; önce mevcutlarla (marked, DOMPurify, fflate, lucide) çöz.

## 1. İçerik koruma

- Rehber içeriği (`src/content/docs/**`): başlık, tablo, kod bloğu, uyarı, sayı, formül, pin adı, hata kodu **silinmez, kısaltılmaz, yeniden yazılmaz**. Her değişiklikten sonra `npm run check:content` çalıştır.
- Kasıtlı çıkarılan içerik (lazer) `tools/content-allowlist.json` içinde listelenir; listede olmayan her eksik hatadır.
- Slug'lar (`01-donanim-kurulumu` … `26-kaynaklar`) ve bölüm numaraları yeniden adlandırılmaz; numaralar içerikte çapraz başvuru olarak geçer. `23` bilerek yoktur.
- Bölümlerin tek kaynağı `src/data/chapters.js`; sidebar (`astro.config.mjs`), Atölye bağlantıları ve arama bunu kullanır. İkinci bir liste oluşturma.
- Tablo hücresinde `|` karakteri gerekiyorsa `\|` yaz (örn. `<Idle\|MPos:...>`).
- Uyarılar Starlight `:::caution|tip|note|danger` bloklarıdır.

## 2. Dosya yerleşimi

| Ne | Nerede |
|---|---|
| Rehber sayfaları | `src/content/docs/{bolumler,baslangic,egitim}/*.md(x)`, `index.md`, `yenilikler.mdx` |
| Starlight bileşen override | `src/components/*.astro` (`Head`, `Footer`, `SiteTitle`, `ThemeToggle`, `HeaderLinks`) |
| Rehber bileşenleri | `PartsList`, `PinMap`, `WiringDiagram`, `GcodePreview`, `ComponentAtlas`, `ReleaseHighlights` |
| Veri | `src/data/chapters.js`, `src/data/parts.json` |
| Rehber istemci JS | `src/scripts/guide/*` (index, tables, calculators, calc, checklist, article-actions, shortcuts, storage) |
| Atölye uygulaması | `src/workspace/*` (`main`, `store`, `model`, `ui`, `util`, `icons`, `files`, `export`, `charts`, `markdown`) ve `src/workspace/views/*` |
| Stil | `tokens.css` (değişkenler), `custom.css` (rehber), `workspace.css` (**yalnızca** `/atolye/`'de yüklenir) |
| Testler / araçlar | `tools/*.test.mjs`, `tools/check-content.mjs` |
| Skill | `.github/skills/atolye-hmi-ui/SKILL.md` |

Kural: **veri** `src/data`, **görünüm** `.astro`/`views`, **davranış** `scripts`/`workspace`, **stil** `styles`. `workspace.css` rehber sayfalarına sızmasın.

## 3. Tasarım dili ve tokenlar

Makine kontrol paneli + teknik resim: grafit zemin, **kehribar** vurgu, **turkuaz** veri rengi, yoğun (condensed) başlıklar, mono ölçü etiketleri. Tüm renk, yarıçap, süre değerleri `src/styles/tokens.css` değişkenlerinden gelir; bileşende sabit renk yazma.

- Yazı: `--font-body` IBM Plex Sans, `--font-head` IBM Plex Sans Condensed, `--font-mono` IBM Plex Mono. Fontlar `@fontsource` ile yerel (CDN yok).
- Açık tema (işlenmiş alüminyum): `--bg #ECEAE4`, `--panel #FAF9F6`, `--text #15181B`, `--accent #FFB224`, `--accent-ink #8F5300`, `--teal #0B8174`.
- Koyu tema (grafit panel, mavi değil): `--bg #0D1012`, `--panel #161B1F`, `--text #E7EBEE`, `--accent #FFB224`, `--accent-ink #FFC75E`, `--teal #34D3BE`.
- Yarıçap `--r-sm 4px / --r-md 8px / --r-lg 14px`; gölge `--shadow-1/2` (yumuşak); süre `--dur 180ms`, `--ease`.
- Durum renkleri (`--red`, `--green`, `--blue`, `--violet`) yalnızca anlam taşırken (hata, başarı, bilgi). Renk tek başına anlam taşımasın; ikon veya metin ekle.
- Koyu seçici `:root[data-theme='dark']`; yeni token hem açık hem koyuda tanımlanır.
- Saf `#000` / `#FFF` yok. Metin kontrastı en az WCAG AA (4.5:1); vurgu metni için `--accent-ink`, dolgu için `--accent`.
- Eski takma adlar (`--surface`, `--guide-*`) yeni koda yazılmaz; mevcutları dokunmadan bırak, fırsatta `--panel`/`--line` gibi yeni adlara taşı.

## 4. Zorunlu düzen kuralları (görülen hatalar)

1. **Header tam opak** (rehberde **ve** `/atolye/` sayfasında). `background: var(--panel)` (veya `--bg`), `backdrop-filter` yok, `--sl-color-bg-nav` saydam olamaz, `z-index` en yüksek. İçerik altından görünmez.
2. **Header yüksekliği tek yerden:** `--header-h` = `--sl-nav-height`. Sidebar ve sağ TOC `top: var(--header-h)`, yükseklik `calc(100dvh - var(--header-h))`, başlıklarda `scroll-margin-top: calc(var(--header-h) + 1rem)`.
3. **Tema düğmesi:** aynı anda tek ikon (açıkken ay, koyuyken güneş), tek tık, açılır menü yok. Durum yalnızca `html[data-theme]` ile; `aria-label` ve `aria-pressed` güncellenir; seçim `localStorage['starlight-theme']`; ilk boyamada flaş yok (`Head.astro` içindeki erken script).
4. **Geniş ekran:** `--sl-content-width` akıcı (`clamp`), düz paragraf `max-width: 72ch`, tablo/kod/hesaplayıcı/şema tam genişlik, 2560 px'te kabuk `max-width: 1840px` ve ortalı. 1920 px'te dar şerit ve büyük boş kenar olmaz.
5. **Ölçü:** Gövde 16–17 px, footer 14–15 px ve kompakt (~220 px), H1 ≲ 48 px, H2 ≲ 28 px (`clamp`). Dev gibi duran yazı/boşluk hatadır.
6. **Animasyon:** yalnızca `transform` ve `opacity`, 120–200 ms; `width/height/top/margin` animasyonu yok; hepsi `prefers-reduced-motion: reduce` altında kapanır.
7. **Tablolar:** `.wide-table` sarmalayıcı kaydırılabilir; kaydırma çubuğu içeriği kesmez; `tabindex="0"` yalnızca içerik taşıyorsa. Uzun tablo daraltıldıysa filtre yazılınca otomatik genişler; sonuç yoksa görünür mesaj.
8. **Kart/düğme:** düğme iç boşluğu `10px 16px`; kart ızgaraları `repeat(auto-fit, minmax(280px, 1fr))` ve `align-items: stretch`, kartlar aynı hizada.
9. **Sağ sütun:** `.right-sidebar-container` < 80rem'de gizli (telefon ve tablet dahil); mobil içindekiler kullanılır. Gizleme kuralı tüm aralığı kapsamalı.
10. **Form alanları:** `input`/`select` yazı boyutu `1rem`; tarayıcı varsayılanı veya `clamp` ile şişirilmiş boyut kabul edilmez (filtre kutusunda 29 px hatası görüldü).
11. **Odak:** görünür odak halkası (`--focus`), dokunmatik hedef ≥ 44×44 px, `prefers-contrast: more` ve `forced-colors` desteği korunur.

## 5. Kod kuralları

- **Rehber JS** (`src/scripts/guide/*`): her modül kendi işini yapar; **hesaplar `calc.js`'te saf fonksiyon** (DOM yok, test edilir); DOM bağlama ayrı dosyada. Tekrar çalışmayı `dataset` guard'larıyla önle; `init` tek yerden, tek kez.
- **localStorage/IndexedDB:** her erişim `try/catch`; anahtarlar `storage.js` (rehber) ve `store.js` (Atölye) içinde **sabit**, başka yerde yazılmaz. Mevcut anahtarlar (`cnc-atolye-v1`, `cnc-guide-checklist`, `cnc-parts-owned-v1`, `cnc-guide-library-v1`, `starlight-theme`, …) **değiştirilmez/silinmez**; biçim değişirse göç (migration) yaz, şema sürümünü artır. Depolama yoksa sayfa yine çalışır.
- **Depolama kotası:** Atölye verisi `localStorage`'da, sınır sabit ~5 MB. Uyarı `localStorage` kullanımını (karakter sayısı) ölçer; `navigator.storage.estimate()` (IndexedDB dahil tüm kaynak depolaması) uyarıyı tetiklemez, yalnızca dosya arşivi bilgisidir.
- **Atölye store** (`store.js`): tek kaynak; görünümler `store.add/update/remove/restore` kullanır, durumu doğrudan değiştirmez. Çok sekme çakışması (`storage` olayı, `conflict` durumu, kurtarma kopyası) davranışı bozulmaz. Veri katmanı (`store`, `model`, `util`) **DOM ve ikon bağımsız** kalır ki Node'da test edilebilsin; ikonlar `icons.js`'te.
- **HTML güvenliği:** kullanıcı metni `innerHTML`'e **doğrudan** girmez; Markdown yalnızca `markdown.js` (marked + DOMPurify) üzerinden; başka yerde `textContent`/`createElement`.
- **Hesaplayıcılar:** vida `200×mikroadım÷adım`, GT2 `200×mikroadım÷(2×diş)`; A4988 `Vref = Imax×8×Rsense`; DRV8825 `Vref = Imax×5×Rsense`; TMC2100 `Vref ≈ Irms×1,41`. Örnek: 8 mm, 1/16 → **400**; A4988 1,5 A R100 → 1,20 V (güvenli ~0,90 V). Virgül ve nokta kabul edilir; geçersiz girişte `aria-invalid` ve açıklayıcı mesaj.
- **Kısayollar:** tek tuşlu (`d`, `j`, `k`, `/`) kısayollar kapatılabilir olmalı (WCAG 2.1.4); tek dinleyici; yazı alanındayken tetiklenmez.
- **Güvenlik uyarıları** (RS-775'i pine doğrudan bağlama, ortak GND, sigorta, enerji varken sürücü/motor takma) atlanamaz yerde, görünür callout'ta kalır.
- Gereksiz yeniden yazma yok; çalışan davranış (çıktı metni, kopya formatı, dışa aktarma biçimi) testsiz değiştirilmez.

## 6. Görseller

- Şemalar SVG, renkler `currentColor`/token; açık ve koyuda otomatik uyum; `alt` zorunlu, `<figure>`/`<figcaption>`.
- Fotoğraf: kendi çektiğin veya açık lisanslı (CC0, PD, CC BY, CC BY-SA); atıf görünür. Lisansı belirsiz görsel yok. `public/images/`, `width/height` verilir, `loading="lazy"`, mümkünse WebP.

## 7. Test ve kontrol

- `npm test` (`node --test "tools/**/*.test.mjs"`, Node ≥ 22; dizin argümanı kullanma): `calc`, `store` (normalize, çakışma, geri yükleme), ileride gerekirse model testleri.
- `npm run check:content`: rehber MD'si ile site içeriği karşılaştırması.
- İsteğe bağlı duman testi (Playwright): yatay kaydırma yok (390/768/1280/1920/2560), konsol hatası yok, header opak, tema düğmesi, hata filtresi, 8 mm → 400.
- Test geçmiyorsa testi gevşetme, kodu düzelt.

## 8. Yapma

- Yarı saydam header, `backdrop-filter`, sabit renk/px yazmak, `!important` yığmak.
- Rehber içeriğini özetlemek/yeniden yazmak; slug değiştirmek; uydurma teknik değer.
- Kullanıcı verisini silen/biçimini değiştiren değişiklik (göç yazmadan).
- `workspace.css`'i rehber sayfalarına yüklemek; `util.js`/`store.js`'e DOM veya ikon bağımlılığı eklemek.
- Aynı iş için ikinci sınıf/bileşen/liste; tek harfli kısayolları kapatılamaz bırakmak.

## 9. Bitirme kontrol listesi

- [ ] `npm run build`, `npm test`, `npm run check:content` geçiyor
- [ ] Açık ve koyu modda header opak, sidebar/TOC header altında kesilmiyor
- [ ] Tema düğmesi tek ikon, seçim kalıyor, flaş yok
- [ ] 390 px'te yatay kaydırma yok ve `h1` ilk ekranda görünüyor (boş blok yok); 1920/2560 px'te içerik dengeli
- [ ] Uzun tabloda filtre sonuçları görünüyor; sonuç yoksa mesaj var
- [ ] Hesaplayıcı sonuçları yukarıdaki örneklerle uyuşuyor
- [ ] Atölye yedek/geri yükleme ve mevcut localStorage verisi sağlam
- [ ] Konsolda hata/uyarı yok; `prefers-reduced-motion` altında animasyon yok
- [ ] Raporda: ne yapıldı, hangi dosyalar değişti, ne test edildi, ne açık kaldı
