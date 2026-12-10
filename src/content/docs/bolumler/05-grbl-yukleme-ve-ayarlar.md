---
title: "GRBL v1.1h Yükleme ve Ayarlar (`$` Parametreleri)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 5. bölümü.
draft: false
---

### 5.1 Yükleme
1. gnea/grbl deposunu ZIP olarak indirip içindeki **`grbl`** klasörünü bulun.
2. Arduino IDE → Sketch → Include Library → **Add .ZIP Library** ile bu klasörü ekleyin.
3. File → Examples → grbl → **grblUpload** açın, kartı **Arduino Uno** seçip yükleyin.
4. Seri monitörü **115200 baud**'da açın, `Grbl 1.1h ['$' for help]` mesajını görün.
5. Shield **takılı değilken** yükleyin (D0/D1 çakışmasını önler).

### 5.2 Steps/mm hesabı

<div class="calculator" data-calculator="steps" data-axis="100" aria-labelledby="steps-tool-title">
<h3 id="steps-tool-title">Steps/mm hesaplayıcı</h3>
<div class="calculator-grid">
<label>Tahrik türü<select name="drive-type"><option value="leadscrew">Vidalı mil</option><option value="belt">GT2 kayış</option></select></label>
<label data-pitch-field>Vida adımı (mm)<input name="pitch" type="text" inputmode="decimal" value="8"></label>
<label data-teeth-field hidden>Kasnak diş sayısı<input name="teeth" type="text" inputmode="numeric" value="20"></label>
<label>Motor adımı/tur<input name="steps-per-rev" type="text" inputmode="decimal" value="200"></label>
<label>Mikro adım<select name="microsteps"><option value="1">1</option><option value="2">2</option><option value="4">4</option><option value="8">8</option><option value="16" selected>16</option><option value="32">32</option></select></label>
</div>
<output aria-live="polite"></output>
<p class="datasheet-note">Kendi kartınızın datasheet'iyle doğrulayın.</p>
</div>


```
Vidalı mil:   steps/mm = 200 × mikroadım ÷ vida adımı (mm)
GT2 kayış:    steps/mm = 200 × mikroadım ÷ (2 mm × kasnak diş sayısı)
```
Örnekler (1/16 mikro adım): T8 vida (8 mm adım) → 400 step/mm; 20 dişli GT2 → 80 step/mm.
DRV8825 ile 1/32 kullanırsanız bu değerler iki katı olur.

### 5.3 Örnek ayar tablosu (kendi makinenize göre DEĞİŞTİRİN)

