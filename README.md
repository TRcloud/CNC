# Arduino Uno + CNC Shield v3.0 + GRBL Kılavuzu

Arduino Uno ve CNC Shield v3.0 ile motorlu CNC kurulumunu, GRBL v1.1h ayarlarını, güvenli ilk çalıştırmayı ve sorun gidermeyi anlatan Türkçe teknik rehber. Proje; kılavuzun yanında hesaplayıcılar, aranabilir tablolar ve tarayıcı tabanlı bir Atölye çalışma alanı da içerir.

## Öne çıkanlar

- **Adım adım teknik rehber:** Donanım, sürücü akım sınırı, mikro adım, pinout, GRBL kurulumu, kalibrasyon ve güvenlik.
- **Hızlı başvuru:** GRBL alarm/hata tablolarında filtreleme, genel arama ve CNC hesaplayıcıları.
- **Görsel eğitim:** Parça atlası, takım yolu ve G/M kod sözlüğü.
- **Atölye:** Proje paneli, görevler, envanter, bütçe, çalışma günlüğü, testler, sorunlar, revizyonlar, arşiv ve raporlar.
- **Duyarlı arayüz:** Mobil ve masaüstü düzenleri, açık/koyu tema ve klavye kısayolları.

Atölye kayıtları tarayıcıda yerel olarak saklanır. Yedekleme ve geri yükleme Atölye'nin **Ayarlar** bölümünden yapılır; kayıtlar başka bir cihaza kendiliğinden aktarılmaz.

> **Bölüm notu:** 23 numaralı bölüm (lazer modülü) bu sürümde yoktur. Bölüm numaraları kaynak rehberle uyumlu kalsın diye atlanmıştır.

<details>
<summary>Ekran görüntülerini göster</summary>

**Masaüstü**

![CNC Rehberi masaüstü görünümü](./ekran/1920-light.png)

**Mobil**

![CNC Rehberi mobil görünümü](./ekran/390-light.png)

</details>

## Gereksinimler

- Node.js 22 veya üzeri
- npm

## Yerel geliştirme

```sh
npm ci
npm run dev
```

Geliştirme sunucusu varsayılan olarak `http://localhost:4321` adresinde açılır.

## Test ve doğrulama

| Komut | Açıklama |
|---|---|
| `npm test` | Birim testlerini çalıştırır. |
| `npm run check:content` | Rehber içeriğinin bütünlüğünü denetler. |
| `npm run build` | Üretim için statik siteyi derler. |
| `npm run test:e2e` | Playwright tarayıcı testlerini çalıştırır. |

E2E testlerini ilk kez çalıştırmadan önce Chromium'u kurun:

```sh
npx playwright install chromium
npm run test:e2e
```

İnceleme ZIP'i oluşturmak için `npm run pack:review` komutunu kullanabilirsiniz.

## Derleme ve yayınlama

```sh
npm run build
npm run preview
```

Derleme çıktısı `dist/` klasörüne yazılır. Bu klasör GitHub Pages, Netlify, Cloudflare Pages veya başka bir statik barındırma servisine yayınlanabilir. CI ortamında `npm ci` ve `npm run build` çalıştırıp `dist/` klasörünü yayınlayın.

Windows'ta `baslat.bat` projeyi derleyip önizleme sunucusunu başlatır; `durdur.bat` yalnızca bu projeye ait sunucuyu durdurur. 4321 portu başka bir uygulama tarafından kullanılıyorsa o sürece dokunulmaz.

## Proje yapısı

| Yol | İçerik |
|---|---|
| `src/content/docs/` | Kılavuz bölümleri ve eğitim içerikleri |
| `src/workspace/` | Atölye uygulaması ve görünümleri |
| `src/scripts/guide/` | Rehber etkileşimleri, hesaplayıcılar ve filtreler |
| `src/styles/` | Rehber ve Atölye stilleri |
| `tests/` | Playwright uçtan uca testleri |
| `tools/` | Birim testleri, içerik denetimi ve paketleme aracı |
