---
title: "Z-Probe (A5) Bağlantısı ve Candle Height Map"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 7. bölümü.
draft: false
---

PCB kazımada bakır yüzey hiç tam düz değildir; 0,1 mm eğrilik bile ucun bir yerde bakırı hiç almamasına, başka yerde fazla derine girip kırılmasına yol açar.

- **Bağlantı:** A5 pininden gelen kabloyu krokodille freze ucuna, GND'den gelen kabloyu kazınacak bakır plakaya bağlayın. Uç ile plaka arasındaki devre temasta kapanır.
- **Çalışma mantığı:** A5 normalde HIGH'tır; temas anında LOW olur. GRBL **yalnızca temas konumunu kaydeder** (`G38.2` komutuyla). Z=0'ı siz atarsınız:

```
G38.2 Z-20 F25
G10 L20 P1 Z0
```

  (Prob plakası kullanıyorsanız `Z0` yerine plaka kalınlığını yazın.) Candle'daki "Z sıfırla" tuşu da aynı işi yapar.
- **Height Map:** Candle'da *Height Map → Create* ile örneğin 5×5 ızgara oluşturun; makine her noktaya `G38.2` ile dokunup haritayı çıkarır. Kazımada Z bu haritaya göre telafi edilir.
- **Güvenlik:** Kazımaya başlamadan önce prob krokodilini **mutlaka çıkarın**. Prob kablosu bağlıyken spindle gövdesiyle veya besleme GND'siyle istenmeyen elektriksel temas olmadığından emin olun. Probe alarmları için bkz. Bölüm 16 (ALARM:4, ALARM:5).
