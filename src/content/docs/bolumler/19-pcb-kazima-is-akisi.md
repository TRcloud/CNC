---
title: "PCB Kazıma İş Akışı (KiCad → FlatCAM → Candle)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 19. bölümü.
draft: false
---

1. **KiCad:** Ön bakır katman için Gerber, kart kenarı (Edge.Cuts) ve Excellon (delik) dosyalarını üretin. Birim (mm) ve orijin (Drill/Place file origin) tüm dosyalarda aynı olmalı.
2. **FlatCAM:** Gerber'i açın; en dar iz aralığını kontrol edin. V-bit efektif genişliğini hesaplayın (Bölüm 18.1).
3. **İzolasyon:** 3 pas, %15–35 örtüşme, geçişler birleştirilmiş (combine). Gerekirse bakır temizleme (paint) ekleyin.
4. **Delikler:** Excellon'u açın; her matkap çapı için ayrı G-Code dosyası üretin ve adlandırın.
5. **Kart kesimi:** 1,6 mm parmak freze ile tutucu (gap) bırakarak kesim dosyası üretin.
6. **G-Code dışa aktarım:** Post-processor **GRBL**; birim, derinlik, güvenli Z, ilerleme hızı ve spindle komutlarını kontrol edin.
7. **Tespit:** Kartı çift taraflı bantla sabitleyin; bantın/kartın yüksekliği eşit olsun.
8. **Candle:** XY orijinini kartın köşesine ayarlayın, Z probe ile sıfırlayın, **Height Map** oluşturun (Bölüm 7) ve havada kuru çalıştırma yapın.
9. **Kazıma sırası:** İzolasyon → ucu değiştir ve Z'yi yeniden sıfırla → delikler → kart kesimi.
10. **Sonra:** Kartın kenarındaki çapakları ve bakır tozunu temizleyin (toz maskesi/emici, Bölüm 25).
