---
title: "İndüktif / Kapasitif Sensör Bağlantısı (6–36 V)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 15. bölümü.
draft: false
---

LJ12A3-4-Z/BX gibi sensörler genelde 6–36 V ile çalışır; sinyali doğrudan Arduino'ya bağlamak pini yakabilir.

- **NPN NO** çıkışlı sensör seçin. Kahverengi → 12–24 V (+), mavi → GND.
- **GND ortak olmalı:** Sensörün GND'si ile Arduino GND'si birleşmeli.
- **Diyotla izolasyon:** Siyah sinyal kablosu ile limit pini arasına, **katot (çizgili) ucu sensöre bakacak** şekilde 1N4148 koyun. Sensör tetiklenince pin LOW olur; tetiklenmediğinde diyot yüksek voltajı Arduino'dan uzak tutar. Pin zaten dahili pull-up ile HIGH tutulur.
- **Algılama mesafesi** metale göre değişir: alüminyumda çeliğe göre belirgin kısalır (genelde ~%40–60 düşer).
