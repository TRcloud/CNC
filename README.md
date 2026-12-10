<div align="center">

# CNC Rehberi

### Arduino Uno · CNC Shield v3.0 · GRBL v1.1h

Motorlu CNC kurulumu, güvenli ilk çalıştırma ve kalibrasyon için Türkçe teknik rehber.

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Astro](https://img.shields.io/badge/Astro-7.4.14-BC52EE?logo=astro&logoColor=white)
![Starlight](https://img.shields.io/badge/Starlight-0.43.2-6E56CF)
![GRBL](https://img.shields.io/badge/GRBL-v1.1h-FF6B35)

</div>

## ✨ Öne çıkanlar

- **📚 Adım adım rehber:** Donanım, sürücü akım sınırı, mikro adım, pinout, GRBL kurulumu, kalibrasyon ve güvenlik.
- **🔎 Hızlı başvuru:** GRBL alarm/hata tablolarında filtreleme, genel arama ve CNC hesaplayıcıları.
- **🧩 Görsel eğitim:** Parça atlası, takım yolu ve G/M kod sözlüğü.
- **🛠️ Atölye çalışma alanı:** Proje paneli, görevler, envanter, bütçe, çalışma günlüğü, testler, sorunlar, revizyonlar, arşiv ve raporlar.
- **📱 Duyarlı arayüz:** Mobil ve masaüstü düzenleri, açık/koyu tema ve klavye kısayolları.

> **Atölye verileri:** Kayıtlar tarayıcıda yerel olarak saklanır. Yedekleme ve geri yükleme Atölye'nin **Ayarlar** bölümündedir; kayıtlar başka bir cihaza kendiliğinden aktarılmaz.
>
> **Bölüm notu:** 23 numaralı bölüm (lazer modülü) bu sürümde yoktur. Bölüm numaraları kaynak rehberle uyumlu kalsın diye atlanmıştır.

<details>
<summary>📸 Ekran görüntülerini göster</summary>

<p align="center"><strong>🖥️ Masaüstü</strong></p>
<p align="center"><img src="./ekran/1920-light.png" alt="CNC Rehberi masaüstü görünümü" width="900"></p>

<p align="center"><strong>📱 Mobil</strong></p>
<p align="center"><img src="./ekran/390-light.png" alt="CNC Rehberi mobil görünümü" width="320"></p>

</details>

## 🚀 Hızlı başlangıç

### Gereksinimler

- Node.js 22 veya üzeri
- npm

### Geliştirme sunucusunu başlat

```sh
npm ci
npm run dev
```

Site varsayılan olarak `http://localhost:4321` adresinde açılır.

## 🧪 Test ve doğrulama

| Komut | Ne yapar? |
|---|---|
| `npm test` | Birim testlerini çalıştırır. |
| `npm run check:content` | Rehber içeriğinin bütünlüğünü denetler. |
| `npm run test:e2e` | Playwright tarayıcı testlerini çalıştırır. |
| `npm run build` | Üretim için statik siteyi derler. |

E2E testlerini ilk kez çalıştırmadan önce Chromium'u kurun:

```sh
npx playwright install chromium
npm run test:e2e
```

İnceleme ZIP'i oluşturmak için `npm run pack:review` komutunu kullanabilirsiniz.

## 📦 Derleme ve yayınlama

```sh
npm run build
npm run preview
```

Statik yayın çıktısı `dist/` klasörüne üretilir. GitHub Pages, Netlify, Cloudflare Pages veya başka bir statik barındırma servisine yayınlanabilir. CI ortamında `npm ci` ve `npm run build` çalıştırıp `dist/` klasörünü yayınlayın.

Windows'ta `baslat.bat` projeyi derleyip önizleme sunucusunu başlatır; `durdur.bat` yalnızca bu projeye ait sunucuyu durdurur. 4321 portu başka bir uygulama tarafından kullanılıyorsa o sürece dokunulmaz.

## 🗂️ Proje yapısı

| Klasör | İçerik |
|---|---|
| `src/content/docs/` | Kılavuz bölümleri ve eğitim içerikleri |
| `src/workspace/` | Atölye uygulaması ve görünümleri |
| `src/scripts/guide/` | Rehber etkileşimleri, hesaplayıcılar ve filtreler |
| `src/styles/` | Rehber ve Atölye stilleri |
| `tests/` | Playwright uçtan uca testleri |
| `tools/` | Birim testleri, içerik denetimi ve paketleme aracı |
