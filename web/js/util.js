/* Kandil — yardımcı fonksiyonlar */
window.K = window.K || {};
(function (K) {
  'use strict';

  const MIN = 60e3, HOUR = 3600e3, DAY = 86400e3, WEEK = 7 * DAY;
  K.MIN = MIN; K.HOUR = HOUR; K.DAY = DAY; K.WEEK = WEEK;

  K.TF = {
    '1s':  { ms: 1000,     label: K.t('1sn'),  name: K.t('1 saniye'), group: K.t('Saniye'), spotOnly: true },
    '1m':  { ms: MIN,      label: K.t('1dk'),  name: K.t('1 dakika'), group: K.t('Dakika') },
    '3m':  { ms: 3 * MIN,  label: K.t('3dk'),  name: K.t('3 dakika'), group: K.t('Dakika') },
    '5m':  { ms: 5 * MIN,  label: K.t('5dk'),  name: K.t('5 dakika'), group: K.t('Dakika') },
    '15m': { ms: 15 * MIN, label: K.t('15dk'), name: K.t('15 dakika'), group: K.t('Dakika') },
    '30m': { ms: 30 * MIN, label: K.t('30dk'), name: K.t('30 dakika'), group: K.t('Dakika') },
    '1h':  { ms: HOUR,     label: K.t('1s'),   name: K.t('1 saat'), group: K.t('Saat') },
    '2h':  { ms: 2 * HOUR, label: K.t('2s'),   name: K.t('2 saat'), group: K.t('Saat') },
    '4h':  { ms: 4 * HOUR, label: K.t('4s'),   name: K.t('4 saat'), group: K.t('Saat') },
    '6h':  { ms: 6 * HOUR, label: K.t('6s'),   name: K.t('6 saat'), group: K.t('Saat') },
    '8h':  { ms: 8 * HOUR, label: K.t('8s'),   name: K.t('8 saat'), group: K.t('Saat') },
    '12h': { ms: 12 * HOUR, label: K.t('12s'), name: K.t('12 saat'), group: K.t('Saat') },
    '1d':  { ms: DAY,      label: K.t('1G'),   name: K.t('1 gün'), group: K.t('Gün') },
    '3d':  { ms: 3 * DAY,  label: K.t('3G'),   name: K.t('3 gün'), group: K.t('Gün') },
    '1w':  { ms: WEEK,     label: K.t('1H'),   name: K.t('1 hafta'), group: K.t('Gün') },
    '1M':  { ms: 30 * DAY, label: K.t('1A'),   name: K.t('1 ay'), group: K.t('Gün') },
  };
  K.TF_ORDER = Object.keys(K.TF);
  K.TF_FAV = ['1m', '5m', '15m', '1h', '4h', '12h', '1d', '1w'];
  K.isIntraday = (tf) => K.TF[tf].ms < DAY;

  // Bar başlangıcı (UTC, Binance ile uyumlu)
  K.barStart = function (t, tf) {
    if (tf === '1M') { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); }
    if (tf === '1w') { const off = 4 * DAY; return Math.floor((t - off) / WEEK) * WEEK + off; }
    const ms = K.TF[tf].ms; return Math.floor(t / ms) * ms;
  };
  K.barNext = function (t, tf) {
    if (tf === '1M') { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); }
    return t + K.TF[tf].ms;
  };
  K.barPrev = function (t, tf) {
    if (tf === '1M') { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1); }
    return t - K.TF[tf].ms;
  };

  // ---- Biçimlendirme ----
  K.precFor = function (p) {
    const a = Math.abs(p);
    return a >= 10 ? 2 : a >= 0.1 ? 4 : a >= 0.01 ? 5 : a >= 0.001 ? 6 : 8;
  };
  // Çok küçük sayılar için kısa gösterim: 0.00000827 -> 0.0₅827
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  K.fmtQ = function (v, prec, signed) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v), sign = v < 0 ? '-' : signed && v > 0 ? '+' : '';
    if (a === 0 || a >= 0.001 || prec < 6) return signed ? K.fmtSigned(v, prec) : K.fmt(v, prec);
    const zeros = -Math.floor(Math.log10(a)) - 1;
    const sig = String(Math.round(a * Math.pow(10, zeros + 4))).replace(/0+$/, '') || '0';
    return sign + '0.0' + String(zeros).split('').map((d) => SUB[+d]).join('') + sig;
  };
  // Piyasa değeri gibi çok büyük değerler: hassasiyet < 0 ise 2.045T / 612.5B / 45.20M biçimi
  K.fmtBig = function (v) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v);
    if (a >= 1e12) return (v / 1e12).toFixed(3) + 'T';
    if (a >= 1e9) return (v / 1e9).toFixed(a >= 1e11 ? 1 : 2) + 'B';
    if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    return v.toFixed(0);
  };
  K.fmt = function (v, prec) {
    if (v == null || !isFinite(v)) return '—';
    return prec < 0 || Math.abs(v) >= 1e9 ? K.fmtBig(v) : v.toFixed(prec);
  };
  K.fmtSigned = (v, prec) => (!isFinite(v) ? '—' : (v > 0 ? '+' : '') + (prec < 0 || Math.abs(v) >= 1e9 ? K.fmtBig(v) : v.toFixed(prec)));
  // <input type="number"> için: büyük değerlerde kısaltma kullanma
  K.fmtInput = (v, prec) => (prec < 0 ? String(Math.round(v)) : K.fmt(v, prec));
  K.fmtPct = (v) => (!isFinite(v) ? '—' : (v > 0 ? '+' : '') + v.toFixed(2) + '%');
  K.fmtVol = function (v) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v);
    if (a >= 1e12) return (v / 1e12).toFixed(2) + 'T';
    if (a >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return (v / 1e3).toFixed(2) + 'K';
    return v.toFixed(a < 10 ? 2 : 0);
  };
  // Ay ve gün kısaltmaları seçili dile göre (Intl)
  (function () {
    const loc = K.locale || 'tr-TR';
    const fm = (o) => new Intl.DateTimeFormat(loc, Object.assign({ timeZone: 'UTC' }, o));
    try {
      const mf = fm({ month: 'short' }), wf = fm({ weekday: 'short' });
      K.AY = Array.from({ length: 12 }, (_, m) => mf.format(Date.UTC(2021, m, 15)).replace(/\.$/, ''));
      K.GUN = Array.from({ length: 7 }, (_, d) => wf.format(Date.UTC(2021, 0, 3 + d)).replace(/\.$/, ''));
    } catch (e) {
      K.AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
      K.GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    }
  })();
  K.pad = (n) => (n < 10 ? '0' : '') + n;
  K.fmtDateTime = function (t, tf) {
    const d = new Date(t);
    const date = `${K.GUN[d.getDay()]} ${d.getDate()} ${K.AY[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`;
    if (tf && !K.isIntraday(tf)) return date;
    return `${date}  ${K.pad(d.getHours())}:${K.pad(d.getMinutes())}${tf === '1s' ? ':' + K.pad(d.getSeconds()) : ''}`;
  };
  K.fmtDuration = function (ms) {
    const a = Math.abs(ms);
    const d = Math.floor(a / DAY), h = Math.floor((a % DAY) / HOUR), m = Math.floor((a % HOUR) / MIN);
    const G = K.t('g'), S = K.t('s'), DK = K.t('dk');
    if (d > 0) return d + G + (h ? ' ' + h + S : '');
    if (h > 0) return h + S + (m ? ' ' + m + DK : '');
    return m + DK;
  };
  K.fmtCountdown = function (ms) {
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (d > 0) return d + K.t('g') + ' ' + h + K.t('s');
    if (h > 0) return K.pad(h) + ':' + K.pad(m) + ':' + K.pad(sec);
    return K.pad(m) + ':' + K.pad(sec);
  };
  K.decimalsForStep = function (step) {
    if (!isFinite(step) || step <= 0) return 2;
    return K.clamp(Math.ceil(-Math.log10(step) + 0.0001), 0, 8);
  };

  // ---- Matematik / rastgele ----
  K.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  K.hash = function (s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  K.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  K.gauss = function (r) {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  K.niceStep = function (range, maxTicks) {
    const raw = range / Math.max(1, maxTicks);
    if (!isFinite(raw) || raw <= 0) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * mag;
  };
  K.hexA = function (hex, a) {
    if (!hex || hex[0] !== '#') return hex;
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };

  // ---- Depolama ----
  K.store = {
    get(k, d) {
      try { const v = localStorage.getItem('kandil.' + k); return v == null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem('kandil.' + k, JSON.stringify(v)); } catch (e) { /* kota */ } },
    del(k) { try { localStorage.removeItem('kandil.' + k); } catch (e) { /* yok */ } },
  };

  // ---- Olay yayıcı ----
  K.Emitter = class {
    constructor() { this._h = {}; }
    on(e, f) { (this._h[e] = this._h[e] || []).push(f); return () => this.off(e, f); }
    off(e, f) { const a = this._h[e]; if (a) { const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); } }
    emit(e, ...args) { (this._h[e] || []).slice().forEach((f) => f(...args)); }
  };

  K.uid = () => Math.random().toString(36).slice(2, 10);
  K.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  K.trLower = (s) => String(s).toLocaleLowerCase('tr');
  K.h = function (tag, attrs, html) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') el.className = attrs[k];
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    if (html != null) el.innerHTML = html;
    return el;
  };
})(window.K);
