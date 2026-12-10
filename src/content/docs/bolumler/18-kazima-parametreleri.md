---
title: "Kazıma Parametreleri (Başlangıç Değerleri)"
description: RS-775 gibi DC spindle motorlarla kazıma için güvenli test, GRBL ölçeği ve başlangıç ayarları.
draft: false
---

> Bunlar evrensel değil, **başlangıç noktasıdır.** Her kombinasyon (uç, bakır kalınlığı, tabla düzlüğü, spindle) için kendi deneme kesiminizi yapın.

### 18.1 PCB izolasyon örnekleri (kaynaklı)

| Parametre | Örnek 1 (Pcbmilling rehberi) | Örnek 2 (SainSmart/Cubiko) |
|---|---|---|
| V-bit | 60°, efektif çap ≈ 0,244 mm | 20°, uç 0,2 mm |
| Kesim derinliği (Cut Z) | −0,10 mm | −0,07 mm |
| Güvenli yükseklik (Travel Z) | 2,0 mm | belirtilmemiş |
| İlerleme hızı | 100 mm/dk | belirtilmemiş |
| Spindle devri | belirtilmemiş | 10.000 RPM |
| İzolasyon pas sayısı / örtüşme | 3 / 0,15 | 3 / %35 |
| Delik delme | 0,79 mm uç, 90 mm/dk, derinlik −1,70 mm | 1,7 mm derinlik (1,6 mm kart) |
| Kart kesimi | 1,59 mm (1/16") parmak freze, kenar boşluğu 3 mm, 2 tutucu | — |

**V-bit efektif kesim genişliği:**
```
genişlik = uç çapı + 2 × derinlik × tan(açı / 2)
```
Örnek: 60° uç, 0,127 mm uç, 0,10 mm derinlik → 0,127 + 2 × 0,10 × tan(30°) ≈ 0,243 mm.
FlatCAM'de aynı değeri "tool diameter" olarak girin.

### 18.2 Diğer malzemeler için formül

RS-775 gibi fırçalı DC motorlarda işleme parametresini yalnızca yüksüz motor devrine göre belirlemeyin. Kesici, malzeme ve makine rijitliği için takım üreticisinin ilerleme önerisini kullanın; motor/sürücü akım ve sıcaklığını izleyin.

```
İlerleme (mm/dk) = devir (RPM) × diş sayısı × diş başına yük (mm)
```
Diş başına yük (chipload) değerini freze üreticisinin tablosundan alın. Hobi tipi, rijitliği düşük makinelerde:
- **Önce düşük hızla başlayın**, adım kaçırma yoksa artırın.
- **Pas derinliğini küçük tutun** (uç çapının ~%10–25'i).
- **Plastik/pleksi:** kırık talaş yapıştırmaması için yüksek devir, düşük/orta ilerleme ve soğutma/üfleme.
- **Alüminyum:** Rijit olmayan Arduino/GRBL makinelerde çok zordur; tek kesim çok sığ, yağlama ve tek ağızlı freze önerilir; sonuç beklentisini düşük tutun.
- **Ahşap:** diş başına yük en yüksek malzemedir ama yanma izi için devir/ilerleme dengesine bakın.

### 18.3 GRBL tarafında dikkat
- İlerleme hızını makul tutmak `$110–$112` (maks. hız) ve `$120–$122` (ivme) ile sınırlıdır; hızlı hareketler (G0) maks. hızla yapılır.
- Spindle hızı yalnızca PWM ile ayarlanıyorsa (`S` komutu) GRBL tarafından kontrol edilir; manuel hız ayarlıysa CAM'deki `S` değerini göz ardı edin.
- CAM'de **GRBL post-processor** seçin; `M6` (takım değişimi) GRBL'de desteklenmez (`error:20`). Her takım için ayrı dosya üretin ve takım değişince Z'yi yeniden sıfırlayın.