| Parametre | Anlam | Örnek / Not |
|---|---|---|
| `$0` | Step darbe süresi (µs) | 10. GRBL en az 3 µs kabul eder; daha küçüğü `error:6` verir |
| `$1` | Motor boşta bekleme gecikmesi (ms) | 255 = motorlar hep kilitli; küçük değer boşta bırakır |
| `$2` | Step darbe yönü ters maskesi | 0 |
| `$3` | Eksen yön ters maskesi | X=1, Y=2, Z=4 toplanır (örn. X ve Z ters → 5) |
| `$4` | Enable pini terslensin mi | 0 (Shield'da genelde 0) |
| `$5` | Limit pinleri terslensin mi | NC switch kullanıyorsanız 1 |
| `$6` | Prob pini terslensin mi | Probunuza göre 0 veya 1 |
| `$10` | Durum raporu maskesi | 1 |
| `$11` | Köşe sapması (mm) | 0,010 |
| `$12` | Yay toleransı (mm) | 0,002 |
| `$13` | Rapor birimi | 0 (mm) |
| `$20` | Soft limit | 0 (homing kurulup strok girilene kadar kapalı); sonra 1 |
| `$21` | Hard limit | Switch'ler hazırsa 1 |
| `$22` | Homing çevrimi | Switch yoksa 0; soft limit için 1 şart |
| `$23` | Homing yönü maskesi | Switch konumuna göre |
| `$24` | Homing hassas hızı (mm/dk) | 25 |
| `$25` | Homing arama hızı (mm/dk) | 500 |
| `$26` | Homing debounce (ms) | 250 |
| `$27` | Homing pull-off (mm) | 1–2 |
| `$30` | Maksimum spindle ölçeği | Gönderici ve sürücüye göre doğrula |
| `$31` | Minimum spindle ölçeği | 0 |
| `$32` | Çalışma kipi | Motorlu kullanım için 0 |
| `$100–$102` | X/Y/Z steps/mm | Yukarıdaki formül |
| `$110–$112` | Maks. hız (mm/dk) | Başta düşük başlayın (örn. 500–1000) |
| `$120–$122` | İvme (mm/sn²) | Başta düşük başlayın (örn. 20–50) |
| `$130–$132` | Maks. strok (mm) | Makinenizin gerçek çalışma alanı |

### 5.4 Yedek alma
`$$` (ayarlar) ve `$#` (koordinat ofsetleri) çıktılarını bir metin dosyasına kaydedin. Firmware'i yeniden yüklerseniz ayarlar sıfırlanabilir.

### 5.5 Steps/mm kalibrasyonu
1. Önce işaretleyin: uca çizim yapın veya kumpas/cetvel koyun.
2. `G91 G0 X100` komutunu verin (**G91 relatif moddur**), gerçek hareketi ölçün. Mümkünse 200 mm veya daha uzun test yapın.
3. `Yeni Değer = Mevcut Değer × (Hedef mesafe ÷ Ölçülen mesafe)`.
4. Sonra **`G90`** ile mutlak moda dönmeyi unutmayın.

### 5.6 Faydalı `$` komutları ve gerçek zamanlı komutlar

| Komut | Ne yapar |
|---|---|
| `$$` | Tüm ayarları listeler |
| `$#` | Koordinat ofsetlerini (G54–G59, G28, G30, G92, TLO, PRB) listeler |
| `$G` | Aktif modal durumu (G90/G91, birim, hız, spindle vb.) gösterir |
| `$I` | Sürüm ve derleme bilgisi (örn. `[VER:1.1h...]`) |
| `$N` | Başlangıç satırlarını (startup blocks) gösterir |
| `$C` | G-Code kontrol modu: hareket etmeden kodu doğrular (dosyayı denemek için iyi) |
| `$X` | Alarm kilidini açar (konum güvenilir değilse önce homing yapın) |
| `$H` | Homing çevrimi |
| `$J=G91 X10 F500` | Jog (`$J=` ile başlar; strok dışı ise `error:15`) |
| `$RST=$` | Ayarları fabrika varsayılanına döndürür |
| `$RST=#` | Koordinat ofsetlerini sıfırlar |
| `$RST=*` | Ayarlar + ofsetler + diğer EEPROM verisini sıfırlar |

| Gerçek zamanlı komut | Ne yapar |
|---|---|
| `?` | Durum satırı: `<Idle\|MPos:...\|FS:...\|Pn:XYZP>` — `Pn:` alanında tetiklenmiş pinler görünür (X/Y/Z limit, P probe, D kapı, H hold, R reset, S start) |
| `!` | Feed hold (duraklat) |
| `~` | Cycle start / devam |
| `Ctrl+X` (0x18) | Yumuşak reset (hareket sırasında yapılırsa konum kaybolabilir) |

**İpucu:** Bir limit switch'in veya probe'un gerçekten tetiklenip tetiklenmediğini anlamak için tetiği elle basılı tutup `?` gönderin; `Pn:` alanında ilgili harfi görmelisiniz. Switch hiç görünmüyorsa kablolama; sürekli görünüyorsa NC/NO ve `$5` uyumsuzluğu aranır.

## Motorlu iş mili ayarı

RS-775 gibi fırçalı DC motorlarda motorlu kullanım için $32=0 bırakın. PWM ölçeğini ve harici motor sürücüsü bağlantısını [motor kurulumunda](/baslangic/parcalar-motor/#motor-grbl) doğrulayın.
