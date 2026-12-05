/* Kandil — kullanıcı betikleri (kendi göstergen / stratejin) ve geriye dönük test */
(function (K) {
  'use strict';

  // ---------- Betik çalışma ortamı: ayrı bir Web Worker ----------
  // Betik sayfaya, depolamaya ve ağa erişemez; yalnızca bar dizilerini alır, çizim ve sinyal döndürür.
  const RUNTIME = String.raw`
'use strict';
(function lock() {
  const kill = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'WebTransport'];
  const protos = [self];
  let p = Object.getPrototypeOf(self);
  while (p && p !== Object.prototype) { protos.push(p); p = Object.getPrototypeOf(p); }
  for (const o of protos) for (const k of kill) { try { Object.defineProperty(o, k, { value: undefined, writable: false, configurable: false }); } catch (e) { /* yok */ } }
})();
const NaNs = (n) => new Array(n).fill(NaN);
const ok = (v) => v === v && v != null && isFinite(v);
let N = 0;
const arr = (a) => (typeof a === 'number' ? new Array(N).fill(a) : a);
function sma(a, n) { a = arr(a); const o = NaNs(a.length); let s = 0, c = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (ok(v)) { s += v; c++; } if (i >= n) { const q = a[i - n]; if (ok(q)) { s -= q; c--; } } if (i >= n - 1 && c === n) o[i] = s / n; } return o; }
function ema(a, n) { a = arr(a); const o = NaNs(a.length), k = 2 / (n + 1); let p = NaN, s = 0, c = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (!ok(v)) continue; if (!ok(p)) { s += v; c++; if (c === n) { p = s / n; o[i] = p; } } else { p = v * k + p * (1 - k); o[i] = p; } } return o; }
function rma(a, n) { a = arr(a); const o = NaNs(a.length); let p = NaN, s = 0, c = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (!ok(v)) continue; if (!ok(p)) { s += v; c++; if (c === n) { p = s / n; o[i] = p; } } else { p = (p * (n - 1) + v) / n; o[i] = p; } } return o; }
function wma(a, n) { a = arr(a); const o = NaNs(a.length), d = (n * (n + 1)) / 2; for (let i = n - 1; i < a.length; i++) { let s = 0; for (let j = 0; j < n; j++) s += a[i - j] * (n - j); o[i] = s / d; } return o; }
function sum(a, n) { a = arr(a); const o = NaNs(a.length); let s = 0; for (let i = 0; i < a.length; i++) { s += ok(a[i]) ? a[i] : 0; if (i >= n) s -= ok(a[i - n]) ? a[i - n] : 0; if (i >= n - 1) o[i] = s; } return o; }
function stdev(a, n) { a = arr(a); const m = sma(a, n), o = NaNs(a.length); for (let i = n - 1; i < a.length; i++) { if (!ok(m[i])) continue; let s = 0; for (let j = i - n + 1; j <= i; j++) s += (a[j] - m[i]) ** 2; o[i] = Math.sqrt(s / n); } return o; }
function highest(a, n) { a = arr(a); const o = NaNs(a.length); for (let i = n - 1; i < a.length; i++) { let m = -Infinity; for (let j = i - n + 1; j <= i; j++) if (a[j] > m) m = a[j]; o[i] = m; } return o; }
function lowest(a, n) { a = arr(a); const o = NaNs(a.length); for (let i = n - 1; i < a.length; i++) { let m = Infinity; for (let j = i - n + 1; j <= i; j++) if (a[j] < m) m = a[j]; o[i] = m; } return o; }
function change(a, n) { a = arr(a); n = n || 1; return a.map((v, i) => (i >= n ? v - a[i - n] : NaN)); }
function roc(a, n) { a = arr(a); return a.map((v, i) => (i >= n && a[i - n] ? ((v - a[i - n]) / a[i - n]) * 100 : NaN)); }
function rsi(a, n) { a = arr(a); const o = NaNs(a.length); let g = 0, l = 0; for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0; if (i <= n) { g += u; l += w; if (i === n) { g /= n; l /= n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } return o; }
function tr() { return close.map((c, i) => (i ? Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1])) : high[i] - low[i])); }
function atr(n) { return rma(tr(), n); }
function macd(a, f, s, g) { const fe = ema(a, f || 12), se = ema(a, s || 26), mm = fe.map((v, i) => v - se[i]), sg = ema(mm, g || 9); return { macd: mm, signal: sg, hist: mm.map((v, i) => v - sg[i]) }; }
function bb(a, n, k) { const m = sma(a, n), sd = stdev(a, n); k = k == null ? 2 : k; return { upper: m.map((v, i) => v + k * sd[i]), middle: m, lower: m.map((v, i) => v - k * sd[i]) }; }
function stoch(n, sm, d) { const hh = highest(high, n), ll = lowest(low, n), raw = close.map((c, i) => (hh[i] - ll[i] ? (100 * (c - ll[i])) / (hh[i] - ll[i]) : 50)), k = sma(raw, sm || 3); return { k, d: sma(k, d || 3) }; }
function supertrend(factor, n) {
  const a = atr(n), line = NaNs(N), dir = NaNs(N); let up = NaN, dn = NaN, d = 1;
  for (let i = 0; i < N; i++) {
    if (!ok(a[i])) continue;
    const m = (high[i] + low[i]) / 2, u = m - factor * a[i], w = m + factor * a[i];
    up = ok(up) && close[i - 1] > up ? Math.max(u, up) : u; dn = ok(dn) && close[i - 1] < dn ? Math.min(w, dn) : w;
    if (d === 1 && close[i] < up) d = -1; else if (d === -1 && close[i] > dn) d = 1;
    dir[i] = d; line[i] = d === 1 ? up : dn;
  }
  return { line, dir };
}
function series(fn) { const o = new Array(N); for (let i = 0; i < N; i++) { const v = fn(i); o[i] = v === true ? 1 : v === false ? 0 : v; } return o; }
const map = series;
function crossover(a, b) { a = arr(a); b = arr(b); return series((i) => i > 0 && a[i - 1] <= b[i - 1] && a[i] > b[i]); }
function crossunder(a, b) { a = arr(a); b = arr(b); return series((i) => i > 0 && a[i - 1] >= b[i - 1] && a[i] < b[i]); }
function nz(v, d) { return ok(v) ? v : d == null ? 0 : d; }
const OUT = { plots: [], hlines: [], buy: null, sell: null, meta: {}, inputs: [] };
let PARAMS = {};
function indicator(name, opts) { OUT.meta = Object.assign({ name }, opts || {}); }
function input(name, def) { OUT.inputs.push({ name, def }); const v = PARAMS[name]; return v == null || v === '' ? def : +v; }
function plot(values, name, color, opts) { OUT.plots.push(Object.assign({ values: Array.from(arr(values), (v) => (ok(v) ? +v : NaN)), name: name == null ? '' : String(name), color: color || '#4f8cff' }, opts || {})); }
function hline(value, name, color) { OUT.hlines.push({ value: +value, name: name || '', color: color || '' }); }
const toB = (c) => Array.from(arr(c), (v) => !!v && v === v);
function buy(cond) { OUT.buy = toB(cond); }
function sell(cond) { OUT.sell = toB(cond); }
let time, open, high, low, close, volume, hl2, hlc3, ohlc4;
self.onmessage = (ev) => {
  const m = ev.data;
  try {
    N = m.c.length; time = m.t; open = m.o; high = m.h; low = m.l; close = m.c; volume = m.v;
    hl2 = close.map((_, i) => (high[i] + low[i]) / 2); hlc3 = close.map((c, i) => (high[i] + low[i] + c) / 3); ohlc4 = close.map((c, i) => (open[i] + high[i] + low[i] + c) / 4);
    OUT.plots = []; OUT.hlines = []; OUT.buy = null; OUT.sell = null; OUT.meta = {}; OUT.inputs = [];
    PARAMS = m.params || {};
    (0, eval)('(function(){"use strict";\n' + m.code + '\n})')();
    self.postMessage({ id: m.id, ok: true, out: OUT });
  } catch (e) {
    const ln = /<anonymous>:(\d+)/.exec(String(e && e.stack)) ;
    self.postMessage({ id: m.id, ok: false, error: String((e && e.message) || e), line: ln ? +ln[1] - 1 : null });
  }
};`;

  let worker = null, wurl = null, seq = 0;
  const waits = new Map();
  function ensureWorker() {
    if (worker) return worker;
    if (!wurl) wurl = URL.createObjectURL(new Blob([RUNTIME], { type: 'text/javascript' }));
    worker = new Worker(wurl);
    worker.onmessage = (ev) => { const w = waits.get(ev.data.id); if (w) { waits.delete(ev.data.id); clearTimeout(w.to); w.res(ev.data); } };
    worker.onerror = (ev) => { ev.preventDefault(); };
    return worker;
  }
  // Betiği bar dizileri üzerinde çalıştır; 3 sn içinde bitmezse iş parçacığı yeniden başlatılır
  function run(code, bars, params) {
    const w = ensureWorker(), id = ++seq, n = bars.length;
    const t = new Array(n), o = new Array(n), h = new Array(n), l = new Array(n), c = new Array(n), v = new Array(n);
    for (let i = 0; i < n; i++) { const b = bars[i]; t[i] = b.t; o[i] = b.o; h[i] = b.h; l[i] = b.l; c[i] = b.c; v[i] = b.v; }
    return new Promise((res) => {
      const to = setTimeout(() => {
        waits.delete(id);
        if (worker) { worker.terminate(); worker = null; }
        waits.forEach((x) => { clearTimeout(x.to); x.res({ ok: false, error: K.t('Betik iptal edildi.') }); });
        waits.clear();
        res({ ok: false, error: K.t('Betik 3 saniyede bitmedi (sonsuz döngü olabilir).') });
      }, 3000);
      waits.set(id, { res, to });
      w.postMessage({ id, code, params: params || {}, t, o, h, l, c, v });
    });
  }

  // ---------- Kayıtlı betikler ve gösterge kaydı ----------
  const load = () => (K.store.get('scripts', []) || []).filter((s) => s && s.id && typeof s.code === 'string');
  let list = load();
  const save = () => K.store.set('scripts', list);
  const isOverlay = (code) => /overlay\s*:\s*true/.test(code);
  // input('Ad', 14) çağrılarından ayar listesi
  const parseInputs = (code) => {
    const out = [], seen = new Set();
    for (const m of code.matchAll(/input\(\s*(['"])((?:(?!\1).)+)\1\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)) {
      if (seen.has(m[2])) continue;
      seen.add(m[2]);
      out.push({ k: m[2], label: m[2], type: m[3].includes('.') ? 'float' : 'int', def: +m[3], step: m[3].includes('.') ? 0.1 : 1 });
    }
    return out;
  };
  const cache = new WeakMap(), lastHl = {};
  // Göstergenin hesaplanması: sonuç önbellekten döner; veri değiştiyse iş parçacığında yeniden hesaplanır
  function calcCached(sc, bars, params) {
    if (!bars.length) return { plots: [] };
    let per = cache.get(bars);
    if (!per) { per = new Map(); cache.set(bars, per); }
    const last = bars[bars.length - 1];
    const key = sc.code.length + '|' + sc.rev + '|' + bars.length + '|' + bars[0].t + '|' + last.t + '|' + last.c + '|' + JSON.stringify(params);
    let e = per.get(sc.id);
    if (!e) { e = { key: null, result: { plots: [] }, busy: false, want: null }; per.set(sc.id, e); }
    if (e.key === key) return e.result;
    e.want = key;
    if (!e.busy) go(e, sc, bars, params, key);
    return e.result;
  }
  function go(e, sc, bars, params, key) {
    e.busy = true;
    run(sc.code, bars.slice(), params).then((r) => {
      e.busy = false;
      e.key = key;
      e.result = r.ok ? toResult(sc, r.out, bars) : { plots: [], error: r.error };
      if (r.ok) lastHl[sc.id] = r.out.hlines.map((x) => x.value);
      if (e.want !== key) { e.key = null; }
      if (K.scripts.onUpdate) K.scripts.onUpdate(sc.id);
    });
  }
  function toResult(sc, out, bars) {
    const plots = out.plots.map((p) => {
      if (p.type === 'hist') return { type: 'hist', values: p.values, colors: p.values.map((v) => K.hexA(v >= 0 ? (p.color || '#26a69a') : (p.colorDown || '#ef5350'), 0.75)), name: p.name };
      return { type: 'line', values: p.values, color: p.color, width: p.width || 1.5, name: p.name };
    });
    // grafik üstü betiklerde al/sat sinyalleri işaret olarak gösterilir
    if (isOverlay(sc.code)) {
      const n = bars.length;
      if (out.buy) plots.push({ type: 'dots', values: out.buy.map((b, i) => (b && i < n ? bars[i].l * 0.997 : NaN)), color: '#26a69a', name: '' });
      if (out.sell) plots.push({ type: 'dots', values: out.sell.map((b, i) => (b && i < n ? bars[i].h * 1.003 : NaN)), color: '#ef5350', name: '' });
    }
    return { plots };
  }
  function register(sc) {
    const id = 'usr_' + sc.id;
    K.IND[id] = {
      cat: 'custom', user: true, name: sc.name, desc: K.t('Kendi yazdığınız betik'), overlay: isOverlay(sc.code),
      levels: () => lastHl[sc.id] || [],
      params: parseInputs(sc.code),
      title: (p) => sc.name + (Object.keys(p).length ? ' ' + Object.values(p).join(' ') : ''),
      calc: (bars, p) => calcCached(sc, bars, p),
    };
    return id;
  }
  list.forEach((sc) => { sc.rev = sc.rev || 1; register(sc); });

  // ---------- Geriye dönük test ----------
  // Sinyal bar kapanışında oluşur, bir sonraki barın açılışında işlenir (geleceği görme yok).
  function backtest(bars, out, o) {
    const n = bars.length, trades = [], equity = new Array(n);
    const fee = (o.fee || 0) / 100, slp = (o.sl || 0) / 100, tpp = (o.tp || 0) / 100;
    let cash = o.capital, qty = 0, dir = 0, entry = 0, entryT = 0, entryI = 0, peak = o.capital, maxDD = 0;
    const B = out.buy || [], S = out.sell || [];
    const open_ = (d, px, i) => {
      const eq = cash, size = (eq * (o.size / 100)) / px;
      qty = size; dir = d; entry = px; entryT = bars[i].t; entryI = i;
      cash -= size * px * fee;
    };
    const close_ = (px, i, why) => {
      const pnl = dir * qty * (px - entry), cost = qty * px * fee;
      cash += pnl - cost;
      trades.push({ dir, entry, exit: px, entryT, exitT: bars[i].t, bars: i - entryI, pnl: pnl - cost - qty * entry * fee, pct: (dir * (px - entry) / entry) * 100 - fee * 200, why });
      qty = 0; dir = 0;
    };
    for (let i = 0; i < n; i++) {
      const b = bars[i];
      if (i > 0) {
        const want = B[i - 1] ? 1 : S[i - 1] ? (o.longOnly ? 0 : -1) : null;
        if (want != null) {
          if (dir !== 0 && dir !== want) close_(b.o, i, K.t('Sinyal'));
          if (want !== 0 && dir === 0) open_(want, b.o, i);
        }
      }
      if (dir !== 0 && (slp || tpp)) {
        const sl = dir === 1 ? entry * (1 - slp) : entry * (1 + slp), tp = dir === 1 ? entry * (1 + tpp) : entry * (1 - tpp);
        const hitSl = slp && (dir === 1 ? b.l <= sl : b.h >= sl), hitTp = tpp && (dir === 1 ? b.h >= tp : b.l <= tp);
        if (hitSl) close_(dir === 1 ? Math.min(sl, b.o) : Math.max(sl, b.o), i, K.t('Zarar durdur'));
        else if (hitTp) close_(dir === 1 ? Math.max(tp, b.o) : Math.min(tp, b.o), i, K.t('Kâr al'));
      }
      const eq = cash + (dir ? dir * qty * (b.c - entry) : 0);
      equity[i] = eq;
      if (eq > peak) peak = eq;
      maxDD = Math.max(maxDD, peak ? (peak - eq) / peak : 0);
    }
    let openTrade = null;
    if (dir !== 0) {
      const b = bars[n - 1];
      openTrade = { dir, entry, entryT, pct: (dir * (b.c - entry) / entry) * 100 };
      close_(b.c, n - 1, K.t('Açık (son fiyat)'));
      trades[trades.length - 1].open = true;
    }
    const wins = trades.filter((t) => t.pnl > 0), losses = trades.filter((t) => t.pnl <= 0);
    const gp = wins.reduce((a, t) => a + t.pnl, 0), gl = -losses.reduce((a, t) => a + t.pnl, 0);
    const final = equity[n - 1];
    return {
      trades, equity, openTrade,
      net: final - o.capital, netPct: ((final - o.capital) / o.capital) * 100,
      count: trades.length, winRate: trades.length ? (wins.length / trades.length) * 100 : 0,
      pf: gl ? gp / gl : gp ? Infinity : 0, maxDD: maxDD * 100,
      avg: trades.length ? trades.reduce((a, t) => a + t.pct, 0) / trades.length : 0,
      best: trades.length ? Math.max(...trades.map((t) => t.pct)) : 0, worst: trades.length ? Math.min(...trades.map((t) => t.pct)) : 0,
      hold: ((bars[n - 1].c - bars[0].c) / bars[0].c) * 100,
    };
  }

  // ---------- Hazır örnekler ----------
  const TEMPLATES = [
    { name: K.t('EMA kesişimi (strateji)'), code: `// ${K.t('Hızlı EMA yavaş EMA’yı yukarı kesince al, aşağı kesince sat')}
indicator('EMA', { overlay: true });
const hizli = ema(close, input('Hızlı', 9));
const yavas = ema(close, input('Yavaş', 21));
plot(hizli, 'Hızlı EMA', '#26a69a');
plot(yavas, 'Yavaş EMA', '#ef5350');
buy(crossover(hizli, yavas));
sell(crossunder(hizli, yavas));` },
    { name: K.t('RSI aşırı alım / satım (strateji)'), code: `// ${K.t('RSI aşırı satımdan yukarı dönünce al, aşırı alımdan aşağı dönünce sat')}
indicator('RSI', { overlay: false });
const r = rsi(close, input('RSI', 14));
const alt = input('Alt', 30), ust = input('Üst', 70);
plot(r, 'RSI', '#c86bfa');
hline(alt); hline(ust);
buy(crossover(r, alt));
sell(crossunder(r, ust));` },
    { name: K.t('Bollinger dönüşü (strateji)'), code: `// ${K.t('Fiyat alt bandın üstüne dönünce al, üst bandın altına dönünce sat')}
indicator('BB', { overlay: true });
const b = bb(close, input('Uzunluk', 20), input('Çarpan', 2.0));
plot(b.upper, 'Üst', '#4f8cff');
plot(b.middle, 'Orta', '#8b93a5');
plot(b.lower, 'Alt', '#4f8cff');
buy(crossover(close, b.lower));
sell(crossunder(close, b.upper));` },
    { name: K.t('MACD kesişimi (strateji)'), code: `indicator('MACD', { overlay: false });
const m = macd(close, input('Hızlı', 12), input('Yavaş', 26), input('Sinyal', 9));
plot(m.hist, 'Histogram', '#26a69a', { type: 'hist' });
plot(m.macd, 'MACD', '#4f8cff');
plot(m.signal, 'Sinyal', '#ff7b54');
hline(0);
buy(crossover(m.macd, m.signal));
sell(crossunder(m.macd, m.signal));` },
    { name: K.t('Supertrend takibi (strateji)'), code: `indicator('Supertrend', { overlay: true });
const st = supertrend(input('Çarpan', 3.0), input('ATR', 10));
plot(st.line, 'Supertrend', '#f5a524');
buy(series((i) => st.dir[i] === 1 && st.dir[i - 1] === -1));
sell(series((i) => st.dir[i] === -1 && st.dir[i - 1] === 1));` },
    { name: K.t('Özel gösterge: EMA’ya uzaklık %'), code: `// ${K.t('Fiyatın EMA’dan yüzde kaç uzakta olduğunu gösterir')}
indicator('EMA %', { overlay: false });
const e = ema(close, input('Uzunluk', 50));
const fark = series((i) => (close[i] - e[i]) / e[i] * 100);
plot(fark, 'Uzaklık %', '#22c1c3', { type: 'hist' });
hline(0);` },
  ];
  const HELP = K.t('Veriler: open, high, low, close, volume, time, hl2, hlc3, ohlc4 (diziler). Fonksiyonlar: sma, ema, rma, wma, sum, stdev, highest, lowest, change, roc, rsi, atr, macd, bb, stoch, supertrend, crossover, crossunder, series(i => …), nz. Çıktılar: indicator(ad, { overlay }), input(ad, varsayılan), plot(dizi, ad, renk, { type: \'hist\' }), hline(değer), buy(koşul), sell(koşul).');

  K.scripts = {
    run, backtest, register, TEMPLATES, HELP, isOverlay, parseInputs,
    list: () => list,
    get: (id) => list.find((s) => s.id === id),
    save(sc) {
      const i = list.findIndex((s) => s.id === sc.id);
      sc.rev = (sc.rev || 0) + 1;
      if (i >= 0) list[i] = sc; else list.push(sc);
      save();
      return register(sc);
    },
    remove(id) { list = list.filter((s) => s.id !== id); save(); delete K.IND['usr_' + id]; },
    onUpdate: null,
  };
})(window.K);
