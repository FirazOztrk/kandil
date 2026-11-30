/* Kandil — çizim araçları */
(function (K) {
  'use strict';

  const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const FIB_COL = ['#8b93a5', '#ef5350', '#ff9800', '#4caf50', '#26a69a', '#4f8cff', '#8b93a5'];
  const NPTS = { trend: 2, ray: 2, ext: 2, arrow: 2, hline: 1, hray: 1, vline: 1, channel: 3, rect: 2, ellipse: 2, fib: 2, text: 1, long: 1, short: 1, dprange: 2 };
  const DEF_COLOR = { trend: '#4f8cff', ray: '#4f8cff', ext: '#4f8cff', arrow: '#f5a524', hline: '#f5a524', hray: '#f5a524', vline: '#8b93a5', channel: '#4f8cff', rect: '#c86bfa', ellipse: '#22c1c3', fib: '#8b93a5', text: '#d6dae3', long: '#26a69a', short: '#ef5350', dprange: '#4f8cff' };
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
      const pt = this.toPt(x, y);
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
        if (item.type === 'text') {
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
    onDbl(x, y) {
      const h = this.hitTest(x, y);
      if (h && h.item.type === 'text') {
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
        if (it.type !== 'hline' && it.type !== 'vline') {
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
      }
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
        const pts = it.type === 'hline' ? [{ x: c.plotW / 2, y: P[0].y }] : it.type === 'vline' ? [{ x: P[0].x, y: c.panes[0].top + c.panes[0].h / 2 }] : P;
        for (const q of pts) {
          ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = sel ? th.bg : th.bg; ctx.fill();
          ctx.lineWidth = 1.5; ctx.strokeStyle = sel ? '#f5a524' : it.color; ctx.stroke();
        }
      }
      ctx.restore();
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
        else if (it === this.sel && it.type !== 'vline' && it.type !== 'text') it.points.forEach((q) => out.push({ v: q.p, bg: it.color }));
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
