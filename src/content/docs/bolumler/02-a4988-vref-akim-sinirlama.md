---
title: "A4988 Vref (Akım Sınırlama) Ayarı"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 2. bölümü.
draft: false
---

Kart üzerindeki akım algılama direncini (Rsense) büyüteçle okuyun: R100 = 0,10 Ω, R200 = 0,20 Ω, R050 = 0,05 Ω.

```
Vref = Imax × 8 × Rsense
```

Örnek: 1,5 A motor, R100 → Vref = 1,5 × 8 × 0,10 = **1,20 V**. Isınmayı azaltmak için bu değerin %70–80'i (yaklaşık 0,85–0,95 V) ile başlayın.

| Motor Anma Akımı | R100 Tam Vref | R100 Güvenli Vref (~%75) | R200 Güvenli Vref (~%75) |
|---|---|---|---|
| 1,0 A | 0,80 V | 0,60 V | 1,20 V |
| 1,5 A | 1,20 V | 0,90 V | 1,80 V |
| 1,7 A | 1,36 V | 1,02 V | 2,04 V |
| 2,0 A (sınır) | 1,60 V | 1,20 V (aktif fan şart) | 2,40 V (aktif fan şart) |

### Multimetre ile ölçüm
1. Motorları çıkarın; Arduino'yu USB ile bağlayın (sürücünün lojik beslemesi USB'den gelir, Vref ölçümü için yeterlidir).
2. Multimetre DC voltaj (20 V) kademesinde olsun.
3. Siyah prob Shield GND'ye, kırmızı prob pot gövdesinin metaline.
4. Küçük bir tornavidayla (tercihen plastik/seramik) çevirin: saat yönü artırır, tersi azaltır. Ölçümü yaparken tornavidayı çıkarıp tekrar ölçün; tornavida değeri etkileyebilir.
5. **Bu ölçümü sürücü sıcakken değil, soğukken yapın**; ısındıktan sonra tekrar kontrol edin.
<div class="calculator" data-calculator="vref" aria-labelledby="vref-tool-title">
<h3 id="vref-tool-title">Vref hesaplayıcı</h3>
<div class="calculator-grid">
<label>Sürücü<select name="driver"><option value="a4988">A4988</option><option value="drv8825">DRV8825</option><option value="tmc2100">TMC2100</option></select></label>
<label>Hedef akım (A; TMC2100 için Irms)<input name="current" type="text" inputmode="decimal" value="1.5"></label>
<label>Rsense (Ω)<input name="sense" type="text" inputmode="decimal" value="0.1"></label>
</div>
<output aria-live="polite"></output>
<p class="datasheet-note">Kendi kartınızın datasheet'iyle doğrulayın.</p>
</div>
