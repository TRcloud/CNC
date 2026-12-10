---
title: CNC Yapımı için GRBL Kılavuzu
description: Motorlu CNC için Arduino Uno, CNC Shield v3.0 ve GRBL v1.1h rehberi; motorlu iş mili, sürücü ayarları, kalibrasyon ve sorun giderme.
draft: false
template: splash
hero:
  tagline: "Arduino Uno, CNC Shield V3 ve GRBL v1.1h ile motorlu CNC yapımı için Türkçe teknik kılavuz: sürücü ayarı, pinout, kalibrasyon, alarm sözlüğü ve sorun giderme."
  actions:
    - text: Kuruluma başla →
      link: /baslangic/sihirbaz/
      icon: right-arrow
    - text: Hata kodunu ara
      link: /bolumler/16-grbl-alarm-hata-durum-kodlari/
      variant: secondary
---

:::caution[Önce güvenlik]
Klon Shield kartlarının pin yerleşimi ve parçaları farklı olabilir. Kart üzerindeki yazıları ve üretici belgelerini doğrulayın. İş mili motorları yüksek akım çekebilir. D11 PWM çıkışından yükü beslemeyin.
:::

<section class="landing-drawing" aria-label="CNC Shield teknik çizimi">
  <figure class="landing-figure">
    <svg viewBox="0 0 760 470" role="img" aria-labelledby="cnc-drawing-title cnc-drawing-description" xmlns="http://www.w3.org/2000/svg">
      <title id="cnc-drawing-title">Arduino Uno, CNC Shield ve step sürücü teknik çizimi</title>
      <desc id="cnc-drawing-description">Arduino Uno üzerindeki CNC Shield, sürücüler ve step motorlar arasındaki bağlantı etiketleri.</desc>
      <defs>
        <marker id="dimension-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse"><path d="M0 0L8 4L0 8" /></marker>
      </defs>
      <g class="drawing-board">
        <rect x="110" y="58" width="430" height="300" />
        <text x="128" y="84">CNC SHIELD V3.0</text>
        <rect x="145" y="106" width="155" height="92" />
        <text x="166" y="145">ARDUINO</text><text x="184" y="170">UNO</text>
        <rect x="335" y="105" width="70" height="82" /><text x="350" y="151">X</text>
        <rect x="420" y="105" width="70" height="82" /><text x="435" y="151">Y</text>
        <rect x="335" y="210" width="70" height="82" /><text x="350" y="256">Z</text>
        <rect x="420" y="210" width="70" height="82" /><text x="435" y="256">A</text>
        <path d="M300 150H335M405 146H420M370 187V210M455 187V210" />
        <circle cx="130" cy="78" r="5" /><circle cx="520" cy="78" r="5" />
        <circle cx="130" cy="338" r="5" /><circle cx="520" cy="338" r="5" />
        <path class="drawing-accent" d="M110 382H540" marker-start="url(#dimension-arrow)" marker-end="url(#dimension-arrow)" />
        <path class="drawing-accent" d="M570 58V358" marker-start="url(#dimension-arrow)" marker-end="url(#dimension-arrow)" />
        <text x="286" y="407">68,6 mm</text><text x="593" y="218" transform="rotate(90 593 218)">53,4 mm</text>
      </g>
      <g class="drawing-labels">
        <path d="M490 122H610" /><text x="620" y="126">D2–D4 STEP</text>
        <path d="M490 160H610" /><text x="620" y="164">D5–D7 DIR</text>
        <path d="M490 250H610" /><text x="620" y="254">D8 EN</text>
        <path d="M490 284H610" /><text x="620" y="288">D9 / D10 / D12 LIMIT</text>
      </g>
      <g class="drawing-titleblock">
        <path d="M434 424H744V460H434Z" /><path d="M574 424V460M670 424V460" />
        <text x="442" y="439">PROJE: CNC REHBERİ</text><text x="442" y="453">ÇİZEN: —</text>
        <text x="582" y="445">ÖLÇEK 1:1</text><text x="678" y="445">REV. A</text>
      </g>
    </svg>
    <figcaption class="guide-micro-label">FİG. 00 · CNC SHIELD TEKNİK ÇİZİMİ</figcaption>
  </figure>
