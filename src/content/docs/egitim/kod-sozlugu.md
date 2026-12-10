---
title: G ve M kodları ile CNC sözlüğü
description: Grbl 1.1 için temel komutlar, uyumluluk ve makine yapımında karşılaşılan terimler.
---

## G kodları

| Kod | İşlev | Eğitim önizlemesi |
| --- | --- | --- |
| G0 | Hızlı doğrusal konumlanma | Var |
| G1 | Programlanan ilerlemeyle doğrusal hareket | Var |
| G2 / G3 | Seçili düzlemde saat yönünde / ters yönde yay | — |
| G17 / G18 / G19 | XY / ZX / YZ düzlemini seç | — |
| G20 / G21 | İnç / milimetre birimini seç | Var |
| G54–G59 | İş koordinat sistemini seç | — |
| G90 / G91 | Mutlak / artımlı mesafe kipi | Var |
| G91.1 | Yay merkezi için artımlı IJK kipi | — |
| G93 / G94 | Ters zaman / dakika başına ilerleme kipi | — |

## M kodları

| Kod | İşlev | Eğitim önizlemesi |
| --- | --- | --- |
| M0 / M1 | Program duraklatma / isteğe bağlı duraklatma sözcüğü | — |
| M2 / M30 | Program sonu | Var |
| M3 / M4 / M5 | İş milini saat yönünde / ters yönde çalıştırma / durdurma | — |
| M8 / M9 | Soğutmayı aç / kapat | — |

İş mili komutlarının fiziksel etkisi donanıma ve yapılandırmaya bağlıdır. LinuxCNC gibi kontrolcüler farklı komutlar destekler. Örneğin G81, LinuxCNC’nin referansında bulunur ve Grbl 1.1’in komut listesinde yer almaz.

[Grbl 1.1 kaynak kodu ve komut listesi](https://github.com/gnea/grbl/blob/master/README.md) · [LinuxCNC komut referansı](https://linuxcnc.org/docs/html/gcode.html)

## Teknik terimler

| Terim | Anlamı | Rehber |
| --- | --- | --- |
| Mikro adım | Sürücünün bir tam motor adımını daha küçük artımlarla komutlaması | [Mikro adım](/bolumler/03-mikro-adim-jumper-ayarlari/) |
| Steps/mm | Bir milimetre komutlanan hareket için gerekli adım darbesi sayısı | [Grbl ayarları](/bolumler/05-grbl-yukleme-ve-ayarlar/) |
| Homing | Makinenin tekrarlanabilir bir referans konumu bulması | [Grbl ayarları](/bolumler/05-grbl-yukleme-ve-ayarlar/) |
| İş sıfırı | Parçaya göre seçilen iş koordinat sisteminin sıfırı | [Kalibrasyon](/bolumler/11-ilk-calistirma-kalibrasyon/) |
| Backlash | Yön değişiminde mekanik boşluk nedeniyle oluşan kayıp hareket | [Mekanik kontrol](/bolumler/21-mekanik-gonye-spindle-backlash/) |
| Vref | Sürücü akım sınırı bağıntısında kullanılan referans gerilimi | [Vref](/bolumler/02-a4988-vref-akim-sinirlama/) |
| Tolerans | Nominal ölçüden izin verilen sapma aralığı | [Test ve ölçüm kayıtları](/atolye/#/testler) |
