/* Kandil — ek göstergeler (ortalamalar, trend, osilatörler, hacim/oynaklık) */
(function (K) {
  'use strict';

  const { src, sma, ema, rma, stdev, highest, lowest, trueRange, rsi, wma } = K.ta;
  const IND = K.IND;
  const nans = (n) => new Array(n).fill(NaN);
  const ok = (v) => v === v && v != null && isFinite(v);
  const SRC_OPTS = [['close', K.t('Kapanış')], ['open', K.t('Açılış')], ['high', K.t('Yüksek')], ['low', K.t('Düşük')], ['hl2', 'hl2'], ['hlc3', 'hlc3'], ['ohlc4', 'ohlc4']];
  const P = {
    len: (def, min) => ({ k: 'len', label: K.t('Uzunluk'), type: 'int', def, min: min || 1 }),
    src: () => ({ k: 'src', label: K.t('Kaynak'), type: 'select', def: 'close', options: SRC_OPTS }),
    color: (def, k, label) => ({ k: k || 'color', label: label || K.t('Renk'), type: 'color', def }),
    width: () => ({ k: 'width', label: K.t('Kalınlık'), type: 'int', def: 2, min: 1, max: 5 }),
    int: (k, label, def, min, max) => ({ k, label, type: 'int', def, min, max }),
    num: (k, label, def, min, max, step) => ({ k, label, type: 'float', def, min, max, step }),
  };
  // kayan toplam (NaN içeren pencere NaN döner)
  function sum(a, n) {
    const out = nans(a.length);
    let s = 0, bad = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      if (ok(v)) s += v; else bad++;
      if (i >= n) { const o = a[i - n]; if (ok(o)) s -= o; else bad--; }
      if (i >= n - 1 && !bad) out[i] = s;
    }
    return out;
  }
  const diff = (a, b) => a.map((v, i) => v - b[i]);
  const shift = (a, k) => a.map((_, i) => (i >= k ? a[i - k] : NaN));
  const roc = (a, n) => a.map((v, i) => (i >= n && a[i - n] ? ((v - a[i - n]) / a[i - n]) * 100 : NaN));
  // NaN başlangıçlı diziye EMA (ilk geçerli değerden başlar)
  const emaN = (a, n) => ema(a, n);
  // doğrusal regresyon: son n değerin uç noktası (offset = 0) ve eğim
  function linreg(a, n) {
    const out = nans(a.length), slope = nans(a.length);
    const sx = (n * (n - 1)) / 2, sxx = ((n - 1) * n * (2 * n - 1)) / 6, den = n * sxx - sx * sx;
    for (let i = n - 1; i < a.length; i++) {
      let sy = 0, sxy = 0, bad = false;
      for (let j = 0; j < n; j++) { const v = a[i - n + 1 + j]; if (!ok(v)) { bad = true; break; } sy += v; sxy += j * v; }
      if (bad) continue;
      const m = (n * sxy - sx * sy) / den, b = (sy - m * sx) / n;
      out[i] = b + m * (n - 1); slope[i] = m;
    }
    return { out, slope };
  }
  const line = (values, color, name, width, extra) => Object.assign({ type: 'line', values, color, width: width || 1.5, name }, extra || {});
  const hist = (values, name, up, dn) => ({ type: 'hist', values, colors: values.map((v) => K.hexA(v >= 0 ? up || '#26a69a' : dn || '#ef5350', 0.75)), name });

  // ================= Ortalamalar =================
  IND.dema = {
    cat: 'ma', name: K.t('Çift Üssel Hareketli Ortalama (DEMA)'), desc: K.t('Gecikmeyi azaltmak için iki EMA birleşimi'), overlay: true,
    params: [P.len(20), P.src(), P.color('#38bdf8'), P.width()], title: (p) => `DEMA ${p.len}`,
    calc(bars, p) { const e1 = ema(src(bars, p.src), p.len), e2 = emaN(e1, p.len); return { plots: [line(e1.map((v, i) => 2 * v - e2[i]), p.color, 'DEMA', p.width)] }; },
  };
  IND.tema = {
    cat: 'ma', name: K.t('Üçlü Üssel Hareketli Ortalama (TEMA)'), desc: K.t('Üç katmanlı EMA ile daha da az gecikme'), overlay: true,
    params: [P.len(20), P.src(), P.color('#f472b6'), P.width()], title: (p) => `TEMA ${p.len}`,
    calc(bars, p) { const e1 = ema(src(bars, p.src), p.len), e2 = emaN(e1, p.len), e3 = emaN(e2, p.len); return { plots: [line(e1.map((v, i) => 3 * v - 3 * e2[i] + e3[i]), p.color, 'TEMA', p.width)] }; },
  };
  IND.smma = {
    cat: 'ma', name: K.t('Düzeltilmiş Hareketli Ortalama (SMMA)'), desc: K.t('Wilder yumuşatmalı yavaş ortalama'), overlay: true,
    params: [P.len(7), P.src(), P.color('#fbbf24'), P.width()], title: (p) => `SMMA ${p.len}`,
    calc: (bars, p) => ({ plots: [line(rma(src(bars, p.src), p.len), p.color, 'SMMA', p.width)] }),
  };
  IND.kama = {
    cat: 'ma', name: K.t('Kaufman Uyarlanabilir Ortalama (KAMA)'), desc: K.t('Trendde hızlanan, yatayda yavaşlayan ortalama'), overlay: true,
    params: [P.len(10), P.int('fast', K.t('Hızlı'), 2, 1), P.int('slow', K.t('Yavaş'), 30, 2), P.color('#a78bfa'), P.width()], title: (p) => `KAMA ${p.len} ${p.fast} ${p.slow}`,
    calc(bars, p) {
      const c = src(bars, 'close'), out = nans(c.length), fs = 2 / (p.fast + 1), ss = 2 / (p.slow + 1);
      for (let i = p.len; i < c.length; i++) {
        let vol = 0;
        for (let j = i - p.len + 1; j <= i; j++) vol += Math.abs(c[j] - c[j - 1]);
        const er = vol ? Math.abs(c[i] - c[i - p.len]) / vol : 0, sc = Math.pow(er * (fs - ss) + ss, 2);
        const prev = ok(out[i - 1]) ? out[i - 1] : c[i - 1];
        out[i] = prev + sc * (c[i] - prev);
      }
      return { plots: [line(out, p.color, 'KAMA', p.width)] };
    },
  };
  IND.alma = {
    cat: 'ma', name: K.t('Arnaud Legoux Ortalaması (ALMA)'), desc: K.t('Gauss ağırlıklı, düzgün ve az gecikmeli ortalama'), overlay: true,
    params: [P.len(9, 2), P.num('off', K.t('Kaydırma'), 0.85, 0, 1, 0.05), P.num('sigma', K.t('Sigma'), 6, 1, 20, 0.5), P.color('#34d399'), P.width()], title: (p) => `ALMA ${p.len}`,
    calc(bars, p) {
      const c = src(bars, 'close'), n = p.len, m = p.off * (n - 1), s = n / p.sigma, w = [];
      let ws = 0;
      for (let j = 0; j < n; j++) { const x = Math.exp(-((j - m) * (j - m)) / (2 * s * s)); w.push(x); ws += x; }
      const out = nans(c.length);
      for (let i = n - 1; i < c.length; i++) { let a = 0; for (let j = 0; j < n; j++) a += w[j] * c[i - n + 1 + j]; out[i] = a / ws; }
      return { plots: [line(out, p.color, 'ALMA', p.width)] };
    },
  };
  IND.lsma = {
    cat: 'ma', name: K.t('En Küçük Kareler Ortalaması (LSMA)'), desc: K.t('Doğrusal regresyon eğrisinin son değeri'), overlay: true,
    params: [P.len(25, 2), P.src(), P.color('#60a5fa'), P.width()], title: (p) => `LSMA ${p.len}`,
    calc: (bars, p) => ({ plots: [line(linreg(src(bars, p.src), p.len).out, p.color, 'LSMA', p.width)] }),
  };
  IND.mcginley = {
    cat: 'ma', name: K.t('McGinley Dinamik'), desc: K.t('Piyasa hızına kendini ayarlayan ortalama'), overlay: true,
    params: [P.len(14), P.color('#fb923c'), P.width()], title: (p) => K.t('McGinley {0}', p.len),
    calc(bars, p) {
      const c = src(bars, 'close'), e = ema(c, p.len), out = nans(c.length);
      for (let i = 0; i < c.length; i++) {
        const prev = out[i - 1];
        if (!ok(prev)) { out[i] = e[i]; continue; }
        const r = c[i] / prev;
        out[i] = prev + (c[i] - prev) / (p.len * Math.pow(r, 4));
      }
      return { plots: [line(out, p.color, 'MD', p.width)] };
    },
  };
  IND.zlema = {
    cat: 'ma', name: K.t('Sıfır Gecikmeli EMA (ZLEMA)'), desc: K.t('Gecikme kadar ileri düzeltilmiş fiyata EMA'), overlay: true,
    params: [P.len(20), P.src(), P.color('#2dd4bf'), P.width()], title: (p) => `ZLEMA ${p.len}`,
    calc(bars, p) { const a = src(bars, p.src), lag = Math.floor((p.len - 1) / 2); return { plots: [line(ema(a.map((v, i) => (i >= lag ? 2 * v - a[i - lag] : NaN)), p.len), p.color, 'ZLEMA', p.width)] }; },
  };
  IND.t3 = {
    cat: 'ma', name: K.t('Tillson T3'), desc: K.t('Altı katlı EMA ile çok düzgün ortalama'), overlay: true,
    params: [P.len(5), P.num('v', K.t('Hacim faktörü'), 0.7, 0, 1, 0.05), P.color('#e879f9'), P.width()], title: (p) => `T3 ${p.len} ${p.v}`,
    calc(bars, p) {
      const e1 = ema(src(bars, 'close'), p.len), e2 = emaN(e1, p.len), e3 = emaN(e2, p.len), e4 = emaN(e3, p.len), e5 = emaN(e4, p.len), e6 = emaN(e5, p.len);
      const a = p.v, c1 = -a * a * a, c2 = 3 * a * a + 3 * a * a * a, c3 = -6 * a * a - 3 * a - 3 * a * a * a, c4 = 1 + 3 * a + a * a * a + 3 * a * a;
      return { plots: [line(e6.map((v, i) => c1 * v + c2 * e5[i] + c3 * e4[i] + c4 * e3[i]), p.color, 'T3', p.width)] };
    },
  };
  IND.macross = {
    cat: 'ma', name: K.t('Hareketli Ortalama Kesişimi'), desc: K.t('Hızlı ve yavaş ortalama; kesişimler noktayla işaretlenir'), overlay: true,
    params: [
      P.int('fast', K.t('Hızlı'), 9, 1), P.int('slow', K.t('Yavaş'), 21, 2),
      { k: 'type', label: K.t('Tür'), type: 'select', def: 'ema', options: [['ema', 'EMA'], ['sma', 'SMA'], ['wma', 'WMA']] },
      P.color('#26a69a', 'fc', K.t('Hızlı renk')), P.color('#ef5350', 'sc', K.t('Yavaş renk')),
    ],
    title: (p) => `${p.type.toUpperCase()} ${p.fast} × ${p.slow}`,
    calc(bars, p) {
      const c = src(bars, 'close'), f = { ema, sma, wma }[p.type] || ema, a = f(c, p.fast), b = f(c, p.slow);
      const x = nans(c.length), col = new Array(c.length);
      for (let i = 1; i < c.length; i++) {
        if (!ok(a[i]) || !ok(b[i]) || !ok(a[i - 1]) || !ok(b[i - 1])) continue;
        if (a[i - 1] <= b[i - 1] && a[i] > b[i]) { x[i] = a[i]; col[i] = '#26a69a'; }
        else if (a[i - 1] >= b[i - 1] && a[i] < b[i]) { x[i] = a[i]; col[i] = '#ef5350'; }
      }
      return { plots: [line(a, p.fc, K.t('Hızlı'), 1.5), line(b, p.sc, K.t('Yavaş'), 1.5), { type: 'dots', values: x, colors: col, name: '' }] };
    },
  };

  // ================= Trend & kanallar =================
  IND.env = {
    cat: 'trend', name: K.t('Zarf (Envelope)'), desc: K.t('Ortalamanın yüzde olarak üstü ve altı'), overlay: true,
    params: [P.len(20), P.num('pct', K.t('Yüzde'), 2.5, 0.1, 50, 0.1), P.color('#4f8cff')], title: (p) => `ENV ${p.len} ${p.pct}%`,
    calc(bars, p) {
      const m = sma(src(bars, 'close'), p.len), k = p.pct / 100;
      return { plots: [line(m.map((v) => v * (1 + k)), p.color, K.t('Üst'), 1), line(m, K.hexA(p.color, 0.6), K.t('Orta'), 1), line(m.map((v) => v * (1 - k)), p.color, K.t('Alt'), 1)], fills: [{ a: 0, b: 2, color: K.hexA(p.color, 0.06) }] };
    },
  };
  IND.linreg = {
    cat: 'trend', name: K.t('Doğrusal Regresyon Kanalı'), desc: K.t('Son N barın regresyon doğrusu ve ± standart sapma kanalı'), overlay: true,
    params: [P.len(100, 5), P.num('dev', K.t('Sapma'), 2, 0.1, 5, 0.1), P.color('#4f8cff')], title: (p) => K.t('Regresyon {0}', p.len),
    calc(bars, p) {
      const n = bars.length, L = Math.min(p.len, n), mid = nans(n), up = nans(n), dn = nans(n);
      if (L >= 2) {
        const c = src(bars, 'close'), i0 = n - L;
        let sx = 0, sy = 0, sxy = 0, sxx = 0;
        for (let j = 0; j < L; j++) { const y = c[i0 + j]; sx += j; sy += y; sxy += j * y; sxx += j * j; }
        const m = (L * sxy - sx * sy) / (L * sxx - sx * sx), b = (sy - m * sx) / L;
        let dv = 0;
        for (let j = 0; j < L; j++) { const d = c[i0 + j] - (b + m * j); dv += d * d; }
        const sd = Math.sqrt(dv / L) * p.dev;
        for (let j = 0; j < L; j++) { const y = b + m * j; mid[i0 + j] = y; up[i0 + j] = y + sd; dn[i0 + j] = y - sd; }
      }
      return { plots: [line(up, p.color, K.t('Üst'), 1), line(mid, K.hexA(p.color, 0.7), K.t('Orta'), 1, { dash: true }), line(dn, p.color, K.t('Alt'), 1)], fills: [{ a: 0, b: 2, color: K.hexA(p.color, 0.07) }] };
    },
  };
  IND.zigzag = {
    cat: 'trend', name: 'ZigZag', desc: K.t('Belirli yüzdeden küçük hareketleri süzerek tepe ve dipleri birleştirir'), overlay: true,
    params: [P.num('dev', K.t('Sapma %'), 5, 0.1, 50, 0.1), P.color('#f5a524'), P.width()], title: (p) => `ZigZag ${p.dev}%`,
    calc(bars, p) {
      const n = bars.length, out = nans(n), piv = [];
      if (n) {
        let dir = 0, ei = 0, ev = bars[0].c;
        for (let i = 1; i < n; i++) {
          const h = bars[i].h, l = bars[i].l;
          if (dir >= 0 && h > ev) { if (dir === 0 && piv.length === 0) piv.push([0, bars[0].l]); ev = h; ei = i; dir = 1; }
          if (dir <= 0 && l < ev) { if (dir === 0 && piv.length === 0) piv.push([0, bars[0].h]); ev = l; ei = i; dir = -1; }
          if (dir === 1 && l <= ev * (1 - p.dev / 100)) { piv.push([ei, ev]); dir = -1; ev = l; ei = i; }
          else if (dir === -1 && h >= ev * (1 + p.dev / 100)) { piv.push([ei, ev]); dir = 1; ev = h; ei = i; }
        }
        piv.push([ei, ev]);
        for (let k = 1; k < piv.length; k++) {
          const [a, va] = piv[k - 1], [b, vb] = piv[k];
          for (let i = a; i <= b; i++) out[i] = b === a ? vb : va + ((vb - va) * (i - a)) / (b - a);
        }
      }
      return { plots: [line(out, p.color, 'ZigZag', p.width)] };
    },
  };
  IND.chandelier = {
    cat: 'trend', name: K.t('Chandelier Çıkışı'), desc: K.t('ATR tabanlı iz süren stop seviyesi'), overlay: true,
    params: [P.len(22), P.num('mult', K.t('Çarpan'), 3, 0.5, 10, 0.5)], title: (p) => K.t('Chandelier {0} {1}', p.len, p.mult),
    calc(bars, p) {
      const n = bars.length, atr = rma(trueRange(bars), p.len), hh = highest(bars.map((b) => b.h), p.len), ll = lowest(bars.map((b) => b.l), p.len);
      const out = nans(n), col = new Array(n);
      let dir = 1, ls = NaN, ss = NaN;
      for (let i = 0; i < n; i++) {
        if (!ok(atr[i]) || !ok(hh[i])) continue;
        let l = hh[i] - atr[i] * p.mult, s = ll[i] + atr[i] * p.mult;
        if (ok(ls) && bars[i - 1].c > ls) l = Math.max(l, ls);
        if (ok(ss) && bars[i - 1].c < ss) s = Math.min(s, ss);
        if (bars[i].c > ss) dir = 1; else if (bars[i].c < ls) dir = -1;
        ls = l; ss = s;
        out[i] = dir === 1 ? l : s; col[i] = dir === 1 ? '#26a69a' : '#ef5350';
      }
      return { plots: [{ type: 'dots', values: out, colors: col, name: K.t('Stop') }] };
    },
  };
  IND.fractals = {
    cat: 'trend', name: K.t('Williams Fraktalları'), desc: K.t('İki yanındaki barlardan yüksek tepe / düşük dip noktaları'), overlay: true,
    params: [P.int('n', K.t('Periyot'), 2, 1, 10)], title: (p) => K.t('Fraktallar {0}', p.n),
    calc(bars, p) {
      const n = bars.length, up = nans(n), dn = nans(n), k = p.n;
      for (let i = k; i < n - k; i++) {
        let isH = true, isL = true;
        for (let j = 1; j <= k; j++) {
          if (!(bars[i].h > bars[i - j].h && bars[i].h > bars[i + j].h)) isH = false;
          if (!(bars[i].l < bars[i - j].l && bars[i].l < bars[i + j].l)) isL = false;
        }
        if (isH) up[i] = bars[i].h * 1.002;
        if (isL) dn[i] = bars[i].l * 0.998;
      }
      return { plots: [{ type: 'dots', values: up, color: '#ef5350', name: K.t('Tepe') }, { type: 'dots', values: dn, color: '#26a69a', name: K.t('Dip') }] };
    },
  };

  // ================= Osilatörler =================
  IND.trix = {
    cat: 'osc', name: 'TRIX', desc: K.t('Üçlü EMA’nın yüzde değişimi'), overlay: false, levels: () => [0],
    params: [P.len(18), P.int('sig', K.t('Sinyal'), 9, 1), P.color('#4f8cff')], title: (p) => `TRIX ${p.len}`,
    calc(bars, p) {
      const e3 = emaN(emaN(ema(src(bars, 'close'), p.len), p.len), p.len), t = e3.map((v, i) => (i && ok(e3[i - 1]) ? ((v - e3[i - 1]) / e3[i - 1]) * 10000 : NaN));
      return { plots: [line(t, p.color, 'TRIX'), line(emaN(t, p.sig), '#ff7b54', K.t('Sinyal'), 1)] };
    },
  };
  IND.dpo = {
    cat: 'osc', name: K.t('Trendden Arındırılmış Fiyat Osilatörü (DPO)'), desc: K.t('Uzun trendi çıkarıp döngüleri gösterir'), overlay: false, levels: () => [0],
    params: [P.len(21, 2), P.color('#22c1c3')], title: (p) => `DPO ${p.len}`,
    calc(bars, p) { const c = src(bars, 'close'), m = sma(c, p.len), k = Math.floor(p.len / 2) + 1; return { plots: [line(c.map((v, i) => (i >= k ? c[i - k] - m[i] : NaN)), p.color, 'DPO')] }; },
  };
  IND.kst = {
    cat: 'osc', name: K.t('Know Sure Thing (KST)'), desc: K.t('Dört farklı ROC’nin ağırlıklı toplamı'), overlay: false, levels: () => [0],
    params: [P.int('sig', K.t('Sinyal'), 9, 1)], title: () => 'KST',
    calc(bars, p) {
      const c = src(bars, 'close');
      const r1 = sma(roc(c, 10), 10), r2 = sma(roc(c, 15), 10), r3 = sma(roc(c, 20), 10), r4 = sma(roc(c, 30), 15);
      const k = r1.map((v, i) => v + 2 * r2[i] + 3 * r3[i] + 4 * r4[i]);
      return { plots: [line(k, '#26a69a', 'KST'), line(sma(k, p.sig), '#ef5350', K.t('Sinyal'), 1)] };
    },
  };
  IND.uo = {
    cat: 'osc', name: K.t('Nihai Osilatör (Ultimate)'), desc: K.t('Üç farklı periyottaki alım baskısının ağırlıklı ortalaması'), overlay: false,
    range: [0, 100], levels: () => [70, 50, 30],
    params: [P.int('a', K.t('Kısa'), 7, 1), P.int('b', K.t('Orta'), 14, 1), P.int('c', K.t('Uzun'), 28, 1), P.color('#c86bfa')], title: (p) => `UO ${p.a} ${p.b} ${p.c}`,
    calc(bars, p) {
      const bp = bars.map((b, i) => b.c - Math.min(b.l, i ? bars[i - 1].c : b.l)), tr = bars.map((b, i) => Math.max(b.h, i ? bars[i - 1].c : b.h) - Math.min(b.l, i ? bars[i - 1].c : b.l));
      const av = (n) => { const s1 = sum(bp, n), s2 = sum(tr, n); return s1.map((v, i) => (s2[i] ? v / s2[i] : NaN)); };
      const A = av(p.a), B = av(p.b), C = av(p.c);
      return { plots: [line(A.map((v, i) => (100 * (4 * v + 2 * B[i] + C[i])) / 7), p.color, 'UO')] };
    },
  };
  IND.vortex = {
    cat: 'osc', name: K.t('Vortex Göstergesi'), desc: K.t('Yukarı ve aşağı trend hareketlerinin oranı (VI+ / VI−)'), overlay: false, levels: () => [1],
    params: [P.len(14, 2)], title: (p) => `VI ${p.len}`,
    calc(bars, p) {
      const vp = bars.map((b, i) => (i ? Math.abs(b.h - bars[i - 1].l) : NaN)), vm = bars.map((b, i) => (i ? Math.abs(b.l - bars[i - 1].h) : NaN));
      const tr = sum(trueRange(bars), p.len), sp = sum(vp, p.len), sm = sum(vm, p.len);
      return { plots: [line(sp.map((v, i) => v / tr[i]), '#26a69a', 'VI+'), line(sm.map((v, i) => v / tr[i]), '#ef5350', 'VI−')] };
    },
  };
  IND.chop = {
    cat: 'osc', name: K.t('Dalgalanma Endeksi (Choppiness)'), desc: K.t('Piyasanın trendde mi yatayda mı olduğunu ölçer'), overlay: false,
    range: [0, 100], levels: () => [61.8, 38.2], band: () => [38.2, 61.8],
    params: [P.len(14, 2), P.color('#f5a524')], title: (p) => `CHOP ${p.len}`,
    calc(bars, p) {
      const s = sum(trueRange(bars), p.len), hh = highest(bars.map((b) => b.h), p.len), ll = lowest(bars.map((b) => b.l), p.len);
      return { plots: [line(s.map((v, i) => (hh[i] - ll[i] > 0 ? (100 * Math.log10(v / (hh[i] - ll[i]))) / Math.log10(p.len) : NaN)), p.color, 'CHOP')] };
    },
  };
  IND.mass = {
    cat: 'osc', name: K.t('Kütle Endeksi (Mass Index)'), desc: K.t('Aralık genişlemesinden dönüş sinyali'), overlay: false, levels: () => [27, 26.5],
    params: [P.len(25, 2), P.color('#4f8cff')], title: (p) => `Mass ${p.len}`,
    calc(bars, p) { const r = bars.map((b) => b.h - b.l), e1 = ema(r, 9), e2 = emaN(e1, 9); return { plots: [line(sum(e1.map((v, i) => v / e2[i]), p.len), p.color, 'Mass')] }; },
  };
  IND.coppock = {
    cat: 'osc', name: K.t('Coppock Eğrisi'), desc: K.t('Uzun vadeli dip sinyali için ROC toplamının WMA’sı'), overlay: false, levels: () => [0],
    params: [P.int('w', K.t('WMA uzunluğu'), 10, 1), P.int('l', K.t('Uzun ROC'), 14, 1), P.int('s', K.t('Kısa ROC'), 11, 1)], title: (p) => `Coppock ${p.w} ${p.l} ${p.s}`,
    calc(bars, p) { const c = src(bars, 'close'), a = roc(c, p.l), b = roc(c, p.s), v = wma(a.map((x, i) => x + b[i]), p.w); return { plots: [hist(v, 'Coppock')] }; },
  };
  IND.cmo = {
    cat: 'osc', name: K.t('Chande Momentum Osilatörü (CMO)'), desc: K.t('Yükseliş ve düşüş toplamlarının farkı'), overlay: false, range: [-100, 100], levels: () => [50, 0, -50],
    params: [P.len(9, 2), P.color('#22c1c3')], title: (p) => `CMO ${p.len}`,
    calc(bars, p) {
      const c = src(bars, 'close'), u = c.map((v, i) => (i ? Math.max(0, v - c[i - 1]) : NaN)), d = c.map((v, i) => (i ? Math.max(0, c[i - 1] - v) : NaN));
      const su = sum(u, p.len), sd = sum(d, p.len);
      return { plots: [line(su.map((v, i) => (v + sd[i] ? (100 * (v - sd[i])) / (v + sd[i]) : 0)), p.color, 'CMO')] };
    },
  };
  IND.mom = {
    cat: 'osc', name: K.t('Momentum'), desc: K.t('Fiyatın N bar önceki fiyattan farkı'), overlay: false, levels: () => [0],
    params: [P.len(10), P.src(), P.color('#4f8cff')], title: (p) => `MOM ${p.len}`,
    calc(bars, p) { const c = src(bars, p.src); return { plots: [line(c.map((v, i) => (i >= p.len ? v - c[i - p.len] : NaN)), p.color, 'MOM')] }; },
  };
  IND.elder = {
    cat: 'osc', name: K.t('Elder Ray (Boğa / Ayı Gücü)'), desc: K.t('Yüksek ve düşüğün EMA’ya uzaklığı'), overlay: false, levels: () => [0],
    params: [P.len(13)], title: (p) => `Elder Ray ${p.len}`,
    calc(bars, p) {
      const e = ema(src(bars, 'close'), p.len);
      return { plots: [hist(bars.map((b, i) => b.h - e[i]), K.t('Boğa gücü')), line(bars.map((b, i) => b.l - e[i]), '#ef5350', K.t('Ayı gücü'), 1.5)] };
    },
  };
  IND.fisher = {
    cat: 'osc', name: K.t('Fisher Dönüşümü'), desc: K.t('Fiyatı normal dağılıma çevirerek dönüşleri belirginleştirir'), overlay: false, levels: () => [1.5, 0, -1.5],
    params: [P.len(9, 2)], title: (p) => `Fisher ${p.len}`,
    calc(bars, p) {
      const n = bars.length, m = src(bars, 'hl2'), hh = highest(m, p.len), ll = lowest(m, p.len), f = nans(n), tr = nans(n);
      let v = 0, fp = 0;
      for (let i = 0; i < n; i++) {
        if (!ok(hh[i])) continue;
        const r = hh[i] - ll[i];
        v = 0.66 * ((r ? (m[i] - ll[i]) / r : 0.5) - 0.5) + 0.67 * v;
        v = Math.max(-0.999, Math.min(0.999, v));
        const x = 0.5 * Math.log((1 + v) / (1 - v)) + 0.5 * fp;
        tr[i] = fp; f[i] = x; fp = x;
      }
      return { plots: [line(f, '#4f8cff', 'Fisher'), line(tr, '#ff7b54', K.t('Tetik'), 1)] };
    },
  };
  IND.rvi = {
    cat: 'osc', name: K.t('Göreceli Canlılık Endeksi (RVI)'), desc: K.t('Kapanışın açılışa göre gücü'), overlay: false, levels: () => [0],
    params: [P.len(10)], title: (p) => `RVI ${p.len}`,
    calc(bars, p) {
      const n = bars.length, num = nans(n), den = nans(n);
      for (let i = 3; i < n; i++) {
        const co = (k) => bars[i - k].c - bars[i - k].o, hl = (k) => bars[i - k].h - bars[i - k].l;
        num[i] = (co(0) + 2 * co(1) + 2 * co(2) + co(3)) / 6; den[i] = (hl(0) + 2 * hl(1) + 2 * hl(2) + hl(3)) / 6;
      }
      const sn = sum(num, p.len), sd = sum(den, p.len), r = sn.map((v, i) => (sd[i] ? v / sd[i] : NaN));
      const sg = r.map((v, i) => (i >= 3 ? (v + 2 * r[i - 1] + 2 * r[i - 2] + r[i - 3]) / 6 : NaN));
      return { plots: [line(r, '#26a69a', 'RVI'), line(sg, '#ef5350', K.t('Sinyal'), 1)] };
    },
  };
  IND.ppo = {
    cat: 'osc', name: K.t('Yüzde Fiyat Osilatörü (PPO)'), desc: K.t('MACD’nin yüzde olarak ifadesi'), overlay: false, levels: () => [0],
    params: [P.int('fast', K.t('Hızlı'), 12, 1), P.int('slow', K.t('Yavaş'), 26, 2), P.int('sig', K.t('Sinyal'), 9, 1)], title: (p) => `PPO ${p.fast} ${p.slow} ${p.sig}`,
    calc(bars, p) {
      const c = src(bars, 'close'), f = ema(c, p.fast), s = ema(c, p.slow), v = f.map((x, i) => ((x - s[i]) / s[i]) * 100), sg = emaN(v, p.sig);
      return { plots: [hist(v.map((x, i) => x - sg[i]), K.t('Histogram')), line(v, '#4f8cff', 'PPO'), line(sg, '#ff7b54', K.t('Sinyal'), 1)] };
    },
  };
  IND.tsi = {
    cat: 'osc', name: K.t('Gerçek Güç Endeksi (TSI)'), desc: K.t('Çift yumuşatılmış momentum'), overlay: false, levels: () => [0],
    params: [P.int('long', K.t('Uzun'), 25, 1), P.int('short', K.t('Kısa'), 13, 1), P.int('sig', K.t('Sinyal'), 13, 1)], title: (p) => `TSI ${p.long} ${p.short}`,
    calc(bars, p) {
      const c = src(bars, 'close'), pc = c.map((v, i) => (i ? v - c[i - 1] : NaN));
      const a = emaN(emaN(pc, p.long), p.short), b = emaN(emaN(pc.map(Math.abs), p.long), p.short), t = a.map((v, i) => (b[i] ? (100 * v) / b[i] : NaN));
      return { plots: [line(t, '#4f8cff', 'TSI'), line(emaN(t, p.sig), '#ff7b54', K.t('Sinyal'), 1)] };
    },
  };
  IND.bbpct = {
    cat: 'osc', name: K.t('Bollinger %B'), desc: K.t('Fiyatın Bollinger bantları içindeki konumu'), overlay: false, levels: () => [1, 0.5, 0], band: () => [0, 1],
    params: [P.len(20), P.num('mult', K.t('Çarpan'), 2, 0.5, 5, 0.1), P.color('#22c1c3')], title: (p) => `%B ${p.len} ${p.mult}`,
    calc(bars, p) { const c = src(bars, 'close'), m = sma(c, p.len), sd = stdev(c, p.len, m); return { plots: [line(c.map((v, i) => (sd[i] ? (v - (m[i] - p.mult * sd[i])) / (2 * p.mult * sd[i]) : NaN)), p.color, '%B')] }; },
  };
  IND.bbw = {
    cat: 'vol', name: K.t('Bollinger Bant Genişliği'), desc: K.t('Bantlar arası mesafe / orta bant (sıkışma göstergesi)'), overlay: false,
    params: [P.len(20), P.num('mult', K.t('Çarpan'), 2, 0.5, 5, 0.1), P.color('#4f8cff')], title: (p) => `BBW ${p.len} ${p.mult}`,
    calc(bars, p) { const c = src(bars, 'close'), m = sma(c, p.len), sd = stdev(c, p.len, m); return { plots: [line(m.map((v, i) => (v ? (2 * p.mult * sd[i] * 100) / v : NaN)), p.color, 'BBW')] }; },
  };
  IND.bop = {
    cat: 'osc', name: K.t('Güç Dengesi (BOP)'), desc: K.t('Alıcı ve satıcı gücünün dengesi'), overlay: false, levels: () => [0], range: [-1, 1],
    params: [P.len(14)], title: (p) => `BOP ${p.len}`,
    calc(bars, p) { const r = bars.map((b) => (b.h - b.l ? (b.c - b.o) / (b.h - b.l) : 0)); return { plots: [hist(sma(r, p.len), 'BOP')] }; },
  };

  // ================= Hacim & oynaklık =================
  const adl = (bars) => { let s = 0; return bars.map((b) => { s += b.h === b.l ? 0 : ((b.c - b.l - (b.h - b.c)) / (b.h - b.l)) * b.v; return s; }); };
  IND.adl = {
    cat: 'vol', name: K.t('Birikim / Dağıtım Çizgisi (A/D)'), desc: K.t('Kapanışın aralıktaki konumuna göre kümülatif hacim'), overlay: false,
    params: [P.color('#26a69a')], title: () => 'A/D', calc: (bars, p) => ({ plots: [line(adl(bars), p.color, 'A/D', 1.5, { fmt: 'vol' })] }),
  };
  IND.chosc = {
    cat: 'vol', name: K.t('Chaikin Osilatörü'), desc: K.t('A/D çizgisinin hızlı ve yavaş EMA farkı'), overlay: false, levels: () => [0],
    params: [P.int('fast', K.t('Hızlı'), 3, 1), P.int('slow', K.t('Yavaş'), 10, 2)], title: (p) => `Chaikin ${p.fast} ${p.slow}`,
    calc(bars, p) { const a = adl(bars), v = diff(ema(a, p.fast), ema(a, p.slow)); return { plots: [line(v, '#c86bfa', 'Chaikin', 1.5, { fmt: 'vol' })] }; },
  };
  IND.eom = {
    cat: 'vol', name: K.t('Hareket Kolaylığı (EOM)'), desc: K.t('Fiyatın hacme göre ne kadar kolay hareket ettiği'), overlay: false, levels: () => [0],
    params: [P.len(14), P.color('#22c1c3')], title: (p) => `EOM ${p.len}`,
    calc(bars, p) {
      const r = bars.map((b, i) => (i && b.v && b.h !== b.l ? ((((b.h + b.l) / 2 - (bars[i - 1].h + bars[i - 1].l) / 2) * (b.h - b.l)) / b.v) * 1e4 : i ? 0 : NaN));
      return { plots: [line(sma(r, p.len), p.color, 'EOM')] };
    },
  };
  IND.force = {
    cat: 'vol', name: K.t('Kuvvet Endeksi (Force)'), desc: K.t('Fiyat değişimi × hacim'), overlay: false, levels: () => [0],
    params: [P.len(13)], title: (p) => `Force ${p.len}`,
    calc(bars, p) { const f = bars.map((b, i) => (i ? (b.c - bars[i - 1].c) * b.v : NaN)); return { plots: [line(ema(f, p.len), '#ef5350', 'Force', 1.5, { fmt: 'vol' })] }; },
  };
  IND.pvt = {
    cat: 'vol', name: K.t('Fiyat Hacim Trendi (PVT)'), desc: K.t('Yüzde fiyat değişimiyle ağırlıklı kümülatif hacim'), overlay: false,
    params: [P.color('#4f8cff')], title: () => 'PVT',
    calc(bars, p) { let s = 0; return { plots: [line(bars.map((b, i) => { if (i && bars[i - 1].c) s += (b.v * (b.c - bars[i - 1].c)) / bars[i - 1].c; return s; }), p.color, 'PVT', 1.5, { fmt: 'vol' })] }; },
  };
  IND.volosc = {
    cat: 'vol', name: K.t('Hacim Osilatörü'), desc: K.t('Kısa ve uzun hacim ortalamalarının yüzde farkı'), overlay: false, levels: () => [0],
    params: [P.int('fast', K.t('Hızlı'), 5, 1), P.int('slow', K.t('Yavaş'), 10, 2)], title: (p) => `VO ${p.fast} ${p.slow}`,
    calc(bars, p) { const v = bars.map((b) => b.v), f = ema(v, p.fast), s = ema(v, p.slow); return { plots: [hist(f.map((x, i) => (s[i] ? ((x - s[i]) / s[i]) * 100 : NaN)), 'VO')] }; },
  };
  IND.hv = {
    cat: 'vol', name: K.t('Tarihsel Oynaklık'), desc: K.t('Logaritmik getirilerin yıllıklandırılmış standart sapması (%)'), overlay: false,
    params: [P.len(20, 2), P.color('#f5a524')], title: (p) => `HV ${p.len}`,
    calc(bars, p) {
      const r = bars.map((b, i) => (i && bars[i - 1].c > 0 ? Math.log(b.c / bars[i - 1].c) : NaN)), m = sma(r, p.len), sd = stdev(r, p.len, m);
      const dt = bars.length > 1 ? bars[bars.length - 1].t - bars[bars.length - 2].t : K.DAY, per = (365 * K.DAY) / Math.max(1000, dt);
      return { plots: [line(sd.map((v) => v * Math.sqrt(per) * 100), p.color, 'HV')] };
    },
  };
  IND.stddev = {
    cat: 'vol', name: K.t('Standart Sapma'), desc: K.t('Kapanışın N bar standart sapması'), overlay: false,
    params: [P.len(20, 2), P.color('#4f8cff')], title: (p) => `StdDev ${p.len}`,
    calc(bars, p) { const c = src(bars, 'close'); return { plots: [line(stdev(c, p.len, sma(c, p.len)), p.color, 'StdDev')] }; },
  };
})(window.K);