</section>

<section class="workspace-promo" aria-labelledby="resume-title" data-guide-resume hidden>
  <div>
    <h2 id="resume-title">Kaldığın yerden devam et</h2>
    <p data-guide-resume-detail></p>
    <a class="guide-button" data-guide-resume-link href="/baslangic/sihirbaz/">Kuruluma dön</a>
    <a class="resume-change" href="/baslangic/sihirbaz/">Kurulum adımlarını gör</a>
  </div>
</section>

:::note[Önemli not]
Klon kartlar birbirinden farklı olabilir. Pin yerleşimi, direnç değeri ve sürücü yönü için her zaman kendi kartınızın üzerindeki yazıları ve datasheet'i esas alın. İşaretli "doğrulayın" notlarını atlamayın.
:::

<nav class="quick-search" aria-label="Görsel eğitim">
  <h2>Görsel eğitim</h2>
  <a href="/egitim/parca-atlasi/">Parça atlası ve dokümanlar</a>
  <a href="/egitim/takim-yolu/">Eksenler ve kod önizlemesi</a>
  <a href="/egitim/kod-sozlugu/">G/M kodları ve teknik sözlük</a>
  <a href="/yenilikler/">Yenilikler</a>
</nav>

<section class="workspace-promo" aria-labelledby="workspace-promo-title">
  <div>
    <h2 id="workspace-promo-title">Proje Atölyesi</h2>
    <p>Çalışma notlarını, ölçümlerini ve proje harcamalarını tek yerde tut. Kayıtların bu tarayıcıda saklanır.</p>
    <a class="guide-button" href="/atolye/">Atölyeyi aç →</a>
  </div>
  <ul><li><a href="/atolye/#/gunluk?yeni=1">Yeni günlük kaydı</a></li><li><a href="/atolye/#/envanter">Parça envanteri</a></li><li><a href="/atolye/#/ayarlar">Yedekleme</a></li></ul>
</section>

<section class="setup-choice-banner" aria-labelledby="setup-choice-title">
  <div class="setup-choice-copy">
    <p class="guide-micro-label">BAŞLANGIÇ · MOTORLU CNC</p>
    <h2 id="setup-choice-title">Motorlu CNC kurulumuna başla <span aria-hidden="true">→</span></h2>
    <p>Ortak parçaları, RS-775 bağlantı şemasını, ilk çalıştırma kontrolünü ve kalibrasyonu sırayla aç.</p>
  </div>
  <a class="guide-button setup-choice-link" href="/baslangic/sihirbaz/">Kurulum adımlarını aç →</a>
</section>


<svg class="category-icon-library" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <symbol id="icon-setup" viewBox="0 0 40 40"><path d="M7 31 22 16m-3-7a8 8 0 0 0 10 10L15 33a4 4 0 0 1-6-6l14-14A8 8 0 0 0 19 9Z" /></symbol>
  <symbol id="icon-grbl" viewBox="0 0 40 40"><rect x="10" y="10" width="20" height="20" /><path d="M16 16h8v8h-8zM15 5v5m10-5v5M15 30v5m10-5v5M5 15h5m-5 10h5m20-10h5m-5 10h5" /></symbol>
  <symbol id="icon-software" viewBox="0 0 40 40"><path d="m8 6 22 15-10 2-5 10L8 6Z" /><path d="m20 23 8 9" /></symbol>
  <symbol id="icon-electric" viewBox="0 0 40 40"><path d="M23 4 9 22h10l-2 14 14-20H21l2-12Z" /></symbol>
  <symbol id="icon-error" viewBox="0 0 40 40"><path d="M20 5 36 34H4L20 5Z" /><path d="M20 15v9m0 5h.01" /></symbol>
  <symbol id="icon-pcb" viewBox="0 0 40 40"><rect x="7" y="7" width="26" height="26" /><path d="M14 14h5v5h-5zm9 7h4v5h-4zM19 16h5v5m-10 3v4h5m9-14v-3m-14 3h-3m18 13h3" /><circle cx="11" cy="11" r="1" /><circle cx="29" cy="29" r="1" /></symbol>
  <symbol id="icon-firmware" viewBox="0 0 40 40"><path d="m15 11-9 9 9 9m10-18 9 9-9 9m-3-23-4 28" /></symbol>
  <symbol id="icon-safety" viewBox="0 0 40 40"><path d="M20 5 32 10v9c0 8-5 13-12 17C13 32 8 27 8 19v-9l12-5Z" /><path d="m14 20 4 4 8-9" /></symbol>
