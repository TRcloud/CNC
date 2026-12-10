---
title: "G-Code Gönderici (Sender) Yazılımlar"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 9. bölümü.
draft: false
---

| Yazılım | Kullanım | Not |
|---|---|---|
| Candle (GRBLControl) | Freze & PCB | Hafif, Height Map yerleşik; PCB için ilk tercih |
| UGS (Universal Gcode Sender) | Genel CNC | Java tabanlı, çok büyük dosyaları rahat işler |
| bCNC | Gelişmiş | Otomatik seviyeleme ve CAM araçları; kurulumu zahmetli |

## Freze programını kontrol et

1. [CAD/CAM örneğini](/bolumler/10-cad-cam-yazilimlari/) aç ve takım yolunu önizle.
2. Göndericide doğru GRBL bağlantısını, iş sıfırını ve çalışma alanını doğrula.
3. Tezgâhta denemeden önce [ilk çalıştırma kontrollerini](/#checklist-title) tamamla.
