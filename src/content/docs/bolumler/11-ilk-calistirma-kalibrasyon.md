---
title: "İlk Çalıştırma, Kalibrasyon ve Sık Hatalar"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 11. bölümü.
draft: false
---

1. **Eksen yönü:** Candle'dan 1 mm adımlarla X+, Y+, Z+ deneyin. Ters eksen varsa `$3` güncelleyin (X=1, Y=2, Z=4; örn. X ve Z tersse `$3=5`).
2. **Steps/mm kalibrasyonu:** Bölüm 5.5.
3. **USB kopması:** Spindle EMI'si CH340 bağlantısını kesebilir; kısa, ferritli, ekranlı USB kablosu kullanın, motor kablolarını USB'den uzak tutun.
4. **İlk kesim öncesi:** Z yukarıdayken kuru çalıştırma yapın.