</svg>

<section class="category-grid" aria-label="Rehber kategorileri">
  <a class="category-card" href="/bolumler/01-donanim-kurulumu/"><span class="guide-micro-label">FİG. 01</span><svg class="category-icon" aria-hidden="true"><use href="#icon-setup" /></svg><strong>Kurulum</strong><span>§01–04 · Donanım, sürücüler ve pinout</span><b>→</b></a>
  <a class="category-card" href="/bolumler/05-grbl-yukleme-ve-ayarlar/"><span class="guide-micro-label">FİG. 02</span><svg class="category-icon" aria-hidden="true"><use href="#icon-grbl" /></svg><strong>GRBL</strong><span>§05–08 · Firmware, ayarlar ve test</span><b>→</b></a>
  <a class="category-card" href="/bolumler/09-g-code-gonderici-yazilimlar/"><span class="guide-micro-label">FİG. 03</span><svg class="category-icon" aria-hidden="true"><use href="#icon-software" /></svg><strong>Yazılım</strong><span>§09–11 · Gönderici, CAD/CAM ve kalibrasyon</span><b>→</b></a>
  <a class="category-card" href="/bolumler/12-usb-seri-ve-baud/"><span class="guide-micro-label">FİG. 04</span><svg class="category-icon" aria-hidden="true"><use href="#icon-electric" /></svg><strong>Elektrik ve EMI</strong><span>§12–15 · Seri iletişim ve giriş/çıkışlar</span><b>→</b></a>
  <a class="category-card" href="/bolumler/16-grbl-alarm-hata-durum-kodlari/"><span class="guide-micro-label">FİG. 05</span><svg class="category-icon" aria-hidden="true"><use href="#icon-error" /></svg><strong>Hata ve Sorun Giderme</strong><span>§16–17 · Alarm sözlüğü ve belirtiler</span><b>→</b></a>
  <a class="category-card" href="/bolumler/18-kazima-parametreleri/"><span class="guide-micro-label">FİG. 06</span><svg class="category-icon" aria-hidden="true"><use href="#icon-pcb" /></svg><strong>Kazıma ve PCB</strong><span>§18–19 · Parametreler ve iş akışı</span><b>→</b></a>
  <a class="category-card" href="/bolumler/20-firmware-derleme-ayarlari/"><span class="guide-micro-label">FİG. 07</span><svg class="category-icon" aria-hidden="true"><use href="#icon-firmware" /></svg><strong>Firmware</strong><span>§20 · Derleme ayarları</span><b>→</b></a>
  <a class="category-card" href="/bolumler/21-mekanik-gonye-spindle-backlash/"><span class="guide-micro-label">FİG. 08</span><svg class="category-icon" aria-hidden="true"><use href="#icon-safety" /></svg><strong>Mekanik ve Güvenlik</strong><span>§21–26 · Ayarlar, güvenlik ve kaynaklar</span><b>→</b></a>
</section>

<aside class="safety-banner" aria-labelledby="safety-banner-title">
  <span aria-hidden="true" class="hazard-stripe"></span>
  <div><p class="guide-micro-label">ÖNCE GÜVENLİK</p><h2 id="safety-banner-title">Kazıma sırasında makineyi <strong>asla başıboş bırakmayın.</strong></h2></div>
  <a href="/bolumler/25-ek-guvenlik-atolye-notlari/">Güvenlik bölümüne git →</a>
</aside>

