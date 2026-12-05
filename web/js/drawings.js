/* Kandil — çizim araçları */
(function (K) {
  'use strict';

  const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const FIB_COL = ['#8b93a5', '#ef5350', '#ff9800', '#4caf50', '#26a69a', '#4f8cff', '#8b93a5'];
  const NPTS = {
    trend: 2, ray: 2, ext: 2, arrow: 2, hline: 1, hray: 1, vline: 1, channel: 3, rect: 2, ellipse: 2, fib: 2, text: 1, long: 1, short: 1, dprange: 2,
    // ek araçlar (path ve brush serbest sayıda nokta alır)
    pitchfork: 3, gannfan: 2, fibext: 3, fibtime: 2, fibfan: 2, xabcd: 5, abcd: 4, elliott: 6, elliottabc: 4, hs: 7,
    triangle: 3, circle: 2, cycle: 2, regtrend: 2, note: 1, pricelabel: 1, arrowup: 1, arrowdown: 1, path: Infinity, brush: Infinity,
  };
  const DEF_COLOR = {
    trend: '#4f8cff', ray: '#4f8cff', ext: '#4f8cff', arrow: '#f5a524', hline: '#f5a524', hray: '#f5a524', vline: '#8b93a5', channel: '#4f8cff', rect: '#c86bfa', ellipse: '#22c1c3', fib: '#8b93a5', text: '#d6dae3', long: '#26a69a', short: '#ef5350', dprange: '#4f8cff',
    pitchfork: '#c86bfa', gannfan: '#22c1c3', fibext: '#8b93a5', fibtime: '#4f8cff', fibfan: '#f5a524', xabcd: '#4f8cff', abcd: '#26a69a', elliott: '#f5a524', elliottabc: '#ef5350', hs: '#c86bfa',
    triangle: '#22c1c3', circle: '#f5a524', cycle: '#8b93a5', regtrend: '#4f8cff', note: '#4f8cff', pricelabel: '#4f8cff', arrowup: '#26a69a', arrowdown: '#ef5350', path: '#4f8cff', brush: '#f5a524',
  };
  const FIBEXT = [0, 0.618, 1, 1.272, 1.618, 2, 2.618];
  const FIBTIME = [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
  const FIBFAN = [0.236, 0.382, 0.5, 0.618, 0.786];
  const GANN = [[1, 8], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [8, 1]];
  // çok noktalı desenlerde nokta etiketleri
  const LABELS = { xabcd: ['X', 'A', 'B', 'C', 'D'], abcd: ['A', 'B', 'C', 'D'], elliott: ['0', '1', '2', '3', '4', '5'], elliottabc: ['0', 'A', 'B', 'C'] };
  const POLY = new Set(['xabcd', 'abcd', 'elliott', 'elliottabc', 'hs', 'path', 'brush']);
  const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Ubuntu, sans-serif';
  K.DRAW_TYPES = Object.keys(NPTS);

  function distSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const L = dx * dx + dy * dy;
    let t = L ? ((px - a.x) * dx + (py - a.y) * dy) / L : 0;
    t = K.clamp(t, 0, 1);
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
  }
  // a'dan b yönünde uzat
  function extend(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    if (L < 1e-6) return b;
    const k = 20000 / L;
    return { x: a.x + dx * k, y: a.y + dy * k };
  }

  class Drawings {
    constructor(chart) {
      this.c = chart;
      this.items = [];
      this.tool = 'cross';
      this.pending = null; this.sel = null; this.hover = null; this.drag = null; this.measure = null; this.down = null;
      this.magnet = false; this.locked = false; this.hidden = false;
      this.history = [];
    }

    setTool(t, keepMeasure) {
      this.tool = t;
      if (this.pending && this.pending.type === 'path' && this.pending.points.length > 2) { this.finishPath(); return; }
      if (this.pending && this.pending !== this.measure) {
        const i = this.items.indexOf(this.pending);
        if (i >= 0) this.items.splice(i, 1);
      }
      this.pending = null;
      if (!keepMeasure) this.measure = null;
      this.c.emit('tool', t);
      this.c.invalidate();
    }
    load(items) { this.items = Array.isArray(items) ? items : []; this.sel = null; this.hover = null; this.pending = null; this.measure = null; this.history = []; }
    save() { this.c.emit('drawings', this.items); }
    snapshot() { this.history.push(JSON.stringify(this.items)); if (this.history.length > 80) this.history.shift(); }
    undo() {
      const s = this.history.pop();
      if (s == null) return false;
      this.items = JSON.parse(s); this.sel = null; this.hover = null;
      this.c.emit('select', null); this.save(); this.c.invalidate();
      return true;
    }
    select(it) { this.sel = it; this.c.emit('select', it); this.c.invalidate(); }
    remove(it) {
      const i = this.items.indexOf(it);
      if (i < 0) return;
      this.snapshot(); this.items.splice(i, 1);
      if (this.sel === it) this.select(null);
      this.save(); this.c.invalidate();
    }
    clear() { if (!this.items.length) return; this.snapshot(); this.items = []; this.select(null); this.save(); this.c.invalidate(); }
    update(it, props) { this.snapshot(); Object.assign(it, props); this.save(); this.c.invalidate(); }
    addHLine(price) {
      this.snapshot();
      const it = { id: K.uid(), type: 'hline', points: [{ t: this.c.idxToTime(this.c.bars.length - 1), p: price }], color: DEF_COLOR.hline, width: 2, text: '' };
      this.items.push(it); this.save(); this.select(it);
    }

    // ekran <-> veri
    toPt(x, y, snap) {
      const c = this.c, p = c.panes[0];
      const idx = Math.round(c.idxF(x));
      let price = c.valOf(p, y);
      if (snap !== false && this.magnet) {
        const b = c.bars[K.clamp(idx, 0, c.bars.length - 1)];
        if (b && idx >= 0 && idx < c.bars.length) {
          let best = price, bd = Infinity;
          for (const v of [b.o, b.h, b.l, b.c]) { const d = Math.abs(c.yOf(p, v) - y); if (d < bd) { bd = d; best = v; } }
          if (bd < 40) price = best;
        }
      }
      return { t: c.idxToTime(idx), p: price };
    }
    toXY(pt) { const c = this.c; return { x: c.xOf(c.timeToIdx(pt.t)), y: c.yOf(c.panes[0], pt.p) }; }

    // ---- olaylar ----
    onDown(x, y, pane, e) {
      const c = this.c;
      this.down = { x, y };
      if (this.tool === 'cross' && e && e.shiftKey && pane && pane.key === 'main') this.setTool('measure');
      if (this.tool === 'cross') {
        if (this.measure) { this.measure = null; c.invalidate(); }
        if (this.hidden) return false;
        const h = this.hitTest(x, y);
        if (h) {
          this.select(h.item);
          if (!this.locked) {
            this.snapshot();
            this.drag = { item: h.item, handle: h.handle, x0: x, y0: y, orig: h.item.points.map((q) => Object.assign({}, q)), moved: false };
          }
          return true;
        }
        if (this.sel) this.select(null);
        return false;
      }
      if (!pane || pane.key !== 'main') return false;
      const pt = this.toPt(x, y, this.tool !== 'brush');
      if (this.tool === 'brush') {
        const it = { id: K.uid(), type: 'brush', points: [pt], color: DEF_COLOR.brush, width: 2, text: '' };
        this.snapshot(); this.items.push(it); this.brush = it; this.sel = it;
        c.invalidate();
        return true;
      }
      if (this.tool === 'measure') {
        if (this.pending) { this.pending.points[1] = pt; this.pending = null; this.setTool('cross', true); }
        else { this.measure = { points: [pt, Object.assign({}, pt)] }; this.pending = this.measure; }
        c.invalidate();
        return true;
      }
      if (this.pending) {
        const pts = this.pending.points; pts[pts.length - 1] = pt;
        if (pts.length < NPTS[this.pending.type]) { pts.push(Object.assign({}, pt)); this.down = null; c.invalidate(); return true; }
        this.finish();
        return true;
      }
      const item = { id: K.uid(), type: this.tool, points: [pt], color: DEF_COLOR[this.tool] || '#4f8cff', width: 2, text: '' };
      if (this.tool === 'long' || this.tool === 'short') {
        const pane0 = c.panes[0], span = Math.abs(c.valOf(pane0, pane0.top) - c.valOf(pane0, pane0.top + pane0.h));
        const idx = Math.round(c.idxF(x)), t2 = c.idxToTime(idx + Math.max(12, Math.round(80 / c.spacing)));
        const dir = this.tool === 'long' ? 1 : -1;
        item.points = [pt, { t: t2, p: pt.p + dir * span * 0.1 }, { t: t2, p: pt.p - dir * span * 0.05 }];
        item.width = 1;
        this.snapshot(); this.items.push(item); this.save();
        this.setTool('cross'); this.select(item);
        return true;
      }
      if (NPTS[this.tool] === 1) {
        if (item.type === 'pricelabel') item.color = DEF_COLOR.pricelabel;
        if (item.type === 'text' || item.type === 'note') {
          this.setTool('cross');
          c.emit('textedit', '', (txt) => {
            if (!txt) return;
            this.snapshot(); item.text = txt; this.items.push(item); this.save(); this.select(item);
          });
          return true;
        }
        this.snapshot(); this.items.push(item); this.save();
        this.setTool('cross'); this.select(item);
        return true;
      }
      item.points.push(Object.assign({}, pt));
      this.snapshot();
      this.items.push(item);
      this.pending = item;
      this.sel = item;
      c.invalidate();
      return true;
    }
    finish() {
      const it = this.pending;
      this.pending = null;
      this.save();
      this.setTool('cross');
      this.select(it);
    }
    onMove(x, y) {
      const c = this.c;
      if (this.brush) {
        const P = this.brush.points, last = this.toXY(P[P.length - 1]);
        if (Math.hypot(last.x - x, last.y - y) >= 3) { P.push(this.toPt(x, y, false)); c.invalidate(); }
        return true;
      }
      if (this.pending) {
        const pts = this.pending.points;
        pts[pts.length - 1] = this.toPt(x, y);
        c.invalidate();
        return true;
      }
      if (this.drag) {
        const d = this.drag, dx = x - d.x0, dy = y - d.y0;
        if (!d.moved && Math.hypot(dx, dy) < 3) return true;
        d.moved = true;
        if (d.handle >= 0) {
          const P = d.item.points;
          P[d.handle] = this.toPt(x, y);
          if ((d.item.type === 'long' || d.item.type === 'short') && d.handle > 0) P[3 - d.handle].t = P[d.handle].t;
        }
        else d.item.points = d.orig.map((q) => { const s = this.toXY(q); return this.toPt(s.x + dx, s.y + dy, false); });
        c.invalidate();
        return true;
      }
      const h = this.hidden ? null : this.hitTest(x, y);
      const hv = h ? h.item : null;
      if (hv !== this.hover) { this.hover = hv; c.invalidate(); }
      return false;
    }
    onUp(x, y) {
      if (this.brush) {
        const it = this.brush;
        this.brush = null;
        if (it.points.length < 2) { this.items.splice(this.items.indexOf(it), 1); this.history.pop(); this.c.invalidate(); return true; }
        this.save(); this.setTool('cross'); this.select(it);
        return true;
      }
      if (this.drag) {
        if (!this.drag.moved) this.history.pop(); else this.save();
        this.drag = null;
        return true;
      }
      if (this.pending && this.down && Math.hypot(x - this.down.x, y - this.down.y) > 10) {
        // sürükle-bırak ile oluşturma
        const pts = this.pending.points; pts[pts.length - 1] = this.toPt(x, y);
        if (this.pending === this.measure) { this.pending = null; this.setTool('cross', true); }
        else if (pts.length < NPTS[this.pending.type]) { pts.push(Object.assign({}, pts[pts.length - 1])); this.down = null; }
        else this.finish();
        return true;
      }
      return false;
    }
    // çoklu çizgi: çift tıklayınca (ya da Esc) biter; hareketli son nokta ve çift tıklamanın tekrar noktası atılır
    finishPath() {
      const it = this.pending, P = it.points;
      P.pop();
      while (P.length > 2) {
        const a = this.toXY(P[P.length - 1]), b = this.toXY(P[P.length - 2]);
        if (Math.hypot(a.x - b.x, a.y - b.y) < 4) P.pop(); else break;
      }
      if (P.length < 2) { this.items.splice(this.items.indexOf(it), 1); this.pending = null; this.setTool('cross'); return; }
      this.finish();
    }
    onDbl(x, y) {
      if (this.pending && this.pending.type === 'path') { this.finishPath(); return true; }
      const h = this.hitTest(x, y);
      if (h && (h.item.type === 'text' || h.item.type === 'note')) {
        this.c.emit('textedit', h.item.text, (txt) => { if (txt) this.update(h.item, { text: txt }); });
        return true;
      }
      return false;
    }

    // ---- isabet testi ----
    hitTest(x, y) {
      const c = this.c, main = c.panes[0];
      if (!main || x > c.plotW || y > main.top + main.h) return null;
      for (let k = this.items.length - 1; k >= 0; k--) {
        const it = this.items[k];
        if (it === this.pending) continue;
        const P = it.points.map((q) => this.toXY(q));
        if (it.type !== 'hline' && it.type !== 'vline' && it.type !== 'brush') {
          for (let j = 0; j < P.length; j++) if (Math.hypot(P[j].x - x, P[j].y - y) <= 7) return { item: it, handle: j };
        }
        if (this.hitBody(it, P, x, y)) return { item: it, handle: -1 };
      }
      return null;
    }
    hitBody(it, P, x, y) {
      const T = 5, c = this.c;
      switch (it.type) {
        case 'trend': case 'arrow': return distSeg(x, y, P[0], P[1]) <= T;
        case 'channel': {
          if (P.length < 3) return distSeg(x, y, P[0], P[1]) <= T;
          const B = chanB(P);
          if (distSeg(x, y, P[0], P[1]) <= T || distSeg(x, y, B[0], B[1]) <= T) return true;
          return inPoly(x, y, [P[0], P[1], B[1], B[0]]);
        }
        case 'ellipse': {
          const cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2, rx = Math.abs(P[1].x - P[0].x) / 2 + T, ry = Math.abs(P[1].y - P[0].y) / 2 + T;
          return ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry) <= 1;
        }
        case 'long': case 'short': {
          const x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x), ys = [P[0].y, P[1].y, P[2].y];
          return x >= x0 - T && x <= x1 + T && y >= Math.min(...ys) - T && y <= Math.max(...ys) + T;
        }
        case 'ray': return distSeg(x, y, P[0], extend(P[0], P[1])) <= T;
        case 'ext': return distSeg(x, y, extend(P[1], P[0]), extend(P[0], P[1])) <= T;
        case 'hline': return Math.abs(y - P[0].y) <= T;
        case 'hray': return x >= P[0].x - T && Math.abs(y - P[0].y) <= T;
        case 'vline': return Math.abs(x - P[0].x) <= T;
        case 'rect': case 'dprange': {
          const x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x), y0 = Math.min(P[0].y, P[1].y), y1 = Math.max(P[0].y, P[1].y);
          return x >= x0 - T && x <= x1 + T && y >= y0 - T && y <= y1 + T;
        }
        case 'fib': {
          const x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x);
          if (x < x0 - T || x > x1 + T) return false;
          const y0 = Math.min(P[0].y, P[1].y), y1 = Math.max(P[0].y, P[1].y);
          return y >= y0 - T && y <= y1 + T;
        }
        case 'text': {
          const ctx = c.ctx; ctx.font = `600 14px ${FONT}`;
          const w = ctx.measureText(it.text || '').width;
          return x >= P[0].x - 4 && x <= P[0].x + w + 4 && y >= P[0].y - 18 && y <= P[0].y + 6;
        }
        case 'note': case 'pricelabel': {
          const b = this.labelBox(it, P[0]);
          return x >= b.x - T && x <= b.x + b.w + T && y >= b.y - T && y <= b.y + b.h + T;
        }
        case 'arrowup': case 'arrowdown': return Math.abs(x - P[0].x) <= 10 && Math.abs(y - P[0].y - (it.type === 'arrowup' ? 14 : -14)) <= 16;
        case 'triangle': return P.length === 3 && (inPoly(x, y, P) || [0, 1, 2].some((k) => distSeg(x, y, P[k], P[(k + 1) % 3]) <= T));
        case 'circle': { const r = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y); return Math.hypot(x - P[0].x, y - P[0].y) <= r + T; }
        case 'pitchfork': {
          if (P.length < 3) return distSeg(x, y, P[0], P[1]) <= T;
          const f = forkLines(P);
          return f.some(([a, b]) => distSeg(x, y, a, b) <= T);
        }
        case 'gannfan': return gannRays(P).some((b) => distSeg(x, y, P[0], b) <= T);
        case 'fibfan': return fanRays(it, P, c).some((b) => distSeg(x, y, P[0], b) <= T);
        case 'fibtime': case 'cycle': return this.vlines(it, P).some((vx) => Math.abs(x - vx) <= T);
        case 'fibext': {
          if (P.length < 3) return distSeg(x, y, P[0], P[1]) <= T;
          const { x0, x1, ys } = this.extLevels(it, P);
          return x >= x0 - T && x <= x1 + T && y >= Math.min(...ys) - T && y <= Math.max(...ys) + T;
        }
        case 'regtrend': { const r = this.regLines(it); return !!r && inPoly(x, y, [r.up[0], r.up[1], r.dn[1], r.dn[0]]); }
      }
      if (POLY.has(it.type)) for (let k = 1; k < P.length; k++) if (distSeg(x, y, P[k - 1], P[k]) <= T) return true;
      return false;
    }

    // ---- çizim ----
    render(ctx) {
      if (!this.hidden) for (const it of this.items) this.drawItem(ctx, it, it === this.sel, it === this.hover);
      if (this.measure) this.drawMeasure(ctx, this.measure);
    }
    drawItem(ctx, it, sel, hov) {
      const c = this.c, th = c.theme;
      const P = it.points.map((q) => this.toXY(q));
      ctx.save();
      ctx.strokeStyle = it.color; ctx.fillStyle = it.color; ctx.lineWidth = it.width || 2;
      ctx.lineCap = 'round';
      const line = (a, b) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
      switch (it.type) {
        case 'trend': line(P[0], P[1]); break;
        case 'arrow': {
          line(P[0], P[1]);
          const ang = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x), L = 10 + (it.width || 2) * 2;
          ctx.beginPath();
          ctx.moveTo(P[1].x, P[1].y);
          ctx.lineTo(P[1].x - L * Math.cos(ang - 0.45), P[1].y - L * Math.sin(ang - 0.45));
          ctx.lineTo(P[1].x - L * Math.cos(ang + 0.45), P[1].y - L * Math.sin(ang + 0.45));
          ctx.closePath(); ctx.fill();
          break;
        }
        case 'channel': {
          line(P[0], P[1]);
          if (P.length < 3) break;
          const B = chanB(P);
          ctx.fillStyle = K.hexA(it.color, 0.1);
          ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.lineTo(B[1].x, B[1].y); ctx.lineTo(B[0].x, B[0].y); ctx.closePath(); ctx.fill();
          line(B[0], B[1]);
          ctx.setLineDash([5, 5]); ctx.lineWidth = 1;
          line({ x: (P[0].x + B[0].x) / 2, y: (P[0].y + B[0].y) / 2 }, { x: (P[1].x + B[1].x) / 2, y: (P[1].y + B[1].y) / 2 });
          ctx.setLineDash([]);
          break;
        }
        case 'ellipse': {
          const cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2;
          ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(P[1].x - P[0].x) / 2, Math.abs(P[1].y - P[0].y) / 2, 0, 0, Math.PI * 2);
          ctx.fillStyle = K.hexA(it.color, 0.12); ctx.fill(); ctx.stroke();
          break;
        }
        case 'long': case 'short': this.drawPosition(ctx, it, P); break;
        case 'dprange': this.drawMeasure(ctx, it); break;
        case 'ray': line(P[0], extend(P[0], P[1])); break;
        case 'ext': line(extend(P[1], P[0]), extend(P[0], P[1])); break;
        case 'hline': line({ x: 0, y: P[0].y }, { x: c.plotW, y: P[0].y }); break;
        case 'hray': line(P[0], { x: c.plotW, y: P[0].y }); break;
        case 'vline': line({ x: P[0].x, y: 0 }, { x: P[0].x, y: c.plotH }); break;
        case 'rect': {
          const x0 = Math.min(P[0].x, P[1].x), y0 = Math.min(P[0].y, P[1].y), w = Math.abs(P[1].x - P[0].x), h = Math.abs(P[1].y - P[0].y);
          ctx.fillStyle = K.hexA(it.color, 0.14); ctx.fillRect(x0, y0, w, h);
          ctx.lineWidth = Math.max(1, (it.width || 2) - 1); ctx.strokeRect(x0, y0, w, h);
          break;
        }
        case 'fib': {
          const x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x);
          const p0 = it.points[0].p, p1 = it.points[1].p;
          const ys = FIB.map((f) => c.yOf(c.panes[0], p1 + (p0 - p1) * f));
          for (let k = 0; k < FIB.length - 1; k++) {
            ctx.fillStyle = K.hexA(FIB_COL[k + 1], 0.08);
            ctx.fillRect(x0, Math.min(ys[k], ys[k + 1]), x1 - x0, Math.abs(ys[k + 1] - ys[k]));
          }
          ctx.font = `11px ${FONT}`; ctx.textBaseline = 'bottom'; ctx.textAlign = 'right';
          FIB.forEach((f, k) => {
            ctx.strokeStyle = FIB_COL[k]; ctx.lineWidth = 1;
            line({ x: x0, y: ys[k] }, { x: x1, y: ys[k] });
            ctx.fillStyle = FIB_COL[k];
            ctx.fillText(`${f} (${K.fmt(p1 + (p0 - p1) * f, c.prec)})`, x0 - 4, ys[k] + 5);
          });
          ctx.setLineDash([4, 4]); ctx.strokeStyle = K.hexA('#8b93a5', 0.8); ctx.lineWidth = 1;
          line(P[0], P[1]); ctx.setLineDash([]);
          break;
        }
        case 'pitchfork': {
          if (P.length < 3) { line(P[0], P[1]); break; }
          const f = forkLines(P);
          ctx.fillStyle = K.hexA(it.color, 0.08);
          ctx.beginPath(); ctx.moveTo(f[1][0].x, f[1][0].y); ctx.lineTo(f[1][1].x, f[1][1].y); ctx.lineTo(f[2][1].x, f[2][1].y); ctx.lineTo(f[2][0].x, f[2][0].y); ctx.closePath(); ctx.fill();
          f.forEach(([a, b]) => line(a, b));
          ctx.setLineDash([4, 4]); ctx.lineWidth = 1; line(P[1], P[2]); ctx.setLineDash([]);
          break;
        }
        case 'gannfan': {
          ctx.lineWidth = 1; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          gannRays(P).forEach((b, k) => { line(P[0], b); const [a, z] = GANN[k], q = { x: P[0].x + (P[1].x - P[0].x), y: P[0].y + ((P[1].y - P[0].y) * a) / z }; ctx.fillText(`${a}/${z}`, q.x + 3, q.y - 2); });
          break;
        }
        case 'fibfan': {
          ctx.lineWidth = 1; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          fanRays(it, P, c).forEach((b, k) => { ctx.strokeStyle = FIB_COL[k + 1]; line(P[0], b); ctx.fillStyle = FIB_COL[k + 1]; ctx.fillText(String(FIBFAN[k]), P[1].x + 3, c.yOf(c.panes[0], it.points[0].p + (it.points[1].p - it.points[0].p) * FIBFAN[k]) - 2); });
          ctx.setLineDash([4, 4]); ctx.strokeStyle = K.hexA('#8b93a5', 0.8); line(P[0], P[1]); ctx.setLineDash([]);
          break;
        }
        case 'fibtime': case 'cycle': {
          const xs = this.vlines(it, P);
          ctx.lineWidth = 1; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          xs.forEach((vx, k) => {
            ctx.strokeStyle = it.type === 'fibtime' ? FIB_COL[k % FIB_COL.length] : it.color;
            line({ x: vx, y: 0 }, { x: vx, y: c.panes[0].top + c.panes[0].h });
            if (it.type === 'fibtime') { ctx.fillStyle = ctx.strokeStyle; ctx.fillText(String(FIBTIME[k]), vx + 3, 4); }
          });
          break;
        }
        case 'fibext': {
          if (P.length < 3) { ctx.setLineDash([4, 4]); line(P[0], P[1]); ctx.setLineDash([]); break; }
          const { x0, x1, ys, vals } = this.extLevels(it, P);
          ctx.font = `11px ${FONT}`; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
          FIBEXT.forEach((f, k) => {
            const col = FIB_COL[k % FIB_COL.length];
            ctx.strokeStyle = col; ctx.lineWidth = 1; line({ x: x0, y: ys[k] }, { x: x1, y: ys[k] });
            ctx.fillStyle = col; ctx.fillText(`${f} (${K.fmt(vals[k], c.prec)})`, x0 + 4, ys[k] - 2);
          });
          ctx.setLineDash([4, 4]); ctx.strokeStyle = K.hexA('#8b93a5', 0.8); ctx.lineWidth = 1;
          line(P[0], P[1]); line(P[1], P[2]); ctx.setLineDash([]);
          break;
        }
        case 'xabcd': case 'abcd': case 'elliott': case 'elliottabc': case 'hs': case 'path': case 'brush': {
          if (it.type === 'xabcd' && P.length >= 3) {
            ctx.fillStyle = K.hexA(it.color, 0.12);
            ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.lineTo(P[2].x, P[2].y); ctx.closePath(); ctx.fill();
            if (P.length >= 5) { ctx.beginPath(); ctx.moveTo(P[2].x, P[2].y); ctx.lineTo(P[3].x, P[3].y); ctx.lineTo(P[4].x, P[4].y); ctx.closePath(); ctx.fill(); }
          }
          ctx.lineJoin = 'round';
          ctx.beginPath(); P.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
          if (it.type === 'hs' && P.length >= 5) {
            const a = P[2], b = P[4], x0 = P[0].x, x1 = P[P.length - 1].x, k = (b.y - a.y) / ((b.x - a.x) || 1e-6);
            ctx.setLineDash([5, 4]); ctx.lineWidth = 1;
            line({ x: x0, y: a.y + k * (x0 - a.x) }, { x: x1, y: a.y + k * (x1 - a.x) }); ctx.setLineDash([]);
          }
          this.patternLabels(ctx, it, P);
          break;
        }
        case 'triangle': {
          ctx.beginPath(); P.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
          ctx.fillStyle = K.hexA(it.color, 0.14); ctx.fill(); ctx.stroke();
          break;
        }
        case 'circle': {
          ctx.beginPath(); ctx.arc(P[0].x, P[0].y, Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y), 0, Math.PI * 2);
          ctx.fillStyle = K.hexA(it.color, 0.12); ctx.fill(); ctx.stroke();
          break;
        }
        case 'regtrend': {
          const r = this.regLines(it);
          if (!r) break;
          ctx.fillStyle = K.hexA(it.color, 0.08);
          ctx.beginPath(); ctx.moveTo(r.up[0].x, r.up[0].y); ctx.lineTo(r.up[1].x, r.up[1].y); ctx.lineTo(r.dn[1].x, r.dn[1].y); ctx.lineTo(r.dn[0].x, r.dn[0].y); ctx.closePath(); ctx.fill();
          ctx.lineWidth = 1; line(r.up[0], r.up[1]); line(r.dn[0], r.dn[1]);
          ctx.lineWidth = it.width || 2; ctx.setLineDash([6, 4]); line(r.mid[0], r.mid[1]); ctx.setLineDash([]);
          break;
        }
        case 'note': case 'pricelabel': {
          const b = this.labelBox(it, P[0]);
          ctx.fillStyle = it.color;
          roundRect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill();
          ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(b.x + 6, b.y + b.h); ctx.lineTo(b.x + 16, b.y + b.h); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = `600 12px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(b.text, b.x + 8, b.y + b.h / 2 + 0.5);
          break;
        }
        case 'arrowup': case 'arrowdown': {
          const up = it.type === 'arrowup', d = up ? 1 : -1, x = P[0].x, y = P[0].y + d * 4;
          ctx.beginPath();
          ctx.moveTo(x, y); ctx.lineTo(x + 9, y + d * 11); ctx.lineTo(x + 4, y + d * 11); ctx.lineTo(x + 4, y + d * 24);
          ctx.lineTo(x - 4, y + d * 24); ctx.lineTo(x - 4, y + d * 11); ctx.lineTo(x - 9, y + d * 11); ctx.closePath();
          ctx.fill();
          break;
        }
        case 'text': {
          ctx.font = `600 14px ${FONT}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
          ctx.fillText(it.text || '', P[0].x, P[0].y);
          if (sel || hov) {
            const w = ctx.measureText(it.text || '').width;
            ctx.strokeStyle = K.hexA('#f5a524', 0.8); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
            ctx.strokeRect(P[0].x - 4, P[0].y - 17, w + 8, 22); ctx.setLineDash([]);
          }
          break;
        }
      }
      if ((sel || hov) && it.type !== 'text') {
        const pts = it.type === 'hline' ? [{ x: c.plotW / 2, y: P[0].y }] : it.type === 'vline' ? [{ x: P[0].x, y: c.panes[0].top + c.panes[0].h / 2 }] : it.type === 'brush' ? [P[0], P[P.length - 1]] : P;
        for (const q of pts) {
          ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = sel ? th.bg : th.bg; ctx.fill();
          ctx.lineWidth = 1.5; ctx.strokeStyle = sel ? '#f5a524' : it.color; ctx.stroke();
        }
      }
      ctx.restore();
    }
    // not / fiyat etiketi kutusu (noktanın sağ üstünde)
    labelBox(it, a) {
      const ctx = this.c.ctx;
      ctx.font = `600 12px ${FONT}`;
      const text = it.type === 'pricelabel' ? K.fmt(it.points[0].p, this.c.prec) : it.text || '';
      const w = ctx.measureText(text).width + 16;
      return { x: a.x + 8, y: a.y - 34, w, h: 24, text };
    }
    // Fibonacci zaman bölgeleri ve döngü çizgilerinin x konumları
    vlines(it, P) {
      const dx = P[1].x - P[0].x, out = [];
      if (Math.abs(dx) < 2) return [P[0].x];
      if (it.type === 'fibtime') FIBTIME.forEach((f) => out.push(P[0].x + dx * f));
      else for (let k = 0; k < 60; k++) { const vx = P[0].x + dx * k; if (vx < -10 || vx > this.c.plotW + 10) { if (k > 1) break; continue; } out.push(vx); }
      return out;
    }
    // Trend tabanlı Fibonacci uzatma: C noktasından (B − A) farkının katları
    extLevels(it, P) {
      const [a, b, cc] = it.points, d = b.p - a.p, c = this.c;
      const vals = FIBEXT.map((f) => cc.p + d * f), ys = vals.map((v) => c.yOf(c.panes[0], v));
      const x0 = Math.min(P[1].x, P[2].x), x1 = Math.max(P[2].x + Math.abs(P[2].x - P[1].x), P[2].x + 60);
      return { x0, x1, ys, vals };
    }
    // Regresyon trendi: iki zaman noktası arasındaki kapanışlara doğrusal regresyon ± 2 standart sapma
    regLines(it) {
      const c = this.c, b = c.bars, p = c.panes[0];
      let i0 = Math.round(c.timeToIdx(it.points[0].t)), i1 = Math.round(c.timeToIdx(it.points[1].t));
      if (i0 > i1) [i0, i1] = [i1, i0];
      i0 = K.clamp(i0, 0, b.length - 1); i1 = K.clamp(i1, 0, b.length - 1);
      const n = i1 - i0 + 1;
      if (n < 2) return null;
      let sx = 0, sy = 0, sxy = 0, sxx = 0;
      for (let k = 0; k < n; k++) { const y = b[i0 + k].c; sx += k; sy += y; sxy += k * y; sxx += k * k; }
      const m = (n * sxy - sx * sy) / (n * sxx - sx * sx), q = (sy - m * sx) / n;
      let dv = 0;
      for (let k = 0; k < n; k++) { const e = b[i0 + k].c - (q + m * k); dv += e * e; }
      const sd = Math.sqrt(dv / n) * 2, v0 = q, v1 = q + m * (n - 1);
      const X0 = c.xOf(i0), X1 = c.xOf(i1), Y = (v) => c.yOf(p, v);
      // tutamaçlar regresyon çizgisinin uçlarında dursun
      it.points[0].p = v0; it.points[0].t = b[i0].t; it.points[1].p = v1; it.points[1].t = b[i1].t;
      return { mid: [{ x: X0, y: Y(v0) }, { x: X1, y: Y(v1) }], up: [{ x: X0, y: Y(v0 + sd) }, { x: X1, y: Y(v1 + sd) }], dn: [{ x: X0, y: Y(v0 - sd) }, { x: X1, y: Y(v1 - sd) }] };
    }
    // Desen etiketleri (X A B C D, Elliott 1-5, omuz-baş-omuz) ve harmonik oranlar
    patternLabels(ctx, it, P) {
      const names = it.type === 'hs' ? ['', K.t('Sol omuz'), '', K.t('Baş'), '', K.t('Sağ omuz'), ''] : LABELS[it.type];
      ctx.font = `600 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tag = (q, txt, above) => {
        if (!txt) return;
        const w = ctx.measureText(txt).width + 10, y = q.y + (above ? -14 : 14);
        ctx.fillStyle = it.color; roundRect(ctx, q.x - w / 2, y - 9, w, 18, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(txt, q.x, y + 0.5);
      };
      if (names) P.forEach((q, k) => {
        const prev = P[k - 1], next = P[k + 1];
        const above = (prev ? q.y <= prev.y : true) && (next ? q.y <= next.y : true) ? true : (prev ? q.y < prev.y : next ? q.y < next.y : true);
        tag(q, names[k], above);
      });
      const pts = it.points, ratio = (a, b, c2, d) => { const r = Math.abs(pts[c2].p - pts[d].p) / (Math.abs(pts[a].p - pts[b].p) || 1e-12); return r.toFixed(3); };
      const mid = (a, b, txt) => {
        ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.strokeStyle = K.hexA(it.color, 0.7);
        ctx.beginPath(); ctx.moveTo(P[a].x, P[a].y); ctx.lineTo(P[b].x, P[b].y); ctx.stroke(); ctx.setLineDash([]);
        const w = ctx.measureText(txt).width + 8, x = (P[a].x + P[b].x) / 2, y = (P[a].y + P[b].y) / 2;
        ctx.fillStyle = K.hexA('#14161c', 0.75); roundRect(ctx, x - w / 2, y - 8, w, 16, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(txt, x, y + 0.5);
      };
      if (it.type === 'xabcd') {
        if (P.length >= 3) mid(0, 2, ratio(0, 1, 1, 2));
        if (P.length >= 4) mid(1, 3, ratio(1, 2, 2, 3));
        if (P.length >= 5) { mid(2, 4, ratio(2, 3, 3, 4)); mid(0, 4, ratio(0, 1, 1, 4)); }
      } else if (it.type === 'abcd') {
        if (P.length >= 3) mid(0, 2, ratio(0, 1, 1, 2));
        if (P.length >= 4) mid(1, 3, ratio(1, 2, 2, 3));
      }
    }
    drawPosition(ctx, it, P) {
      const c = this.c, x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x), w = x1 - x0;
      const e = it.points[0].p, tp = it.points[1].p, sl = it.points[2].p;
      const up = '#26a69a', dn = '#ef5350';
      ctx.fillStyle = K.hexA(up, 0.2); ctx.fillRect(x0, Math.min(P[0].y, P[1].y), w, Math.abs(P[1].y - P[0].y));
      ctx.fillStyle = K.hexA(dn, 0.2); ctx.fillRect(x0, Math.min(P[0].y, P[2].y), w, Math.abs(P[2].y - P[0].y));
      ctx.strokeStyle = '#8b93a5'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, P[0].y); ctx.lineTo(x1, P[0].y); ctx.stroke();
      const pct = (v) => K.fmtPct(((v - e) / e) * 100);
      const rr = Math.abs(sl - e) > 0 ? Math.abs(tp - e) / Math.abs(sl - e) : 0;
      const label = (txt, y, bg) => {
        ctx.font = `600 11px ${FONT}`;
        const tw = ctx.measureText(txt).width + 12, bx = x0 + w / 2 - tw / 2;
        ctx.fillStyle = bg; roundRect(ctx, bx, y - 10, tw, 20, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + tw / 2, y);
      };
      const tY = P[1].y + (P[1].y < P[0].y ? -12 : 12), sY = P[2].y + (P[2].y > P[0].y ? 12 : -12);
      label(K.t('Hedef {0} ({1})', K.fmt(tp, c.prec), pct(tp)), tY, up);
      label(K.t('Stop {0} ({1})', K.fmt(sl, c.prec), pct(sl)), sY, dn);
      label(K.t('{0} · Giriş {1} · R/K {2}', it.type === 'long' ? K.t('Uzun') : K.t('Kısa'), K.fmt(e, c.prec), rr.toFixed(2)), P[0].y, '#4a5163');
    }
    drawMeasure(ctx, m) {
      const c = this.c;
      const P = m.points.map((q) => this.toXY(q));
      const a = m.points[0], b = m.points[1];
      const up = b.p >= a.p;
      const col = up ? '#4f8cff' : '#ef5350';
      const x0 = Math.min(P[0].x, P[1].x), y0 = Math.min(P[0].y, P[1].y), w = Math.abs(P[1].x - P[0].x), h = Math.abs(P[1].y - P[0].y);
      ctx.save();
      ctx.fillStyle = K.hexA(col, 0.16); ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = col; ctx.lineWidth = 1;
      const midX = (P[0].x + P[1].x) / 2, midY = (P[0].y + P[1].y) / 2;
      ctx.beginPath(); ctx.moveTo(midX, P[0].y); ctx.lineTo(midX, P[1].y); ctx.moveTo(P[0].x, midY); ctx.lineTo(P[1].x, midY); ctx.stroke();
      // ok başları
      const ah = (x, y, dir) => { ctx.beginPath(); ctx.moveTo(x - 4, y - 5 * dir); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 5 * dir); ctx.stroke(); };
      ah(midX, P[1].y, P[1].y > P[0].y ? 1 : -1);
      const dp = b.p - a.p, pct = (dp / a.p) * 100;
      const bars = Math.round(c.timeToIdx(b.t) - c.timeToIdx(a.t));
      const lines = [`${K.fmtSigned(dp, c.prec)} (${K.fmtPct(pct)})`, K.t('{0} bar, {1}', bars, K.fmtDuration(b.t - a.t))];
      ctx.font = `600 12px ${FONT}`;
      const tw = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 16;
      const bx = midX - tw / 2, by = up ? y0 - 46 : y0 + h + 6;
      ctx.fillStyle = col; roundRect(ctx, bx, by, tw, 40, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lines[0], midX, by + 13); ctx.font = `12px ${FONT}`; ctx.fillText(lines[1], midX, by + 28);
      ctx.restore();
    }
    // fiyat ekseninde gösterilecek etiketler
    axisLabels() {
      const out = [];
      if (this.hidden) return out;
      for (const it of this.items) {
        if (it.type === 'hline' || it.type === 'hray') out.push({ v: it.points[0].p, bg: it.color });
        else if (it === this.sel && !['vline', 'text', 'note', 'fibtime', 'cycle', 'brush'].includes(it.type)) it.points.forEach((q) => out.push({ v: q.p, bg: it.color }));
      }
      return out;
    }
  }

  // paralel kanalın ikinci çizgisi: 3. nokta ile 1. çizgi arasındaki dikey fark kadar kaydırılır
  function chanB(P) {
    const dx = P[1].x - P[0].x;
    const yA = Math.abs(dx) < 1e-6 ? P[0].y : P[0].y + ((P[1].y - P[0].y) * (P[2].x - P[0].x)) / dx;
    const dy = P[2].y - yA;
    return [{ x: P[0].x, y: P[0].y + dy }, { x: P[1].x, y: P[1].y + dy }];
  }
  // Andrews çatalı: orta çizgi P0'dan P1-P2 ortasına; kollar P1 ve P2'den paralel
  function forkLines(P) {
    const m = { x: (P[1].x + P[2].x) / 2, y: (P[1].y + P[2].y) / 2 }, dx = m.x - P[0].x, dy = m.y - P[0].y;
    const far = (a) => extend(a, { x: a.x + dx, y: a.y + dy });
    return [[P[0], far(P[0])], [P[1], far(P[1])], [P[2], far(P[2])]];
  }
  function gannRays(P) {
    const dx = P[1].x - P[0].x, dy = P[1].y - P[0].y;
    return GANN.map(([a, z]) => extend(P[0], { x: P[0].x + dx, y: P[0].y + (dy * a) / z }));
  }
  function fanRays(it, P, c) {
    return FIBFAN.map((f) => extend(P[0], { x: P[1].x, y: c.yOf(c.panes[0], it.points[0].p + (it.points[1].p - it.points[0].p) * f) }));
  }
  function inPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  K.roundRect = roundRect;
  K.Drawings = Drawings;
  K.DEF_DRAW_COLOR = DEF_COLOR;
})(window.K);
