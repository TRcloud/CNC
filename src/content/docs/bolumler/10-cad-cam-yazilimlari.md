---
title: "Tasarım (CAD) ve Takım Yolu (CAM) Yazılımları"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 10. bölümü.
draft: false
---

## Uygulama: Çizimden takım yoluna

Bu örnekte 40 × 20 mm bir dikdörtgeni çizimden tarayıcı önizlemesine kadar takip edeceksin. Alıştırma için CNC bağlantısı gerekmez.

1. **CAD · Geometriyi çiz.** Çizim birimini milimetre seç. Bir köşesi (0, 0) olan 40 × 20 mm bir dikdörtgen çiz. Bu adımda parçanın biçimini ve ölçülerini tanımlarsın.
2. **CAM · Takım yolunu planla.** Aynı köşeyi iş sıfırı olarak düşün. Kontur, takımın izleyeceği hattı tanımlar. Gerçek bir dış kesimde takım çapı, takım yolunun çizgiye göre nerede olacağını etkiler. Bu alıştırmada takım merkezi doğrudan çizgiyi izler.
3. **G kodu · Hareketi kontrol et.** [Dikdörtgen örneğini önizlemede aç](/egitim/takim-yolu/?ornek=dikdortgen#preview-title). **Başa dön** düğmesine bas ve adım kaydırıcısıyla ilerle. İlk hareketin yalnızca Z’yi değiştirdiğini, sonraki dört hareketin X ve Y boyunca dikdörtgeni kapattığını kontrol et.

**Küçük deneme:** Önizlemedeki `X40` değerini `X30` yap ve **Önizlemeyi oluştur** düğmesine bas. Yeni şeklin genişliği kaç milimetre? Aynı değişikliği gerçek bir tasarımda yapmak için CAD ölçüsünü güncelleyip CAM çıktısını yeniden oluşturursun.

Örnek yalnızca takım yolunu öğretir. Gerçek işleme için iş sıfırı, takım, kesme derinliği ve ilerleme değerleri makineye ve malzemeye göre belirlenir. [Grbl komut başvurusu](https://github.com/gnea/grbl/blob/master/README.md).

## Çizim aracı

- **Inkscape:** 2B vektör çizimi ve yazı hazırlamak için kullanın. Çizimi, CAM yazılımının desteklediği biçimde aktarın ve birimleri doğrulayın.

## Diğer CNC ve PCB işleri

- **FlatCAM:** KiCad/Eagle/Altium'dan Gerber ve Excellon dosyalarını izolasyon kazıma G-Code'una çevirir (PCB).
- **Easel / Carbide Create:** 2D/2.5D ahşap, pleksi, alüminyum işleri.
- **Fusion 360:** İleri seviye 3D; post-processor olarak **GRBL** seçin.