<section class="home-calculators" aria-label="Hesaplayıcılar">
  <article class="calculator" data-calculator="steps" data-axis="100" aria-labelledby="home-steps-title">
    <p class="guide-micro-label">HESAPLAYICI 01</p><h2 id="home-steps-title">Steps/mm</h2>
    <div class="calculator-grid">
      <label>Tahrik türü<select name="drive-type"><option value="leadscrew">Vida</option><option value="belt">GT2 kayış</option></select></label>
      <label data-pitch-field>Bir turdaki vida ilerlemesi (mm/tur)<input name="pitch" type="text" inputmode="decimal" value="8"></label>
      <label data-teeth-field hidden>Kasnak diş sayısı<input name="teeth" type="text" inputmode="numeric" value="20"></label>
      <label>Motor adımı/tur<input name="steps-per-rev" type="text" inputmode="decimal" value="200"></label>
      <label>Mikro adım<select name="microsteps"><option>1</option><option>2</option><option>4</option><option>8</option><option selected>16</option><option>32</option></select></label>
    </div>
    <output aria-live="polite"></output>
  </article>
  <article class="calculator" data-calculator="vref" aria-labelledby="home-vref-title">
    <p class="guide-micro-label">HESAPLAYICI 02</p><h2 id="home-vref-title">Vref</h2>
    <div class="calculator-grid">
      <label>Sürücü<select name="driver"><option value="a4988">A4988</option><option value="drv8825">DRV8825</option><option value="tmc2100">TMC2100</option></select></label>
      <label>Motor akımı (A; TMC2100 için Irms)<input name="current" type="text" inputmode="decimal" value="1.5"></label>
      <label>Rsense (Ω)<input name="sense" type="text" inputmode="decimal" value="0.1"></label>
    </div>
    <output aria-live="polite"></output>
    <p class="datasheet-note">Akım sınırını ve ölçüm adımlarını <a href="/bolumler/02-a4988-vref-akim-sinirlama/">2. bölümden</a> doğrulayın.</p>
  </article>
</section>

## İlk çalıştırma kontrol listesi

<section class="checklist-panel" id="checklist-title" data-checklist="startup" aria-label="İlk çalıştırma kontrol listesi">
  <div class="checklist-heading"><p class="guide-micro-label">İLK HAREKET ÖNCESİ</p><button type="button" data-checklist-reset>Sıfırla</button></div>
  <ol>
    <li><label><input id="check-shield" type="checkbox"><span>Shield üzerindeki pin isimlerini kontrol edin. <a href="/bolumler/01-donanim-kurulumu/">§01</a></span></label></li>
    <li><label><input id="check-jumpers" type="checkbox"><span>M0–M2 jumper'larını ayarlayın, sürücüleri pin isimlerine göre takın. <a href="/bolumler/06-motorsuz-guvenlik-test/">§06</a></span></label></li>
    <li><label><input id="check-vref" type="checkbox"><span>Motorlar takılı değilken klemense 12–24 V verin, Vref'i ayarlayın. <a href="/bolumler/02-a4988-vref-akim-sinirlama/">§02</a></span></label></li>
    <li><label><input id="check-usb" type="checkbox"><span>115200 baud'da <code>Grbl 1.1h</code> mesajını doğrulayın. <a href="/bolumler/06-motorsuz-guvenlik-test/">§06</a></span></label></li>
    <li><label><input id="check-settings" type="checkbox"><span><code>$$</code> ile ayarları okuyun. <a href="/bolumler/05-grbl-yukleme-ve-ayarlar/">§05</a></span></label></li>
    <li><label><input id="check-limit" type="checkbox"><span>Switch tetiğini elle basılı tutup <code>?</code> ile <code>Pn:</code> alanını kontrol edin. <a href="/bolumler/05-grbl-yukleme-ve-ayarlar/">§05</a></span></label></li>
    <li><label><input id="check-estop" type="checkbox"><span>Fiziksel E-Stop bağlantısını ve güç kesme davranışını doğrulayın. <a href="/bolumler/22-fiziksel-acil-durdurma/">§22</a></span></label></li>
    <li><label><input id="check-dry-run" type="checkbox"><span>İlk G-Code'u Z yukarıdayken, uç takılı değilken çalıştırın. <a href="/bolumler/06-motorsuz-guvenlik-test/">§06</a></span></label></li>
  </ol>
  <div class="checklist-progress"><progress data-checklist-progress value="0" max="8">0/8</progress><span data-checklist-count aria-live="polite">0/8</span><span> adım tamamlandı · İşaretlenen adımlar kaydedilir.</span></div>
