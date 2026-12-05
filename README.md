<p align="center"><img src="assets/icon.png" width="96" alt="Kandil icon"></p>

<h1 align="center">Kandil</h1>

<p align="center">
  Free, open-source charting app for crypto, stocks, gold and FX.<br>
  Windows · macOS · Linux · Android · Web
</p>

<p align="center">
  <b>English</b> · <a href="README.tr.md">Türkçe</a> · <a href="docs/README.de.md">Deutsch</a> · <a href="docs/README.es.md">Español</a> · <a href="docs/README.ru.md">Русский</a> · <a href="docs/README.zh.md">中文</a>
</p>

<p align="center">
  <a href="https://github.com/FirazOztrk/kandil/releases/latest"><b>⬇ Download</b></a> ·
  <a href="https://firazoztrk.github.io/kandil/"><b>▶ Open in the browser</b></a>
</p>

![Kandil on the desktop](docs/screenshot.png)

## Features

- **Live charts.** Crypto prices stream directly from Binance (spot and futures). US stocks, gold, silver, platinum and oil come from Binance TradFi perpetual contracts. Gram gold and gram silver in TRY are calculated live.
- **Crypto market charts:** TOTAL, TOTAL2, TOTAL3, OTHERS, dominance (BTC.D, ETH.D, USDT.D, USDC.D, STABLE.C.D, OTHERS.D, BNB.D, SOL.D, XRP.D), the Crypto Fear & Greed Index ([alternative.me](https://alternative.me/crypto/fear-and-greed-index/)) and ETH/BTC-style pairs.
- **More live markets:** 100+ US stocks and ETFs (IWM, SMH, IBIT, GDX…), Asian stocks (Samsung, SK Hynix, Tencent, Xiaomi, BYD), natural gas and emerging-market FX (BRL, MXN, ZAR, ARS).
- **Popular ratios:** gold/silver, gold/oil, copper/gold, gold/platinum, BTC/gold, S&P 500/gold, QQQ/SPY and IWM/SPY.
- **Turkish gold:** gram, quarter, half, full and Republic gold coins, 22/18/14K and gold ounce in TRY (theoretical pure-gold value).
- **Multi-chart layouts:** 1, 2 (side by side or stacked), 3 or 4 charts, each with its own symbol, timeframe and indicators. Symbol, timeframe and crosshair can be synced.
- **Symbol comparison:** overlay up to 5 symbols on a chart; the scale switches to % change from the first visible bar.
- **16 timeframes** from 1 second to 1 month. Star your favourites to keep them on the top bar.
- **15 chart types:** candles, hollow candles, Heikin Ashi, bars, line, area, baseline, step line, columns, HLC and high-low, plus the time-independent Renko, Line Break, Kagi and Point & Figure. Log, percent and inverted price scales are available.
- **70 indicators:**
  - Moving averages: SMA, EMA, WMA, HMA, VWMA, VWAP, DEMA, TEMA, SMMA, KAMA, ALMA, LSMA, McGinley, ZLEMA, T3, MA cross.
  - Trend: Bollinger, Keltner, Donchian, Ichimoku, Supertrend, Parabolic SAR, Pivot Points, Envelope, Linear Regression Channel, ZigZag, Chandelier Exit, Williams Fractals.
  - Oscillators: RSI, Stochastic, Stoch RSI, MACD, CCI, Williams %R, ROC, Awesome Oscillator, Aroon, ADX/DMI, TRIX, DPO, KST, Ultimate, Vortex, Choppiness, Mass Index, Coppock, CMO, Momentum, Elder Ray, Fisher, RVI, PPO, TSI, Bollinger %B, Balance of Power.
  - Volume and volatility: Volume, Volume Profile, OBV, MFI, CMF, ATR, A/D, Chaikin Oscillator, Ease of Movement, Force Index, PVT, Volume Oscillator, Bollinger Bandwidth, Historical Volatility, Standard Deviation.
- **40 drawing tools** in grouped menus: trend line, ray, extended line, horizontal and vertical lines, arrow, polyline, cyclic lines, parallel channel, Andrews' Pitchfork, regression trend, Fibonacci retracement, extension, time zones and fan, Gann fan, XABCD and ABCD harmonic patterns, head and shoulders, Elliott impulse and correction waves, rectangle, ellipse, circle, triangle, brush, text, note, price label, arrow marks, long/short position with risk/reward, date/price range and measure. Magnet mode, lock, hide and undo are included.
- **Price and indicator alerts** with sound and desktop notifications, e.g. "RSI crosses 70" or "price crosses EMA 50".
- **Your own indicators and strategy tester.** Write a short script (JavaScript with ready-made functions such as `ema`, `rsi`, `macd`, `crossover`), add it to the chart as an indicator, or backtest it on up to 5000 bars: net profit, win rate, profit factor, max drawdown, equity curve and a list of trades. Six ready-made examples are included. Scripts run in an isolated worker with no access to the page, your saved data or the network.
- **Bar replay.** Pick any bar and replay history bar by bar at 0.5×–10× speed.
- **Paper trading.** Start with a $100,000 virtual account. Place market, limit and stop orders with leverage, and see positions and P/L lines on the chart. No real money is involved.
- **Market scanner.** Sort every Binance USDT/TRY pair live by volume, gainers or losers.
- **Watchlists.** Use multiple lists with tabs, and export or import them to move your lists between devices.
- **6 languages:** English, Türkçe, Deutsch, Español, Русский and 中文. Use the 🌐 button on the top bar to switch.
- **Daily change** is measured from the daily candle open (UTC 00:00, which is 03:00 in Türkiye), not a rolling 24 hours.
- **Light and dark themes** and a touch-friendly mobile layout with pinch-to-zoom. On phones, the ⋯ button opens every tool and the pencil button opens the drawing tools.
- **No account, no tracking, no ads.** Everything is stored on your device.

<p align="center"><img src="docs/screenshot-mobile.png" width="300" alt="Kandil on a phone"></p>

## Download and install

Go to [**Releases**](https://github.com/FirazOztrk/kandil/releases/latest) and download the file for your system:

| System | File | Notes |
|---|---|---|
| **Windows 10/11** | `Kandil_x.y.z_x64-setup.exe` (or `.msi`) | If SmartScreen shows "Windows protected your PC", click **More info → Run anyway**. The app is not code-signed. |
| **macOS 10.15+** (Intel and Apple Silicon) | `Kandil_x.y.z_universal.dmg` | Open the DMG and drag Kandil to Applications. On first launch, right-click the app and choose **Open**. On macOS 15+, go to **System Settings → Privacy & Security → Open Anyway**. The app is not notarized by Apple. |
| **Android 7+** | `Kandil_x.y.z_android.apk` | Download the APK on your phone and open it. Allow **Install unknown apps** for your browser or file manager when asked. |
| **Linux** | `.AppImage`, `.deb` or `.rpm` | For the AppImage, run `chmod +x Kandil_*.AppImage` and then start it. |
| **Any browser** | [Web version](https://firazoztrk.github.io/kandil/) | Nothing to install. Works on desktop and mobile browsers. |

> **Why the warnings?** Signing certificates from Microsoft and Apple cost money every year, so this free app is distributed unsigned. You can read every line of the source code here, and every installer is built from it by [GitHub Actions](../../actions) in public.

## Using Kandil

| Action | How |
|---|---|
| Search for a symbol | Click the symbol box, or just start typing anywhere |
| Zoom / scroll | Mouse wheel / drag. On touch screens, pinch / swipe |
| Stretch the price scale | Drag on the price axis. Double-click it for auto scale |
| Add an indicator | **Indicators** button. Click the gear on an indicator's legend to edit it |
| Draw | Pick a tool on the left bar. `Alt+T` trend line, `Alt+H` horizontal line, `Alt+F` Fibonacci |
| Create an alert | **Alert** button, `Alt+A`, or right-click a price on the chart |
| Replay history | **Replay** button, then click the bar to start from |
| Paper trade | Briefcase icon on the right, or the quick BUY/SELL box on the chart |
| Move your lists to another device | List menu (⋯) → **Export lists**, then **Import lists** on the other device |
| Change the language | 🌐 button on the top bar |

Press `?` on the top bar for all keyboard shortcuts.

## Where the data comes from

| Market | Source | Live? |
|---|---|---|
| Crypto (all Binance USDT/TRY pairs) | Binance public market data (REST + WebSocket) | ✅ |
| US and Asian stocks, gold, silver, platinum, palladium, oil, copper | Binance TradFi perpetual futures | ✅ (may differ slightly from the exchange price) |
| History before those contracts were listed (2025–2026) | Yahoo Finance daily/hourly data, joined by ratio, **desktop and Android apps only** | ✅ (decades of daily history) |
| Gram gold / gram silver (TRY), EUR/TRY | Calculated from the live sources above | ✅ |
| TOTAL, TOTAL2, TOTAL3, BTC.D, ETH.D, USDT.D | Approximate: CoinGecko market cap and supply data plus Binance prices of the ~25 largest coins | ✅ (approximate) |
| Borsa Istanbul stocks, XU100, S&P 500, Nasdaq, Dow, Nikkei, VIX, DXY, GBP/USD, USD/JPY | **Apps:** Yahoo Finance (delayed up to 15 min). **Web:** simulated, because browsers block these sources | Apps ✅ · Web ❌ marked "SIMULATED" |

Kandil only reads public market data. It has no login, never asks for API keys and cannot place real orders.

> ⚠️ **Not financial advice.** Kandil is a charting tool for education and personal use. Simulated symbols are clearly marked and must never be used for decisions. Kandil is not affiliated with Binance or with any exchange or charting platform.

## Building from source

The app is a plain HTML/CSS/JavaScript page in [`web/`](web), with no framework and no build step. The desktop and Android apps wrap it with [Tauri 2](https://tauri.app).

```bash
# Web version: serve the web/ folder with any static server
npm run serve                  # http://localhost:8765

# Desktop app (needs Rust and the Tauri prerequisites)
npm install
npm run dev                    # development window
npm run build                  # installers in src-tauri/target/release/bundle

# Android (needs Android SDK + NDK, Java 17)
npx tauri android init
npm run android:build
```

Releases are built automatically: push a tag such as `v1.0.1` and the [Release workflow](.github/workflows/release.yml) builds Windows, macOS, Linux and Android and attaches the files to the release. The web version is deployed to GitHub Pages on every push to `main`.

### Project structure

```
web/                 the app (index.html, css/, js/)
  js/i18n.js         language selection, K.t() translation helper
  js/lang/*.js       generated translation dictionaries
  js/util.js         formatting, timeframes, storage
  js/data.js         symbol catalog, Binance REST/WebSocket feed, simulation
  js/indicators.js   the 29 indicators
  js/chart.js        canvas chart engine
  js/drawings.js     drawing tools
  js/app.js          user interface
src-tauri/           Tauri (Rust) wrapper for desktop and Android
tools/               translation table and scripts
```

## Translations

All texts are in [`tools/translations.tsv`](tools/translations.tsv), with one row per text and one column per language (Turkish is the source). To fix a translation or add a language:

1. Edit `tools/translations.tsv`. For a new language, add a column and register it in `web/js/i18n.js`.
2. Run `npm run lang` to regenerate `web/js/lang/*.js`.
3. Open a pull request.

`npm run strings` lists texts in the code that have no translation yet.

## Contributing

Bug reports, ideas and pull requests are welcome. Please open an [issue](../../issues) first for larger changes.

## License

[MIT](LICENSE). Free to use, modify and share.
