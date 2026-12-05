/* Kandil — canvas grafik motoru */
(function (K) {
  'use strict';

  const AXIS_W = 78, TIME_H = 28;
  const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Ubuntu, sans-serif';
  const ICON = {
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  K.THEMES = {
    dark: {
      bg: '#0f1218', grid: 'rgba(255,255,255,0.045)', text: '#d6dae3', muted: '#8b93a5', border: '#262c38',
      cross: '#8b93a5', crossBg: '#3a4254', up: '#26a69a', down: '#ef5350', line: '#4f8cff', area: '79,140,255',
      watermark: 'rgba(255,255,255,0.035)', level: 'rgba(139,147,165,0.45)', band: 'rgba(200,107,250,0.06)', alert: '#f5a524',
    },
    light: {
      bg: '#ffffff', grid: 'rgba(20,30,60,0.065)', text: '#1d2230', muted: '#6b7385', border: '#e1e4ea',
      cross: '#8a91a1', crossBg: '#4a5163', up: '#0f9d83', down: '#e5484d', line: '#2f6bff', area: '47,107,255',
      watermark: 'rgba(20,30,60,0.05)', level: 'rgba(107,115,133,0.45)', band: 'rgba(126,87,194,0.06)', alert: '#e08e0b',
    },
  };

  // ---------- Renko / Line Break / Kagi / Nokta-Şekil: zamandan bağımsız seriler ----------
  // Kaynak (zaman tabanlı) barlardan yeni bir bar dizisi üretilir; göstergeler bu dizi üzerinde hesaplanır.
  const BRICK = new Set(['renko', 'linebreak', 'kagi', 'pnf']);
  const BRICK_NAMES = { renko: 'Renko', linebreak: 'Line Break', kagi: 'Kagi', pnf: 'P&F' };
  function niceBox(v) {
    if (!(v > 0)) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
  }
  function atrBox(src) {
    const a = K.ta.rma(K.ta.trueRange(src), 14);
    let v = a[a.length - 1];
    if (!(v > 0)) v = Math.abs(src[src.length - 1].c) * 0.01 || 1;
    return niceBox(v);
  }
  // her bara benzersiz ve artan zaman (aynı kaynak barından birden fazla tuğla çıkabilir)
  const uniqT = (out, t) => { const q = out.length ? out[out.length - 1].t : -Infinity; return t > q ? t : q + 1; };
  function renko(src, box) {
    const out = [];
    let hi = Math.round(src[0].c / box) * box, lo = hi, vol = 0;
    for (const b of src) {
      vol += b.v;
      while (b.c >= hi + box) { const o = hi; hi += box; lo = hi - box; out.push({ t: uniqT(out, b.t), o, h: hi, l: o, c: hi, v: vol }); vol = 0; }
      while (b.c <= lo - box) { const o = lo; lo -= box; hi = lo + box; out.push({ t: uniqT(out, b.t), o, h: o, l: lo, c: lo, v: vol }); vol = 0; }
    }
    return out;
  }
  function linebreak(src, n) {
    const out = [];
    const mk = (t, o, c, v) => ({ t: uniqT(out, t), o, c, h: Math.max(o, c), l: Math.min(o, c), v });
    for (const b of src) {
      const c = b.c;
      if (!out.length) { if (c !== src[0].o) out.push(mk(b.t, src[0].o, c, b.v)); continue; }
      const last = out[out.length - 1], up = last.c > last.o, top = last.h, bot = last.l, rec = out.slice(-n);
      const hiN = Math.max(...rec.map((x) => x.h)), loN = Math.min(...rec.map((x) => x.l));
      if (up ? c > top : c < bot) out.push(mk(b.t, up ? top : bot, c, b.v));
      else if (up ? c < loN : c > hiN) out.push(mk(b.t, up ? bot : top, c, b.v));
      else last.v += b.v;
    }
    return out;
  }
  function kagi(src, r) {
    const out = [];
    let o = src[0].c, c = o, dir = 0, t = src[0].t, vol = 0, shoulder = -Infinity, waist = Infinity, yang = true;
    const push = () => out.push({ t: uniqT(out, t), o, c, h: Math.max(o, c), l: Math.min(o, c), v: vol, yang });
    for (const b of src) {
      const q = b.c;
      vol += b.v;
      if (dir === 0) { if (Math.abs(q - o) >= r) { dir = q > o ? 1 : -1; c = q; t = b.t; } continue; }
      if ((dir === 1 && q > c) || (dir === -1 && q < c)) { c = q; t = b.t; }
      else if (Math.abs(c - q) >= r) {
        if (dir === 1) { if (c > shoulder) yang = true; push(); shoulder = c; } else { if (c < waist) yang = false; push(); waist = c; }
        vol = 0; o = c; c = q; dir = -dir; t = b.t;
      }
    }
    if (dir !== 0) { if (dir === 1 ? c > shoulder : c < waist) yang = dir === 1; push(); }
    return out;
  }
  function pnf(src, box, rev) {
    const out = [], fl = (q) => Math.floor(q / box) * box, ce = (q) => Math.ceil(q / box) * box;
    let cur = null;
    const close = () => out.push({ t: uniqT(out, cur.t), o: cur.dir === 1 ? cur.bot : cur.top, c: cur.dir === 1 ? cur.top : cur.bot, h: cur.top, l: cur.bot, v: cur.v, dir: cur.dir });
    for (const b of src) {
      const q = b.c;
      if (!cur) { const x = fl(q); cur = { dir: 0, top: x, bot: x, t: b.t, v: b.v }; continue; }
      cur.v += b.v;
      if (cur.dir >= 0) {
        if (q >= cur.top + box) { cur.top = fl(q); cur.dir = 1; cur.t = b.t; }
        else if (cur.dir === 1 && q <= cur.top - rev * box) { close(); cur = { dir: -1, top: cur.top - box, bot: ce(q), t: b.t, v: 0 }; }
        else if (cur.dir === 0 && q <= cur.bot - box) { cur.bot = ce(q); cur.dir = -1; cur.t = b.t; }
      } else if (q <= cur.bot - box) { cur.bot = ce(q); cur.t = b.t; }
      else if (q >= cur.bot + rev * box) { close(); cur = { dir: 1, bot: cur.bot + box, top: fl(q), t: b.t, v: 0 }; }
    }
    if (cur && cur.dir !== 0) close();
    return out;
  }
  K.bricks = { renko, linebreak, kagi, pnf, atrBox, BRICK, BRICK_NAMES };

  class Chart extends K.Emitter {
    constructor(el) {
      super();
      this.el = el;
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'chart-canvas';
      el.prepend(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      this.legend = document.createElement('div');
      this.legend.className = 'legend-layer';
      el.appendChild(this.legend);

      this.bars = []; this.view = [];
      this.symbol = null; this.tf = '1h'; this.prec = 2; this.live = false;
      this.type = 'candles';
      this.spacing = 8; this.rightIdx = 0;
      this.scale = { auto: true, log: false, fmin: 0, fmax: 1 };
      this.indicators = []; this.weights = { main: 3 };
      this.panes = [];
      this.mouse = null; this.hoverIdx = null; this.drag = null;
      this.alerts = [];
      this.compares = []; this.extT = null;
      this.src = null; this.brickBox = null;
      this.loadingMore = false; this.historyDone = false;
      this.theme = K.THEMES.dark;
      this.drawings = new K.Drawings(this);
      this.W = 300; this.H = 200; this.dpr = 1;
      this._dirty = true; this._legendDirty = true;

      this._bind();
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(el);
      this.resize();
      const loop = () => {
        if (this._dead) return;
        if (this._dirty) { this._dirty = false; try { this.render(); } catch (e) { console.error(e); } }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      this._iv = setInterval(() => { if (this.bars.length) this.invalidate(); }, 1000);
    }
    // Grafik kaldırılırken çizim döngüsünü ve gözlemcileri durdur
    destroy() {
      this._dead = true;
      clearInterval(this._iv);
      if (this._ro) this._ro.disconnect();
      this.canvas.remove(); this.legend.remove();
    }

    get plotW() { return this.W - AXIS_W; }
    get plotH() { return this.H - TIME_H; }
    invalidate() { this._dirty = true; }

    resize() {
      const r = this.el.getBoundingClientRect();
      this.W = Math.max(240, Math.floor(r.width));
      this.H = Math.max(160, Math.floor(r.height));
      this.dpr = window.devicePixelRatio || 1;
      this.canvas.width = Math.round(this.W * this.dpr);
      this.canvas.height = Math.round(this.H * this.dpr);
      this.canvas.style.width = this.W + 'px';
      this.canvas.style.height = this.H + 'px';
      this.layout();
      this.invalidate();
    }

    setTheme(name) { this.theme = K.THEMES[name] || K.THEMES.dark; this.invalidate(); }
    get isBrick() { return BRICK.has(this.type); }
    // fiyat tabanlı serilerde bar sayısı azdır: görünümü dolduracak aralık
    fitSpacing() { return this.src ? K.clamp(this.plotW / (this.bars.length + 6), 3, 30) : this.spacing; }
    lastBar() { const a = this.src || this.bars; return a[a.length - 1]; }
    setType(t) {
      const toB = BRICK.has(t), wasB = !!this.src;
      if (this.full && (toB || wasB)) this.stopReplay();
      const raw = this.src || this.bars;
      this.type = t;
      if (toB) { this.src = raw; this.brickBox = null; this._brickify(); } else { this.bars = raw; this.src = null; }
      this.recalc();
      if (toB || wasB) { this.resetView(this.fitSpacing()); this.buildLegend(); }
    }
    // Kaynak barlardan seçili fiyat tabanlı seriyi üret (kutu boyu: ATR 14, okunaklı sayıya yuvarlanmış)
    _brickify() {
      const s = this.src;
      if (!s || !s.length) { this.bars = []; return; }
      if (!this.brickBox) this.brickBox = atrBox(s);
      const box = this.brickBox, t = this.type;
      let out = t === 'renko' ? renko(s, box) : t === 'linebreak' ? linebreak(s, 3) : t === 'kagi' ? kagi(s, box) : pnf(s, box, 3);
      if (!out.length) { const b = s[s.length - 1]; out = [{ t: b.t, o: b.c, h: b.c, l: b.c, c: b.c, v: b.v, yang: true, dir: 1 }]; }
      this.bars = out;
    }
    setLog(on) { this.scale.log = !!on; this.scale.auto = true; this.emit('scale'); this.invalidate(); }
    setAuto(on) { this.scale.auto = !!on; this.emit('scale'); this.invalidate(); }

    // ---------- veri ----------
    setData(symbol, tf, bars, prec, live) {
      const wasReplay = !!this.full;
      this.full = null; this.replayEnd = null; this.mode = null;
      this.symbol = symbol; this.tf = tf; this.prec = prec; this.live = live;
      this.src = null; this.brickBox = null;
      if (BRICK.has(this.type)) { this.src = bars; this._brickify(); } else this.bars = bars;
      this.drag = null; this.hoverIdx = null; this.loadingMore = false; this.historyDone = false;
      if (wasReplay) this.emit('replay', false);
      this.recalc();
      this.resetView(this.fitSpacing());
      this.buildLegend();
    }
    resetView(spacing) {
      this.spacing = K.clamp(spacing || 8, 2, 40);
      this.rightIdx = this.bars.length - 1 + 5;
      this.scale.auto = true;
      this.emit('scale');
      this.invalidate();
    }
    fitFrom(t) {
      const n = this.bars.length;
      if (!n) return;
      const i0 = K.clamp(Math.floor(this.timeToIdx(t)), 0, n - 1);
      const cnt = n - i0 + 3;
      this.spacing = K.clamp(this.plotW / cnt, 1, 60);
      this.rightIdx = n - 1 + 2;
      this.scale.auto = true;
      this.emit('scale');
      this.invalidate();
    }
    updateBar(bar) {
      if (this.src) {
        const a = this.src, m = a.length;
        if (!m) return;
        if (bar.t === a[m - 1].t) a[m - 1] = bar;
        else if (bar.t > a[m - 1].t) a.push(bar);
        else return;
        const before = this.bars.length, follow = this.rightIdx >= before - 1.5;
        this._brickify();
        const d = this.bars.length - before;
        if (follow && d > 0) this.rightIdx += d;
        this.recalc();
        return;
      }
      const arr = this.full || this.bars, n = arr.length;
      if (!n) return;
      const last = arr[n - 1];
      if (bar.t === last.t) arr[n - 1] = bar;
      else if (bar.t > last.t) {
        const follow = !this.full && this.rightIdx >= n - 1.5;
        arr.push(bar);
        if (follow) { this.rightIdx += 1; if (this.drag && this.drag.type === 'pan') this.drag.r0 += 1; }
      } else return;
      if (!this.full) this.recalc();
    }
    // ---------- bar tekrarı (replay) ----------
    get inReplay() { return !!this.full; }
    startReplay(idx) {
      if (this.src) return;
      if (!this.full) this.full = this.bars;
      idx = K.clamp(Math.round(idx), 10, this.full.length - 1);
      this.replayEnd = idx;
      this.bars = this.full.slice(0, idx + 1);
      this.mode = null;
      this.rightIdx = idx + Math.max(3, Math.round((this.plotW / this.spacing) * 0.25));
      this.recalc();
      this.emit('replay', true);
    }
    replayStep() {
      if (!this.full || this.replayEnd >= this.full.length - 1) return false;
      this.replayEnd++;
      this.bars.push(this.full[this.replayEnd]);
      if (this.bars.length - 1 > this.idxF(this.plotW) - 3) this.rightIdx += 1;
      this.recalc();
      return true;
    }
    stopReplay() {
      if (!this.full) { if (this.mode === 'replay-pick') { this.mode = null; this.emit('replay', false); this.invalidate(); } return; }
      this.bars = this.full; this.full = null; this.replayEnd = null; this.mode = null;
      this.rightIdx = this.bars.length - 1 + 5;
      this.recalc();
      this.emit('replay', false);
    }
    prepend(older) {
      if (!older.length) return;
      if (this.src) {
        this.src = older.concat(this.src);
        const before = this.bars.length;
        this._brickify();
        const d = this.bars.length - before;
        this.rightIdx += d;
        if (this.drag && (this.drag.type === 'pan' || this.drag.type === 'xscale')) this.drag.r0 += d;
        if (this.hoverIdx != null) this.hoverIdx += d;
        this.recalc();
        return;
      }
      if (this.full) { this.full = older.concat(this.full); this.replayEnd += older.length; }
      this.bars = older.concat(this.bars);
      this.rightIdx += older.length;
      if (this.drag && (this.drag.type === 'pan' || this.drag.type === 'xscale')) this.drag.r0 += older.length;
      if (this.hoverIdx != null) this.hoverIdx += older.length;
      this.recalc();
    }
    recalc() {
      const b = this.bars;
      if (this.type === 'heikin') {
        const v = new Array(b.length);
        let po = 0, pc = 0;
        for (let i = 0; i < b.length; i++) {
          const x = b[i];
          const c = (x.o + x.h + x.l + x.c) / 4;
          const o = i === 0 ? (x.o + x.c) / 2 : (po + pc) / 2;
          v[i] = { t: x.t, o, h: Math.max(x.h, o, c), l: Math.min(x.l, o, c), c, v: x.v };
          po = o; pc = c;
        }
        this.view = v;
      } else this.view = b;
      for (const ind of this.indicators) {
        try { ind.result = K.IND[ind.id].calc(b, ind.params); } catch (e) { console.error(e); ind.result = { plots: [] }; }
      }
      this.alignCompares();
      this._legendDirty = true;
      this.invalidate();
    }

    // ---------- sembol karşılaştırma ----------
    // Her karşılaştırma, ana grafiğin bar zamanlarına hizalanır (eksik barda son değer taşınır).
    // Çizimde görünen ilk ortak bardan itibaren yüzde değişim olarak ana fiyat ölçeğine yerleştirilir.
    setCompare(s, sym, bars, color) {
      let c = this.compares.find((x) => x.s === s);
      if (!c) { c = { s, sym, color, bars: [], vals: [] }; this.compares.push(c); }
      c.bars = bars; c.sym = sym; if (color) c.color = color;
      this.alignCompares(); this.buildLegend(); this.invalidate();
    }
    prependCompare(s, older) {
      const c = this.compares.find((x) => x.s === s);
      if (!c || !older.length) return;
      const first = c.bars.length ? c.bars[0].t : Infinity;
      c.bars = older.filter((b) => b.t < first).concat(c.bars);
      this.alignCompares(); this.invalidate();
    }
    updateCompareBar(s, bar) {
      const c = this.compares.find((x) => x.s === s);
      if (!c) return;
      const a = c.bars, n = a.length;
      if (n && bar.t === a[n - 1].t) a[n - 1] = bar;
      else if (!n || bar.t > a[n - 1].t) a.push(bar);
      else return;
      this.alignCompares(); this._legendDirty = true; this.invalidate();
    }
    removeCompare(s) {
      this.compares = this.compares.filter((x) => x.s !== s);
      this.buildLegend(); this.invalidate();
    }
    alignCompares() {
      const v = this.bars;
      for (const c of this.compares) {
        const a = c.bars, out = new Array(v.length);
        let j = 0, last;
        for (let i = 0; i < v.length; i++) {
          const t = v[i].t;
          while (j < a.length && a[j].t <= t) { last = a[j].c; j++; }
          out[i] = last;
        }
        c.vals = out;
      }
    }
    // Eşitlenmiş artı imleç: başka bir grafikteki fare zamanı
    setExtCross(t) { if (this.extT !== t) { this.extT = t; this.invalidate(); } }

    // ---------- göstergeler ----------
    addIndicator(id, params, opts) {
      opts = opts || {};
      const def = K.IND[id];
      if (!def) return null;
      if (def.volume && this.indicators.some((i) => i.id === id)) return null;
      const ind = { uid: opts.uid || K.uid(), id, params: Object.assign(K.defaultParams(id), params || {}), visible: opts.visible !== false, result: null };
      this.indicators.push(ind);
      if (!def.overlay && this.weights[ind.uid] == null) this.weights[ind.uid] = 1;
      this.recalc(); this.layout(); this.buildLegend();
      this.emit('indicators');
      return ind;
    }
    getInd(uid) { return this.indicators.find((x) => x.uid === uid); }
    removeIndicator(uid) {
      const i = this.indicators.findIndex((x) => x.uid === uid);
      if (i < 0) return;
      this.indicators.splice(i, 1);
      delete this.weights[uid];
      this.layout(); this.buildLegend(); this.invalidate();
      this.emit('indicators');
    }
    setIndicatorParams(uid, params) {
      const ind = this.getInd(uid);
      if (!ind) return;
      ind.params = Object.assign({}, ind.params, params);
      this.recalc(); this.buildLegend();
      this.emit('indicators');
    }
    toggleIndicator(uid) {
      const ind = this.getInd(uid);
      if (!ind) return;
      ind.visible = !ind.visible;
      this.buildLegend(); this.invalidate();
      this.emit('indicators');
    }

    // ---------- yerleşim ----------
    layout() {
      const subs = this.indicators.filter((i) => !K.IND[i.id].overlay);
      const keys = ['main'].concat(subs.map((s) => s.uid));
      if (this.weights.main == null) this.weights.main = 3;
      // çok sayıda alt panelde fiyat grafiği ezilmesin: ana panel en az ~%45 kalsın
      const subSum = subs.reduce((a, s) => a + (this.weights[s.uid] || 1), 0);
      const wOf = (k) => (k === 'main' ? Math.max(this.weights.main, subs.length >= 3 ? subSum * 0.8 : 0) : this.weights[k] || 1);
      const total = keys.reduce((a, k) => a + wOf(k), 0);
      const H = this.plotH;
      let y = 0;
      this.panes = keys.map((k, idx) => {
        const h = idx === keys.length - 1 ? H - y : Math.round((H * wOf(k)) / total);
        const p = { key: k, top: y, h, ind: idx === 0 ? null : subs[idx - 1], fmin: 0, fmax: 1, log: false, _ticks: [], _dec: 2 };
        y += h;
        return p;
      });
      this.positionLegend();
      this.invalidate();
    }

    // ---------- koordinatlar ----------
    idxF(x) { return this.rightIdx + 0.5 - (this.plotW - x) / this.spacing; }
    xOf(i) { return this.plotW - (this.rightIdx - i + 0.5) * this.spacing; }
    yOf(p, v) {
      const f = p.log ? Math.log(v) : v;
      const r = (p.fmax - f) / (p.fmax - p.fmin);
      return p.top + (p.invert ? 1 - r : r) * p.h;
    }
    valOf(p, y) {
      let r = (y - p.top) / p.h;
      if (p.invert) r = 1 - r;
      const f = p.fmax - r * (p.fmax - p.fmin);
      return p.log ? Math.exp(f) : f;
    }
    // ana fiyat ölçeği metni: normal fiyat ya da (yüzde modunda) ilk görünür bara göre %
    pfmt(v) {
      if ((this.scale.pct || this.compares.length) && this._pctBase) return K.fmtPct((v / this._pctBase - 1) * 100);
      return K.fmt(v, this.prec);
    }
    paneAt(y) {
      for (const p of this.panes) if (y >= p.top && y < p.top + p.h) return p;
      return null;
    }
    visibleRange() {
      const n = this.view.length;
      return [Math.max(0, Math.floor(this.idxF(0))), Math.min(n - 1, Math.ceil(this.idxF(this.plotW)))];
    }
    extrap(t, k) {
      if (this.tf === '1M') {
        const d = new Date(t);
        const whole = Math.trunc(k);
        const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + whole, 1);
        return base + (k - whole) * 30 * K.DAY;
      }
      return t + k * K.TF[this.tf].ms;
    }
    idxToTime(f) {
      const b = this.bars, n = b.length;
      if (!n) return 0;
      if (f >= n - 1) return this.extrap(b[n - 1].t, f - (n - 1));
      if (f <= 0) return this.extrap(b[0].t, f);
      const i = Math.floor(f), fr = f - i;
      return b[i].t + (b[i + 1].t - b[i].t) * fr;
    }
    timeToIdx(t) {
      const b = this.bars, n = b.length;
      if (!n) return 0;
      const ms = K.TF[this.tf].ms;
      if (t >= b[n - 1].t) return n - 1 + (t - b[n - 1].t) / ms;
      if (t <= b[0].t) return (t - b[0].t) / ms;
      let lo = 0, hi = n - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b[m].t <= t) lo = m; else hi = m; }
      return lo + (t - b[lo].t) / (b[hi].t - b[lo].t);
    }
    clampView() {
      const n = this.bars.length;
      const vis = this.plotW / this.spacing;
      this.rightIdx = K.clamp(this.rightIdx, Math.min(n - 1, 10), n - 1 + vis * 0.8);
      if (this.idxF(0) < 40 && !this.loadingMore && !this.historyDone) this.emit('needhistory');
    }

    // ---------- olaylar ----------
    pos(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    region(x, y) {
      for (let k = 1; k < this.panes.length; k++) if (Math.abs(y - this.panes[k].top) <= 4) return 'sep' + k;
      if (y >= this.plotH) return x < this.plotW ? 'taxis' : 'corner';
      if (x >= this.plotW) return 'paxis';
      return 'plot';
    }
    _bind() {
      const c = this.canvas;
      // iki parmakla yakınlaştırma (dokunmatik ekranlar)
      const touches = new Map();
      const pinchInfo = () => { const [a, b] = Array.from(touches.values()); return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: (a.x + b.x) / 2 }; };
      c.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') {
          touches.set(e.pointerId, this.pos(e));
          if (touches.size === 2 && this.bars.length) {
            this.drag = null; this.drawings.drag = null;
            const pi = pinchInfo(), ax = Math.min(pi.mid, this.plotW);
            this._pinch = { d: pi.d, s: this.spacing, ax, idx: this.idxF(ax) };
            return;
          }
          if (touches.size > 2) return;
        }
        this.onDown(e);
      });
      c.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
          touches.set(e.pointerId, this.pos(e));
          if (this._pinch && touches.size >= 2) {
            const pi = pinchInfo(), z = this._pinch;
            this.spacing = K.clamp(z.s * pi.d / z.d, 1, 80);
            this.rightIdx = z.idx - 0.5 + (this.plotW - z.ax) / this.spacing;
            this.clampView(); this.invalidate();
            return;
          }
        }
        this.onMove(e);
      });
      const end = (e) => {
        touches.delete(e.pointerId);
        if (this._pinch) { if (touches.size < 2) this._pinch = null; this.drag = null; return; }
        this.onUp(e);
      };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      c.addEventListener('pointerleave', () => {
        if (this.drag || this.drawings.drag || this.drawings.pending) return;
        this.mouse = null; this.hoverIdx = null; this._legendDirty = true; this.invalidate();
        this.emit('crosshair', null);
      });
      c.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
      c.addEventListener('dblclick', (e) => this.onDbl(e));
      c.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const q = this.pos(e), p = this.paneAt(q.y);
        this.emit('contextmenu', {
          x: q.x, y: q.y, clientX: e.clientX, clientY: e.clientY, pane: p,
          price: p && p.key === 'main' && q.x < this.plotW ? this.valOf(p, q.y) : null,
          hit: this.drawings.hitTest(q.x, q.y),
        });
      });
      this.legend.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        const cmp = e.target.closest('.lg-cmp');
        if (btn && cmp) { this.emit('compare-remove', cmp.dataset.cmp); return; }
        const row = e.target.closest('.lg-ind');
        if (e.target.closest('.lg-sym')) { this.emit('symbol-click'); return; }
        if (!btn || !row) return;
        const uid = row.dataset.uid, act = btn.dataset.act;
        if (act === 'hide') this.toggleIndicator(uid);
        else if (act === 'remove') this.removeIndicator(uid);
        else this.emit('indicator-settings', uid);
      });
      this.legend.addEventListener('dblclick', (e) => {
        const row = e.target.closest('.lg-ind');
        if (row && !e.target.closest('button')) this.emit('indicator-settings', row.dataset.uid);
      });
    }
    onDown(e) {
      if (e.button !== 0 || !this.bars.length) return;
      const { x, y } = this.pos(e);
      try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* yok */ }
      this.emit('interact');
      const reg = this.region(x, y);
      if (reg.startsWith('sep')) {
        const k = +reg.slice(3), a = this.panes[k - 1], b = this.panes[k];
        this.drag = { type: 'sep', y0: y, a, b, ha: a.h, hb: b.h, wsum: (this.weights[a.key] || 1) + (this.weights[b.key] || 1) };
        return;
      }
      if (reg === 'paxis') {
        const p = this.paneAt(y);
        if (p && p.key === 'main') {
          this.scale.auto = false;
          this.drag = { type: 'yscale', y0: y, fmin: p.fmin, fmax: p.fmax };
          this.emit('scale');
        }
        return;
      }
      if (reg === 'taxis') { this.drag = { type: 'xscale', x0: x, s0: this.spacing, r0: this.rightIdx }; return; }
      if (reg !== 'plot') return;
      const p = this.paneAt(y);
      if (this.mode === 'replay-pick') { this.startReplay(this.idxF(x)); return; }
      if (this.drawings.onDown(x, y, p, e)) { this.invalidate(); return; }
      this.drag = { type: 'pan', x0: x, y0: y, r0: this.rightIdx, fmin: this.scale.fmin, fmax: this.scale.fmax, pane: p };
      this.canvas.style.cursor = 'grabbing';
    }
    onMove(e) {
      if (!this.bars.length) return;
      const { x, y } = this.pos(e);
      this.mouse = { x, y };
      const d = this.drag;
      if (d) {
        if (d.type === 'pan') {
          this.rightIdx = d.r0 - (x - d.x0) / this.spacing;
          this.clampView();
          if (!this.scale.auto && d.pane && d.pane.key === 'main') {
            const delta = ((y - d.y0) / this.panes[0].h) * (d.fmax - d.fmin);
            this.scale.fmin = d.fmin + delta; this.scale.fmax = d.fmax + delta;
          }
        } else if (d.type === 'yscale') {
          const c = (d.fmin + d.fmax) / 2, r = (d.fmax - d.fmin) * Math.exp((y - d.y0) * 0.006);
          this.scale.fmin = c - r / 2; this.scale.fmax = c + r / 2;
        } else if (d.type === 'xscale') {
          this.spacing = K.clamp(d.s0 * Math.exp((x - d.x0) * 0.008), 1, 80);
          this.rightIdx = d.r0;
          this.clampView();
        } else if (d.type === 'sep') {
          const tot = d.ha + d.hb;
          const ha = K.clamp(d.ha + (y - d.y0), 40, tot - 40);
          this.weights[d.a.key] = (d.wsum * ha) / tot;
          this.weights[d.b.key] = d.wsum - this.weights[d.a.key];
          this.layout();
        }
        this.hoverIdx = Math.round(this.idxF(x));
        this._legendDirty = true;
        this.invalidate();
        return;
      }
      if (this.drawings.onMove(x, y)) this.canvas.style.cursor = 'crosshair';
      else {
        const reg = this.region(x, y);
        this.canvas.style.cursor = reg === 'paxis' ? 'ns-resize' : reg === 'taxis' ? 'ew-resize' : reg.startsWith('sep') ? 'row-resize' : this.drawings.hover && this.drawings.tool === 'cross' ? 'pointer' : 'crosshair';
      }
      const i = Math.round(this.idxF(x));
      if (i !== this.hoverIdx) {
        this.hoverIdx = i; this._legendDirty = true;
        this.emit('crosshair', x < this.plotW && y < this.plotH ? this.idxToTime(i) : null);
      }
      this.invalidate();
    }
    onUp(e) {
      const { x, y } = this.pos(e);
      if (this.drag) {
        if (this.drag.type === 'sep') this.emit('layout');
        this.drag = null;
        this.canvas.style.cursor = 'crosshair';
        this.invalidate();
        return;
      }
      if (this.drawings.onUp(x, y)) this.invalidate();
    }
    onWheel(e) {
      e.preventDefault();
      if (!this.bars.length) return;
      const { x, y } = this.pos(e);
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (e.shiftKey || horiz) {
        this.rightIdx += (horiz ? e.deltaX : e.deltaY) / this.spacing;
        this.clampView(); this.invalidate();
        return;
      }
      if (x >= this.plotW && y < this.plotH) {
        const p = this.paneAt(y);
        if (p && p.key === 'main') {
          this.scale.auto = false;
          const c = (p.fmin + p.fmax) / 2, r = (p.fmax - p.fmin) * (e.deltaY > 0 ? 1.08 : 1 / 1.08);
          this.scale.fmin = c - r / 2; this.scale.fmax = c + r / 2;
          this.emit('scale'); this.invalidate();
        }
        return;
      }
      const k = K.clamp(Math.exp(-e.deltaY * 0.0015), 0.7, 1.4);
      const ns = K.clamp(this.spacing * k, 1, 80);
      const ax = Math.min(x, this.plotW);
      const idx = this.idxF(ax);
      this.spacing = ns;
      this.rightIdx = idx - 0.5 + (this.plotW - ax) / ns;
      this.clampView();
      this.invalidate();
    }
    onDbl(e) {
      const { x, y } = this.pos(e);
      const reg = this.region(x, y);
      if (reg === 'paxis') this.setAuto(true);
      else if (reg === 'taxis') this.resetView(this.spacing);
      else if (reg === 'plot') this.drawings.onDbl(x, y);
    }

    // ---------- lejant ----------
    buildLegend() {
      const L = this.legend;
      L.innerHTML = '';
      if (!this.symbol) return;
      const s = this.symbol;
      this._lg = { rows: [] };
      const main = K.h('div', { class: 'lg-pane' }); main.dataset.pane = 'main';
      const title = K.h('div', { class: 'lg-row lg-title' },
        `<span class="lg-sym" title="${K.t('Sembol değiştir')}">${K.esc(s.s)}</span><span class="lg-sep">·</span><span>${K.TF[this.tf].label}${this.src ? ' · ' + BRICK_NAMES[this.type] + (this.type !== 'linebreak' && this.brickBox ? ' ' + K.fmt(this.brickBox, this.prec) : '') : ''}</span>` +
        `<span class="lg-sep">·</span><span class="lg-ex">${K.esc(s.ex)}</span><span class="lg-badge ${this.live ? 'live' : 'sim'}">${this.live ? K.t('CANLI') : K.t('SİMÜLE')}</span><span class="lg-ohlc"></span>`);
      main.appendChild(title);
      this._lg.ohlc = title.querySelector('.lg-ohlc');
      const mkRow = (ind, parent) => {
        const def = K.IND[ind.id];
        const row = K.h('div', { class: 'lg-row lg-ind' + (ind.visible ? '' : ' off') },
          `<span class="lg-name">${K.esc(def.title(ind.params))}</span><span class="lg-vals"></span>` +
          `<span class="lg-btns"><button data-act="hide" title="${ind.visible ? K.t('Gizle') : K.t('Göster')}">${ICON.eye}</button><button data-act="settings" title="${K.t('Ayarlar')}">${ICON.gear}</button><button data-act="remove" title="${K.t('Kaldır')}">${ICON.x}</button></span>`);
        row.dataset.uid = ind.uid;
        parent.appendChild(row);
        this._lg.rows.push({ ind, vals: row.querySelector('.lg-vals') });
      };
      this._lg.cmps = [];
      for (const c of this.compares) {
        const row = K.h('div', { class: 'lg-row lg-cmp' },
          `<span class="lg-dot" style="background:${c.color}"></span><span class="lg-name">${K.esc(c.s)}</span><span class="lg-vals"></span>` +
          `<span class="lg-btns"><button data-act="cmp-remove" title="${K.t('Kaldır')}">${ICON.x}</button></span>`);
        row.dataset.cmp = c.s;
        main.appendChild(row);
        this._lg.cmps.push({ c, vals: row.querySelector('.lg-vals') });
      }
      for (const ind of this.indicators) if (K.IND[ind.id].overlay) mkRow(ind, main);
      L.appendChild(main);
      for (const ind of this.indicators) {
        if (K.IND[ind.id].overlay) continue;
        const pane = K.h('div', { class: 'lg-pane' }); pane.dataset.pane = ind.uid;
        mkRow(ind, pane);
        L.appendChild(pane);
      }
      this.positionLegend();
      this._legendDirty = true;
      this.invalidate();
    }
    positionLegend() {
      if (!this.legend) return;
      for (const el of this.legend.children) {
        const p = this.panes.find((q) => q.key === el.dataset.pane);
        if (p) { el.style.top = p.top + 6 + 'px'; el.style.display = ''; } else el.style.display = 'none';
      }
    }
    updateLegend() {
      this._legendDirty = false;
      if (!this._lg || !this.view.length) return;
      const n = this.view.length;
      let i = this.hoverIdx;
      if (i == null || i < 0 || i >= n) i = n - 1;
      const b = this.view[i], prev = i > 0 ? this.view[i - 1] : null;
      const ch = prev ? b.c - prev.c : b.c - b.o;
      const pct = (ch / (prev ? prev.c : b.o)) * 100;
      const cls = b.c >= b.o ? 'up' : 'down';
      const f = (v) => K.fmt(v, this.prec);
      this._lg.ohlc.innerHTML =
        `<span class="k">${K.t('A')}</span><span class="${cls}">${f(b.o)}</span><span class="k">${K.t('Y')}</span><span class="${cls}">${f(b.h)}</span>` +
        `<span class="k">${K.t('D')}</span><span class="${cls}">${f(b.l)}</span><span class="k">${K.t('K')}</span><span class="${cls}">${f(b.c)}</span>` +
        `<span class="${ch >= 0 ? 'up' : 'down'}">${K.fmtSigned(ch, this.prec)} (${K.fmtPct(pct)})</span>`;
      for (const r of this._lg.cmps || []) {
        const q = r.c.vals[i];
        if (!(q > 0)) { r.vals.innerHTML = ''; continue; }
        const pc = r.c._base ? (q / r.c._base - 1) * 100 : 0;
        r.vals.innerHTML = `<span style="color:${r.c.color}">${K.fmt(q, r.c.sym && r.c.sym.prec != null ? r.c.sym.prec : K.precFor(q))}</span><span class="${pc >= 0 ? 'up' : 'down'}">${K.fmtPct(pc)}</span>`;
      }
      for (const r of this._lg.rows) {
        const res = r.ind.result;
        if (!res || !r.ind.visible) { r.vals.innerHTML = ''; continue; }
        const ov = K.IND[r.ind.id].overlay;
        r.vals.innerHTML = res.plots.map((pl) => {
          const j = i - (pl.offset || 0);
          const v = pl.values[j];
          if (v == null || v !== v || !pl.name) return '';
          const bar = this.bars[i];
          const col = pl.type === 'volume' ? (bar.c >= bar.o ? r.ind.params.up : r.ind.params.down) : pl.colors ? pl.colors[j] : pl.color;
          const txt = pl.fmt === 'vol' ? K.fmtVol(v) : K.fmt(v, ov ? this.prec : Math.abs(v) < 1 ? Math.max(4, this.prec) : 2);
          return `<span style="color:${col}">${txt}</span>`;
        }).join('');
      }
    }

    // ---------- ölçekler ----------
    computeScales(from, to) {
      for (const p of this.panes) {
        if (p.key === 'main') {
          p.log = this.scale.log && !this.scale.pct;
          p.invert = !!this.scale.invert;
          this._pctBase = this.view[from] ? this.view[from].c : 0;
          if (this.scale.auto) {
            let lo = Infinity, hi = -Infinity;
            const v = this.view, lineT = ['line', 'area', 'baseline', 'stepline', 'columns'].includes(this.type);
            for (let i = from; i <= to; i++) {
              const b = v[i];
              const a = lineT ? b.c : b.l, z = lineT ? b.c : b.h;
              if (a < lo) lo = a;
              if (z > hi) hi = z;
            }
            for (const ind of this.indicators) {
              const def = K.IND[ind.id];
              if (!def.overlay || !ind.visible || !ind.result) continue;
              for (const pl of ind.result.plots) {
                if (pl.type === 'volume' || pl.volumeScale) continue;
                const a = pl.values, off = pl.offset || 0;
                for (let i = from; i <= to; i++) { const q = a[i - off]; if (q != null && q === q) { if (q < lo) lo = q; if (q > hi) hi = q; } }
              }
            }
            for (const c of this.compares) {
              c._ratio = 0;
              let k = from;
              while (k <= to && !(c.vals[k] > 0)) k++;
              if (k > to || !this.view[from]) continue;
              c._ratio = this.view[from].c / c.vals[k]; c._base = c.vals[k];
              for (let i = k; i <= to; i++) { const q = c.vals[i] * c._ratio; if (q < lo) lo = q; if (q > hi) hi = q; }
            }
            if (!isFinite(lo) || !isFinite(hi)) { lo = 0; hi = 1; }
            if (p.log && lo <= 0) p.log = false;
            let a = p.log ? Math.log(lo) : lo, z = p.log ? Math.log(hi) : hi;
            if (z - a < 1e-12) { const d = Math.abs(z) * 0.01 || 1; a -= d; z += d; }
            const r = z - a;
            const vol = this.indicators.some((i) => i.id === 'vol' && i.visible);
            p.fmin = a - r * (vol ? 0.18 : 0.08);
            p.fmax = z + r * 0.08;
            this.scale.fmin = p.fmin; this.scale.fmax = p.fmax;
          } else {
            p.fmin = this.scale.fmin; p.fmax = this.scale.fmax;
            for (const c of this.compares) {
              let k = from;
              while (k <= to && !(c.vals[k] > 0)) k++;
              c._ratio = k <= to && this.view[from] ? this.view[from].c / c.vals[k] : 0; c._base = c.vals[k];
            }
          }
        } else {
          const ind = p.ind, def = K.IND[ind.id];
          let lo = Infinity, hi = -Infinity;
          if (def.range) { lo = def.range[0]; hi = def.range[1]; }
          else {
            if (ind.result && ind.visible) {
              for (const pl of ind.result.plots) {
                const a = pl.values, off = pl.offset || 0;
                for (let i = from; i <= to; i++) { const q = a[i - off]; if (q != null && q === q) { if (q < lo) lo = q; if (q > hi) hi = q; } }
                if (pl.type === 'hist') { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
              }
            }
            if (def.levels && isFinite(lo)) for (const lv of def.levels(ind.params)) { lo = Math.min(lo, lv); hi = Math.max(hi, lv); }
          }
          if (!isFinite(lo) || !isFinite(hi)) { lo = 0; hi = 1; }
          if (hi - lo < 1e-12) { hi += 1; lo -= 1; }
          const r = hi - lo;
          p.fmin = lo - r * 0.08; p.fmax = hi + r * 0.08; p.log = false;
        }
      }
    }
    priceTicks(p) {
      const a = this.valOf(p, p.top), b = this.valOf(p, p.top + p.h);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      if (p.key === 'main' && this.scale.pct && this._pctBase > 0) {
        const B = this._pctBase, plo = (lo / B - 1) * 100, phi = (hi / B - 1) * 100;
        const st = K.niceStep(phi - plo, Math.max(2, Math.floor(p.h / 44)));
        const out = [];
        for (let k = Math.ceil(plo / st); k * st <= phi && out.length < 200; k++) { const v = B * (1 + (k * st) / 100); out.push({ v, y: this.yOf(p, v) }); }
        return out;
      }
      const step = K.niceStep(hi - lo, Math.max(2, Math.floor(p.h / 44)));
      p._dec = K.decimalsForStep(step);
      const out = [];
      const start = Math.ceil(lo / step);
      let lastY = Infinity;
      for (let k = 0; k < 200; k++) {
        const v = (start + k) * step;
        if (v > hi) break;
        const y = this.yOf(p, v);
        if (Math.abs(lastY - y) < 16) continue;
        out.push({ v, y }); lastY = y;
      }
      return out;
    }
    timeTicks(from, to) {
      const v = this.view, out = [];
      if (!v.length || to < from) return out;
      const tfms = K.TF[this.tf].ms;
      const need = (tfms / this.spacing) * 85;
      const C = [[1, 's'], [5, 's'], [15, 's'], [30, 's'], [1, 'm'], [5, 'm'], [15, 'm'], [30, 'm'], [1, 'h'], [2, 'h'], [3, 'h'], [6, 'h'], [12, 'h'], [1, 'd'], [2, 'd'], [7, 'd'], [14, 'd'], [1, 'M'], [3, 'M'], [6, 'M'], [1, 'Y'], [2, 'Y'], [5, 'Y'], [10, 'Y']];
      const U = { s: 1000, m: K.MIN, h: K.HOUR, d: K.DAY, M: 30 * K.DAY, Y: 365 * K.DAY };
      let cand = C[C.length - 1];
      for (const c of C) { const ms = c[0] * U[c[1]]; if (ms >= need && ms >= tfms * 0.99) { cand = c; break; } }
      const n = cand[0], u = cand[1];
      const tz = new Date().getTimezoneOffset() * 60000;
      const key = (t) => {
        if (u === 's' || u === 'm' || u === 'h') return Math.floor((t - tz) / (n * U[u]));
        if (u === 'd') { const days = Math.floor((t - tz) / K.DAY); return n >= 7 ? Math.floor((days - 4) / n) : Math.floor(days / n); }
        const d = new Date(t);
        if (u === 'M') return Math.floor((d.getFullYear() * 12 + d.getMonth()) / n);
        return Math.floor(d.getFullYear() / n);
      };
      let prevK = from > 0 ? key(v[from - 1].t) : null;
      let lastX = -1e9;
      for (let i = from; i <= to; i++) {
        const t = v[i].t, k = key(t);
        if (prevK !== null && k !== prevK) {
          const x = this.xOf(i);
          if (x - lastX >= 55) {
            const lab = this.tickLabel(i > 0 ? v[i - 1].t : t - tfms, t);
            out.push({ x, label: lab.text, strong: lab.strong });
            lastX = x;
          }
        }
        prevK = k;
      }
      return out;
    }
    tickLabel(prevT, t) {
      const a = new Date(prevT), b = new Date(t);
      if (a.getFullYear() !== b.getFullYear()) return { text: String(b.getFullYear()), strong: true };
      if (a.getMonth() !== b.getMonth()) return { text: K.AY[b.getMonth()], strong: true };
      if (a.getDate() !== b.getDate()) return { text: String(b.getDate()), strong: K.isIntraday(this.tf) };
      return { text: K.pad(b.getHours()) + ':' + K.pad(b.getMinutes()) + (this.tf === '1s' && (b.getSeconds() || a.getMinutes() === b.getMinutes()) ? ':' + K.pad(b.getSeconds()) : ''), strong: false };
    }

    // ---------- çizim ----------
    render() {
      const ctx = this.ctx, th = this.theme, pw = this.plotW, ph = this.plotH;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, this.W, this.H);
      if (!this.view.length || !this.panes.length) return;
      if (this.panes[0].h !== this.plotH && this.panes.length === 1) this.layout();

      const [from, to] = this.visibleRange();
      if (to < from) { this.drawAxes(ctx, []); return; }
      this.computeScales(from, to);
      for (const p of this.panes) p._ticks = this.priceTicks(p);
      const ticks = this.timeTicks(from, to);

      // filigran
      const main = this.panes[0];
      ctx.save();
      ctx.fillStyle = th.watermark;
      ctx.font = `700 ${Math.round(K.clamp(pw / 9, 28, 84))}px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${this.symbol.s}, ${K.TF[this.tf].label}`, pw / 2, main.top + main.h / 2);
      ctx.restore();

      // ızgara
      ctx.lineWidth = 1;
      ctx.strokeStyle = th.grid;
      ctx.beginPath();
      for (const tk of ticks) { const x = Math.round(tk.x) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, ph); }
      for (const p of this.panes) for (const tk of p._ticks) { const y = Math.round(tk.y) + 0.5; ctx.moveTo(0, y); ctx.lineTo(pw, y); }
      ctx.stroke();

      for (const p of this.panes) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, p.top, pw, p.h); ctx.clip();
        if (p.key === 'main') {
          for (const ind of this.indicators) {
            const def = K.IND[ind.id];
            if (def.background && def.draw && ind.visible) def.draw(this, ctx, p, ind, from, to);
          }
          this.drawVolume(ctx, p, from, to);
          this.drawSeries(ctx, p, from, to);
          this.drawCompares(ctx, p, from, to);
          for (const ind of this.indicators) {
            const def = K.IND[ind.id];
            if (!def.overlay || def.volume || def.background || !ind.visible || !ind.result) continue;
            if (def.draw) def.draw(this, ctx, p, ind, from, to); else this.drawPlots(ctx, p, ind.result, from, to);
          }
          this.drawAlerts(ctx, p);
          this.drawTrade(ctx, p);
          this.drawings.render(ctx, p);
          this.drawLastLine(ctx, p);
        } else this.drawSub(ctx, p, from, to);
        ctx.restore();
      }
      this.drawAxes(ctx, ticks);
      this.drawCompareLabels(ctx, from, to);
      if (this.mode === 'replay-pick' && this.mouse && this.mouse.x < pw) {
        const xr = Math.round(this.xOf(Math.round(this.idxF(this.mouse.x)))) + 0.5;
        ctx.fillStyle = 'rgba(79,140,255,0.08)'; ctx.fillRect(xr, 0, pw - xr, ph);
        ctx.strokeStyle = '#4f8cff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xr, 0); ctx.lineTo(xr, ph); ctx.stroke();
      }
      this.drawCrosshair(ctx);
      if (this._legendDirty) this.updateLegend();
    }
    drawSeries(ctx, p, from, to) {
      const v = this.view, th = this.theme, s = this.spacing;
      const type = this.type === 'renko' || this.type === 'linebreak' ? 'candles' : this.type;
      const a = Math.max(0, from - 1), z = Math.min(v.length - 1, to + 1);
      if (type === 'kagi') return this.drawKagi(ctx, p, a, z);
      if (type === 'pnf') return this.drawPnf(ctx, p, a, z);
      if (type === 'stepline') {
        ctx.beginPath();
        for (let i = a; i <= z; i++) {
          const x = this.xOf(i), y = this.yOf(p, v[i].c);
          if (i === a) ctx.moveTo(x - s / 2, y); else { ctx.lineTo(x - s / 2, this.yOf(p, v[i - 1].c)); ctx.lineTo(x - s / 2, y); }
          if (i === z) ctx.lineTo(x + s / 2, y);
        }
        ctx.strokeStyle = th.line; ctx.lineWidth = 2; ctx.stroke();
        return;
      }
      if (type === 'baseline') {
        const yb = this.yOf(p, v[Math.max(0, from)].c), line = new Path2D(), area = new Path2D();
        for (let i = a; i <= z; i++) { const x = this.xOf(i), y = this.yOf(p, v[i].c); if (i === a) { line.moveTo(x, y); area.moveTo(x, yb); } line.lineTo(x, y); area.lineTo(x, y); }
        area.lineTo(this.xOf(z), yb); area.closePath();
        [[p.top, yb - p.top, th.up], [yb, p.top + p.h - yb, th.down]].forEach(([y0, h, col]) => {
          if (h <= 0) return;
          ctx.save(); ctx.beginPath(); ctx.rect(0, y0, this.plotW, h); ctx.clip();
          ctx.fillStyle = K.hexA(col, 0.16); ctx.fill(area);
          ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(line);
          ctx.restore();
        });
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = th.level; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, Math.round(yb) + 0.5); ctx.lineTo(this.plotW, Math.round(yb) + 0.5); ctx.stroke(); ctx.restore();
        return;
      }
      if (type === 'columns' || type === 'highlow') {
        let bw = Math.max(1, Math.floor(s * 0.72));
        if (bw > 2 && bw % 2 === 0) bw -= 1;
        const half = Math.floor(bw / 2), up = new Path2D(), dn = new Path2D(), base = p.top + p.h;
        for (let i = a; i <= z; i++) {
          const b = v[i], x = Math.round(this.xOf(i));
          if (type === 'columns') { const y = Math.round(this.yOf(p, b.c)); (i > 0 && b.c < v[i - 1].c ? dn : up).rect(x - half, y, bw, base - y); }
          else { const yh = Math.round(this.yOf(p, b.h)), yl = Math.round(this.yOf(p, b.l)); (b.c >= b.o ? up : dn).rect(x - half, yh, bw, Math.max(1, yl - yh)); }
        }
        ctx.fillStyle = K.hexA(th.up, type === 'columns' ? 0.55 : 0.85); ctx.fill(up);
        ctx.fillStyle = K.hexA(th.down, type === 'columns' ? 0.55 : 0.85); ctx.fill(dn);
        return;
      }
      if (type === 'line' || type === 'area') {
        ctx.beginPath();
        for (let i = a; i <= z; i++) { const x = this.xOf(i), y = this.yOf(p, v[i].c); if (i === a) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        if (type === 'area') {
          ctx.save();
          ctx.lineTo(this.xOf(z), p.top + p.h); ctx.lineTo(this.xOf(a), p.top + p.h); ctx.closePath();
          const g = ctx.createLinearGradient(0, p.top, 0, p.top + p.h);
          g.addColorStop(0, `rgba(${th.area},0.32)`); g.addColorStop(1, `rgba(${th.area},0.01)`);
          ctx.fillStyle = g; ctx.fill();
          ctx.restore();
          ctx.beginPath();
          for (let i = a; i <= z; i++) { const x = this.xOf(i), y = this.yOf(p, v[i].c); if (i === a) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        }
        ctx.strokeStyle = th.line; ctx.lineWidth = 2; ctx.lineJoin = 'round';
        ctx.stroke();
        return;
      }
      let bw = Math.max(1, Math.floor(s * 0.72));
      if (bw > 2 && bw % 2 === 0) bw -= 1;
      const half = Math.floor(bw / 2);
      const upB = new Path2D(), dnB = new Path2D(), upW = new Path2D(), dnW = new Path2D(), hol = new Path2D();
      for (let i = a; i <= z; i++) {
        const b = v[i];
        const x = Math.round(this.xOf(i));
        const yo = Math.round(this.yOf(p, b.o)), yc = Math.round(this.yOf(p, b.c)), yh = Math.round(this.yOf(p, b.h)), yl = Math.round(this.yOf(p, b.l));
        const up = type === 'hollow' && i > 0 ? b.c >= v[i - 1].c : b.c >= b.o;
        const W = up ? upW : dnW;
        if (type === 'bars' || type === 'hlc') {
          const tw = Math.max(1, half);
          W.moveTo(x + 0.5, yh); W.lineTo(x + 0.5, yl + 1);
          if (type === 'bars') { W.moveTo(x - tw, yo + 0.5); W.lineTo(x + 0.5, yo + 0.5); }
          W.moveTo(x + 0.5, yc + 0.5); W.lineTo(x + 1 + tw, yc + 0.5);
          continue;
        }
        const top = Math.min(yo, yc), bot = Math.max(yo, yc), bh = Math.max(1, bot - top);
        if (type === 'hollow' && b.c >= b.o) {
          W.moveTo(x + 0.5, yh); W.lineTo(x + 0.5, top);
          W.moveTo(x + 0.5, top + bh); W.lineTo(x + 0.5, yl + 1);
          if (bw >= 3) (up ? upW : dnW).rect(x - half + 0.5, top + 0.5, bw - 1, Math.max(1, bh - 1));
          else hol.rect(x - half, top, bw, bh);
          continue;
        }
        W.moveTo(x + 0.5, yh); W.lineTo(x + 0.5, yl + 1);
        if (bw >= 2) (up ? upB : dnB).rect(x - half, top, bw, bh);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = th.up; ctx.stroke(upW);
      ctx.strokeStyle = th.down; ctx.stroke(dnW);
      ctx.fillStyle = th.up; ctx.fill(upB); ctx.fill(hol);
      ctx.fillStyle = th.down; ctx.fill(dnB);
    }
    // Kagi: dikey çizgiler dönüş fiyatında yatay bağlanır; kalın (yang) / ince (yin) çizgi
    drawKagi(ctx, p, a, z) {
      const v = this.view, th = this.theme;
      ctx.lineJoin = 'miter';
      for (let i = a; i <= z; i++) {
        const b = v[i], x = this.xOf(i);
        ctx.beginPath();
        if (i > 0) ctx.moveTo(this.xOf(i - 1), this.yOf(p, b.o)); else ctx.moveTo(x, this.yOf(p, b.o));
        ctx.lineTo(x, this.yOf(p, b.o)); ctx.lineTo(x, this.yOf(p, b.c));
        ctx.strokeStyle = b.yang ? th.up : th.down; ctx.lineWidth = b.yang ? 3 : 1.4;
        ctx.stroke();
      }
    }
    // Nokta-Şekil: yükselen sütunlar X, düşenler O; kutular çok küçükse dolu sütun çizilir
    drawPnf(ctx, p, a, z) {
      const v = this.view, th = this.theme, box = this.brickBox || 1;
      const bh = Math.abs(this.yOf(p, v[z].c + box) - this.yOf(p, v[z].c));
      const w = Math.max(2, Math.min(this.spacing * 0.8, bh * 1.2));
      for (let i = a; i <= z; i++) {
        const b = v[i], x = this.xOf(i), up = b.dir === 1, col = up ? th.up : th.down;
        const n = Math.max(1, Math.round((b.h - b.l) / box) + 1);
        ctx.strokeStyle = col; ctx.fillStyle = K.hexA(col, 0.5); ctx.lineWidth = 1.4;
        if (bh < 5) { const y1 = this.yOf(p, b.h), y2 = this.yOf(p, b.l); ctx.fillRect(x - w / 2, Math.min(y1, y2), w, Math.max(1, Math.abs(y2 - y1))); continue; }
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
          const y = this.yOf(p, b.l + k * box), r = Math.min(w, bh) * 0.42;
          if (up) { ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); }
          else { ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r, 0, 0, Math.PI * 2); }
        }
        ctx.stroke();
      }
    }
    drawCompares(ctx, p, from, to) {
      const a = Math.max(0, from - 1), z = Math.min(this.view.length - 1, to + 1);
      for (const c of this.compares) {
        if (!c._ratio) continue;
        ctx.beginPath();
        let on = false;
        for (let i = a; i <= z; i++) {
          const q = c.vals[i];
          if (!(q > 0)) { on = false; continue; }
          const x = this.xOf(i), y = this.yOf(p, q * c._ratio);
          if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; }
        }
        ctx.strokeStyle = c.color; ctx.lineWidth = 2; ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }
    drawCompareLabels(ctx, from, to) {
      const p = this.panes[0];
      if (!p) return;
      for (const c of this.compares) {
        if (!c._ratio) continue;
        let i = Math.min(to, c.vals.length - 1);
        while (i >= from && !(c.vals[i] > 0)) i--;
        if (i < from) continue;
        const v = c.vals[i] * c._ratio, y = this.yOf(p, v);
        if (y < p.top || y > p.top + p.h) continue;
        this.axisLabel(ctx, p, { y, text: this.pfmt(v), bg: c.color, fg: '#fff' });
      }
    }
    drawVolume(ctx, p, from, to) {
      const ind = this.indicators.find((i) => i.id === 'vol' && i.visible);
      if (!ind || !ind.result) return;
      const vals = ind.result.plots[0].values;
      let mx = 0;
      for (let i = from; i <= to; i++) if (vals[i] > mx) mx = vals[i];
      if (!mx) return;
      const band = p.h * 0.18, base = p.top + p.h;
      let bw = Math.max(1, Math.floor(this.spacing * 0.72));
      if (bw > 2 && bw % 2 === 0) bw -= 1;
      const half = Math.floor(bw / 2);
      const up = new Path2D(), dn = new Path2D();
      for (let i = from; i <= to; i++) {
        const b = this.bars[i];
        const x = Math.round(this.xOf(i));
        const h = Math.max(1, (vals[i] / mx) * band);
        (b.c >= b.o ? up : dn).rect(x - half, base - h, bw, h);
      }
      ctx.fillStyle = K.hexA(ind.params.up, 0.42); ctx.fill(up);
      ctx.fillStyle = K.hexA(ind.params.down, 0.42); ctx.fill(dn);
      const ma = ind.result.plots[1];
      if (ma) {
        ctx.beginPath();
        let pen = false;
        for (let i = from; i <= to; i++) {
          const q = ma.values[i];
          if (q !== q) { pen = false; continue; }
          const x = this.xOf(i), y = base - (q / mx) * band;
          if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = K.hexA(ma.color, 0.85); ctx.lineWidth = 1; ctx.stroke();
      }
    }
    drawPlots(ctx, p, res, from, to) {
      const n = this.bars.length;
      const rng = (off) => [Math.max(0, from - 1 - off), Math.min(n - 1, to + 1 - off)];
      if (res.fills) for (const f of res.fills) {
        const A = res.plots[f.a], B = res.plots[f.b], off = A.offset || 0, [a, z] = rng(off);
        this.fillBetween(ctx, p, A.values, B.values, a, z, f.color, off, f.colorDown);
      }
      for (const pl of res.plots) {
        if (pl.type === 'volume' || pl.volumeScale) continue;
        const off = pl.offset || 0, [a, z] = rng(off);
        if (pl.type === 'hist') this.drawHist(ctx, p, pl, from, to);
        else if (pl.type === 'dots') this.drawDots(ctx, p, pl, a, z);
        else if (pl.step) this.drawSteps(ctx, p, pl.values, a, z, pl.color, pl.width);
        else this.drawLine(ctx, p, pl.values, a, z, pl.color, pl.width, off);
      }
    }
    drawLine(ctx, p, vals, from, to, color, width, off) {
      off = off || 0;
      ctx.beginPath();
      let pen = false;
      for (let i = from; i <= to; i++) {
        const v = vals[i];
        if (v == null || v !== v) { pen = false; continue; }
        const x = this.xOf(i + off), y = this.yOf(p, v);
        if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color; ctx.lineWidth = width || 1.5; ctx.lineJoin = 'round';
      ctx.stroke();
    }
    drawSteps(ctx, p, vals, from, to, color, width) {
      const h = this.spacing / 2;
      ctx.beginPath();
      for (let i = from; i <= to; i++) {
        const v = vals[i];
        if (v == null || v !== v) continue;
        const x = this.xOf(i), y = Math.round(this.yOf(p, v)) + 0.5;
        ctx.moveTo(x - h, y); ctx.lineTo(x + h, y);
      }
      ctx.strokeStyle = color; ctx.lineWidth = width || 1;
      ctx.stroke();
    }
    drawDots(ctx, p, pl, from, to) {
      const r = K.clamp(this.spacing * 0.2, 1.2, 2.8);
      const paths = {};
      for (let i = from; i <= to; i++) {
        const v = pl.values[i];
        if (v == null || v !== v) continue;
        const col = pl.colors ? pl.colors[i] : pl.color;
        const path = paths[col] || (paths[col] = new Path2D());
        const x = this.xOf(i), y = this.yOf(p, v);
        path.moveTo(x + r, y); path.arc(x, y, r, 0, Math.PI * 2);
      }
      for (const col in paths) { ctx.fillStyle = col; ctx.fill(paths[col]); }
    }
    fillBetween(ctx, p, A, B, from, to, color, off, colorDown) {
      off = off || 0;
      const seg = (s0, e, col) => {
        if (e <= s0) return;
        ctx.beginPath();
        ctx.moveTo(this.xOf(s0 + off), this.yOf(p, A[s0]));
        for (let j = s0 + 1; j <= e; j++) ctx.lineTo(this.xOf(j + off), this.yOf(p, A[j]));
        for (let j = e; j >= s0; j--) ctx.lineTo(this.xOf(j + off), this.yOf(p, B[j]));
        ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      };
      let s0 = -1, sg0 = 1;
      for (let i = from; i <= to + 1; i++) {
        const ok = i <= to && A[i] != null && B[i] != null && A[i] === A[i] && B[i] === B[i];
        const sg = ok && colorDown ? (A[i] >= B[i] ? 1 : -1) : 1;
        if (s0 >= 0 && (!ok || sg !== sg0)) { seg(s0, ok ? i : i - 1, sg0 > 0 ? color : colorDown); s0 = -1; }
        if (ok && s0 < 0) { s0 = i; sg0 = sg; }
      }
    }
    drawHist(ctx, p, pl, from, to) {
      const bw = Math.max(1, Math.floor(this.spacing * 0.6));
      const y0 = this.yOf(p, 0);
      for (let i = from; i <= to; i++) {
        const v = pl.values[i];
        if (v !== v) continue;
        const x = Math.round(this.xOf(i) - bw / 2), y = this.yOf(p, v);
        ctx.fillStyle = pl.colors ? pl.colors[i] : pl.color;
        ctx.fillRect(x, Math.min(y, y0), bw, Math.max(1, Math.abs(y - y0)));
      }
    }
    drawSub(ctx, p, from, to) {
      const ind = p.ind, def = K.IND[ind.id], th = this.theme;
      if (def.band) {
        const bd = def.band(ind.params);
        const y1 = this.yOf(p, bd[1]), y2 = this.yOf(p, bd[0]);
        ctx.fillStyle = th.band;
        ctx.fillRect(0, Math.min(y1, y2), this.plotW, Math.abs(y2 - y1));
      }
      if (def.levels) {
        ctx.setLineDash([4, 4]); ctx.strokeStyle = th.level; ctx.lineWidth = 1;
        ctx.beginPath();
        for (const v of def.levels(ind.params)) { const y = Math.round(this.yOf(p, v)) + 0.5; ctx.moveTo(0, y); ctx.lineTo(this.plotW, y); }
        ctx.stroke(); ctx.setLineDash([]);
      }
      if (ind.visible && ind.result) this.drawPlots(ctx, p, ind.result, from, to);
    }
    drawAlerts(ctx, p) {
      const th = this.theme;
      ctx.save();
      ctx.setLineDash([6, 4]); ctx.lineWidth = 1; ctx.strokeStyle = K.hexA(th.alert, 0.85);
      for (const a of this.alerts) {
        if (!a.active) continue;
        const y = Math.round(this.yOf(p, a.price)) + 0.5;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.plotW, y); ctx.stroke();
      }
      ctx.restore();
    }
    drawTrade(ctx, p) {
      const lines = this.tradeLines || [], execs = this.execs || [];
      ctx.save();
      for (const l of lines) {
        const y = Math.round(this.yOf(p, l.price)) + 0.5;
        ctx.setLineDash([4, 3]); ctx.strokeStyle = l.color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.plotW, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = `600 11px ${FONT}`;
        const tw = ctx.measureText(l.text).width + 12, bx = Math.min(70, this.plotW * 0.08);
        ctx.fillStyle = l.color; K.roundRect(ctx, bx, y - 10, tw, 20, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(l.text, bx + 6, y + 0.5);
      }
      for (const e of execs) {
        const f = this.timeToIdx(K.barStart(e.t, this.tf));
        if (f < -1 || f > this.bars.length) continue;
        const x = this.xOf(Math.round(f)), y = this.yOf(p, e.price), d = e.side === 'buy' ? 1 : -1, s = 6;
        ctx.fillStyle = e.side === 'buy' ? this.theme.up : this.theme.down;
        ctx.beginPath(); ctx.moveTo(x, y + d * 2); ctx.lineTo(x - s, y + d * (2 + s * 1.5)); ctx.lineTo(x + s, y + d * (2 + s * 1.5)); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    drawLastLine(ctx, p) {
      const b = this.lastBar();
      const y = Math.round(this.yOf(p, b.c)) + 0.5;
      ctx.save();
      ctx.setLineDash([1, 3]); ctx.lineWidth = 1;
      ctx.strokeStyle = b.c >= b.o ? this.theme.up : this.theme.down;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.plotW, y); ctx.stroke();
      ctx.restore();
    }
    axisLabel(ctx, p, l) {
      const h = l.sub ? 32 : 18;
      if (!l.pin && (l.y < p.top - 1 || l.y > p.top + p.h + 1)) return;
      const top = K.clamp(Math.round(l.y - 9), p.top, p.top + p.h - h);
      ctx.fillStyle = l.bg;
      K.roundRect(ctx, this.plotW + 1, top, AXIS_W - 3, h, 3); ctx.fill();
      ctx.fillStyle = l.fg || '#fff';
      ctx.font = `600 11px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(l.text, this.plotW + 8, top + 9.5);
      if (l.sub) { ctx.font = `11px ${FONT}`; ctx.fillText(l.sub, this.plotW + 8, top + 23.5); }
    }
    drawAxes(ctx, ticks) {
      const th = this.theme, pw = this.plotW, ph = this.plotH, W = this.W, H = this.H;
      ctx.fillStyle = th.bg;
      ctx.fillRect(pw, 0, W - pw, H);
      ctx.fillRect(0, ph, W, H - ph);
      ctx.fillStyle = th.border;
      ctx.fillRect(pw, 0, 1, H);
      ctx.fillRect(0, ph, W, 1);
      ctx.font = `11px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      for (const p of this.panes) {
        if (p.top > 0) { ctx.fillStyle = th.border; ctx.fillRect(0, p.top, W, 1); }
        ctx.fillStyle = th.muted;
        const dec = p.key === 'main' ? this.prec : Math.min(4, p._dec);
        for (const tk of p._ticks) {
          if (tk.y < p.top + 8 || tk.y > p.top + p.h - 8) continue;
          ctx.fillText(p.key === 'main' ? this.pfmt(tk.v) : K.fmt(tk.v, dec), pw + 9, tk.y);
        }
      }
      ctx.textAlign = 'center';
      for (const tk of ticks) {
        if (tk.x < 12 || tk.x > pw - 12) continue;
        ctx.font = (tk.strong ? '600 ' : '') + `11px ${FONT}`;
        ctx.fillStyle = tk.strong ? th.text : th.muted;
        ctx.fillText(tk.label, tk.x, ph + TIME_H / 2 + 1);
      }
      if (!this.bars.length) return;
      const n = this.bars.length;
      // gösterge son değer etiketleri
      for (const p of this.panes) {
        const inds = p.key === 'main' ? this.indicators.filter((i) => K.IND[i.id].overlay && !K.IND[i.id].volume) : [p.ind];
        for (const ind of inds) {
          if (!ind.visible || !ind.result) continue;
          for (const pl of ind.result.plots) {
            if (pl.type !== 'line' || pl.volumeScale || !pl.name) continue;
            const v = pl.values[n - 1 - (pl.offset || 0)];
            if (v == null || v !== v) continue;
            const dec = p.key === 'main' ? this.prec : Math.abs(v) < 1 ? Math.max(4, this.prec) : 2;
            this.axisLabel(ctx, p, { y: this.yOf(p, v), text: p.key === 'main' ? this.pfmt(v) : K.fmt(v, dec), bg: pl.color, fg: '#fff' });
          }
        }
      }
      const main = this.panes[0];
      for (const l of this.drawings.axisLabels()) this.axisLabel(ctx, main, { y: this.yOf(main, l.v), text: this.pfmt(l.v), bg: l.bg, fg: '#fff' });
      for (const l of this.tradeLines || []) this.axisLabel(ctx, main, { y: this.yOf(main, l.price), text: this.pfmt(l.price), bg: l.color, fg: '#fff' });
      for (const a of this.alerts) if (a.active) this.axisLabel(ctx, main, { y: this.yOf(main, a.price), text: this.pfmt(a.price), bg: th.alert, fg: '#14161c' });
      const b = this.lastBar();
      let sub = null;
      if (this.tf !== '1M' && !this.full) {
        const left = K.barNext(b.t, this.tf) - Date.now();
        if (left > 0) sub = K.fmtCountdown(left);
      }
      this.axisLabel(ctx, main, { y: this.yOf(main, b.c), text: this.pfmt(b.c), sub, bg: b.c >= b.o ? th.up : th.down, fg: '#fff', pin: true });
    }
    drawCrosshair(ctx) {
      const m = this.mouse, th = this.theme;
      if (!m || m.x < 0 || m.y < 0 || m.x >= this.plotW || m.y >= this.plotH) {
        if (this.extT == null || !this.bars.length) return;
        const x = Math.round(this.xOf(Math.round(this.timeToIdx(this.extT)))) + 0.5;
        if (x < 0 || x > this.plotW) return;
        ctx.save();
        ctx.setLineDash([4, 4]); ctx.strokeStyle = th.cross; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.plotH); ctx.stroke();
        ctx.restore();
        return;
      }
      if (this.drag && this.drag.type !== 'pan') return;
      const i = Math.round(this.idxF(m.x));
      const x = Math.round(this.xOf(i)) + 0.5, y = Math.round(m.y) + 0.5;
      ctx.save();
      ctx.setLineDash([4, 4]); ctx.strokeStyle = th.cross; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.plotH); ctx.moveTo(0, y); ctx.lineTo(this.plotW, y); ctx.stroke();
      ctx.restore();
      const p = this.paneAt(m.y);
      if (p) {
        const v = this.valOf(p, m.y);
        const dec = p.key === 'main' ? this.prec : Math.min(4, Math.max(2, p._dec));
        this.axisLabel(ctx, p, { y: m.y, text: p.key === 'main' ? this.pfmt(v) : K.fmt(v, dec), bg: th.crossBg, fg: '#fff' });
      }
      const t = this.idxToTime(i);
      const txt = K.fmtDateTime(t, this.tf);
      ctx.font = `600 11px ${FONT}`;
      const w = ctx.measureText(txt).width + 16;
      const bx = K.clamp(x - w / 2, 0, this.plotW - w);
      ctx.fillStyle = th.crossBg;
      K.roundRect(ctx, bx, this.plotH + 3, w, TIME_H - 6, 3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + w / 2, this.plotH + TIME_H / 2 + 0.5);
    }

    // Ekran görüntüsü (lejant metniyle birlikte)
    snapshot() {
      const c = document.createElement('canvas');
      c.width = this.canvas.width; c.height = this.canvas.height;
      const x = c.getContext('2d');
      x.drawImage(this.canvas, 0, 0);
      x.scale(this.dpr, this.dpr);
      const b = this.bars[this.bars.length - 1];
      x.font = `600 13px ${FONT}`; x.fillStyle = this.theme.text; x.textBaseline = 'top';
      const f = (v) => K.fmt(v, this.prec);
      x.fillText(`${this.symbol.s} · ${K.TF[this.tf].label} · ${this.symbol.ex}${this.live ? '' : K.t(' (simüle)')}   ${K.t('A')} ${f(b.o)}  ${K.t('Y')} ${f(b.h)}  ${K.t('D')} ${f(b.l)}  ${K.t('K')} ${f(b.c)}`, 10, 8);
      x.font = `11px ${FONT}`; x.fillStyle = this.theme.muted;
      x.fillText('Kandil · ' + new Date().toLocaleString(K.locale), 10, this.H - TIME_H - 18);
      return c.toDataURL('image/png');
    }
  }

  K.Chart = Chart;
})(window.K);