</section>

<nav class="quick-search" aria-label="En sık aranan başlıklar">
  <h2>En sık aranan</h2>
  <a href="/bolumler/16-grbl-alarm-hata-durum-kodlari/">ALARM:1</a>
  <a href="/bolumler/16-grbl-alarm-hata-durum-kodlari/">error:9</a>
  <a href="/bolumler/05-grbl-yukleme-ve-ayarlar/">$21 limit</a>
  <a href="/bolumler/17-belirtiye-gore-sorun-giderme/">Sorun: motor titriyor</a>
  <a href="/bolumler/03-mikro-adim-jumper-ayarlari/">TMC2100 jumper</a>
  <a href="/bolumler/18-kazima-parametreleri/">Kazıma hızları</a>
</nav>

<div class="guide-overview" aria-label="Rehber kapsamı">
  <div><strong>25 bölüm</strong><span>Donanımdan firmware ayarlarına kadar sıralı rehber</span></div>
  <div><strong>Vref ve mikro adım</strong><span>A4988, DRV8825 ve CNC Shield sürücü ayarları</span></div>
  <div><strong>GRBL v1.1h</strong><span>Kurulum, $ ayarları, kalibrasyon ve alarm sözlüğü</span></div>
  <div><strong>Motorlu iş mili</strong><span>RS-775 ve PCB kazıma başlıkları</span></div>
</div>

## Kullanım yolunu seç

<div class="start-cards">
  <a class="start-card" href="/bolumler/14-spindle-mosfet-diyot/"><strong>RS-775 DC spindle</strong><span>Fırçalı motor için harici besleme, akıma uygun MOSFET sürücü ve flyback diyot</span></a>
</div>

## Kurulumdan ilk işe

<ol class="guide-steps">
  <li><a href="/bolumler/01-donanim-kurulumu/"><strong>Donanımı kur</strong><span>Arduino Uno, CNC Shield v3.0, sürücüler ve güç beslemesini doğrula.</span></a></li>
  <li><a href="/bolumler/02-a4988-vref-akim-sinirlama/"><strong>Sürücüleri ayarla</strong><span>Vref akım sınırını ve mikro adım jumper'larını motoruna göre ayarla.</span></a></li>
  <li><a href="/bolumler/05-grbl-yukleme-ve-ayarlar/"><strong>GRBL'yi yükle ve kalibre et</strong><span>Firmware'i kur, $ ayarlarını incele ve steps/mm değerini doğrula.</span></a></li>
  <li><a href="/bolumler/06-motorsuz-guvenlik-test/"><strong>Güvenli ilk testi yap</strong><span>İşlem başlığını bağlamadan önce motorsuz ve düşük riskli kontrolleri tamamla.</span></a></li>
</ol>


:::note[Kart uyumluluğu]
Shield klonlarının pin etiketleri ve devreleri farklı olabilir. Bağlantı ve elektrik değerlerini kendi kartının ve motor sürücüsünün üretici belgeleriyle doğrula.
:::

## Hızlı başvuru

<div class="start-cards">
  <a class="start-card" href="/bolumler/04-cnc-shield-pinout-lojik-yapi/"><strong>CNC Shield pinout</strong><span>Arduino pinleri, PWM çıkışı ve lojik davranışlar</span></a>
  <a class="start-card" href="/bolumler/16-grbl-alarm-hata-durum-kodlari/"><strong>GRBL hata sözlüğü</strong><span>Alarm, error ve durum kodlarının açıklaması</span></a>
  <a class="start-card" href="/bolumler/17-belirtiye-gore-sorun-giderme/"><strong>Sorun giderme</strong><span>Belirtiye göre olası nedenleri ve kontrolleri bul</span></a>
  <a class="start-card" href="/bolumler/19-pcb-kazima-is-akisi/"><strong>PCB iş akışı</strong><span>KiCad'den FlatCAM ve Candle'a üretim sırası</span></a>
</div>

RS-775 spindle ve PCB kazıma ayrıntıları da 14., 18. ve 19. bölümlerde yer alır. Sol menüdeki teknik kılavuz, teknik bölüm numaralarını korur.
