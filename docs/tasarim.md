# Kandil — Tasarım Notu (2026-11-30)

Kendi adı ve görsel kimliğiyle, tam özellikli, açık kaynak grafik ve piyasa takip uygulaması.
Kurulumsuz: `index.html` çift tıkla açılır (klasik `<script>`, ES module yok → file:// çalışır).

## Modüller
| Dosya | Görev | Bağımlılık |
|---|---|---|
| `js/util.js` | Zaman dilimleri, biçimlendirme, RNG, localStorage, Emitter | — |
| `js/data.js` | Sembol kataloğu, Binance REST/WS, simülasyon piyasası, `K.feed` | util |
| `js/indicators.js` | Gösterge hesapları + tanım kayıtları (`K.IND`) | util |
| `js/drawings.js` | Çizim araçları: oluşturma, seçme, taşıma, çizim, isabet testi | util |
| `js/chart.js` | Canvas grafik motoru: paneller, ölçekler, eksenler, etkileşim, lejant | util, indicators, drawings |
| `js/app.js` | Arayüz: üst/sol araç çubukları, izleme listesi, detay, alarmlar, modallar | hepsi |

## Veri akışı
- Kripto: Binance açık API (`/api/v3/klines`, `ticker/24hr`) + WebSocket (`@kline_<tf>`, `@miniTicker`).
  Yedek host: `data-api.binance.vision` / `data-stream.binance.vision`. WS kapalıysa REST yoklama.
- Diğer piyasalar (BIST, ABD, Forex, Emtia, Endeks): tohumlu GBM simülasyonu, ~0.7 sn'de bir tik.
  Arayüzde her yerde **SİMÜLE** olarak etiketlenir.
- Binance'e ulaşılamazsa tüm kripto semboller simülasyona düşer.

## Kalıcılık (localStorage `kandil.*`)
durum (sembol, zaman dilimi, grafik tipi, göstergeler, tema), izleme listesi, çizimler (sembol başına), alarmlar.

## Test
Tarayıcı panelinde açılıp: veri yükleme, yakınlaştırma/kaydırma, tüm grafik tipleri, göstergeler,
çizim araçları, alarm tetikleme, tema, konsol hatası olmaması kontrol edilir.
