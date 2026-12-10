---
title: "USB-Seri Çipleri ve 115200 Baud Sorunları"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 12. bölümü.
draft: false
---

| Çip | Saat yapısı | Not |
|---|---|---|
| CH340G | Harici 12 MHz kristal | Ucuz klonlarda kristal/kapasitör kalitesi sorun çıkarabilir; EMI ile birleşince karakter düşürebilir |
| CH340C | Dahili osilatör | Kristal arızası yok; uzun akışta tampon sorunları nadir görülür |
| CH340B | Dahili osilatör | CH340C ile benzer davranış |
| CH340T | Harici 12 MHz kristal | CH340G'nin kompakt, modem pinli sürümü |
| CH340E/CH340N | Dahili osilatör, az pinli | Bazı kartlarda DTR olmayabilir; auto-reset davranışı etkilenebilir |
| ATmega16U2 | Harici 16 MHz kristal | Orijinal Uno; 115200'de en kararlı |
| FT232RL | Dahili saat üreteci | Sahte FTDI çiplerinde güncel Windows sürücüleri çipi kilitleyebilir; orijinal Uno'da kullanılmaz |

### Kopma/kesilme için çözümler
- Maks. 50–80 cm, ekranlı, ferrit nüveli USB kablosu.
- Windows'ta USB Root Hub'larda "Güç kazanmak için bilgisayar bu aygıtı kapatsın" seçeneğini kapatın.
- CH340 sürücüsü sorun çıkarırsa WCH'nin resmi sitesinden güncel veya bir önceki sürümü deneyin.
- Spindle güç kablolarını USB kablosundan ayırın; mümkünse spindle kaynağını ayrı prizden besleyin.
