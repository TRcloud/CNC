---
title: "Donanım Kurulumu ve Sürücü Yerleşimi"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 1. bölümü.
draft: false
prev: false
---

CNC Shield v3.0, Arduino Uno üzerine oturur; step sürücüleri, limit switch'leri ve iş mili çıkışlarını yönetir. Sürücüyü ters takmak, enerji verildiği anda sürücünün yanmasına neden olabilir.

**Sürücü yönü (en güvenilir kural):** Potansiyometrenin hangi tarafa baktığına **güvenmeyin**. Sürücü kartındaki **EN, GND, VMOT** gibi pin yazılarını Shield soketindeki yazılarla eşleştirin. A4988'de pot genellikle güç klemensine doğru, DRV8825'te ters yöne bakar; klonlarda değişebilir. Takmadan önce iki kartı yan yana koyup pin isimlerini kontrol edin.

- **Soğutucu:** Alüminyum soğutucuyu çipin ortasına yapıştırın, yan pinlere temas etmesin.
- **Güç beslemesi:** Mavi klemense 12–24 V DC. A4988 en fazla 35 V, DRV8825 en fazla 45 V dayanır; ancak Shield üzerindeki kondansatör ve voltaj sıçramaları nedeniyle 24 V'u aşmamanız önerilir.
- **Kondansatör:** Shield'da 100 µF (veya daha büyük) elektrolitik kondansatör bulunduğunu kontrol edin. Bazı klonlarda eksiktir; eksikse güç klemensine ekleyin (gerilim değeri besleme geriliminizin en az 1,5 katı olsun).
- **Sigorta:** Güç hattının (+) tarafına sigorta ekleyin (örneğin 5–10 A, toplam motor akımına göre).
- **Güç kaynağı seçimi:** Toplam akım ihtiyacı kabaca `motor sayısı × motor akımı × 0,7` + spindle akımı kadardır; kaynağı bunun üstünde seçin.
- **A ekseni (4. eksen) klonlama:** Çift Y motorlu şasi için 4. sürücüyü A-AXIS soketine takın ve klonlama jumper'larını Shield üzerindeki yazıya göre **Y eksenini seçecek** şekilde yerleştirin. A sürücüsünün mikro adım jumper'ları ve Vref'i Y ile **aynı** olmalıdır. İkinci motor ters dönüyorsa o motorun konnektörünü ters çevirin (`$3` ile yalnızca Y'nin her iki motoru birlikte döner).

:::danger[Kritik uyarı]
Step motor kablolarını (A+, A-, B+, B-) veya sürücüleri enerji varken takıp sökmek sürücüyü anında bozar. Tüm kablolama ve jumper değişikliklerini güç tamamen kesikken (USB dahil) yapın.
:::

<div class="diagram-shell"><svg class="diagram" viewBox="0 0 720 300" role="img" aria-labelledby="d-title d-desc" xmlns="http://www.w3.org/2000/svg"><title id="d-title">Sürücü yönü: pin isimlerini eşleştirme</title><desc id="d-desc">Sürücü üzerindeki EN, GND ve VMOT yazılarını Shield soketindeki aynı isimlerle hizalayın.</desc><text x="35" y="38">Sürücü kartı</text><text x="410" y="38">CNC Shield soketi</text><rect class="component" x="28" y="55" width="290" height="205" rx="10"/><rect class="component" x="390" y="55" width="290" height="205" rx="10"/><g><rect class="node" x="51" y="82" width="240" height="42" rx="5"/><text x="72" y="109">EN</text><rect class="node" x="51" y="136" width="240" height="42" rx="5"/><text x="72" y="163">GND</text><rect class="node" x="51" y="190" width="240" height="42" rx="5"/><text x="72" y="217">VMOT</text></g><g><rect class="node" x="416" y="82" width="240" height="42" rx="5"/><text x="437" y="109">EN</text><rect class="node" x="416" y="136" width="240" height="42" rx="5"/><text x="437" y="163">GND</text><rect class="node" x="416" y="190" width="240" height="42" rx="5"/><text x="437" y="217">VMOT</text></g><path class="wire signal" d="M291 103 H416 M291 157 H416 M291 211 H416"/><text x="360" y="287" text-anchor="middle">Potansiyometre yönüne güvenmeyin; enerji vermeden önce yazıları kontrol edin.</text></svg></div>

### Motor bobin çiftlerini bulma
4 telli motorda hangi iki telin aynı bobin olduğunu multimetreyle bulun: bobin çifti arasında yaklaşık 1–5 Ω direnç okunur; farklı bobinler arasında açık devre görülür. Çiftler karışırsa motor titrer ama dönmez. Bobin çiftlerinden biri ters bağlanırsa sadece dönüş yönü değişir.
