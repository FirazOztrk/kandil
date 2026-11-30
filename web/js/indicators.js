/* Kandil — gösterge hesapları ve tanımları */
(function (K) {
  'use strict';

  const nans = (n) => new Array(n).fill(NaN);

  function src(bars, key) {
    const n = bars.length, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const b = bars[i];
      switch (key) {
        case 'open': out[i] = b.o; break;
        case 'high': out[i] = b.h; break;
        case 'low': out[i] = b.l; break;
        case 'hl2': out[i] = (b.h + b.l) / 2; break;
        case 'hlc3': out[i] = (b.h + b.l + b.c) / 3; break;
        case 'ohlc4': out[i] = (b.o + b.h + b.l + b.c) / 4; break;
        default: out[i] = b.c;
      }
    }
    return out;
  }

  function sma(a, n) {
    const out = nans(a.length);
    let sum = 0, valid = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      if (v === v) { sum += v; valid++; }
      if (i >= n) { const o = a[i - n]; if (o === o) { sum -= o; valid--; } }
      if (i >= n - 1 && valid === n) out[i] = sum / n;
    }
    return out;
  }

  function ema(a, n) {
    const out = nans(a.length), k = 2 / (n + 1);
    let prev = NaN, seed = 0, cnt = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      if (v !== v) continue;
      if (prev !== prev) {
        seed += v; cnt++;
        if (cnt === n) { prev = seed / n; out[i] = prev; }
      } else { prev = v * k + prev * (1 - k); out[i] = prev; }
    }
    return out;
  }

  // Wilder yumuşatması
  function rma(a, n) {
    const out = nans(a.length);
    let prev = NaN, seed = 0, cnt = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      if (v !== v) continue;
      if (prev !== prev) {
        seed += v; cnt++;
        if (cnt === n) { prev = seed / n; out[i] = prev; }
      } else { prev = (prev * (n - 1) + v) / n; out[i] = prev; }
    }
    return out;
  }

  function stdev(a, n, mean) {
    const out = nans(a.length);
    for (let i = n - 1; i < a.length; i++) {
      const m = mean[i];
      if (m !== m) continue;
      let s = 0;
      for (let j = i - n + 1; j <= i; j++) { const d = a[j] - m; s += d * d; }
      out[i] = Math.sqrt(s / n);
    }
    return out;
  }

  function highest(a, n) {
    const out = nans(a.length);
    for (let i = n - 1; i < a.length; i++) { let m = -Infinity; for (let j = i - n + 1; j <= i; j++) if (a[j] > m) m = a[j]; out[i] = m; }
    return out;
  }
  function lowest(a, n) {
    const out = nans(a.length);
    for (let i = n - 1; i < a.length; i++) { let m = Infinity; for (let j = i - n + 1; j <= i; j++) if (a[j] < m) m = a[j]; out[i] = m; }
    return out;
  }

  function trueRange(bars) {
    return bars.map((b, i) => (i === 0 ? b.h - b.l : Math.max(b.h - b.l, Math.abs(b.h - bars[i - 1].c), Math.abs(b.l - bars[i - 1].c))));
  }

  function rsi(a, n) {
    const out = nans(a.length);
    let g = 0, l = 0;
    for (let i = 1; i < a.length; i++) {
      const d = a[i] - a[i - 1];
      const up = d > 0 ? d : 0, dn = d < 0 ? -d : 0;
      if (i <= n) {
        g += up; l += dn;
        if (i === n) { g /= n; l /= n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
      } else {
        g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n;
        out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
      }
    }
    return out;
  }

  K.ta = { src, sma, ema, rma, stdev, highest, lowest, trueRange, rsi };

  const SRC_OPTS = [['close', K.t('Kapanış')], ['open', K.t('Açılış')], ['high', K.t('Yüksek')], ['low', K.t('Düşük')], ['hl2', 'hl2'], ['hlc3', 'hlc3'], ['ohlc4', 'ohlc4']];

  // Gösterge tanımları
  // calc(bars, p) => { plots: [{type:'line'|'hist'|'volume', values, color, colors?, width?, name}], fills?: [{a, b, color}] }
  const IND = {};

  IND.vol = {
    name: K.t('Hacim'), desc: K.t('İşlem hacmi çubukları ve hacim ortalaması'), overlay: true, volume: true,
    params: [
      { k: 'ma', label: K.t('MA uzunluğu (0 = kapalı)'), type: 'int', def: 20, min: 0 },
      { k: 'up', label: K.t('Yükselen renk'), type: 'color', def: '#26a69a' },
      { k: 'down', label: K.t('Düşen renk'), type: 'color', def: '#ef5350' },
      { k: 'maColor', label: K.t('MA rengi'), type: 'color', def: '#f5a524' },
    ],
    title: () => K.t('Hacim'),
    calc(bars, p) {
      const v = bars.map((b) => b.v);
      return { plots: [
        { type: 'volume', values: v, name: K.t('Hacim'), fmt: 'vol' },
        { type: 'line', values: p.ma > 0 ? sma(v, p.ma) : nans(v.length), color: p.maColor, volumeScale: true, name: 'MA', fmt: 'vol' },
      ] };
    },
  };

  IND.sma = {
    name: K.t('Basit Hareketli Ortalama (SMA)'), desc: K.t('Son N kapanışın aritmetik ortalaması'), overlay: true,
    params: [
      { k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 1 },
      { k: 'src', label: K.t('Kaynak'), type: 'select', def: 'close', options: SRC_OPTS },
      { k: 'color', label: K.t('Renk'), type: 'color', def: '#4f8cff' },
      { k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 },
    ],
    title: (p) => `SMA ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: sma(src(bars, p.src), p.len), color: p.color, width: p.width, name: 'SMA' }] }),
  };

  IND.ema = {
    name: K.t('Üssel Hareketli Ortalama (EMA)'), desc: K.t('Son fiyatlara daha fazla ağırlık veren ortalama'), overlay: true,
    params: [
      { k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 1 },
      { k: 'src', label: K.t('Kaynak'), type: 'select', def: 'close', options: SRC_OPTS },
      { k: 'color', label: K.t('Renk'), type: 'color', def: '#f5a524' },
      { k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 },
    ],
    title: (p) => `EMA ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: ema(src(bars, p.src), p.len), color: p.color, width: p.width, name: 'EMA' }] }),
  };

  IND.bb = {
    name: K.t('Bollinger Bantları'), desc: K.t('Ortalama ± k standart sapma oynaklık bantları'), overlay: true,
    params: [
      { k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 2 },
      { k: 'mult', label: K.t('Standart sapma'), type: 'float', def: 2, min: 0.1, step: 0.1 },
      { k: 'basis', label: K.t('Orta bant rengi'), type: 'color', def: '#ff7b54' },
      { k: 'band', label: K.t('Bant rengi'), type: 'color', def: '#4f8cff' },
    ],
    title: (p) => `BB ${p.len} ${p.mult}`,
    calc(bars, p) {
      const c = src(bars, 'close');
      const mid = sma(c, p.len), sd = stdev(c, p.len, mid);
      const up = mid.map((m, i) => m + p.mult * sd[i]), lo = mid.map((m, i) => m - p.mult * sd[i]);
      return {
        plots: [
          { type: 'line', values: mid, color: p.basis, width: 1, name: K.t('Orta') },
          { type: 'line', values: up, color: p.band, width: 1, name: K.t('Üst') },
          { type: 'line', values: lo, color: p.band, width: 1, name: K.t('Alt') },
        ],
        fills: [{ a: 1, b: 2, color: K.hexA(p.band, 0.07) }],
      };
    },
  };

  IND.vwap = {
    name: K.t('Hacim Ağırlıklı Ortalama Fiyat (VWAP)'), desc: K.t('Günlük sıfırlanan hacim ağırlıklı ortalama'), overlay: true,
    params: [{ k: 'color', label: K.t('Renk'), type: 'color', def: '#c86bfa' }, { k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 }],
    title: () => 'VWAP',
    calc(bars, p) {
      const out = nans(bars.length);
      let day = -1, pv = 0, vv = 0;
      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const d = new Date(b.t); const key = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
        if (key !== day) { day = key; pv = 0; vv = 0; }
        const tp = (b.h + b.l + b.c) / 3;
        pv += tp * b.v; vv += b.v;
        out[i] = vv > 0 ? pv / vv : tp;
      }
      return { plots: [{ type: 'line', values: out, color: p.color, width: p.width, name: 'VWAP' }] };
    },
  };

  IND.st = {
    name: 'Supertrend', desc: K.t('ATR tabanlı trend takip göstergesi'), overlay: true,
    params: [
      { k: 'len', label: K.t('ATR uzunluğu'), type: 'int', def: 10, min: 1 },
      { k: 'factor', label: K.t('Çarpan'), type: 'float', def: 3, min: 0.1, step: 0.1 },
      { k: 'up', label: K.t('Yükseliş rengi'), type: 'color', def: '#26a69a' },
      { k: 'down', label: K.t('Düşüş rengi'), type: 'color', def: '#ef5350' },
    ],
    title: (p) => K.t('Supertrend {0} {1}', p.len, p.factor),
    calc(bars, p) {
      const n = bars.length, atr = rma(trueRange(bars), p.len);
      const upL = nans(n), dnL = nans(n);
      let fub = NaN, flb = NaN, dir = 1;
      for (let i = 0; i < n; i++) {
        const a = atr[i];
        if (a !== a) continue;
        const b = bars[i], hl2 = (b.h + b.l) / 2, pc = i > 0 ? bars[i - 1].c : b.c;
        const ub = hl2 + p.factor * a, lb = hl2 - p.factor * a;
        const nfub = fub !== fub || ub < fub || pc > fub ? ub : fub;
        const nflb = flb !== flb || lb > flb || pc < flb ? lb : flb;
        if (fub === fub) {
          if (dir === -1 && b.c > nfub) dir = 1;
          else if (dir === 1 && b.c < nflb) dir = -1;
        }
        fub = nfub; flb = nflb;
        if (dir === 1) upL[i] = flb; else dnL[i] = fub;
      }
      return { plots: [
        { type: 'line', values: upL, color: p.up, width: 2, name: K.t('Yükseliş') },
        { type: 'line', values: dnL, color: p.down, width: 2, name: K.t('Düşüş') },
      ] };
    },
  };

  IND.rsi = {
    name: K.t('Göreceli Güç Endeksi (RSI)'), desc: K.t('Aşırı alım / aşırı satım osilatörü'), overlay: false,
    range: [0, 100], levels: (p) => [p.ob, 50, p.os], band: (p) => [p.os, p.ob],
    params: [
      { k: 'len', label: K.t('Uzunluk'), type: 'int', def: 14, min: 2 },
      { k: 'src', label: K.t('Kaynak'), type: 'select', def: 'close', options: SRC_OPTS },
      { k: 'ob', label: K.t('Aşırı alım'), type: 'int', def: 70 },
      { k: 'os', label: K.t('Aşırı satım'), type: 'int', def: 30 },
      { k: 'color', label: K.t('Renk'), type: 'color', def: '#c86bfa' },
    ],
    title: (p) => `RSI ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: rsi(src(bars, p.src), p.len), color: p.color, width: 1.5, name: 'RSI' }] }),
  };

  IND.macd = {
    name: 'MACD', desc: K.t('Hareketli ortalama yakınsama / ıraksama'), overlay: false, levels: () => [0],
    params: [
      { k: 'fast', label: K.t('Hızlı'), type: 'int', def: 12, min: 1 },
      { k: 'slow', label: K.t('Yavaş'), type: 'int', def: 26, min: 1 },
      { k: 'sig', label: K.t('Sinyal'), type: 'int', def: 9, min: 1 },
      { k: 'mc', label: K.t('MACD rengi'), type: 'color', def: '#4f8cff' },
      { k: 'sc', label: K.t('Sinyal rengi'), type: 'color', def: '#ff7b54' },
    ],
    title: (p) => `MACD ${p.fast} ${p.slow} ${p.sig}`,
    calc(bars, p) {
      const c = src(bars, 'close');
      const f = ema(c, p.fast), s = ema(c, p.slow);
      const m = f.map((v, i) => v - s[i]);
      const sg = ema(m, p.sig);
      const h = m.map((v, i) => v - sg[i]);
      const colors = h.map((v, i) => {
        const pv = i > 0 ? h[i - 1] : NaN;
        if (v >= 0) return pv === pv && v < pv ? '#7fd1c7' : '#26a69a';
        return pv === pv && v > pv ? '#f5a3a1' : '#ef5350';
      });
      return { plots: [
        { type: 'hist', values: h, colors, name: 'Histogram' },
        { type: 'line', values: m, color: p.mc, width: 1.5, name: 'MACD' },
        { type: 'line', values: sg, color: p.sc, width: 1.5, name: K.t('Sinyal') },
      ] };
    },
  };

  IND.stoch = {
    name: K.t('Stokastik'), desc: K.t('Kapanışın son N bar aralığındaki konumu'), overlay: false,
    range: [0, 100], levels: () => [80, 50, 20], band: () => [20, 80],
    params: [
      { k: 'k', label: K.t('%K uzunluğu'), type: 'int', def: 14, min: 1 },
      { k: 'smooth', label: K.t('%K yumuşatma'), type: 'int', def: 3, min: 1 },
      { k: 'd', label: K.t('%D uzunluğu'), type: 'int', def: 3, min: 1 },
      { k: 'kc', label: K.t('%K rengi'), type: 'color', def: '#4f8cff' },
      { k: 'dc', label: K.t('%D rengi'), type: 'color', def: '#ff7b54' },
    ],
    title: (p) => K.t('Stoch {0} {1} {2}', p.k, p.smooth, p.d),
    calc(bars, p) {
      const hh = highest(bars.map((b) => b.h), p.k), ll = lowest(bars.map((b) => b.l), p.k);
      const raw = bars.map((b, i) => (hh[i] - ll[i] === 0 ? 50 : (100 * (b.c - ll[i])) / (hh[i] - ll[i])));
      const kk = sma(raw, p.smooth), dd = sma(kk, p.d);
      return { plots: [
        { type: 'line', values: kk, color: p.kc, width: 1.5, name: '%K' },
        { type: 'line', values: dd, color: p.dc, width: 1.5, name: '%D' },
      ] };
    },
  };

  IND.atr = {
    name: K.t('Ortalama Gerçek Aralık (ATR)'), desc: K.t('Oynaklık ölçüsü'), overlay: false,
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 14, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#ef5350' }],
    title: (p) => `ATR ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: rma(trueRange(bars), p.len), color: p.color, width: 1.5, name: 'ATR' }] }),
  };

  IND.cci = {
    name: K.t('Emtia Kanal Endeksi (CCI)'), desc: K.t('Fiyatın ortalamadan sapması'), overlay: false,
    levels: () => [100, 0, -100], band: () => [-100, 100],
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 2 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#22c1c3' }],
    title: (p) => `CCI ${p.len}`,
    calc(bars, p) {
      const tp = src(bars, 'hlc3'), m = sma(tp, p.len), out = nans(bars.length);
      for (let i = p.len - 1; i < bars.length; i++) {
        let md = 0;
        for (let j = i - p.len + 1; j <= i; j++) md += Math.abs(tp[j] - m[i]);
        md /= p.len;
        out[i] = md === 0 ? 0 : (tp[i] - m[i]) / (0.015 * md);
      }
      return { plots: [{ type: 'line', values: out, color: p.color, width: 1.5, name: 'CCI' }] };
    },
  };

  // ---------- ek hesaplar ----------
  function wma(a, n) {
    const out = nans(a.length), den = (n * (n + 1)) / 2;
    for (let i = n - 1; i < a.length; i++) {
      let s = 0, ok = true;
      for (let k = 0; k < n; k++) { const v = a[i - k]; if (v !== v) { ok = false; break; } s += v * (n - k); }
      if (ok) out[i] = s / den;
    }
    return out;
  }
  function hma(a, n) {
    const half = wma(a, Math.max(1, Math.round(n / 2))), full = wma(a, n);
    return wma(half.map((v, i) => 2 * v - full[i]), Math.max(1, Math.round(Math.sqrt(n))));
  }
  function sum(a, n) {
    const out = nans(a.length);
    let s = 0;
    for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) out[i] = s; }
    return out;
  }
  function psar(bars, start, inc, max) {
    const n = bars.length, out = nans(n), dir = new Array(n).fill(0);
    if (n < 3) return { out, dir };
    let up = bars[1].c >= bars[0].c, af = start;
    let ep = up ? Math.max(bars[0].h, bars[1].h) : Math.min(bars[0].l, bars[1].l);
    let sar = up ? Math.min(bars[0].l, bars[1].l) : Math.max(bars[0].h, bars[1].h);
    out[1] = sar; dir[1] = up ? 1 : -1;
    for (let i = 2; i < n; i++) {
      const b = bars[i], p1 = bars[i - 1], p2 = bars[i - 2];
      sar = sar + af * (ep - sar);
      if (up) {
        sar = Math.min(sar, p1.l, p2.l);
        if (b.l < sar) { up = false; sar = ep; ep = b.l; af = start; }
        else if (b.h > ep) { ep = b.h; af = Math.min(af + inc, max); }
      } else {
        sar = Math.max(sar, p1.h, p2.h);
        if (b.h > sar) { up = true; sar = ep; ep = b.h; af = start; }
        else if (b.l < ep) { ep = b.l; af = Math.min(af + inc, max); }
      }
      out[i] = sar; dir[i] = up ? 1 : -1;
    }
    return { out, dir };
  }
  const midline = (bars, n) => {
    const hh = highest(bars.map((b) => b.h), n), ll = lowest(bars.map((b) => b.l), n);
    return hh.map((v, i) => (v + ll[i]) / 2);
  };
  K.ta.wma = wma; K.ta.hma = hma;

  // ---------- ek göstergeler: grafik üstü ----------
  IND.wma = {
    name: K.t('Ağırlıklı Hareketli Ortalama (WMA)'), desc: K.t('Yakın barlara doğrusal artan ağırlık veren ortalama'), overlay: true,
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 1 }, { k: 'src', label: K.t('Kaynak'), type: 'select', def: 'close', options: SRC_OPTS }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#22c1c3' }, { k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 }],
    title: (p) => `WMA ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: wma(src(bars, p.src), p.len), color: p.color, width: p.width, name: 'WMA' }] }),
  };
  IND.hma = {
    name: K.t('Hull Hareketli Ortalama (HMA)'), desc: K.t('Gecikmesi azaltılmış, yumuşak hareketli ortalama'), overlay: true,
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 21, min: 2 }, { k: 'src', label: K.t('Kaynak'), type: 'select', def: 'close', options: SRC_OPTS }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#e879f9' }, { k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 }],
    title: (p) => `HMA ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: hma(src(bars, p.src), p.len), color: p.color, width: p.width, name: 'HMA' }] }),
  };
  IND.vwma = {
    name: K.t('Hacim Ağırlıklı Hareketli Ortalama (VWMA)'), desc: K.t('Hacmi yüksek barlara daha fazla ağırlık veren ortalama'), overlay: true,
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#a3e635' }, { k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 }],
    title: (p) => `VWMA ${p.len}`,
    calc(bars, p) {
      const pv = sum(bars.map((b) => b.c * b.v), p.len), v = sum(bars.map((b) => b.v), p.len);
      return { plots: [{ type: 'line', values: pv.map((x, i) => (v[i] ? x / v[i] : NaN)), color: p.color, width: p.width, name: 'VWMA' }] };
    },
  };
  IND.ichimoku = {
    name: K.t('Ichimoku Bulutu'), desc: K.t('Tenkan, Kijun, Chikou ve ileri kaydırılmış Kumo bulutu'), overlay: true,
    params: [
      { k: 'conv', label: K.t('Dönüşüm (Tenkan)'), type: 'int', def: 9, min: 1 }, { k: 'base', label: K.t('Taban (Kijun)'), type: 'int', def: 26, min: 1 },
      { k: 'spanB', label: K.t('Öncü B'), type: 'int', def: 52, min: 1 }, { k: 'disp', label: K.t('Kaydırma'), type: 'int', def: 26, min: 1 },
      { k: 'cc', label: K.t('Tenkan rengi'), type: 'color', def: '#4f8cff' }, { k: 'bc', label: K.t('Kijun rengi'), type: 'color', def: '#ef5350' },
      { k: 'lc', label: K.t('Chikou rengi'), type: 'color', def: '#26a69a' }, { k: 'up', label: K.t('Bulut (yükseliş)'), type: 'color', def: '#26a69a' }, { k: 'down', label: K.t('Bulut (düşüş)'), type: 'color', def: '#ef5350' },
    ],
    title: (p) => K.t('Ichimoku {0} {1} {2} {3}', p.conv, p.base, p.spanB, p.disp),
    calc(bars, p) {
      const conv = midline(bars, p.conv), base = midline(bars, p.base), spanB = midline(bars, p.spanB);
      const spanA = conv.map((v, i) => (v + base[i]) / 2), off = p.disp - 1;
      return {
        plots: [
          { type: 'line', values: conv, color: p.cc, width: 1, name: 'Tenkan' },
          { type: 'line', values: base, color: p.bc, width: 1, name: 'Kijun' },
          { type: 'line', values: bars.map((b) => b.c), color: p.lc, width: 1, offset: -off, name: 'Chikou' },
          { type: 'line', values: spanA, color: K.hexA(p.up, 0.9), width: 1, offset: off, name: K.t('Öncü A') },
          { type: 'line', values: spanB, color: K.hexA(p.down, 0.9), width: 1, offset: off, name: K.t('Öncü B') },
        ],
        fills: [{ a: 3, b: 4, color: K.hexA(p.up, 0.12), colorDown: K.hexA(p.down, 0.12) }],
      };
    },
  };
  IND.psar = {
    name: K.t('Parabolik SAR'), desc: K.t('Trend yönünü ve takip eden stop seviyesini noktalarla gösterir'), overlay: true,
    params: [{ k: 'start', label: K.t('Başlangıç'), type: 'float', def: 0.02, min: 0.001, step: 0.01 }, { k: 'inc', label: K.t('Artış'), type: 'float', def: 0.02, min: 0.001, step: 0.01 }, { k: 'max', label: K.t('Maksimum'), type: 'float', def: 0.2, min: 0.01, step: 0.01 }, { k: 'up', label: K.t('Yükseliş rengi'), type: 'color', def: '#26a69a' }, { k: 'down', label: K.t('Düşüş rengi'), type: 'color', def: '#ef5350' }],
    title: (p) => `SAR ${p.start} ${p.inc} ${p.max}`,
    calc(bars, p) {
      const r = psar(bars, p.start, p.inc, p.max);
      return { plots: [{ type: 'dots', values: r.out, colors: r.dir.map((d) => (d > 0 ? p.up : p.down)), color: p.up, name: 'SAR' }] };
    },
  };
  IND.keltner = {
    name: K.t('Keltner Kanalları'), desc: K.t('EMA ± ATR çarpanı ile oynaklık kanalı'), overlay: true,
    params: [{ k: 'len', label: K.t('EMA uzunluğu'), type: 'int', def: 20, min: 1 }, { k: 'atr', label: K.t('ATR uzunluğu'), type: 'int', def: 10, min: 1 }, { k: 'mult', label: K.t('Çarpan'), type: 'float', def: 2, min: 0.1, step: 0.1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#4f8cff' }],
    title: (p) => `KC ${p.len} ${p.mult}`,
    calc(bars, p) {
      const mid = ema(src(bars, 'close'), p.len), a = rma(trueRange(bars), p.atr);
      return {
        plots: [
          { type: 'line', values: mid, color: p.color, width: 1, name: K.t('Orta') },
          { type: 'line', values: mid.map((m, i) => m + p.mult * a[i]), color: p.color, width: 1, name: K.t('Üst') },
          { type: 'line', values: mid.map((m, i) => m - p.mult * a[i]), color: p.color, width: 1, name: K.t('Alt') },
        ],
        fills: [{ a: 1, b: 2, color: K.hexA(p.color, 0.06) }],
      };
    },
  };
  IND.donchian = {
    name: K.t('Donchian Kanalları'), desc: K.t('Son N barın en yüksek / en düşük seviyeleri'), overlay: true,
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#22c1c3' }],
    title: (p) => `DC ${p.len}`,
    calc(bars, p) {
      const hh = highest(bars.map((b) => b.h), p.len), ll = lowest(bars.map((b) => b.l), p.len);
      return {
        plots: [
          { type: 'line', values: hh, color: p.color, width: 1, name: K.t('Üst') },
          { type: 'line', values: ll, color: p.color, width: 1, name: K.t('Alt') },
          { type: 'line', values: hh.map((v, i) => (v + ll[i]) / 2), color: K.hexA(p.color, 0.6), width: 1, name: K.t('Orta') },
        ],
        fills: [{ a: 0, b: 1, color: K.hexA(p.color, 0.06) }],
      };
    },
  };
  IND.pivot = {
    name: K.t('Pivot Noktaları'), desc: K.t('Önceki dönemin Y/D/K değerlerinden destek-direnç seviyeleri'), overlay: true,
    params: [{ k: 'kind', label: K.t('Tür'), type: 'select', def: 'classic', options: [['classic', K.t('Klasik')], ['fib', 'Fibonacci'], ['cam', 'Camarilla']] }, { k: 'period', label: K.t('Dönem'), type: 'select', def: 'auto', options: [['auto', K.t('Otomatik')], ['day', K.t('Günlük')], ['week', K.t('Haftalık')], ['month', K.t('Aylık')]] }],
    title: (p) => K.t('Pivot {0}', ({ classic: K.t('Klasik'), fib: 'Fib', cam: 'Camarilla' })[p.kind]),
    calc(bars, p) {
      const n = bars.length, L = { P: nans(n), R1: nans(n), R2: nans(n), R3: nans(n), S1: nans(n), S2: nans(n), S3: nans(n) };
      if (n < 2) return { plots: [] };
      const dt = bars[1].t - bars[0].t;
      const per = p.period !== 'auto' ? p.period : dt < K.DAY ? 'day' : dt < K.WEEK ? 'week' : 'month';
      const key = (t) => { if (per === 'day') return Math.floor(t / K.DAY); if (per === 'week') return Math.floor((t - 4 * K.DAY) / K.WEEK); const d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
      let k0 = key(bars[0].t), H = -Infinity, Lo = Infinity, C = NaN, lv = null;
      for (let i = 0; i < n; i++) {
        const b = bars[i], k = key(b.t);
        if (k !== k0) {
          const P = (H + Lo + C) / 3, R = H - Lo;
          if (p.kind === 'fib') lv = { P, R1: P + 0.382 * R, R2: P + 0.618 * R, R3: P + R, S1: P - 0.382 * R, S2: P - 0.618 * R, S3: P - R };
          else if (p.kind === 'cam') lv = { P, R1: C + (R * 1.1) / 12, R2: C + (R * 1.1) / 6, R3: C + (R * 1.1) / 4, S1: C - (R * 1.1) / 12, S2: C - (R * 1.1) / 6, S3: C - (R * 1.1) / 4 };
          else lv = { P, R1: 2 * P - Lo, S1: 2 * P - H, R2: P + R, S2: P - R, R3: H + 2 * (P - Lo), S3: Lo - 2 * (H - P) };
          k0 = k; H = -Infinity; Lo = Infinity;
        }
        H = Math.max(H, b.h); Lo = Math.min(Lo, b.l); C = b.c;
        if (lv) for (const x in L) L[x][i] = lv[x];
      }
      const pl = (k, c) => ({ type: 'line', step: true, values: L[k], color: c, width: 1, name: k });
      return { plots: [pl('R3', '#ef5350'), pl('R2', '#ef5350'), pl('R1', '#ef5350'), pl('P', '#f5a524'), pl('S1', '#26a69a'), pl('S2', '#26a69a'), pl('S3', '#26a69a')] };
    },
  };
  IND.vpvr = {
    name: K.t('Hacim Profili (Görünür Aralık)'), desc: K.t('Ekrandaki barların hacminin fiyat seviyelerine dağılımı; POC ve değer alanı'), overlay: true, background: true,
    params: [
      { k: 'rows', label: K.t('Satır sayısı'), type: 'int', def: 28, min: 6, max: 150 }, { k: 'width', label: K.t('Genişlik (%)'), type: 'int', def: 28, min: 5, max: 70 },
      { k: 'va', label: K.t('Değer alanı (%)'), type: 'int', def: 70, min: 10, max: 100 }, { k: 'up', label: K.t('Yükseliş hacmi'), type: 'color', def: '#26a69a' },
      { k: 'down', label: K.t('Düşüş hacmi'), type: 'color', def: '#ef5350' }, { k: 'poc', label: K.t('POC rengi'), type: 'color', def: '#f5a524' },
    ],
    title: (p) => `VPVR ${p.rows}`,
    calc: () => ({ plots: [] }),
    draw(c, ctx, pane, ind, from, to) {
      const p = ind.params, bars = c.bars;
      if (to <= from) return;
      let lo = Infinity, hi = -Infinity;
      for (let i = from; i <= to; i++) { lo = Math.min(lo, bars[i].l); hi = Math.max(hi, bars[i].h); }
      if (!(hi > lo)) return;
      const rows = p.rows, step = (hi - lo) / rows, up = new Float64Array(rows), dn = new Float64Array(rows);
      for (let i = from; i <= to; i++) {
        const b = bars[i];
        const r0 = K.clamp(Math.floor((b.l - lo) / step), 0, rows - 1), r1 = K.clamp(Math.floor((b.h - lo) / step), 0, rows - 1);
        const share = b.v / (r1 - r0 + 1), arr = b.c >= b.o ? up : dn;
        for (let r = r0; r <= r1; r++) arr[r] += share;
      }
      let mx = 0, poc = 0, total = 0;
      for (let r = 0; r < rows; r++) { const t = up[r] + dn[r]; total += t; if (t > mx) { mx = t; poc = r; } }
      if (!mx) return;
      const inVA = new Uint8Array(rows);
      inVA[poc] = 1;
      let acc = up[poc] + dn[poc], a = poc - 1, z = poc + 1;
      while (acc < (total * p.va) / 100 && (a >= 0 || z < rows)) {
        const va = a >= 0 ? up[a] + dn[a] : -1, vz = z < rows ? up[z] + dn[z] : -1;
        if (vz >= va) { inVA[z] = 1; acc += vz; z++; } else { inVA[a] = 1; acc += va; a--; }
      }
      const W = (c.plotW * p.width) / 100, x0 = c.plotW;
      for (let r = 0; r < rows; r++) {
        const y1 = c.yOf(pane, lo + (r + 1) * step), y2 = c.yOf(pane, lo + r * step);
        const top = Math.min(y1, y2) + 0.5, h = Math.max(1, Math.abs(y2 - y1) - 1);
        const wU = (up[r] / mx) * W, wD = (dn[r] / mx) * W, al = inVA[r] ? 0.42 : 0.18;
        ctx.fillStyle = K.hexA(p.up, al); ctx.fillRect(x0 - wU - wD, top, wU, h);
        ctx.fillStyle = K.hexA(p.down, al); ctx.fillRect(x0 - wD, top, wD, h);
      }
      const yp = Math.round(c.yOf(pane, lo + (poc + 0.5) * step)) + 0.5;
      ctx.save();
      ctx.strokeStyle = p.poc; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0 - W, yp); ctx.lineTo(x0, yp); ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.strokeStyle = K.hexA(p.poc, 0.6);
      ctx.beginPath(); ctx.moveTo(0, yp); ctx.lineTo(x0 - W, yp); ctx.stroke();
      ctx.restore();
    },
  };

  // ---------- ek göstergeler: ayrı panel ----------
  IND.stochrsi = {
    name: K.t('Stokastik RSI'), desc: K.t('RSI değerine uygulanan stokastik osilatör'), overlay: false,
    range: [0, 100], levels: () => [80, 50, 20], band: () => [20, 80],
    params: [{ k: 'k', label: '%K', type: 'int', def: 3, min: 1 }, { k: 'd', label: '%D', type: 'int', def: 3, min: 1 }, { k: 'rsi', label: K.t('RSI uzunluğu'), type: 'int', def: 14, min: 2 }, { k: 'stoch', label: K.t('Stokastik uzunluğu'), type: 'int', def: 14, min: 2 }, { k: 'kc', label: K.t('%K rengi'), type: 'color', def: '#4f8cff' }, { k: 'dc', label: K.t('%D rengi'), type: 'color', def: '#ff7b54' }],
    title: (p) => K.t('Stoch RSI {0} {1} {2} {3}', p.k, p.d, p.rsi, p.stoch),
    calc(bars, p) {
      const r = rsi(src(bars, 'close'), p.rsi), hh = highest(r, p.stoch), ll = lowest(r, p.stoch);
      const raw = r.map((v, i) => (v !== v || hh[i] !== hh[i] || !isFinite(hh[i]) ? NaN : hh[i] - ll[i] === 0 ? 50 : (100 * (v - ll[i])) / (hh[i] - ll[i])));
      const kk = sma(raw, p.k), dd = sma(kk, p.d);
      return { plots: [{ type: 'line', values: kk, color: p.kc, width: 1.5, name: '%K' }, { type: 'line', values: dd, color: p.dc, width: 1.5, name: '%D' }] };
    },
  };
  IND.adx = {
    name: K.t('Yön Hareketi (ADX / DMI)'), desc: K.t('Trend gücü (ADX) ve yönü (+DI / −DI)'), overlay: false, levels: () => [20],
    params: [{ k: 'len', label: K.t('DI uzunluğu'), type: 'int', def: 14, min: 1 }, { k: 'smooth', label: K.t('ADX yumuşatma'), type: 'int', def: 14, min: 1 }],
    title: (p) => `ADX ${p.len} ${p.smooth}`,
    calc(bars, p) {
      const n = bars.length, pdm = new Array(n).fill(0), mdm = new Array(n).fill(0);
      for (let i = 1; i < n; i++) {
        const u = bars[i].h - bars[i - 1].h, d = bars[i - 1].l - bars[i].l;
        pdm[i] = u > d && u > 0 ? u : 0; mdm[i] = d > u && d > 0 ? d : 0;
      }
      const tr = rma(trueRange(bars), p.len), sp = rma(pdm, p.len), sm = rma(mdm, p.len);
      const pdi = sp.map((v, i) => (100 * v) / tr[i]), mdi = sm.map((v, i) => (100 * v) / tr[i]);
      const dx = pdi.map((v, i) => (v + mdi[i] === 0 ? 0 : (100 * Math.abs(v - mdi[i])) / (v + mdi[i])));
      return { plots: [
        { type: 'line', values: pdi, color: '#26a69a', width: 1.5, name: '+DI' },
        { type: 'line', values: mdi, color: '#ef5350', width: 1.5, name: '−DI' },
        { type: 'line', values: rma(dx, p.smooth), color: '#f5a524', width: 2, name: 'ADX' },
      ] };
    },
  };
  IND.willr = {
    name: 'Williams %R', desc: K.t('Kapanışın son N bar aralığındaki konumu (−100…0)'), overlay: false,
    range: [-100, 0], levels: () => [-20, -50, -80], band: () => [-80, -20],
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 14, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#c86bfa' }],
    title: (p) => `%R ${p.len}`,
    calc(bars, p) {
      const hh = highest(bars.map((b) => b.h), p.len), ll = lowest(bars.map((b) => b.l), p.len);
      return { plots: [{ type: 'line', values: bars.map((b, i) => (hh[i] - ll[i] === 0 ? -50 : (-100 * (hh[i] - b.c)) / (hh[i] - ll[i]))), color: p.color, width: 1.5, name: '%R' }] };
    },
  };
  IND.mfi = {
    name: K.t('Para Akışı Endeksi (MFI)'), desc: K.t('Hacim ağırlıklı RSI'), overlay: false,
    range: [0, 100], levels: () => [80, 50, 20], band: () => [20, 80],
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 14, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#22c1c3' }],
    title: (p) => `MFI ${p.len}`,
    calc(bars, p) {
      const n = bars.length, tp = src(bars, 'hlc3'), pos = new Array(n).fill(0), neg = new Array(n).fill(0);
      for (let i = 1; i < n; i++) { const f = tp[i] * bars[i].v; if (tp[i] > tp[i - 1]) pos[i] = f; else if (tp[i] < tp[i - 1]) neg[i] = f; }
      const sp = sum(pos, p.len), sn = sum(neg, p.len);
      return { plots: [{ type: 'line', values: sp.map((v, i) => (sn[i] === 0 ? 100 : 100 - 100 / (1 + v / sn[i]))), color: p.color, width: 1.5, name: 'MFI' }] };
    },
  };
  IND.obv = {
    name: K.t('Denge Hacmi (OBV)'), desc: K.t('Yön ile işaretlenmiş kümülatif hacim'), overlay: false,
    params: [{ k: 'ma', label: K.t('MA uzunluğu (0 = kapalı)'), type: 'int', def: 20, min: 0 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#4f8cff' }],
    title: () => 'OBV',
    calc(bars, p) {
      const out = new Array(bars.length);
      let s = 0;
      for (let i = 0; i < bars.length; i++) { if (i > 0) s += bars[i].c > bars[i - 1].c ? bars[i].v : bars[i].c < bars[i - 1].c ? -bars[i].v : 0; out[i] = s; }
      const plots = [{ type: 'line', values: out, color: p.color, width: 1.5, name: 'OBV', fmt: 'vol' }];
      if (p.ma > 0) plots.push({ type: 'line', values: sma(out, p.ma), color: '#f5a524', width: 1, name: 'MA', fmt: 'vol' });
      return { plots };
    },
  };
  IND.cmf = {
    name: K.t('Chaikin Para Akışı (CMF)'), desc: K.t('Birikim/dağıtım baskısı'), overlay: false, levels: () => [0],
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 20, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#26a69a' }],
    title: (p) => `CMF ${p.len}`,
    calc(bars, p) {
      const mfv = bars.map((b) => (b.h === b.l ? 0 : ((b.c - b.l - (b.h - b.c)) / (b.h - b.l)) * b.v));
      const a = sum(mfv, p.len), v = sum(bars.map((b) => b.v), p.len);
      const vals = a.map((x, i) => (v[i] ? x / v[i] : 0));
      return { plots: [{ type: 'hist', values: vals, colors: vals.map((x) => (x >= 0 ? K.hexA('#26a69a', 0.7) : K.hexA('#ef5350', 0.7))), name: 'CMF' }, { type: 'line', values: vals, color: p.color, width: 1, name: '' }] };
    },
  };
  IND.ao = {
    name: K.t('Awesome Osilatör (AO)'), desc: K.t('hl2 üzerinde 5 ve 34 bar SMA farkı'), overlay: false, levels: () => [0],
    params: [{ k: 'fast', label: K.t('Hızlı'), type: 'int', def: 5, min: 1 }, { k: 'slow', label: K.t('Yavaş'), type: 'int', def: 34, min: 2 }],
    title: () => 'AO',
    calc(bars, p) {
      const m = src(bars, 'hl2'), f = sma(m, p.fast), s = sma(m, p.slow), v = f.map((x, i) => x - s[i]);
      return { plots: [{ type: 'hist', values: v, colors: v.map((x, i) => (i > 0 && x >= v[i - 1] ? '#26a69a' : '#ef5350')), name: 'AO' }] };
    },
  };
  IND.roc = {
    name: K.t('Değişim Oranı (ROC)'), desc: K.t('Fiyatın N bar önceye göre yüzde değişimi'), overlay: false, levels: () => [0],
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 9, min: 1 }, { k: 'color', label: K.t('Renk'), type: 'color', def: '#4f8cff' }],
    title: (p) => `ROC ${p.len}`,
    calc: (bars, p) => ({ plots: [{ type: 'line', values: bars.map((b, i) => (i >= p.len ? ((b.c - bars[i - p.len].c) / bars[i - p.len].c) * 100 : NaN)), color: p.color, width: 1.5, name: 'ROC' }] }),
  };
  IND.aroon = {
    name: 'Aroon', desc: K.t('Son zirve / dipten bu yana geçen süreye göre trend'), overlay: false, range: [0, 100], levels: () => [70, 30],
    params: [{ k: 'len', label: K.t('Uzunluk'), type: 'int', def: 14, min: 1 }],
    title: (p) => K.t('Aroon {0}', p.len),
    calc(bars, p) {
      const n = bars.length, up = nans(n), dn = nans(n);
      for (let i = p.len; i < n; i++) {
        let hi = i, lo = i;
        for (let j = i - p.len; j <= i; j++) { if (bars[j].h >= bars[hi].h) hi = j; if (bars[j].l <= bars[lo].l) lo = j; }
        up[i] = (100 * (p.len - (i - hi))) / p.len; dn[i] = (100 * (p.len - (i - lo))) / p.len;
      }
      return { plots: [{ type: 'line', values: up, color: '#26a69a', width: 1.5, name: K.t('Yukarı') }, { type: 'line', values: dn, color: '#ef5350', width: 1.5, name: K.t('Aşağı') }] };
    },
  };

  K.IND = IND;
  K.defaultParams = function (id) {
    const p = {};
    IND[id].params.forEach((x) => { p[x.k] = x.def; });
    return p;
  };
})(window.K);
