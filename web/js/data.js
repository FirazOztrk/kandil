/* Kandil — sembol kataloğu ve veri beslemesi
   Kaynaklar: Binance spot (kripto), Binance USDⓈ-M vadeli (TradFi hisse/emtia perpetual),
   türetilmiş semboller (ör. gram altın = ons altın × USDT/TRY ÷ 31.1035) ve simülasyon. */
(function (K) {
  'use strict';

  // ---------- Sembol kataloğu ----------
  // src: 'binance' | 'derived' | 'sim'   m: 'spot' | 'fut'   api: Binance sembolü
  // base: yedek/simülasyon başlangıç fiyatı, dv: günlük oynaklık, bv: günlük hacim
  const SYMBOLS = [];
  const add = (o) => { SYMBOLS.push(o); return o; };
  const coin = (b, name, base, extra) => add(Object.assign({
    s: b + 'USDT', api: b + 'USDT', m: 'spot', name: name + ' / TetherUS', ex: 'BINANCE', type: 'kripto',
    src: 'binance', cur: 'USDT', base, dv: 0.045, bv: 1e8,
  }, extra));
  const fut = (s, name, api, ex, type, base, extra) => add(Object.assign({
    s, api, m: 'fut', name, ex, type, src: 'binance', cur: 'USD', base, dv: 0.02, bv: 5e7, perp: true,
  }, extra));
  const sim = (s, name, ex, type, cur, base, dv, bv, prec) => add({ s, name, ex, type, src: 'sim', cur, base, dv, bv, prec });
  const der = (s, name, legs, op, k, base, prec, extra) => add(Object.assign({
    s, name, legs, op, k, ex: K.t('HESAPLANAN'), type: 'emtia', src: 'derived', cur: 'TRY', base, prec, dv: 0.012, bv: 1e6,
  }, extra));

  // Kripto — Binance spot (canlı)
  coin('BTC', 'Bitcoin', 59430, { dv: 0.025, bv: 2e9 });
  coin('ETH', 'Ethereum', 1640, { dv: 0.032, bv: 1e9 });
  [
    'BNB|BNB|549.2', 'SOL|Solana|70.47', 'XRP|XRP|0.9307', 'ADA|Cardano|0.142', 'DOGE|Dogecoin|0.05673', 'AVAX|Avalanche|6.319',
    'LINK|Chainlink|9.073', 'DOT|Polkadot|0.624', 'TRX|TRON|0.2983', 'LTC|Litecoin|43.18', 'PEPE|Pepe|0.000004',
    'ONDO|Ondo|0.2732', 'CRV|Curve DAO|0.1661', 'PENGU|Pudgy Penguins|0.00428', 'TRUMP|Official Trump|0.704', 'PENDLE|Pendle|1.152',
    'NOT|Notcoin|0.000275', 'ARKM|Arkham|0.0673', 'ENS|Ethereum Name Service|3.28', 'ENA|Ethena|0.0977', 'EIGEN|EigenLayer|0.1007',
    'ETHFI|ether.fi|0.4113', 'ASTER|Aster|0.4927', 'TNSR|Tensor|0.0182', 'ZRO|LayerZero|1.118', 'USUAL|Usual|0.01139',
    'LUMIA|Lumia|0.06', 'SUI|Sui|0.6466', 'WIF|dogwifhat|0.1346', 'TIA|Celestia|0.3273', 'TAO|Bittensor|182.7', 'LDO|Lido DAO|0.2292',
    'RENDER|Render|1.29', 'HYPE|Hyperliquid|63.71', '1INCH|1inch|0.0541', 'AAVE|Aave|90.42', 'ALGO|Algorand|0.0776', 'ANKR|Ankr|0.00302',
    'ARPA|ARPA|0.00745', 'ATOM|Cosmos|1.147', 'AXS|Axie Infinity|0.606', 'BAND|Band Protocol|0.1496', 'BAT|Basic Attention Token|0.0727',
    'BCH|Bitcoin Cash|210.6', 'CAKE|PancakeSwap|1.533', 'CELO|Celo|0.05701', 'CELR|Celer Network|0.001788', 'CHR|Chromia|0.01303',
    'CHZ|Chiliz|0.00834', 'COMP|Compound|17.9', 'COTI|COTI|0.00806', 'DASH|Dash|35.21', 'DODO|DODO|0.03908', 'DUSK|Dusk|0.0612',
    'EGLD|MultiversX|2.156', 'ENJ|Enjin Coin|0.01805', 'FET|Artificial Superintelligence (FET)|0.121', 'FIL|Filecoin|0.5069',
    'FTT|FTX Token|0.1864', 'GRT|The Graph|0.01601', 'HBAR|Hedera|0.0514', 'HOT|Holo|0.000311', 'IOST|IOST|0.000555', 'IOTA|IOTA|0.031',
    'IOTX|IoTeX|0.002269', 'KAVA|Kava|0.02717', 'KNC|Kyber Network|0.0916', 'LUNA|Terra|0.0299', 'MANA|Decentraland|0.0537',
    'NEO|NEO|1.47', 'OGN|Origin|0.01821', 'ONE|Harmony|0.000903', 'ONT|Ontology|0.03332', 'QTUM|Qtum|0.598', 'REQ|Request|0.0411',
    'RLC|iExec RLC|0.2951', 'ROSE|Oasis|0.00415', 'RSR|Reserve Rights|0.001215', 'RUNE|THORChain|0.558', 'RVN|Ravencoin|0.000798',
    'SAND|The Sandbox|0.03243', 'SFP|SafePal|0.1626', 'SHIB|Shiba Inu|0.00000354', 'SNX|Synthetix|0.1379', 'STX|Stacks|0.2579',
    'SUPER|SuperVerse|0.1113', 'SUSHI|SushiSwap|0.1421', 'TFUEL|Theta Fuel|0.00661', 'THETA|Theta Network|0.1281',
    'TLM|Alien Worlds|0.000872', 'TWT|Trust Wallet Token|0.285', 'UMA|UMA|0.221', 'UNI|Uniswap|4.592', 'VET|VeChain|0.004557',
    'WIN|WINkLink|0.00005295', 'XLM|Stellar|0.1208', 'XTZ|Tezos|0.221', 'YFI|yearn.finance|1549', 'ZEC|Zcash|725.57',
    'ZEN|Horizen|3.627', 'ZIL|Zilliqa|0.000804', 'ICP|Internet Computer|1.889', 'ALICE|My Neighbor Alice|0.0986',
    'NEAR|NEAR Protocol|2.998', 'ETC|Ethereum Classic|5.73', 'APT|Aptos|0.3787', 'ARB|Arbitrum|0.1091', 'OP|Optimism|0.0693',
    'INJ|Injective|5.997', 'BONK|Bonk|0.00000209', 'SEI|Sei|0.03675', 'TON|Toncoin|1.6', 'POL|Polygon (POL)|0.07605',
  ].forEach((r) => { const [b, n, p] = r.split('|'); coin(b, n, +p); });
  coin('PAXG', 'PAX Gold', 3651.3, { dv: 0.012 });
  coin('XAUT', 'Tether Gold', 3649.6, { dv: 0.012 });
  coin('BTCTRY', '', 3013776, { s: 'BTCTRY', api: 'BTCTRY', name: K.t('Bitcoin / Türk Lirası'), cur: 'TRY', dv: 0.025 });
  coin('ETHTRY', '', 83121, { s: 'ETHTRY', api: 'ETHTRY', name: K.t('Ethereum / Türk Lirası'), cur: 'TRY', dv: 0.032 });
  coin('USDTTRY', '', 50.72, { s: 'USDTTRY', api: 'USDTTRY', name: K.t('TetherUS / Türk Lirası'), type: 'forex', cur: 'TRY', dv: 0.004, prec: 2 });
  coin('EURUSD', '', 1.0952, { s: 'EURUSD', api: 'EURUSDT', name: 'Euro / TetherUS (≈ EUR/USD)', type: 'forex', cur: 'USD', dv: 0.005, prec: 4 });
  // Kripto — Binance vadeli (canlı)
  fut('1000CATUSDT', "Simon's Cat (1000) / TetherUS", '1000CATUSDT', 'BINANCE', 'kripto', 0.001279, { cur: 'USDT', dv: 0.07, perp: false });
  // Kripto — Binance'te listelenmeyen / delist olan coinler (simülasyon, başlangıç fiyatı başka borsadan)
  [
    'APUUSDT|Apu Apustaja / TetherUS|MEXC|0.00000831', 'CROUSDT|Cronos / TetherUS|OKX|0.03907', 'DAOUSDT|DAO Maker / TetherUS|KUCOIN|0.02153',
    'GTUSDT|GateToken / TetherUS|GATE|6.82', 'BADGERUSDT|Badger DAO / TetherUS|GATE|0.242', 'BLZUSDT|Bluzelle / TetherUS|GATE|0.006618',
    'DENTUSDT|Dent / TetherUS|GATE|0.00002814', 'OMGUSDT|OMG Network / TetherUS|KRAKEN|0.037828', 'RENUSDT|Ren / TetherUS|GATE|0.002361',
    'STORJUSDT|Storj / TetherUS|GATE|0.012166', 'LRCUSDT|Loopring / TetherUS|GATE|0.005988',
  ].forEach((r) => { const [s, n, ex, p] = r.split('|'); sim(s, n, ex, 'kripto', 'USDT', +p, 0.05, 2e6); });

  // ABD hisseleri — Binance TradFi perpetual (canlı)
  [
    'NVDA|NVIDIA Corp.|149.69', 'TSLA|Tesla Inc.|402.21', 'AMD|Advanced Micro Devices|427.47', 'NFLX|Netflix Inc.|61.12',
    'AAPL|Apple Inc.|358.93', 'CBRS|Cerebras Systems|94.65', 'ANT|Anthropic, PBC|92.22', 'MSFT|Microsoft Corp.|496.05',
    'AMZN|Amazon.com Inc.|256.46', 'GOOGL|Alphabet Inc.|279.07', 'META|Meta Platforms|628.9', 'PLTR|Palantir Technologies|172.68',
    'COIN|Coinbase Global|107.28', 'MSTR|Strategy Inc.|80.82', 'SPY|SPDR S&P 500 ETF|731.66', 'QQQ|Invesco QQQ (Nasdaq 100) ETF|653.31',
  ].forEach((r) => { const [s, n, p] = r.split('|'); fut(s, n, s + 'USDT', s === 'SPY' ? 'NYSE' : 'NASDAQ', 'abd', +p, { dv: 0.025 }); });
  // Emtia — Binance TradFi perpetual (canlı)
  fut('XAUUSD', K.t('Altın / ABD Doları (ons)'), 'XAUUSDT', K.t('EMTIA'), 'emtia', 3663.9, { dv: 0.012, prec: 2 });
  fut('XAGUSD', K.t('Gümüş / ABD Doları (ons)'), 'XAGUSDT', K.t('EMTIA'), 'emtia', 43.86, { dv: 0.02, prec: 3 });
  fut('XPTUSD', K.t('Platin / ABD Doları (ons)'), 'XPTUSDT', K.t('EMTIA'), 'emtia', 1334.8, { dv: 0.018, prec: 2 });
  fut('XPDUSD', K.t('Paladyum / ABD Doları (ons)'), 'XPDUSDT', K.t('EMTIA'), 'emtia', 902.9, { dv: 0.022, prec: 2 });
  fut('USOIL', K.t('WTI Ham Petrol'), 'CLUSDT', K.t('EMTIA'), 'emtia', 83.34, { dv: 0.022, prec: 2 });
  fut('BRENT', K.t('Brent Petrol'), 'BZUSDT', K.t('EMTIA'), 'emtia', 90.71, { dv: 0.02, prec: 2 });
  fut('COPPER', K.t('Bakır'), 'COPPERUSDT', K.t('EMTIA'), 'emtia', 5.633, { dv: 0.015, prec: 4 });
  // Türetilmiş (iki canlı kaynaktan hesaplanır)
  const OZ = 31.1034768;
  der('GRAMALTIN', K.t('Gram Altın / Türk Lirası'), ['XAUUSD', 'USDTTRY'], 'mul', 1 / OZ, 5975, 2);
  der('GRAMGUMUS', K.t('Gram Gümüş / Türk Lirası'), ['XAGUSD', 'USDTTRY'], 'mul', 1 / OZ, 71.5, 3, { dv: 0.02 });
  der('GOLDSILVER', K.t('Altın / Gümüş Oranı'), ['XAUUSD', 'XAGUSD'], 'div', 1, 83.5, 3, { cur: '', dv: 0.012 });
  der('EURTRY', K.t('Euro / Türk Lirası'), ['EURUSD', 'USDTTRY'], 'mul', 1, 55.57, 4, { type: 'forex', dv: 0.005 });

  // BIST (simülasyon — ücretsiz canlı kaynak yok; başlangıç fiyatları gerçek kapanışlardan)
  sim('XU100', K.t('BIST 100 Endeksi'), 'BIST', 'endeks', 'TRY', 10977, 0.013, 9e10, 2);
  sim('XU100USD', K.t('BIST 100 Endeksi (USD bazlı)'), 'BIST', 'endeks', 'USD', 216.2, 0.014, 9e10, 2);
  sim('XU030D1', K.t('BIST 30 Vadeli Kontrat (VİOP)'), 'BIST', 'endeks', 'TRY', 14192, 0.014, 2e10, 2);
  [
    'PGSUS|Pegasus Hava Taşımacılığı|152.6', 'TTKOM|Türk Telekom|45.88', 'AKSA|Aksa Akrilik Kimya|11.42', 'AKSEN|Aksa Enerji|63.7',
    'ASTOR|Astor Enerji|160.9', 'KONTR|Kontrolmatik Teknoloji|2.2', 'AGROT|Agrotech Yüksek Teknoloji|1.06', 'TAVHL|TAV Havalimanları|287.75',
    'ALCTL|Alcatel Lucent Teletaş|64', 'CWENE|CW Enerji Mühendislik|19.05', 'THYAO|Türk Hava Yolları|310', 'ASELS|Aselsan|150',
    'GARAN|Garanti BBVA|130', 'AKBNK|Akbank|65', 'BIMAS|BİM Birleşik Mağazalar|520', 'KCHOL|Koç Holding|180', 'SISE|Şişecam|40',
    'EREGL|Ereğli Demir Çelik|28', 'TUPRS|Tüpraş|160',
  ].forEach((r) => { const [s, n, p] = r.split('|'); sim(s, n, 'BIST', 'bist', 'TRY', +p, 0.027, 3e7, 2); });
  // Global endeksler ve döviz (simülasyon)
  sim('SPX', K.t('S&P 500 Endeksi'), 'SP', 'endeks', 'USD', 7297.49, 0.01, 3e9, 2);
  sim('NDX', K.t('Nasdaq 100 Endeksi'), 'NASDAQ', 'endeks', 'USD', 26726.4, 0.013, 2e9, 2);
  sim('DJI', K.t('Dow Jones Sanayi Ortalaması'), 'DJ', 'endeks', 'USD', 50774.9, 0.009, 1e9, 2);
  sim('NIKKEI', K.t('Nikkei 225 Endeksi'), 'TSE', 'endeks', 'JPY', 58710.9, 0.012, 1e9, 2);
  sim('VIX', K.t('CBOE Volatilite Endeksi'), 'CBOE', 'endeks', 'USD', 23.81, 0.06, 1e6, 2);
  sim('DXY', K.t('ABD Doları Endeksi'), 'ICE', 'endeks', 'USD', 104.035, 0.004, 1e6, 3);
  sim('US10', K.t('ABD 10 Yıllık Tahvil'), 'TVC', 'endeks', 'USD', 100.496, 0.004, 1e6, 3);
  sim('GBPUSD', K.t('İngiliz Sterlini / ABD Doları'), 'FX', 'forex', 'USD', 1.31002, 0.006, 1.5e5, 5);
  sim('USDJPY', K.t('ABD Doları / Japon Yeni'), 'FX', 'forex', 'JPY', 159.471, 0.006, 1.5e5, 3);

  // Kripto piyasa değeri endeksleri ve dominanslar (yaklaşık; CoinGecko + Binance'ten hesaplanır)
  const mcs = (s, name, kind, cur, prec, base) => add({ s, name, kind, ex: K.t('HESAPLANAN'), type: 'endeks', src: 'mcap', cur, prec, base, dv: 0.03, bv: 1e11 });
  mcs('TOTAL', K.t('Kripto Toplam Piyasa Değeri'), 'total', 'USD', -1, 2.0e12);
  mcs('TOTAL2', K.t('Kripto Piyasa Değeri (BTC hariç)'), 'total2', 'USD', -1, 8.5e11);
  mcs('TOTAL3', K.t('Kripto Piyasa Değeri (BTC ve ETH hariç)'), 'total3', 'USD', -1, 6.5e11);
  mcs('BTC.D', K.t('Bitcoin Dominansı (%)'), 'btcd', '%', 2, 58);
  mcs('ETH.D', K.t('Ethereum Dominansı (%)'), 'ethd', '%', 2, 10);
  mcs('USDT.D', K.t('Tether (USDT) Dominansı (%)'), 'usdtd', '%', 2, 8.5);

  K.SYMBOLS = SYMBOLS;
  K.TYPES = [['kripto', K.t('Kripto')], ['bist', 'BIST'], ['abd', K.t('ABD Hisse')], ['endeks', K.t('Endeks')], ['forex', K.t('Döviz')], ['emtia', K.t('Emtia')]];
  const bySym = new Map(SYMBOLS.map((x) => [x.s, x]));
  K.findSymbol = (s) => bySym.get(String(s || '').toUpperCase()) || null;
  // Katalogda olmayan herhangi bir Binance spot paritesini sonradan ekle (tarayıcı / arama)
  K.ensureCoin = function (api, price) {
    api = String(api || '').toUpperCase();
    if (bySym.has(api)) return bySym.get(api);
    const m = /^([A-Z0-9]+?)(USDT|TRY)$/.exec(api);
    if (!m) return null;
    const o = coin(m[1], m[1], price || 1, { s: api, api, name: m[1] + (m[2] === 'TRY' ? K.t(' / Türk Lirası') : ' / TetherUS'), cur: m[2], extra: true });
    bySym.set(api, o);
    const ex = K.store.get('extraSyms', []) || [];
    if (!ex.some((x) => x[0] === api)) { ex.push([api, price || 1]); K.store.set('extraSyms', ex); }
    return o;
  };
  (K.store.get('extraSyms', []) || []).forEach((x) => { if (Array.isArray(x)) K.ensureCoin(x[0], x[1]); });
  K.sourceLabel = function (sym) {
    if (sym.src === 'mcap') return K.t('Hesaplanan: CoinGecko + Binance (yaklaşık)');
    if (sym.src === 'derived') return K.t('Hesaplanan: ') + sym.legs.join(sym.op === 'div' ? ' ÷ ' : ' × ');
    if (sym.src === 'binance') return sym.m === 'fut' ? (sym.perp ? K.t('Binance TradFi vadeli (perp)') : K.t('Binance vadeli (perp)')) : 'Binance spot';
    return K.t('Simülasyon');
  };

  // ---------- Binance REST ----------
  const MK = {
    spot: { hosts: ['https://api.binance.com', 'https://data-api.binance.vision'], k: '/api/v3/klines', t: '/api/v3/ticker/24hr', ping: '/api/v3/ping' },
    fut: { hosts: ['https://fapi.binance.com'], k: '/fapi/v1/klines', t: '/fapi/v1/ticker/24hr', ping: '/fapi/v1/ping' },
  };
  const Binance = {
    idx: { spot: 0, fut: 0 },
    async get(m, path, timeout = 8000) {
      const hosts = MK[m].hosts;
      let err;
      for (let k = 0; k < hosts.length; k++) {
        const i = (this.idx[m] + k) % hosts.length;
        const ctl = new AbortController();
        const to = setTimeout(() => ctl.abort(), timeout);
        try {
          const r = await fetch(hosts[i] + path, { signal: ctl.signal });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const j = await r.json();
          this.idx[m] = i;
          return j;
        } catch (e) { err = e; } finally { clearTimeout(to); }
      }
      throw err;
    },
    async klines(m, s, tf, endTime, count) {
      let out = [], end = endTime;
      while (out.length < count) {
        const lim = Math.min(1000, count - out.length);
        const q = `${MK[m].k}?symbol=${s}&interval=${tf}&limit=${lim}` + (end != null ? `&endTime=${end}` : '');
        const arr = await this.get(m, q);
        if (!arr.length) break;
        const bars = arr.map((k) => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
        out = bars.concat(out);
        if (arr.length < lim) break;
        end = bars[0].t - 1;
      }
      return out;
    },
    async ticker24(m, list) {
      if (m === 'spot') return this.get('spot', MK.spot.t + '?symbols=' + encodeURIComponent(JSON.stringify(list)));
      const now = Date.now();
      if (!this._fut || now - this._futT > 4000) { this._fut = this.get('fut', MK.fut.t); this._futT = now; }
      const all = await this._fut;
      const want = new Set(list);
      return all.filter((t) => want.has(t.symbol));
    },
  };

  // ---------- Binance WebSocket ----------
  class BinanceWS {
    constructor(urls, onStatus) {
      this.handlers = new Map();
      this.urls = urls;
      this.ui = 0; this.retry = 0; this.ws = null; this.connected = false; this.id = 1; this.onStatus = onStatus;
    }
    sub(stream, fn) {
      let set = this.handlers.get(stream);
      if (!set) { set = new Set(); this.handlers.set(stream, set); this.send('SUBSCRIBE', [stream]); }
      set.add(fn);
      if (!this.ws) this.connect();
      return () => {
        set.delete(fn);
        if (!set.size && this.handlers.get(stream) === set) { this.handlers.delete(stream); this.send('UNSUBSCRIBE', [stream]); }
      };
    }
    send(method, params) {
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ method, params, id: this.id++ }));
    }
    connect() {
      const streams = [...this.handlers.keys()];
      if (!streams.length || this.ws) return;
      const url = this.urls[this.ui % this.urls.length] + '?streams=' + streams.join('/');
      let ws;
      try { ws = new WebSocket(url); } catch (e) { this.scheduleRetry(); return; }
      this.ws = ws;
      ws.onopen = () => {
        this.retry = 0; this.connected = true; this.onStatus();
        const extra = [...this.handlers.keys()].filter((s) => !streams.includes(s));
        for (let i = 0; i < extra.length; i += 100) this.send('SUBSCRIBE', extra.slice(i, i + 100));
      };
      ws.onmessage = (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (!m || !m.stream) return;
        const set = this.handlers.get(m.stream);
        if (set) set.forEach((fn) => { try { fn(m.data); } catch (e) { console.error(e); } });
      };
      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null; this.connected = false; this.onStatus();
        this.scheduleRetry();
      };
      ws.onerror = () => { try { ws.close(); } catch (e) { /* yok */ } };
    }
    scheduleRetry() {
      if (!this.handlers.size) return;
      this.retry++;
      if (this.retry % 2 === 0) this.ui++;
      setTimeout(() => this.connect(), Math.min(15000, 1000 * this.retry));
    }
  }

  // ---------- Simülasyon piyasası ----------
  class SimMarket {
    constructor() {
      this.st = {};
      this.subs = new Set();
      setInterval(() => this.tick(), 700);
    }
    state(sym) {
      let s = this.st[sym.s];
      if (!s) {
        const r = K.rng(K.hash(sym.s + ':init'));
        const price = sym.base * Math.exp(K.gauss(r) * sym.dv * 0.3);
        const open24 = price / Math.exp(K.gauss(r) * sym.dv);
        s = this.st[sym.s] = {
          price, open24,
          high24: Math.max(price, open24) * (1 + Math.abs(K.gauss(r)) * sym.dv * 0.35),
          low24: Math.min(price, open24) * (1 - Math.abs(K.gauss(r)) * sym.dv * 0.35),
          vol24: sym.bv * (0.7 + r() * 0.6),
          r: K.rng(K.hash(sym.s + ':live:' + Date.now())),
          cur: {}, drift: 0,
        };
      }
      return s;
    }
    history(sym, tf, endTime, count, anchor) {
      const s = this.state(sym);
      const ms = K.TF[tf].ms;
      let t = K.barStart(endTime == null ? Date.now() : endTime, tf);
      let c = endTime == null ? s.price : (anchor || s.price);
      const r = K.rng(K.hash(sym.s + tf + ':' + t));
      const sig = sym.dv * Math.sqrt(ms / K.DAY);
      const volPerBar = sym.bv * (ms / K.DAY);
      const bars = new Array(count);
      let vs = 1, drift = 0;
      for (let i = count - 1; i >= 0; i--) {
        if (r() < 0.03) drift = K.gauss(r) * sig * 0.18;
        vs = K.clamp(vs * Math.exp(K.gauss(r) * 0.09) + (1 - vs) * 0.04, 0.45, 2.6);
        const ret = drift + K.gauss(r) * sig * vs;
        const o = c / Math.exp(ret);
        const h = Math.max(o, c) * (1 + Math.abs(K.gauss(r)) * sig * vs * 0.45);
        const l = Math.min(o, c) * (1 - Math.abs(K.gauss(r)) * sig * vs * 0.45);
        const v = volPerBar * Math.exp(K.gauss(r) * 0.4) * (0.6 + (Math.abs(ret) / sig) * 0.5);
        bars[i] = { t, o, h, l, c, v };
        c = o;
        t = K.barPrev(t, tf);
      }
      if (endTime == null) s.cur[tf] = Object.assign({}, bars[count - 1]);
      return bars;
    }
    ticker(sym) {
      const s = this.state(sym);
      return { price: s.price, open: s.open24, chg: s.price - s.open24, chgPct: ((s.price - s.open24) / s.open24) * 100, high: s.high24, low: s.low24, vol: s.vol24 };
    }
    subBars(sym, tf, cb) {
      const sub = { sym, tf, cb };
      this.subs.add(sub); this.state(sym);
      return () => this.subs.delete(sub);
    }
    subTicker(sym, cb) {
      const sub = { sym, cb, ticker: true };
      this.subs.add(sub);
      setTimeout(() => this.subs.has(sub) && cb(this.ticker(sym)), 0);
      return () => this.subs.delete(sub);
    }
    tick() {
      const now = Date.now();
      const syms = new Map();
      for (const sub of this.subs) syms.set(sub.sym.s, sub.sym);
      for (const sym of syms.values()) {
        const s = this.state(sym);
        if (s.r() < 0.004) s.drift = K.gauss(s.r) * 0.00004;
        const sig = (sym.dv / Math.sqrt(86400)) * 3.2;
        const prev = s.price;
        s.price = prev * Math.exp(s.drift + K.gauss(s.r) * sig);
        s.high24 = Math.max(s.high24, s.price); s.low24 = Math.min(s.low24, s.price);
        const dv = (sym.bv / 86400) * 0.7 * Math.exp(K.gauss(s.r) * 0.5);
        s.vol24 += dv;
        for (const tf in s.cur) {
          let b = s.cur[tf];
          if (now >= K.barNext(b.t, tf)) {
            b = s.cur[tf] = { t: K.barStart(now, tf), o: prev, h: Math.max(prev, s.price), l: Math.min(prev, s.price), c: s.price, v: dv };
          } else {
            b.h = Math.max(b.h, s.price); b.l = Math.min(b.l, s.price); b.c = s.price; b.v += dv;
          }
        }
      }
      for (const sub of this.subs) {
        try {
          if (sub.ticker) sub.cb(this.ticker(sub.sym));
          else { const b = this.st[sub.sym.s].cur[sub.tf]; if (b) sub.cb(Object.assign({}, b)); }
        } catch (e) { console.error(e); }
      }
    }
  }

  // ---------- Birleşik besleme ----------
  const feed = new K.Emitter();
  const simm = new SimMarket();
  const status = () => feed.emit('status');
  const ws = {
    spot: new BinanceWS(['wss://stream.binance.com:9443/stream', 'wss://data-stream.binance.vision/stream'], status),
    fut: new BinanceWS(['wss://fstream.binance.com/stream', 'wss://fstream.binance.com/market/stream'], status),
  };
  const down = { spot: false, fut: false };
  const apiOf = (sym) => sym.api || sym.s;
  const mOf = (sym) => sym.m || 'spot';
  feed.down = down;
  feed.binanceDown = false;
  feed.wsConnected = (m) => ws[m || 'spot'].connected;
  feed.isLive = function (sym) {
    if (!sym) return false;
    if (sym.src === 'binance') return !down[mOf(sym)];
    if (sym.src === 'derived') return sym.legs.every((l) => feed.isLive(K.findSymbol(l)));
    if (sym.src === 'mcap') return !down.spot && !mcFailed;
    return false;
  };
  function setDown(m, v) { down[m] = v; feed.binanceDown = down.spot; status(); }

  feed.probe = async function () {
    await Promise.all(['spot', 'fut'].map(async (m) => {
      try { await Binance.get(m, MK[m].ping, 5000); setDown(m, false); }
      catch (e) { console.warn(`Binance ${m} erişilemedi — bu kaynaktaki semboller simülasyonla çalışacak.`, e); setDown(m, true); }
    }));
    return !down.spot;
  };

  // türetilmiş semboller
  const OPS = { mul: (a, b) => a * b, div: (a, b) => a / b };
  const legsOf = (sym) => sym.legs.map(K.findSymbol);
  const fx = (sym, a, b) => OPS[sym.op](a, b) * (sym.k || 1);
  function combineBar(sym, a, b, sameBar) {
    const o = fx(sym, a.o, sameBar ? b.o : b.c), c = fx(sym, a.c, b.c);
    return { t: a.t, o, h: Math.max(o, c, fx(sym, a.h, b.c)), l: Math.min(o, c, fx(sym, a.l, b.c)), c, v: a.v };
  }
  async function derivedHistory(sym, tf, opt) {
    const [A, B] = legsOf(sym);
    const [ra, rb] = await Promise.all([feed.history(A, tf, opt), feed.history(B, tf, opt)]);
    if (!ra.live || !rb.live || !ra.bars.length || !rb.bars.length) return null;
    const mb = new Map(rb.bars.map((b) => [b.t, b]));
    let lastB = rb.bars[0].t <= ra.bars[0].t ? rb.bars[0] : null;
    const bars = [];
    for (const a of ra.bars) {
      const b = mb.get(a.t);
      if (b) lastB = b;
      if (lastB) bars.push(combineBar(sym, a, lastB, !!b));
    }
    return { bars, live: true };
  }


  // ---------- Kripto piyasa değeri endeksleri: TOTAL, TOTAL2, TOTAL3, BTC.D, ETH.D, USDT.D ----------
  // Yöntem (yaklaşık): CoinGecko'dan toplam piyasa değeri ve en büyük coinlerin dolaşımdaki arzı alınır.
  // Binance'te işlem gören en büyük ~25 coinin fiyat geçmişi × arz = sepet. Sepet dışındaki coinlerin
  // değeri altcoin sepetiyle orantılı hareket eder, stablecoin değeri sabit kabul edilir.
  const CG = 'https://api.coingecko.com/api/v3/';
  const STABLE = new Set(['usdt', 'usdc', 'usds', 'usde', 'dai', 'fdusd', 'pyusd', 'rlusd', 'usdg', 'usd1', 'usdy', 'usyc', 'tusd',
    'usdd', 'usdtb', 'buidl', 'usd0', 'gusd', 'usdp', 'frax', 'susds', 'susde', 'bfusd', 'usdf', 'lusd', 'eurc', 'crvusd', 'gho', 'usdx', 'syrupusdc', 'ousg']);
  const WRAPPED = new Set(['wbtc', 'weth', 'steth', 'wsteth', 'weeth', 'cbbtc', 'wbeth', 'reth', 'meth', 'lbtc', 'solvbtc', 'jitosol',
    'bnsol', 'msol', 'ezeth', 'rseth', 'tbtc', 'figr_heloc', 'wbt', 'leo', 'bgb', 'okb', 'gt', 'cro', 'kcs', 'ht']);
  let mcSnap = null, mcT = 0, mcPending = null, mcFailed = false;
  async function getJSON(url, timeout) {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), timeout || 12000);
    try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(tm); }
  }
  function mcapBase() {
    if (mcSnap && Date.now() - mcT < 15 * 60e3) return Promise.resolve(mcSnap);
    if (mcPending) return mcPending;
    mcPending = (async () => {
      try {
        const [g, mk] = await Promise.all([getJSON(CG + 'global'), getJSON(CG + 'coins/markets?vs_currency=usd&order=market_cap_desc&per_page=120&page=1')]);
        const total = g && g.data && g.data.total_market_cap && +g.data.total_market_cap.usd;
        if (!total || !Array.isArray(mk) || !mk.length) throw new Error('CoinGecko: unexpected data');
        let uni = null;
        try { uni = new Map((await feed.universe()).map((u) => [u.s, u.price])); } catch (e) { /* katalog */ }
        let stable = 0, usdt = 0;
        const comps = [];
        for (const c of mk) {
          const id = String(c.symbol || '').toLowerCase(), cap = +c.market_cap || 0, price = +c.current_price || 0;
          if (STABLE.has(id)) { stable += cap; if (id === 'usdt') usdt = cap; continue; }
          if (WRAPPED.has(id) || WRAPPED.has(c.id) || !(c.circulating_supply > 0) || !(price > 0) || comps.length >= 25) continue;
          const api = id.toUpperCase() + 'USDT';
          const bp = uni ? uni.get(api) : (K.findSymbol(api) ? price : null);
          if (!bp || Math.abs(bp / price - 1) > 0.1) continue; // farklı coin / eşleşmeyen sembol
          comps.push({ api, id, supply: +c.circulating_supply, cap, price });
        }
        const bi = comps.findIndex((c) => c.id === 'btc'), ei = comps.findIndex((c) => c.id === 'eth');
        if (bi !== 0 || ei < 0) throw new Error('BTC/ETH missing');
        const basket = comps.reduce((a, c) => a + c.cap, 0);
        const r = Math.max(0, (total - stable - basket) / (basket - comps[0].cap));
        mcSnap = { t: Date.now(), total, stable, usdt, r, ei, comps };
        mcT = Date.now(); mcFailed = false;
        K.store.set('mcapSnap', mcSnap);
        return mcSnap;
      } catch (e) {
        console.warn('Market cap data unavailable (CoinGecko)', e);
        const cached = K.store.get('mcapSnap', null);
        if (cached && cached.comps && cached.comps.length) { mcSnap = cached; mcT = Date.now() - 10 * 60e3; return mcSnap; }
        mcFailed = true;
        throw e;
      } finally { mcPending = null; }
    })();
    return mcPending;
  }
  const compSym = (c) => ({ s: c.api, api: c.api, m: 'spot', src: 'binance', type: 'kripto', cur: 'USDT', base: c.price, dv: 0.04, bv: 1e8 });
  const flat = (p) => ({ o: p, h: p, l: p, c: p, v: 0 });
  // row[i] = i. coinun barı; tüm endeks değerlerini hesaplar
  function mcBar(snap, kind, t, row) {
    const k1 = 1 + snap.r, S = snap.stable, U = snap.usdt, comps = snap.comps;
    const F = {};
    let vol = 0;
    for (const f of ['o', 'h', 'l', 'c']) {
      let A = 0;
      for (let i = 1; i < comps.length; i++) A += comps[i].supply * row[i][f];
      const B = comps[0].supply * row[0][f], E = comps[snap.ei].supply * row[snap.ei][f];
      F[f] = { B, E, T: B + A * k1 + S, T2: A * k1 + S, T3: A * k1 + S - E };
    }
    for (let i = 0; i < comps.length; i++) vol += row[i].q != null ? row[i].q : (row[i].v || 0) * row[i].c;
    const box = (o, c, h, l) => ({ t, o, h: Math.max(o, c, h), l: Math.min(o, c, l), c, v: vol });
    if (kind === 'total' || kind === 'total2' || kind === 'total3') {
      const key = kind === 'total' ? 'T' : kind === 'total2' ? 'T2' : 'T3';
      return box(F.o[key], F.c[key], F.h[key], F.l[key]);
    }
    if (kind === 'usdtd') return box(100 * U / F.o.T, 100 * U / F.c.T, 100 * U / F.l.T, 100 * U / F.h.T);
    const X = kind === 'btcd' ? 'B' : 'E';
    const d = (x, rest) => 100 * x / (x + rest);
    const rest = (f) => F[f].T - F[f][X];
    const cand = [d(F.h[X], rest('c')), d(F.l[X], rest('c')), d(F.c[X], rest('h')), d(F.c[X], rest('l'))];
    return box(d(F.o[X], rest('o')), d(F.c[X], rest('c')), Math.max(...cand), Math.min(...cand));
  }
  const mcHist = new Map();
  function compHistory(c, tf, opt) {
    const key = c.api + '|' + tf + '|' + (opt.endTime || '') + '|' + (opt.count || 1000);
    const hit = mcHist.get(key);
    if (hit && Date.now() - hit.t < 30e3) return hit.p;
    const p = feed.history(compSym(c), tf, opt).then((r) => (r.live ? r.bars : []), () => []);
    mcHist.set(key, { t: Date.now(), p });
    if (mcHist.size > 300) mcHist.delete(mcHist.keys().next().value);
    return p;
  }
  async function mcapHistory(sym, tf, opt) {
    const snap = await mcapBase();
    const lists = await Promise.all(snap.comps.map((c) => compHistory(c, tf, opt)));
    const base = lists[0];
    if (!base.length) return null;
    const maps = lists.map((arr) => new Map(arr.map((b) => [b.t, b])));
    const last = lists.map((arr, i) => (arr.length ? flat(arr[0].o) : flat(snap.comps[i].price)));
    const bars = [];
    for (const b0 of base) {
      const row = lists.map((_, i) => {
        const b = maps[i].get(b0.t);
        if (b) { last[i] = flat(b.c); return b; }
        return last[i];
      });
      bars.push(mcBar(snap, sym.kind, b0.t, row));
    }
    return { bars, live: true };
  }
  function mcapBars(sym, tf, cb) {
    let alive = true, timer = null, cur = null;
    const uns = [], lastB = [];
    mcapBase().then((snap) => {
      if (!alive) return;
      const emit = () => {
        timer = null;
        const b0 = lastB[0];
        if (!b0 || !alive) return;
        const row = snap.comps.map((c, i) => { const b = lastB[i]; return !b ? flat(c.price) : b.t === b0.t ? b : flat(b.c); });
        const x = mcBar(snap, sym.kind, b0.t, row);
        if (!cur || cur.t !== x.t) cur = x;
        else cur = { t: x.t, o: cur.o, h: Math.max(cur.h, x.h), l: Math.min(cur.l, x.l), c: x.c, v: x.v };
        cb(Object.assign({}, cur));
      };
      snap.comps.forEach((c, i) => uns.push(feed.subscribeBars(compSym(c), tf, (b) => { lastB[i] = b; if (!timer) timer = setTimeout(emit, 400); })));
    }).catch(() => {});
    return () => { alive = false; clearTimeout(timer); uns.forEach((u) => u()); };
  }
  // Ticker: tüm endeksler tek bir abonelik grubunu paylaşır
  const mcTick = { subs: new Set(), uns: null, last: [], timer: null, out: null, gen: 0 };
  function mcapTicker(sym, cb) {
    const sub = { kind: sym.kind, cb };
    mcTick.subs.add(sub);
    if (!mcTick.uns) {
      mcTick.uns = [];
      const gen = ++mcTick.gen;
      mcapBase().then((snap) => {
        if (gen !== mcTick.gen) return;
        const emit = () => {
          mcTick.timer = null;
          const row = snap.comps.map((c, i) => {
            const d = mcTick.last[i];
            return d ? { o: d.open, h: d.high, l: d.low, c: d.price, q: d.vol } : Object.assign(flat(c.price), { q: 0 });
          });
          const out = {};
          ['total', 'total2', 'total3', 'btcd', 'ethd', 'usdtd'].forEach((k) => {
            const b = mcBar(snap, k, 0, row);
            out[k] = { price: b.c, open: b.o, chg: b.c - b.o, chgPct: b.o ? ((b.c - b.o) / b.o) * 100 : 0, high: b.h, low: b.l, vol: b.v };
          });
          mcTick.out = out;
          mcTick.subs.forEach((s) => s.cb(out[s.kind]));
        };
        snap.comps.forEach((c, i) => mcTick.uns.push(feed.subscribeTicker(compSym(c), (d) => {
          mcTick.last[i] = d;
          if (!mcTick.timer) mcTick.timer = setTimeout(emit, 600);
        })));
      }).catch(() => {});
    } else if (mcTick.out) setTimeout(() => { if (mcTick.subs.has(sub)) cb(mcTick.out[sub.kind]); }, 0);
    return () => {
      mcTick.subs.delete(sub);
      if (!mcTick.subs.size && mcTick.uns) {
        mcTick.uns.forEach((u) => u()); clearTimeout(mcTick.timer);
        Object.assign(mcTick, { uns: null, last: [], timer: null, out: null, gen: mcTick.gen + 1 });
      }
    };
  }
  feed.mcapInfo = () => mcSnap;

  feed.history = async function (sym, tf, opt) {
    opt = opt || {};
    const count = opt.count || 1000;
    if (sym.src === 'mcap' && feed.isLive(sym)) {
      try { const r = await mcapHistory(sym, tf, opt); if (r) return r; } catch (e) { console.warn(e); }
      if (opt.endTime != null) return { bars: [], live: true };
    } else if (sym.src === 'derived' && feed.isLive(sym)) {
      try { const r = await derivedHistory(sym, tf, opt); if (r) return r; } catch (e) { console.warn(e); }
      if (opt.endTime != null) return { bars: [], live: true };
    } else if (sym.src === 'binance' && feed.isLive(sym)) {
      const m = mOf(sym);
      try { return { bars: await Binance.klines(m, apiOf(sym), tf, opt.endTime, count), live: true }; }
      catch (e) {
        console.warn('Binance geçmiş verisi alınamadı, simülasyona geçiliyor.', e);
        if (opt.endTime != null) return { bars: [], live: true };
        setDown(m, true);
      }
    }
    const lim = tf === '1M' ? 240 : tf === '1w' ? 1040 : 1500;
    return { bars: simm.history(sym, tf, opt.endTime, Math.min(count, lim), opt.anchor), live: false };
  };

  // REST yoklama (WebSocket kapalıyken)
  const liveBarSubs = new Set(), liveTickSubs = new Set();
  setInterval(async () => {
    for (const sub of liveBarSubs) {
      if (down[sub.m] || ws[sub.m].connected) continue;
      try {
        const arr = await Binance.get(sub.m, `${MK[sub.m].k}?symbol=${apiOf(sub.sym)}&interval=${sub.tf}&limit=1`, 4000);
        const k = arr[0];
        if (k && liveBarSubs.has(sub)) sub.cb({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] });
      } catch (e) { /* sonraki tur */ }
    }
  }, 3000);
  setInterval(() => {
    for (const m of ['spot', 'fut']) {
      if (down[m] || ws[m].connected) continue;
      const map = new Map();
      liveTickSubs.forEach((sub) => { if (sub.m !== m) return; const a = apiOf(sub.sym); if (!map.has(a)) map.set(a, []); map.get(a).push(sub.cb); });
      if (map.size) fetchTickers(m, map);
    }
  }, 10000);

  feed.subscribeBars = function (sym, tf, cb) {
    if (!feed.isLive(sym)) return simm.subBars(sym, tf, cb);
    if (sym.src === 'mcap') return mcapBars(sym, tf, cb);
    if (sym.src === 'derived') {
      const [A, B] = legsOf(sym);
      let la = null, lb = null, cur = null;
      const emit = () => {
        if (!la || !lb) return;
        const x = combineBar(sym, la, lb, la.t === lb.t);
        if (!cur || cur.t !== x.t) cur = x;
        else cur = { t: x.t, o: cur.o, h: Math.max(cur.h, x.h), l: Math.min(cur.l, x.l), c: x.c, v: x.v };
        cb(Object.assign({}, cur));
      };
      const u1 = feed.subscribeBars(A, tf, (b) => { la = b; emit(); });
      const u2 = feed.subscribeBars(B, tf, (b) => { lb = b; emit(); });
      return () => { u1(); u2(); };
    }
    const m = mOf(sym);
    const sub = { sym, tf, cb, m };
    liveBarSubs.add(sub);
    const un = ws[m].sub(apiOf(sym).toLowerCase() + '@kline_' + tf, (d) => {
      const k = d.k;
      cb({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v });
    });
    return () => { liveBarSubs.delete(sub); un(); };
  };

  const tq = { spot: new Map(), fut: new Map() }, tqTimer = { spot: null, fut: null };
  function parseTicker(t) {
    return { price: +t.lastPrice, open: +t.openPrice, chg: +t.priceChange, chgPct: +t.priceChangePercent, high: +t.highPrice, low: +t.lowPrice, vol: +t.quoteVolume };
  }
  async function fetchTickers(m, map) {
    const keys = [...map.keys()];
    for (let i = 0; i < keys.length; i += 150) {
      try {
        const arr = await Binance.ticker24(m, keys.slice(i, i + 150));
        for (const t of arr) { const cbs = map.get(t.symbol); if (cbs) { const d = parseTicker(t); cbs.forEach((cb) => cb(d)); } }
      } catch (e) { console.warn('Ticker alınamadı', e); }
    }
  }

  feed.subscribeTicker = function (sym, cb) {
    if (!feed.isLive(sym)) return simm.subTicker(sym, cb);
    if (sym.src === 'mcap') return mcapTicker(sym, cb);
    if (sym.src === 'derived') {
      const [A, B] = legsOf(sym);
      let ta = null, tb = null;
      const emit = () => {
        if (!ta || !tb) return;
        const price = fx(sym, ta.price, tb.price), open = fx(sym, ta.open, tb.open);
        cb({ price, open, chg: price - open, chgPct: open ? ((price - open) / open) * 100 : 0,
          high: Math.max(price, fx(sym, ta.high, tb.price)), low: Math.min(price, fx(sym, ta.low, tb.price)), vol: ta.vol });
      };
      const u1 = feed.subscribeTicker(A, (d) => { ta = d; emit(); });
      const u2 = feed.subscribeTicker(B, (d) => { tb = d; emit(); });
      return () => { u1(); u2(); };
    }
    const m = mOf(sym), api = apiOf(sym);
    let alive = true;
    const guarded = (d) => { if (alive) cb(d); };
    if (!tq[m].has(api)) tq[m].set(api, []);
    tq[m].get(api).push(guarded);
    if (!tqTimer[m]) tqTimer[m] = setTimeout(() => { const map = tq[m]; tq[m] = new Map(); tqTimer[m] = null; fetchTickers(m, map); }, 40);
    const sub = { sym, cb: guarded, m };
    liveTickSubs.add(sub);
    const un = ws[m].sub(api.toLowerCase() + '@miniTicker', (d) => {
      const c = +d.c, o = +d.o;
      guarded({ price: c, open: o, chg: c - o, chgPct: o ? ((c - o) / o) * 100 : 0, high: +d.h, low: +d.l, vol: +d.q });
    });
    return () => { alive = false; liveTickSubs.delete(sub); un(); };
  };

  // Tüm Binance spot piyasası (tarayıcı ve arama için)
  let universe = null, universeT = 0;
  feed.universe = async function (force) {
    if (universe && !force && Date.now() - universeT < 60000) return universe;
    const arr = await Binance.get('spot', MK.spot.t, 15000);
    universe = arr.filter((t) => /(USDT|TRY)$/.test(t.symbol) && +t.lastPrice > 0 && +t.quoteVolume > 0 && !/(UP|DOWN|BULL|BEAR)(USDT|TRY)$/.test(t.symbol))
      .map((t) => ({ s: t.symbol, price: +t.lastPrice, open: +t.openPrice, chgPct: +t.priceChangePercent, high: +t.highPrice, low: +t.lowPrice, vol: +t.quoteVolume }));
    universeT = Date.now();
    return universe;
  };
  feed.cachedUniverse = () => universe;
  feed.subscribeAllMini = (cb) => (down.spot ? () => {} : ws.spot.sub('!miniTicker@arr', cb));

  // Varsayılan izleme listeleri (popüler semboller; kullanıcı kendi listelerini oluşturur / içe aktarır)
  K.DEFAULT_LISTS = [
    { id: 'kripto', name: K.t('Kripto'), symbols: [
      'BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA', 'TRX', 'AVAX', 'LINK', 'TON', 'DOT', 'SUI', 'LTC', 'BCH', 'NEAR', 'UNI',
      'AAVE', 'XLM', 'HBAR', 'ICP', 'ETC', 'APT', 'FIL', 'ATOM', 'ARB', 'OP', 'INJ', 'RENDER', 'FET', 'TAO', 'HYPE', 'ENA', 'ONDO',
      'TIA', 'SEI', 'POL', 'PEPE', 'SHIB', 'BONK', 'WIF',
    ].map((b) => b + 'USDT') },
    { id: 'piyasa', name: K.t('Kripto Piyasa'), symbols: ['TOTAL', 'TOTAL2', 'TOTAL3', 'BTC.D', 'ETH.D', 'USDT.D', 'BTCUSDT', 'ETHUSDT'] },
    { id: 'tr', name: K.t('Borsa TR'), symbols: ['XU100', 'XU100USD', 'XU030D1', 'THYAO', 'ASELS', 'GARAN', 'AKBNK', 'BIMAS', 'KCHOL', 'SISE', 'EREGL', 'TUPRS', 'PGSUS', 'TTKOM', 'TAVHL'] },
    { id: 'global', name: K.t('Borsa Global'), symbols: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AMD', 'NFLX', 'PLTR', 'COIN', 'SPY', 'QQQ', 'SPX', 'NDX', 'DJI', 'NIKKEI', 'VIX', 'DXY', 'US10'] },
    { id: 'altin', name: K.t('Altın'), symbols: ['XAUUSD', 'GRAMALTIN', 'PAXGUSDT', 'XAUTUSDT', 'GOLDSILVER'] },
    { id: 'gumus', name: K.t('Gümüş'), symbols: ['XAGUSD', 'GRAMGUMUS', 'GOLDSILVER'] },
    { id: 'doviz', name: K.t('Döviz & Emtia'), symbols: ['USDTTRY', 'EURTRY', 'EURUSD', 'GBPUSD', 'USDJPY', 'USOIL', 'BRENT', 'XPTUSD', 'COPPER'] },
  ];


  K.feed = feed;
})(window.K);
