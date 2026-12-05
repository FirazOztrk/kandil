/* Kandil — uygulama arayüzü */
(function (K) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const svg = (inner, extra) => `<svg viewBox="0 0 24 24"${extra || ''}>${inner}</svg>`;
  const XSVG = svg('<path d="M6 6l12 12M18 6L6 18"/>');
  const TRASH = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>');

  const DEFAULT_INDS = [{ id: 'vol' }, { id: 'ema', params: { len: 20, color: '#f5a524' } }, { id: 'ema', params: { len: 50, color: '#4f8cff' } }, { id: 'rsi' }];
  const CHART_TYPES = [
    ['candles', K.t('Mum çubukları'), '<path d="M7 3v18M17 5v14"/><rect x="5" y="7" width="4" height="9" fill="currentColor"/><rect x="15" y="8" width="4" height="6"/>'],
    ['hollow', K.t('İçi boş mumlar'), '<path d="M7 3v4M7 16v5M17 5v3M17 14v5"/><rect x="5" y="7" width="4" height="9"/><rect x="15" y="8" width="4" height="6" fill="currentColor"/>'],
    ['heikin', 'Heikin Ashi', '<path d="M6 4v16M12 6v12M18 3v14"/><rect x="4.5" y="8" width="3" height="8" fill="currentColor"/><rect x="10.5" y="9" width="3" height="6" fill="currentColor"/><rect x="16.5" y="5" width="3" height="8" fill="currentColor"/>'],
    ['bars', K.t('Çubuklar (OHLC)'), '<path d="M7 4v16M4 8h3M7 15h3M16 3v15M13 6h3M16 13h3"/>'],
    ['line', K.t('Çizgi'), '<path d="M3 17l5-6 4 3 6-8 3 3"/>'],
    ['area', K.t('Alan'), '<path d="M3 17l5-6 4 3 6-8 3 3v12H3z" fill="currentColor" fill-opacity=".25" stroke="none"/><path d="M3 17l5-6 4 3 6-8 3 3"/>'],
    ['baseline', K.t('Taban çizgisi (Baseline)'), '<path d="M3 12h18" stroke-dasharray="2 2"/><path d="M3 15l4-5 4 3 4-7 6 4"/>'],
    ['stepline', K.t('Basamaklı çizgi'), '<path d="M3 17h5v-5h5v3h4V7h4"/>'],
    ['columns', K.t('Sütunlar'), '<path d="M5 20v-8M10 20V8M15 20v-6M20 20V5" stroke-width="3"/>'],
    ['hlc', K.t('HLC çubukları'), '<path d="M7 4v16M7 15h3M16 3v15M16 8h3"/>'],
    ['highlow', K.t('Yüksek-Düşük'), '<rect x="5" y="6" width="4" height="12"/><rect x="15" y="3" width="4" height="10"/>'],
    ['renko', 'Renko', '<rect x="3" y="14" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/><rect x="15" y="4" width="5" height="5" fill="currentColor"/>'],
    ['linebreak', K.t('Line Break (3 çizgi)'), '<rect x="4" y="12" width="4" height="8"/><rect x="10" y="6" width="4" height="8" fill="currentColor"/><rect x="16" y="3" width="4" height="5"/>'],
    ['kagi', 'Kagi', '<path d="M4 19v-8h5v6h5V5h6v8"/>'],
    ['pnf', K.t('Nokta ve Şekil (P&F)'), '<path d="M4 5l4 4M8 5l-4 4M4 13l4 4M8 13l-4 4"/><circle cx="16" cy="8" r="2.5"/><circle cx="16" cy="15" r="2.5"/>'],
  ];
  const TOOLS = [
    { id: 'cross', t: K.t('Artı imleç (Esc)'), i: '<path d="M12 3v18M3 12h18"/>' }, null,
    { id: 'trend', t: K.t('Trend çizgisi (Alt+T)'), i: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.8"/><circle cx="19" cy="5" r="1.8"/>' },
    { id: 'ray', t: K.t('Işın'), i: '<path d="M5 19L21 3"/><circle cx="5" cy="19" r="1.8"/><circle cx="12" cy="12" r="1.8"/>' },
    { id: 'ext', t: K.t('Uzatılmış çizgi'), i: '<path d="M2 22L22 2"/><circle cx="8" cy="16" r="1.8"/><circle cx="16" cy="8" r="1.8"/>' },
    { id: 'hline', t: K.t('Yatay çizgi (Alt+H)'), i: '<path d="M2 12h20"/><circle cx="12" cy="12" r="1.8"/>' },
    { id: 'hray', t: K.t('Yatay ışın (Alt+J)'), i: '<path d="M7.5 12H22"/><circle cx="5.5" cy="12" r="1.8"/>' },
    { id: 'vline', t: K.t('Dikey çizgi (Alt+V)'), i: '<path d="M12 2v20"/><circle cx="12" cy="12" r="1.8"/>' },
    { id: 'arrow', t: K.t('Ok'), i: '<path d="M5 19L18 6"/><path d="M11 6h7v7" fill="none"/>' }, null,
    { id: 'channel', t: K.t('Paralel kanal (Alt+C)'), i: '<path d="M3 15L15 4M9 20L21 9"/><path d="M6 17.5L18 6.5" stroke-dasharray="2 2"/>' },
    { id: 'fib', t: K.t('Fibonacci düzeltmesi (Alt+F)'), i: '<path d="M3 4h18M3 9h18M3 13h18M3 20h18"/>' },
    { id: 'rect', t: K.t('Dikdörtgen (Alt+R)'), i: '<rect x="4" y="6" width="16" height="12" rx="1"/>' },
    { id: 'ellipse', t: K.t('Elips'), i: '<ellipse cx="12" cy="12" rx="9" ry="6"/>' },
    { id: 'text', t: K.t('Metin'), i: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>' }, null,
    { id: 'long', t: K.t('Uzun pozisyon (hedef / stop)'), i: '<rect x="4" y="4" width="16" height="8" fill="currentColor" fill-opacity=".25"/><rect x="4" y="12" width="16" height="7"/><path d="M4 12h16"/>' },
    { id: 'short', t: K.t('Kısa pozisyon (hedef / stop)'), i: '<rect x="4" y="5" width="16" height="7"/><rect x="4" y="12" width="16" height="8" fill="currentColor" fill-opacity=".25"/><path d="M4 12h16"/>' },
    { id: 'dprange', t: K.t('Tarih ve fiyat aralığı'), i: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2"/><path d="M12 7v10M9 14l3 3 3-3"/>' },
    { id: 'measure', t: K.t('Ölçüm (Shift + tıkla)'), i: '<path d="M4 17L17 4l3 3L7 20z"/><path d="M8 13l2 2M11 10l2 2M14 7l2 2"/>' }, null,
    { tg: 'magnet', t: K.t('Mıknatıs modu (OHLC değerlerine yapışır)'), i: '<path d="M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3z"/><path d="M6 7h4M14 7h4"/>' },
    { tg: 'locked', t: K.t('Çizimleri kilitle'), i: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' },
    { tg: 'hidden', t: K.t('Çizimleri gizle'), i: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' },
    { act: 'clear', t: K.t('Tüm çizimleri kaldır'), i: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>' },
  ];
  // Sol araç çubuğu grupları: her grup son seçilen aracı gösterir, köşe üçgeni tüm araçları açar
  const NEW_TOOLS = {
    path: [K.t('Çoklu çizgi (çift tıklayınca biter)'), '<path d="M3 18l5-9 5 5 4-8 4 4"/><circle cx="3" cy="18" r="1.5"/><circle cx="21" cy="10" r="1.5"/>'],
    cycle: [K.t('Döngü çizgileri'), '<path d="M5 4v16M12 4v16M19 4v16"/><path d="M5 12h14" stroke-dasharray="2 2"/>'],
    pitchfork: [K.t('Andrews çatalı'), '<path d="M3 12l8-1M11 5l10-2M11 11l10-1M11 18l10 1M11 5v13"/>'],
    regtrend: [K.t('Regresyon trendi'), '<path d="M3 17L21 7"/><path d="M3 13L21 3M3 21L21 11" stroke-dasharray="3 2"/>'],
    fibext: [K.t('Fibonacci uzatma (3 nokta)'), '<path d="M3 20l5-10 5 6"/><path d="M13 4h8M13 8h8M13 12h8"/>'],
    fibtime: [K.t('Fibonacci zaman bölgeleri'), '<path d="M4 4v16M7 4v16M10 4v16M15 4v16M22 4v16"/>'],
    fibfan: [K.t('Fibonacci yelpazesi'), '<path d="M3 20L21 4M3 20l18-7M3 20l18-3M3 20h18"/>'],
    gannfan: [K.t('Gann yelpazesi'), '<path d="M3 21L21 3M3 21l18-9M3 21l9-18M3 21h18M3 21V3"/>'],
    xabcd: [K.t('XABCD harmonik desen'), '<path d="M3 17l4-11 5 7 4-9 5 13"/>'],
    abcd: [K.t('ABCD deseni'), '<path d="M4 17l5-10 5 7 6-10"/>'],
    hs: [K.t('Omuz-baş-omuz'), '<path d="M2 18l4-7 3 4 3-11 3 11 3-4 4 7"/><path d="M5 15h14" stroke-dasharray="2 2"/>'],
    elliott: [K.t('Elliott itki dalgası (1-5)'), '<path d="M2 19l4-7 3 3 5-11 3 5 5-6"/>'],
    elliottabc: [K.t('Elliott düzeltme dalgası (ABC)'), '<path d="M3 6l6 10 5-6 7 10"/>'],
    circle: [K.t('Daire'), '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'],
    triangle: [K.t('Üçgen'), '<path d="M12 4l9 16H3z"/>'],
    brush: [K.t('Fırça (serbest çizim)'), '<path d="M4 19c3 0 4-2 4-4 0-1.5 1-3 3-3"/><path d="M11 12l8-8 2 2-8 8z"/>'],
    note: [K.t('Not'), '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21l3-4M7 9h10M7 12h6"/>'],
    pricelabel: [K.t('Fiyat etiketi'), '<path d="M3 8h13l5 4-5 4H3z"/><path d="M7 12h5"/>'],
    arrowup: [K.t('Yukarı ok'), '<path d="M12 4l7 8h-4v8H9v-8H5z"/>'],
    arrowdown: [K.t('Aşağı ok'), '<path d="M12 20l7-8h-4V4H9v8H5z"/>'],
  };
  const toolDef = (id) => { const o = TOOLS.find((x) => x && x.id === id); return o ? { id, t: o.t, i: o.i } : { id, t: NEW_TOOLS[id][0], i: NEW_TOOLS[id][1] }; };
  const TOOL_GROUPS = [
    ['cursor', ['cross']], ['lines', ['trend', 'ray', 'ext', 'hline', 'hray', 'vline', 'arrow', 'path', 'cycle']],
    ['channels', ['channel', 'pitchfork', 'regtrend']], ['fib', ['fib', 'fibext', 'fibtime', 'fibfan', 'gannfan']],
    ['patterns', ['xabcd', 'abcd', 'hs', 'elliott', 'elliottabc']], ['shapes', ['rect', 'ellipse', 'circle', 'triangle', 'brush']],
    ['text', ['text', 'note', 'pricelabel', 'arrowup', 'arrowdown']], ['measure', ['long', 'short', 'dprange', 'measure']],
  ].map(([g, ids]) => ({ g, tools: ids.map(toolDef) }));
  const DRAW_NAMES = { trend: K.t('Trend çizgisi'), ray: K.t('Işın'), ext: K.t('Uzatılmış çizgi'), arrow: K.t('Ok'), hline: K.t('Yatay çizgi'), hray: K.t('Yatay ışın'), vline: K.t('Dikey çizgi'), channel: K.t('Paralel kanal'), rect: K.t('Dikdörtgen'), ellipse: K.t('Elips'), fib: 'Fibonacci', text: K.t('Metin'), long: K.t('Uzun pozisyon'), short: K.t('Kısa pozisyon'), dprange: K.t('Tarih/fiyat aralığı') };
  Object.keys(NEW_TOOLS).forEach((k) => { DRAW_NAMES[k] = NEW_TOOLS[k][0].replace(/ \(.*\)$/, ''); });
  const SWATCHES = ['#f5a524', '#4f8cff', '#26a69a', '#ef5350', '#c86bfa', '#22c1c3', '#d6dae3', '#8b93a5'];
  const RANGES = [
    [K.t('1G'), K.t('1 gün (5dk)'), '5m', K.DAY], [K.t('5G'), K.t('5 gün (15dk)'), '15m', 5 * K.DAY], [K.t('1A'), K.t('1 ay (1s)'), '1h', 30 * K.DAY],
    [K.t('3A'), K.t('3 ay (4s)'), '4h', 91 * K.DAY], [K.t('6A'), K.t('6 ay (4s)'), '4h', 182 * K.DAY], [K.t('YB'), K.t('Yılbaşından beri (1G)'), '1d', 'ytd'],
    [K.t('1Y'), K.t('1 yıl (1G)'), '1d', 365 * K.DAY], [K.t('5Y'), K.t('5 yıl (1H)'), '1w', 5 * 365 * K.DAY], [K.t('Tümü'), K.t('Tüm geçmiş (1A)'), '1M', 'all'],
  ];
  const COND = { up: { s: '↑', t: K.t('yukarı keserse') }, down: { s: '↓', t: K.t('aşağı keserse') }, cross: { s: '↕', t: K.t('keserse') } };

  // ---------- durum ----------
  const saved = K.store.get('state', {}) || {};
  const state = {
    symbol: K.findSymbol(saved.symbol) ? saved.symbol : 'BTCUSDT',
    tf: K.TF[saved.tf] ? saved.tf : '1h',
    type: CHART_TYPES.some((t) => t[0] === saved.type) ? saved.type : 'candles',
    theme: saved.theme === 'light' ? 'light' : 'dark',
    panel: saved.panel === null ? null : ['alerts', 'trade'].includes(saved.panel) ? saved.panel : 'watchlist',
    pct: !!saved.pct, invert: !!saved.invert, lev: [1, 2, 3, 5, 10, 20].includes(saved.lev) ? saved.lev : 1,
    log: !!saved.log,
    indicators: Array.isArray(saved.indicators) ? saved.indicators : DEFAULT_INDS,
    weights: saved.weights || null,
    draw: Object.assign({ magnet: false, locked: false, hidden: false }, saved.draw || {}),
    favTF: Array.isArray(saved.favTF) ? saved.favTF.filter((t) => K.TF[t]) : K.TF_FAV.slice(),
  };
  const cleanSyms = (arr) => (arr || []).filter((s, i, a) => K.findSymbol(s) && a.indexOf(s) === i);
  const defaultLists = () => K.DEFAULT_LISTS.map((l) => ({ id: l.id, name: l.name, symbols: cleanSyms(l.symbols) }));
  let lists = K.store.get('lists', null);
  if (!Array.isArray(lists) || !lists.length) lists = defaultLists();
  lists.forEach((l) => { l.symbols = cleanSyms(l.symbols); });
  if (!K.store.get('mig.v102', false)) {
    const defs = defaultLists();
    ['piyasa', 'altin', 'global', 'doviz'].forEach((id) => {
      const mine = lists.find((l) => l.id === id), def = defs.find((l) => l.id === id);
      if (mine && def) def.symbols.forEach((s) => { if (!mine.symbols.includes(s)) mine.symbols.push(s); });
    });
    ['oranlar', 'asya'].forEach((id) => {
      if (lists.some((l) => l.id === id)) return;
      const def = defs.find((l) => l.id === id), at = lists.findIndex((l) => l.id === 'gumus');
      if (def) lists.splice(at >= 0 ? at + 1 : lists.length, 0, def);
    });
    K.store.set('mig.v102', true);
    K.store.set('lists', lists);
  }
  if (!K.store.get('mig.piyasa', false)) {
    const pl = defaultLists().find((l) => l.id === 'piyasa');
    if (pl && !lists.some((l) => l.id === 'piyasa')) lists.splice(1, 0, pl);
    K.store.set('mig.piyasa', true);
    K.store.set('lists', lists);
  }
  let activeId = K.store.get('activeList', lists[0].id);
  if (!lists.some((l) => l.id === activeId)) activeId = lists[0].id;
  const activeList = () => lists.find((l) => l.id === activeId) || lists[0];
  const wl = () => activeList().symbols;
  const saveLists = () => { K.store.set('lists', lists); K.store.set('activeList', activeId); };
  K.store.del('watchlist'); K.store.del('wlCollapsed');
  let alerts = K.store.get('alerts', []) || [];
  const ticks = {}, lastPrice = {}, precCache = {}, wlSubs = {}, alertSubs = {};
  let curSym = null, detUnsub = null, unseen = 0, tfMoreBtn = null;

  // ---------- grafikler (çoklu grafik düzeni) ----------
  // Her yuva kendi sembolü, zaman dilimi, göstergeleri ve karşılaştırmalarıyla bağımsız bir grafiktir.
  // Üst çubuk ve paneller etkin yuvaya uygulanır; `chart` her zaman etkin grafiği gösterir.
  const LAYOUTS = { '1': 1, '2v': 2, '2h': 2, '3': 3, '4': 4 }, LAY_ORDER = ['1', '2v', '2h', '3', '4'];
  state.layout = LAYOUTS[saved.layout] ? saved.layout : '1';
  state.sync = Object.assign({ symbol: false, tf: false, cross: true }, saved.sync || {});
  state.slots = Array.isArray(saved.slots) ? saved.slots : [];
  state.toolPick = saved.toolPick && typeof saved.toolPick === 'object' ? saved.toolPick : {};
  const slots = [], chartHandlers = [];
  let active = null, chart = null;
  const indCfg = (c) => c.indicators.map((i) => ({ id: i.id, params: i.params, visible: i.visible, uid: i.uid }));
  // Etkin olmayan grafiklerden yalnızca yuvaya özgü / zararsız olaylar işlenir; kullanıcı etkileşimi grafiği etkinleştirir.
  const SLOT_EVENTS = new Set(['needhistory', 'drawings', 'indicators', 'layout', 'crosshair']);
  const ACTIVATE_EVENTS = new Set(['interact', 'symbol-click', 'indicator-settings', 'contextmenu', 'compare-remove']);
  const wrapH = (slot, ev, fn) => (...a) => {
    if (ACTIVATE_EVENTS.has(ev)) activate(slot);
    else if (slot !== active && !SLOT_EVENTS.has(ev)) return undefined;
    return fn(...a, slot);
  };
  function onChart(ev, fn) {
    chartHandlers.push([ev, fn]);
    slots.forEach((sl) => sl.chart.on(ev, wrapH(sl, ev, fn)));
  }
  function createSlot(cfg, el, loading) {
    if (!el) {
      el = K.h('div', { class: 'chart-cell' });
      loading = K.h('div', { class: 'chart-loading hidden' }, '<div class="spinner"></div>');
      el.appendChild(loading);
      $('#charts').appendChild(el);
    }
    const c = new K.Chart(el);
    c.type = state.type;
    c.setTheme(state.theme);
    if (cfg.weights) c.weights = Object.assign({ main: 3 }, cfg.weights);
    (cfg.indicators || DEFAULT_INDS).forEach((i) => c.addIndicator(i.id, i.params, { visible: i.visible, uid: i.uid }));
    Object.assign(c.drawings, state.draw);
    const slot = { chart: c, el, loading, sym: null, tf: K.TF[cfg.tf] ? cfg.tf : state.tf, seq: 0, unsub: null, cmp: [] };
    (cfg.cmp || []).forEach((x) => { if (K.findSymbol(x)) slot.cmp.push({ s: x, color: null, un: null, seq: 0 }); });
    chartHandlers.forEach(([ev, fn]) => c.on(ev, wrapH(slot, ev, fn)));
    slots.push(slot);
    return slot;
  }
  const slot0 = createSlot(Object.assign({ indicators: state.indicators, weights: state.weights, tf: state.tf }, state.slots[0] || {}), $('#chart'), $('#chartLoading'));
  active = slot0; chart = slot0.chart;
  chart.scale.log = state.log;
  chart.scale.pct = state.pct;
  chart.scale.invert = state.invert;

  function saveState() {
    if (!slots.length) return;
    const p0 = slots[0].chart;
    state.indicators = indCfg(p0);
    state.weights = p0.weights;
    state.draw = { magnet: chart.drawings.magnet, locked: chart.drawings.locked, hidden: chart.drawings.hidden };
    // kapatılan yuvaların ayarları korunur: düzen yeniden açılınca aynı semboller gelir
    // henüz veri yüklenmemiş yuvanın kayıtlı ayarı korunur (başlangıçta sembol kaybolmasın)
    state.slots = slots.map((sl, i) => (sl.sym
      ? { symbol: sl.sym.s, tf: sl.tf, indicators: indCfg(sl.chart), weights: sl.chart.weights, cmp: sl.cmp.map((e) => e.s) }
      : state.slots[i] || { tf: sl.tf }))
      .concat(state.slots.slice(slots.length));
    state.active = Math.max(0, slots.indexOf(active));
    K.store.set('state', state);
  }

  const precOf = (sym, price) => {
    if (sym.prec != null) return sym.prec;
    if (precCache[sym.s] == null && isFinite(price) && price > 0) precCache[sym.s] = K.precFor(price);
    return precCache[sym.s] != null ? precCache[sym.s] : 2;
  };
  const symLabel = (sym) => {
    const m = sym.type === 'kripto' && /^(.+?)(USDT|TRY)$/.exec(sym.s);
    return m ? `<span class="nm">${m[1]}<em>${m[2]}</em></span>` : `<span class="nm">${sym.s}</span>`;
  };
  const iconColor = (s) => `hsl(${K.hash(s) % 360} 52% 44%)`;
  const iconText = (sym) => sym.s.replace(/(USDT|TRY|USD)$/, '').slice(0, 1) || sym.s[0];

  // ---------- yükleme ----------
  async function load(s, tf, opts) {
    opts = opts || {};
    const slot = opts.slot || active, isAct = slot === active, c = slot.chart;
    const sym = K.findSymbol(s) || K.findSymbol('BTCUSDT');
    if (!tfOk(sym, tf)) {
      if (sym.dailyOnly) { toast(K.TF[tf].name + K.t(' bu sembolde yok'), K.t('Bu gösterge yalnızca günlük veriye sahip; 1 güne geçildi.'), '', 3500); tf = '1d'; }
      else { toast(K.TF[tf].name + K.t(' bu sembolde yok'), K.t('Saniyelik veri yalnızca Binance spot sembollerinde var; 1 dakikaya geçildi.'), '', 3500); tf = '1m'; }
    }
    const changed = !slot.sym || slot.sym.s !== sym.s;
    slot.sym = sym; slot.tf = tf;
    if (isAct) { curSym = sym; state.symbol = sym.s; state.tf = tf; }
    saveState();
    const seq = ++slot.seq;
    if (slot.unsub) { slot.unsub(); slot.unsub = null; }
    slot.loading.classList.remove('hidden');
    if (isAct) {
      $('#symText').textContent = sym.s;
      updateTF(); markActiveRow();
      if (changed) { subscribeDetails(sym); renderDrawbar(null); }
    }
    // Eşitleme: etkin grafikte sembol / zaman dilimi değişince diğer grafiklere uygula
    if (isAct && !opts.noSync) applySync();
    let res;
    try { res = await K.feed.history(sym, tf, { count: opts.count || 1000 }); }
    catch (e) { console.error(e); res = { bars: [] }; }
    if (seq !== slot.seq) return;
    slot.loading.classList.add('hidden');
    if (!res.bars.length) { toast(K.t('Veri alınamadı'), sym.s + K.t(' için veri bulunamadı.'), 'err'); return; }
    const prec = precOf(sym, res.bars[res.bars.length - 1].c);
    c.drawings.load(K.store.get('draw.' + sym.s, []));
    c.alerts = alerts.filter((a) => a.sym === sym.s && a.kind !== 'ind');
    c.setData(sym, tf, res.bars, prec, res.live);
    if (opts.fitFrom != null) c.fitFrom(opts.fitFrom);
    if (slot === active) {
      updateChartTrade(); renderReplayBar();
      if (state.panel === 'trade') renderPaper();
    }
    slot.unsub = K.feed.subscribeBars(sym, tf, (bar) => {
      if (seq !== slot.seq) return;
      c.updateBar(bar);
      onPrice(sym.s, bar.c);
    });
    loadCompares(slot);
    if (slot === active) { updateStatus(); renderDetails(); }
  }

  onChart('needhistory', async (slot) => {
    const c = slot.chart, raw = c.src || c.bars;
    if (!slot.sym || c.loadingMore || c.historyDone || !raw.length) return;
    const first = raw[0];
    if (raw.length > 20000 || (!c.live && first.t < Date.UTC(2005, 0, 1))) { c.historyDone = true; return; }
    c.loadingMore = true;
    const seq = slot.seq;
    try {
      const res = await K.feed.history(slot.sym, slot.tf, { endTime: first.t - 1, count: 1000, anchor: first.o });
      if (seq !== slot.seq) return;
      const older = res.bars.filter((b) => b.t < (c.src || c.bars)[0].t);
      if (!older.length) c.historyDone = true;
      else { c.prepend(older); extendCompares(slot); }
    } catch (e) { c.historyDone = true; }
    finally { if (seq === slot.seq) c.loadingMore = false; }
  });

  // ---------- kullanıcı betikleri: sonuç gelince grafikler güncellenir ----------
  const usrSlots = (id) => slots.filter((sl) => sl.chart.indicators.some((i) => i.id === 'usr_' + id));
  K.scripts.onUpdate = (id) => usrSlots(id).forEach((sl) => sl.chart.recalc());

  // ---------- strateji test aracı ve betik düzenleyici ----------
  function openStrategy(selectId) {
    const scripts = K.scripts.list(), T = K.scripts.TEMPLATES;
    const opt = (v, l) => `<option value="${v}">${K.esc(l)}</option>`;
    const wrap = K.h('div', null,
      `<div class="st-top"><select class="inp" data-f="pick">` +
      (scripts.length ? `<optgroup label="${K.esc(K.t('Kayıtlı betiklerim'))}">${scripts.map((x) => opt('s:' + x.id, x.name)).join('')}</optgroup>` : '') +
      `<optgroup label="${K.esc(K.t('Hazır örnekler'))}">${T.map((x, i) => opt('t:' + i, x.name)).join('')}</optgroup>${opt('new', K.t('＋ Boş betik'))}</select>` +
      `<input class="inp" data-f="name" maxlength="40" placeholder="${K.esc(K.t('Betik adı'))}">` +
      `<button class="btn" data-a="save">${K.t('Kaydet')}</button><button class="btn" data-a="del">${K.t('Sil')}</button></div>` +
      `<textarea class="inp st-code" spellcheck="false" autocomplete="off"></textarea>` +
      `<div class="st-help">${K.esc(K.scripts.HELP)}</div><div class="st-msg"></div>` +
      `<div class="st-set">` +
      `<label>${K.t('Başlangıç sermayesi')}<input class="inp" data-f="cap" type="number" min="1" value="10000"></label>` +
      `<label>${K.t('Pozisyon büyüklüğü (% sermaye)')}<input class="inp" data-f="size" type="number" min="1" max="100" value="100"></label>` +
      `<label>${K.t('Komisyon % (her işlem)')}<input class="inp" data-f="fee" type="number" min="0" step="0.01" value="0.1"></label>` +
      `<label>${K.t('Zarar durdur % (0 = kapalı)')}<input class="inp" data-f="sl" type="number" min="0" step="0.5" value="0"></label>` +
      `<label>${K.t('Kâr al % (0 = kapalı)')}<input class="inp" data-f="tp" type="number" min="0" step="0.5" value="0"></label>` +
      `<label>${K.t('Veri')}<select class="inp" data-f="data">${opt('chart', K.t('Grafikteki barlar'))}${opt('2000', K.t('Son 2000 bar'))}${opt('5000', K.t('Son 5000 bar'))}</select></label>` +
      `<label class="chk"><input type="checkbox" data-f="long" checked>${K.t('Yalnızca uzun (long)')}</label></div>` +
      `<div class="st-btns"><button class="btn" data-a="add">${K.t('Grafiğe gösterge olarak ekle')}</button><button class="btn primary" data-a="test">▶ ${K.t('Test et')}</button></div>` +
      `<div class="st-res"></div>`);
    const f = (k) => $(`[data-f=${k}]`, wrap), msg = $('.st-msg', wrap), res = $('.st-res', wrap), code = $('.st-code', wrap);
    let cur = null;
    const say = (t, cls) => { msg.textContent = t || ''; msg.className = 'st-msg ' + (cls || ''); };
    const pick = (v) => {
      if (v.startsWith('s:')) { cur = K.scripts.get(v.slice(2)); f('name').value = cur.name; code.value = cur.code; }
      else if (v.startsWith('t:')) { cur = null; const t = T[+v.slice(2)]; f('name').value = t.name.replace(/ \(.*\)$/, ''); code.value = t.code; }
      else { cur = null; f('name').value = ''; code.value = "indicator('" + K.t('Betiğim') + "', { overlay: true });\nconst ort = sma(close, input('" + K.t('Uzunluk') + "', 20));\nplot(ort, 'SMA', '#4f8cff');\n"; }
      $('[data-a=del]', wrap).disabled = !cur;
      say('');
    };
    f('pick').onchange = () => pick(f('pick').value);
    f('pick').value = selectId ? 's:' + selectId : scripts.length ? 's:' + scripts[0].id : 't:0';
    pick(f('pick').value);
    // Sekme tuşu: iki boşluk
    code.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      e.preventDefault();
      const a = code.selectionStart;
      code.value = code.value.slice(0, a) + '  ' + code.value.slice(code.selectionEnd);
      code.selectionStart = code.selectionEnd = a + 2;
    });
    const saveCur = () => {
      const name = f('name').value.trim() || K.t('Betiğim');
      const sc = cur ? Object.assign({}, cur, { name, code: code.value }) : { id: K.uid(), name, code: code.value };
      K.scripts.save(sc);
      cur = K.scripts.get(sc.id);
      usrSlots(sc.id).forEach((sl) => { sl.chart.recalc(); sl.chart.layout(); sl.chart.buildLegend(); });
      const sel = f('pick');
      if (![...sel.options].some((o) => o.value === 's:' + sc.id)) {
        let g = sel.querySelector('optgroup');
        if (!g || g.label !== K.t('Kayıtlı betiklerim')) { g = document.createElement('optgroup'); g.label = K.t('Kayıtlı betiklerim'); sel.insertBefore(g, sel.firstChild); }
        g.appendChild(K.h('option', { value: 's:' + sc.id }, K.esc(name)));
      } else sel.querySelector(`option[value="s:${sc.id}"]`).textContent = name;
      sel.value = 's:' + sc.id;
      $('[data-a=del]', wrap).disabled = false;
      return sc;
    };
    $('[data-a=save]', wrap).onclick = () => { saveCur(); say(K.t('Kaydedildi.'), 'ok'); };
    $('[data-a=del]', wrap).onclick = () => {
      if (!cur) return;
      const id = cur.id;
      confirmBox(K.t('Betiği sil'), K.esc(K.t('“{0}” silinsin mi? Grafiklerdeki göstergesi de kaldırılır.', cur.name)), K.t('Sil'), () => {
        slots.forEach((sl) => sl.chart.indicators.filter((i) => i.id === 'usr_' + id).forEach((i) => sl.chart.removeIndicator(i.uid)));
        K.scripts.remove(id);
        const o = f('pick').querySelector(`option[value="s:${id}"]`);
        if (o) o.remove();
        f('pick').value = 't:0'; pick('t:0');
        saveState();
      });
    };
    $('[data-a=add]', wrap).onclick = async () => {
      const r = await K.scripts.run(code.value, (chart.src || chart.bars).slice(-300), {});
      if (!r.ok) { say(K.t('Hata: {0}', r.error) + (r.line ? ' (' + K.t('satır {0}', r.line) + ')' : ''), 'err'); return; }
      const sc = saveCur();
      const ind = chart.addIndicator('usr_' + sc.id);
      say(ind ? K.t('“{0}” grafiğe eklendi.', sc.name) : K.t('Eklenemedi.'), ind ? 'ok' : 'err');
    };
    $('[data-a=test]', wrap).onclick = async () => {
      if (!curSym) return;
      say(K.t('Test ediliyor…'));
      let bars = (chart.full || chart.src || chart.bars).slice();
      const want = f('data').value;
      if (want !== 'chart') {
        try { const h = await K.feed.history(curSym, state.tf, { count: +want }); if (h.bars.length) bars = h.bars; } catch (e) { /* grafikteki barlarla devam */ }
      }
      if (bars.length < 30) { say(K.t('Test için yeterli veri yok.'), 'err'); return; }
      const r = await K.scripts.run(code.value, bars, {});
      if (!r.ok) { say(K.t('Hata: {0}', r.error) + (r.line ? ' (' + K.t('satır {0}', r.line) + ')' : ''), 'err'); return; }
      if (!r.out.buy && !r.out.sell) { say(K.t('Betikte buy() / sell() yok; bu betik yalnızca gösterge olarak eklenebilir.'), 'err'); res.innerHTML = ''; return; }
      const num = (k, d) => { const v = parseFloat(f(k).value); return isFinite(v) ? v : d; };
      const o = { capital: Math.max(1, num('cap', 10000)), size: K.clamp(num('size', 100), 1, 100), fee: Math.max(0, num('fee', 0.1)), sl: Math.max(0, num('sl', 0)), tp: Math.max(0, num('tp', 0)), longOnly: f('long').checked };
      const bt = K.scripts.backtest(bars, r.out, o);
      say(K.t('{0} bar üzerinde test edildi ({1} → {2}).', bars.length, K.fmtDateTime(bars[0].t, state.tf), K.fmtDateTime(bars[bars.length - 1].t, state.tf)), 'ok');
      renderReport(bt, bars, o);
      chart.execs = bt.trades.flatMap((t) => [{ t: t.entryT, side: t.dir === 1 ? 'buy' : 'sell', price: t.entry }].concat(t.open ? [] : [{ t: t.exitT, side: t.dir === 1 ? 'sell' : 'buy', price: t.exit }]));
      chart.invalidate();
    };
    function renderReport(bt, bars, o) {
      const pc = (v) => `<span class="${v >= 0 ? 'up' : 'down'}">${K.fmtPct(v)}</span>`;
      const money = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toLocaleString(K.locale, { maximumFractionDigits: 2 });
      const M = [
        [K.t('Net kâr'), `<span class="${bt.net >= 0 ? 'up' : 'down'}">${money(bt.net)}</span> · ${pc(bt.netPct)}`],
        [K.t('Al ve tut'), pc(bt.hold)], [K.t('İşlem sayısı'), String(bt.count)], [K.t('Kazanma oranı'), K.fmtPct(bt.winRate).replace('+', '')],
        [K.t('Kâr faktörü'), bt.pf === Infinity ? '∞' : bt.pf.toFixed(2)], [K.t('En büyük düşüş'), `<span class="down">−${bt.maxDD.toFixed(2)}%</span>`],
        [K.t('Ortalama işlem'), pc(bt.avg)], [K.t('En iyi / en kötü'), `${pc(bt.best)} / ${pc(bt.worst)}`],
      ];
      res.innerHTML = `<div class="st-metrics">${M.map(([k, v]) => `<div><div class="k">${K.esc(k)}</div><div class="v">${v}</div></div>`).join('')}</div><canvas class="st-eq"></canvas>` +
        `<div class="st-trades"><table><thead><tr><th>#</th><th>${K.t('Yön')}</th><th>${K.t('Giriş')}</th><th>${K.t('Giriş fiyatı')}</th><th>${K.t('Çıkış')}</th><th>${K.t('Çıkış fiyatı')}</th><th>${K.t('Sonuç')}</th><th>${K.t('Neden')}</th></tr></thead><tbody>` +
        bt.trades.slice().reverse().map((t, k) => `<tr><td>${bt.trades.length - k}</td><td>${t.dir === 1 ? K.t('Uzun') : K.t('Kısa')}</td><td>${K.fmtDateTime(t.entryT, state.tf)}</td><td>${K.fmt(t.entry, chart.prec)}</td><td>${K.fmtDateTime(t.exitT, state.tf)}</td><td>${K.fmt(t.exit, chart.prec)}</td><td>${pc(t.pct)}</td><td>${K.esc(t.why)}</td></tr>`).join('') +
        `</tbody></table>${bt.trades.length ? '' : `<div class="res-empty">${K.t('Bu aralıkta hiç işlem oluşmadı.')}</div>`}</div>`;
      // sermaye eğrisi ve al-tut karşılaştırması
      const cv = $('.st-eq', res), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const x = cv.getContext('2d'), css = getComputedStyle(document.body);
      x.scale(dpr, dpr);
      const eq = bt.equity, hold = bars.map((b) => (o.capital * b.c) / bars[0].c);
      const lo = Math.min(...eq, ...hold), hi = Math.max(...eq, ...hold), n = eq.length;
      const X = (i) => 6 + ((W - 12) * i) / Math.max(1, n - 1), Y = (v) => H - 8 - ((H - 16) * (v - lo)) / (hi - lo || 1);
      const line = (a, col, dash) => { x.beginPath(); a.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v)))); x.strokeStyle = col; x.lineWidth = dash ? 1 : 2; x.setLineDash(dash ? [4, 4] : []); x.stroke(); };
      x.strokeStyle = css.getPropertyValue('--border'); x.setLineDash([2, 3]); x.beginPath(); x.moveTo(0, Y(o.capital)); x.lineTo(W, Y(o.capital)); x.stroke();
      line(hold, css.getPropertyValue('--muted') || '#8b93a5', true);
      line(eq, bt.net >= 0 ? '#26a69a' : '#ef5350');
      x.setLineDash([]); x.fillStyle = css.getPropertyValue('--muted') || '#8b93a5'; x.font = '11px sans-serif';
      x.fillText(K.t('Sermaye eğrisi (kesikli: al ve tut)'), 8, 14);
    }
    modal({ title: K.t('Strateji test aracı · {0}', curSym ? curSym.s + ' ' + K.TF[state.tf].label : ''), body: wrap, cls: 'xl', onClose: () => updateChartTrade() });
    setTimeout(() => code.focus(), 0);
  }
  $('#stratBtn').onclick = () => openStrategy();

  // ---------- sembol karşılaştırma ----------
  const CMP_COLORS = ['#f5a524', '#c86bfa', '#22c1c3', '#ef5350', '#26a69a', '#4f8cff'];
  function openCompare() {
    if (!curSym) return;
    if (active.cmp.length >= 5) { toast(K.t('En fazla 5 sembol karşılaştırılabilir.'), '', '', 2500); return; }
    openSearch('', (sym) => addCompare(active, sym.s));
  }
  function addCompare(slot, s) {
    if (!K.findSymbol(s) || (slot.sym && slot.sym.s === s) || slot.cmp.some((e) => e.s === s) || slot.cmp.length >= 5) return;
    const e = { s, color: null, un: null, seq: 0 };
    slot.cmp.push(e);
    loadCompare(slot, e);
    saveState();
  }
  async function loadCompare(slot, e) {
    const seq = ++e.seq;
    if (e.un) { e.un(); e.un = null; }
    const sym = K.findSymbol(e.s), c = slot.chart, tf = slot.tf;
    if (!sym || !slot.sym) return;
    if (!e.color) { const used = slot.cmp.map((x) => x.color); e.color = CMP_COLORS.find((x) => !used.includes(x)) || CMP_COLORS[0]; }
    if (!tfOk(sym, tf)) { c.removeCompare(e.s); toast(K.t('{0} bu zaman diliminde karşılaştırılamıyor.', e.s), '', '', 3000); return; }
    let res;
    try { res = await K.feed.history(sym, tf, { count: K.clamp(c.bars.length, 300, 5000) }); } catch (err) { return; }
    if (seq !== e.seq || !slot.cmp.includes(e) || slots.indexOf(slot) < 0) return;
    c.setCompare(e.s, sym, res.bars, e.color);
    e.un = K.feed.subscribeBars(sym, tf, (bar) => { if (seq === e.seq) c.updateCompareBar(e.s, bar); });
    extendCompares(slot);
  }
  function loadCompares(slot) {
    slot.chart.compares = slot.chart.compares.filter((x) => slot.cmp.some((e) => e.s === x.s));
    slot.cmp.forEach((e) => loadCompare(slot, e));
  }
  // Ana grafik daha eski barlara kaydırılınca karşılaştırma verisini de geriye uzat
  async function extendCompares(slot) {
    const c = slot.chart;
    if (!c.bars.length) return;
    for (const e of slot.cmp) {
      const cc = c.compares.find((x) => x.s === e.s);
      if (!cc || !cc.bars.length || cc.bars[0].t <= c.bars[0].t || cc.done) continue;
      const seq = e.seq;
      try {
        const res = await K.feed.history(K.findSymbol(e.s), slot.tf, { endTime: cc.bars[0].t - 1, count: 1000, anchor: cc.bars[0].o });
        if (seq !== e.seq) continue;
        if (!res.bars.length) cc.done = true; else c.prependCompare(e.s, res.bars);
      } catch (err) { cc.done = true; }
    }
  }
  function removeCompare(slot, s) {
    const e = slot.cmp.find((x) => x.s === s);
    if (e) { e.seq++; if (e.un) e.un(); }
    slot.cmp = slot.cmp.filter((x) => x !== e);
    slot.chart.removeCompare(s);
    saveState();
  }
  onChart('compare-remove', (s, slot) => removeCompare(slot, s));

  // ---------- çoklu grafik: etkin grafik, düzen ve eşitleme ----------
  function activate(slot) {
    if (!slot || active === slot || slots.indexOf(slot) < 0) return;
    const prev = chart;
    if (prev.inReplay || prev.mode === 'replay-pick') { replayPause(); prev.mode = null; if (prev.inReplay) prev.stopReplay(); else prev.emit('replay', false); }
    prev.drawings.select(null);
    if (prev.drawings.tool !== 'cross') prev.drawings.setTool('cross');
    prev.tradeLines = []; prev.execs = []; prev.invalidate();
    active = slot; chart = slot.chart;
    slots.forEach((sl) => sl.el.classList.toggle('active', sl === slot));
    slot.el.append($('#drawbar'), $('#replaybar'), $('#tradebox'), $('#drawFab'));
    if (slot.sym) {
      curSym = slot.sym; state.symbol = slot.sym.s; state.tf = slot.tf;
      $('#symText').textContent = curSym.s;
      subscribeDetails(curSym);
      if (lastPrice[curSym.s] != null) updateTitle(lastPrice[curSym.s]);
    }
    updateTF(); markActiveRow(); renderDrawbar(null); updateTools(); updateScaleBtns(); updateStatus(); renderDetails();
    updateChartTrade(); renderReplayBar();
    if (state.panel === 'trade') renderPaper();
    saveState();
  }
  const DEF_SYMS = ['ETHUSDT', 'XAUUSD', 'SOLUSDT'];
  function setLayout(id) {
    const n = LAYOUTS[id] || 1;
    state.layout = LAYOUTS[id] ? id : '1';
    while (slots.length > n) destroySlot(slots[slots.length - 1]);
    while (slots.length < n) {
      const i = slots.length, cfg = state.slots[i] || {};
      const sl = createSlot(Object.assign({ indicators: indCfg(chart), tf: state.tf }, cfg));
      const sym = K.findSymbol(cfg.symbol) ? cfg.symbol : DEF_SYMS[(i - 1) % DEF_SYMS.length];
      load(state.sync.symbol && curSym ? curSym.s : sym, state.sync.tf ? state.tf : sl.tf, { slot: sl, noSync: true });
    }
    $('#charts').className = 'lay-' + state.layout + (n > 1 ? ' multi' : '');
    slots.forEach((sl) => sl.el.classList.toggle('active', sl === active));
    buildLayoutMenu();
    saveState();
  }
  function destroySlot(sl) {
    if (sl === slots[0]) return;
    if (sl === active) activate(slots[0]);
    sl.seq++;
    if (sl.unsub) sl.unsub();
    sl.cmp.forEach((e) => { e.seq++; if (e.un) e.un(); });
    sl.chart.destroy();
    sl.el.remove();
    slots.splice(slots.indexOf(sl), 1);
  }
  function applySync() {
    if (!curSym || slots.length < 2) return;
    slots.forEach((o) => {
      if (o === active || !o.sym) return;
      const s = state.sync.symbol ? curSym.s : o.sym.s, tf = state.sync.tf ? state.tf : o.tf;
      if (s !== o.sym.s || tf !== o.tf) load(s, tf, { slot: o, noSync: true });
    });
  }
  onChart('crosshair', (t, slot) => {
    if (!state.sync.cross || slots.length < 2) return;
    slots.forEach((o) => { if (o !== slot) o.chart.setExtCross(t); });
  });
  const LAY_ICONS = {
    '1': '<rect x="3" y="4" width="18" height="16" rx="1.5"/>',
    '2v': '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16"/>',
    '2h': '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 12h18"/>',
    '3': '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16M12 12h9"/>',
    '4': '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16M3 12h18"/>',
  };
  const LAY_NAMES = { '1': K.t('Tek grafik'), '2v': K.t('2 grafik · yan yana'), '2h': K.t('2 grafik · üst üste'), '3': K.t('3 grafik'), '4': K.t('4 grafik') };
  const SYNC_NAMES = [['symbol', K.t('Sembolü eşitle')], ['tf', K.t('Zaman dilimini eşitle')], ['cross', K.t('Artı imleci eşitle')]];
  function toggleSync(k) {
    state.sync[k] = !state.sync[k];
    if (k === 'cross') { if (!state.sync.cross) slots.forEach((sl) => sl.chart.setExtCross(null)); } else applySync();
    buildLayoutMenu(); saveState();
  }
  function buildLayoutMenu() {
    const menu = $('#layMenu');
    menu.innerHTML = '<div class="dd-label">' + K.esc(K.t('Grafik düzeni')) + '</div>';
    LAY_ORDER.forEach((id) => {
      const b = K.h('button', { class: 'dd-item' + (state.layout === id ? ' active' : '') }, svg(LAY_ICONS[id]) + K.esc(LAY_NAMES[id]));
      b.onclick = () => { closeMenus(); setLayout(id); };
      menu.appendChild(b);
    });
    menu.appendChild(K.h('div', { class: 'dd-label' }, K.esc(K.t('Eşitleme'))));
    SYNC_NAMES.forEach(([k, name]) => {
      const b = K.h('button', { class: 'dd-item' }, `<span class="chk">${state.sync[k] ? '✓' : ''}</span>` + K.esc(name));
      b.onclick = (e) => { e.stopPropagation(); toggleSync(k); };
      menu.appendChild(b);
    });
    $('#layBtn').innerHTML = svg(LAY_ICONS[state.layout]);
  }
  $('#layBtn').onclick = (e) => { e.stopPropagation(); toggleMenu($('#layMenu')); };
  $('#cmpBtn').onclick = openCompare;

  // ---------- fiyat ve alarmlar ----------
  function onPrice(s, price) {
    const prev = lastPrice[s];
    lastPrice[s] = price;
    paperOnPrice(s, price);
    if (curSym && s === curSym.s) updateTitle(price);
    if (prev == null || prev === price) return;
    let fired = false;
    for (const a of alerts) {
      if (!a.active || a.sym !== s || a.kind === 'ind') continue;
      const up = prev < a.price && price >= a.price, down = prev > a.price && price <= a.price;
      if ((a.cond === 'up' && up) || (a.cond === 'down' && down) || (a.cond === 'cross' && (up || down))) {
        a.active = false; a.firedAt = Date.now(); a.firedPrice = price; fired = true;
        notifyAlert(a);
      }
    }
    if (fired) saveAlerts();
  }
  function updateTitle(price) {
    const d = ticks[curSym.s];
    document.title = K.t('{0} {1}{2} — Kandil', curSym.s, K.fmt(price, precOf(curSym, price)), d ? ' ' + (d.chgPct >= 0 ? '▲' : '▼') + ' ' + K.fmtPct(d.chgPct) : '');
  }
  function saveAlerts() {
    K.store.set('alerts', alerts);
    slots.forEach((sl) => { sl.chart.alerts = sl.sym ? alerts.filter((a) => a.sym === sl.sym.s && a.kind !== 'ind') : []; sl.chart.invalidate(); });
    renderAlerts();
    syncAlertSubs();
  }
  function syncAlertSubs() {
    const need = new Set(alerts.filter((a) => a.active && a.kind !== 'ind').map((a) => a.sym));
    for (const s of Object.keys(alertSubs)) if (!need.has(s)) { alertSubs[s](); delete alertSubs[s]; }
    for (const s of need) {
      const sym = K.findSymbol(s);
      if (sym && !alertSubs[s]) alertSubs[s] = K.feed.subscribeTicker(sym, (d) => onPrice(s, d.price));
    }
    syncIndAlerts();
  }
  // Gösterge alarmları: her alarm kendi sembol/zaman dilimi verisini izler, göstergeyi her yeni fiyatta yeniden hesaplar.
  // Kesişim: hedef sabit değerse gösterge − değer, hedef fiyatsa fiyat − gösterge işaret değiştirince tetiklenir.
  const indWatch = {};
  function evalIndAlert(a, bars) {
    const def = K.IND[a.ind.id];
    if (!def || bars.length < 2) return null;
    let res;
    try { res = def.calc(bars, Object.assign(K.defaultParams(a.ind.id), a.ind.params)); } catch (e) { return null; }
    const pl = res.plots[a.plot];
    if (!pl) return null;
    const v = pl.values[bars.length - 1 - (pl.offset || 0)];
    if (v == null || v !== v) return null;
    return { v, d: a.target === 'price' ? bars[bars.length - 1].c - v : v - a.value };
  }
  function watchInd(a) {
    const w = { alive: true, un: null, bars: null, prev: null };
    w.stop = () => { w.alive = false; if (w.un) w.un(); };
    const sym = K.findSymbol(a.sym);
    if (!sym || !K.IND[a.ind.id]) return w;
    K.feed.history(sym, a.tf, { count: 600 }).then((res) => {
      if (!w.alive || !res.bars.length) return;
      w.bars = res.bars.slice(-600);
      w.prev = evalIndAlert(a, w.bars);
      w.un = K.feed.subscribeBars(sym, a.tf, (bar) => {
        const b = w.bars, n = b.length;
        if (n && bar.t === b[n - 1].t) b[n - 1] = bar;
        else if (!n || bar.t > b[n - 1].t) { b.push(bar); if (b.length > 700) b.splice(0, b.length - 600); }
        else return;
        const cur = evalIndAlert(a, b), prev = w.prev;
        w.prev = cur;
        if (!cur || !prev || !a.active) return;
        const up = prev.d < 0 && cur.d >= 0, down = prev.d > 0 && cur.d <= 0;
        if ((a.cond === 'up' && up) || (a.cond === 'down' && down) || (a.cond === 'cross' && (up || down))) {
          a.active = false; a.firedAt = Date.now(); a.firedPrice = cur.v;
          notifyAlert(a); saveAlerts();
        }
      });
    }).catch(() => {});
    return w;
  }
  function syncIndAlerts() {
    const act = new Set(alerts.filter((a) => a.active && a.kind === 'ind').map((a) => a.id));
    for (const id of Object.keys(indWatch)) if (!act.has(id)) { indWatch[id].stop(); delete indWatch[id]; }
    for (const a of alerts) if (a.active && a.kind === 'ind' && !indWatch[a.id]) indWatch[a.id] = watchInd(a);
  }
  // Alarm metni (liste ve bildirim için)
  function alertText(a) {
    const sym = K.findSymbol(a.sym);
    if (a.kind === 'ind') {
      const tgt = a.target === 'price' ? K.t('fiyat') : K.fmt(a.value, Math.abs(a.value) < 1 ? 4 : 2);
      const tf = K.TF[a.tf] ? K.TF[a.tf].label : a.tf;
      return { head: `${a.sym} · ${a.title} ${COND[a.cond].s} ${tgt}`, desc: `${tf} · ${a.target === 'price' ? K.t('fiyat göstergeyi') + ' ' : ''}${COND[a.cond].t}`, now: K.fmt(a.firedPrice, Math.abs(a.firedPrice) < 1 ? 4 : 2) };
    }
    return { head: `${a.sym} ${COND[a.cond].s} ${K.fmt(a.price, precOf(sym, a.price))}`, desc: COND[a.cond].t, now: a.firedPrice != null ? K.fmt(a.firedPrice, precOf(sym, a.firedPrice)) : '' };
  }
  let actx = null;
  function beep() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22].forEach((off, k) => {
        const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + off;
        o.type = 'sine'; o.frequency.value = k ? 1175 : 880;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
        o.connect(g).connect(actx.destination);
        o.start(t0); o.stop(t0 + 0.45);
      });
    } catch (e) { /* ses yok */ }
  }
  function notifyAlert(a) {
    const sym = K.findSymbol(a.sym), tx = alertText(a);
    const msg = a.kind === 'ind' ? tx.head + ' · ' + K.t('şu an') + ' ' + tx.now : K.t('{0} {1} {2} · şu an {3}', a.sym, COND[a.cond].t, K.fmt(a.price, precOf(sym, a.price)), K.fmt(a.firedPrice, precOf(sym, a.firedPrice)));
    toast(K.t('⏰ Alarm tetiklendi'), (a.msg ? a.msg + ' — ' : '') + msg, 'alert', 9000);
    beep();
    try { if (window.Notification && Notification.permission === 'granted') new Notification(K.t('Kandil alarmı: ') + a.sym, { body: msg }); } catch (e) { /* yok */ }
    if (state.panel !== 'alerts') { unseen++; updateBadge(); }
  }
  function updateBadge() {
    const b = $('#alBadge');
    b.textContent = unseen;
    b.classList.toggle('hidden', !unseen);
  }
  function renderAlerts() {
    const list = $('#alList');
    list.innerHTML = '';
    if (!alerts.length) {
      list.innerHTML = ('<div class="al-empty">' + K.t('Henüz alarm yok.<br>Grafikte sağ tıklayıp <b>Alarm ekle</b> seçebilir ya da üstteki <b>Alarm</b> düğmesini kullanabilirsiniz.') + '</div>');
      return;
    }
    const sorted = alerts.slice().sort((a, b) => (b.active - a.active) || (b.created - a.created));
    for (const a of sorted) {
      const sym = K.findSymbol(a.sym);
      if (!sym) continue;
      const tx = alertText(a);
      const row = K.h('div', { class: 'al-item' + (a.active ? '' : ' fired') },
        `<span class="t">${K.esc(tx.head)}</span><span class="st ${a.active ? 'on' : 'off'}">${a.active ? K.t('Aktif') : K.t('Tetiklendi')}</span>` +
        `<span class="d">${K.esc(tx.desc)}${a.msg ? ' · ' + K.esc(a.msg) : ''}${a.firedAt ? ' · ' + new Date(a.firedAt).toLocaleString(K.locale) : ''}</span>` +
        `<span class="acts"><button class="icon-btn" title="${K.t('Sil')}">${TRASH}</button></span>`);
      row.querySelector('button').onclick = (e) => { e.stopPropagation(); alerts = alerts.filter((x) => x.id !== a.id); saveAlerts(); };
      row.onclick = () => { if (!curSym || curSym.s !== a.sym) load(a.sym, state.tf); };
      row.style.cursor = 'pointer';
      list.appendChild(row);
    }
  }
  function addAlert(o) {
    const a = Object.assign({ id: K.uid(), cond: 'cross', msg: '', active: true, created: Date.now() }, o);
    alerts.push(a);
    saveAlerts();
    return a;
  }
  function openAlertModal(price) {
    if (!curSym || !chart.bars.length) return;
    const sym = curSym, prec = chart.prec;
    const cur = lastPrice[sym.s] != null ? lastPrice[sym.s] : chart.bars[chart.bars.length - 1].c;
    const p0 = price != null ? price : cur;
    const srcOpts = [];
    chart.indicators.forEach((ind) => {
      const def = K.IND[ind.id];
      if (!ind.result || def.volume) return;
      ind.result.plots.forEach((pl, k) => { if (pl.name && pl.type !== 'volume') srcOpts.push([ind.uid + '|' + k, def.title(ind.params) + (pl.name ? ' · ' + pl.name : ''), def.overlay]); });
    });
    const body = K.h('div', null,
      `<div class="form-row"><label>${K.t('Sembol')}</label><div><b>${sym.s}</b> <span style="color:var(--muted)">· ${K.t('şu an')} ${K.fmt(cur, prec)}</span></div></div>` +
      (price == null && srcOpts.length ? `<div class="form-row"><label>${K.t('Kaynak')}</label><select class="inp" data-f="src"><option value="price">${K.t('Fiyat')}</option>${srcOpts.map(([v, l]) => `<option value="${v}">${K.esc(l)}</option>`).join('')}</select></div>` +
        `<div class="form-row hidden" data-row="tgt"><label>${K.t('Hedef')}</label><select class="inp" data-f="tgt"><option value="value">${K.t('Sabit değer')}</option><option value="price">${K.t('Fiyat (fiyat göstergeyi keserse)')}</option></select></div>` : '') +
      `<div class="form-row"><label>${K.t('Koşul')}</label><select class="inp" data-f="cond"><option value="${p0 >= cur ? 'up' : 'down'}" selected>${p0 >= cur ? K.t('Yukarı keserse') : K.t('Aşağı keserse')}</option><option value="${p0 >= cur ? 'down' : 'up'}">${p0 >= cur ? K.t('Aşağı keserse') : K.t('Yukarı keserse')}</option><option value="cross">${K.t('Keserse (iki yön)')}</option></select></div>` +
      `<div class="form-row" data-row="val"><label data-l="val">${K.t('Fiyat')}</label><input class="inp" data-f="price" type="number" step="${prec < 0 ? 1e8 : Math.pow(10, -prec)}" value="${K.fmtInput(p0, prec)}"></div>` +
      `<div class="form-row"><label>${K.t('Mesaj (isteğe bağlı)')}</label><input class="inp" data-f="msg" placeholder="${K.t('ör. Direnç kırıldı')}"></div>`);
    const srcSel = $('[data-f=src]', body), tgtSel = $('[data-f=tgt]', body);
    const indOf = () => { const [uid, k] = srcSel.value.split('|'); const ind = chart.getInd(uid); return ind ? { ind, k: +k, pl: ind.result.plots[+k] } : null; };
    const syncForm = () => {
      const isInd = srcSel && srcSel.value !== 'price', x = isInd && indOf();
      $('[data-row=tgt]', body).classList.toggle('hidden', !isInd || !(x && K.IND[x.ind.id].overlay));
      if (!(x && K.IND[x.ind.id].overlay)) tgtSel.value = 'value';
      $('[data-row=val]', body).classList.toggle('hidden', !!isInd && tgtSel.value === 'price');
      $('[data-l=val]', body).textContent = isInd ? K.t('Değer') : K.t('Fiyat');
      const cs = $('[data-f=cond]', body);
      if (isInd) {
        cs.innerHTML = `<option value="up">${K.t('Yukarı keserse')}</option><option value="down">${K.t('Aşağı keserse')}</option><option value="cross">${K.t('Keserse (iki yön)')}</option>`;
        const vals = x.pl.values, off = x.pl.offset || 0;
        let i = chart.bars.length - 1 - off;
        while (i > 0 && !(vals[i] === vals[i])) i--;
        const v = vals[i];
        $('[data-f=price]', body).step = 'any';
        if (v === v && v != null) $('[data-f=price]', body).value = +v.toPrecision(6);
      }
    };
    if (srcSel) { srcSel.onchange = syncForm; tgtSel.onchange = syncForm; }
    const create = () => {
      if (srcSel && srcSel.value !== 'price') {
        const x = indOf();
        if (!x) return;
        const target = tgtSel.value, val = parseFloat($('[data-f=price]', body).value);
        if (target === 'value' && !isFinite(val)) { toast(K.t('Geçersiz değer'), '', 'err'); return; }
        const def = K.IND[x.ind.id];
        const a = addAlert({ kind: 'ind', sym: sym.s, tf: chart.tf, ind: { id: x.ind.id, params: Object.assign({}, x.ind.params) }, plot: x.k,
          title: def.title(x.ind.params) + (x.pl.name && x.ind.result.plots.length > 1 ? ' · ' + x.pl.name : ''), target, value: target === 'value' ? val : null,
          cond: $('[data-f=cond]', body).value, msg: $('[data-f=msg]', body).value.trim() });
        m.close();
        toast(K.t('Alarm oluşturuldu'), alertText(a).head, 'ok');
        try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* yok */ }
        return;
      }
      const pr = parseFloat($('[data-f=price]', body).value);
      if (!isFinite(pr) || pr <= 0) { toast(K.t('Geçersiz fiyat'), '', 'err'); return; }
      addAlert({ sym: sym.s, cond: $('[data-f=cond]', body).value, price: pr, msg: $('[data-f=msg]', body).value.trim() });
      m.close();
      toast(K.t('Alarm oluşturuldu'), `${sym.s} ${COND[alerts[alerts.length - 1].cond].t} ${K.fmt(pr, prec)}`, 'ok');
      try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* yok */ }
    };
    const m = modal({ title: K.t('Alarm oluştur'), body, cls: 'sm', foot: [button(K.t('İptal'), '', () => m.close()), button(K.t('Oluştur'), 'primary', create)] });
    body.addEventListener('keydown', (e) => { if (e.key === 'Enter') create(); });
    setTimeout(() => $('[data-f=price]', body).select(), 0);
  }

  // ---------- izleme listesi ----------
  function renderWatchlist() {
    renderListTabs();
    const list = $('#wlList');
    list.innerHTML = '';
    const syms = wl().map(K.findSymbol).filter(Boolean);
    syms.forEach((sym) => list.appendChild(makeRow(sym)));
    if (!syms.length) list.innerHTML = ('<div class="al-empty">' + K.t('Bu liste boş.<br><b>+</b> düğmesiyle sembol ekleyin.') + '</div>');
    syncWatchSubs();
    markActiveRow();
  }
  function renderListTabs() {
    const el = $('#wlTabs');
    el.innerHTML = '';
    lists.forEach((l) => {
      const b = K.h('button', { class: 'wl-tab' + (l.id === activeId ? ' active' : ''), title: l.name }, `${K.esc(l.name)}<span>${l.symbols.length}</span>`);
      b.onclick = () => setActiveList(l.id);
      el.appendChild(b);
    });
    const add = K.h('button', { class: 'wl-tab add', title: K.t('Yeni liste oluştur') }, '+');
    add.onclick = newList;
    el.appendChild(add);
    $('#wlTitle').textContent = activeList().name;
  }
  function setActiveList(id) {
    activeId = id;
    saveLists();
    renderWatchlist();
    $('#wlList').scrollTop = 0;
    if (curSym) subscribeDetails(curSym);
  }
  function askText(title, initial, okLabel, cb) {
    const inp = K.h('input', { class: 'inp', maxlength: '40', placeholder: K.t('Liste adı') });
    inp.value = initial || '';
    const ok = () => { const v = inp.value.trim(); if (!v) { inp.focus(); return; } m.close(); cb(v); };
    const m = modal({ title, body: inp, cls: 'sm', foot: [button(K.t('İptal'), '', () => m.close()), button(okLabel, 'primary', ok)] });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    setTimeout(() => { inp.focus(); inp.select(); }, 0);
  }
  function confirmBox(title, msg, okLabel, cb) {
    const m = modal({ title, body: `<div style="line-height:1.6">${msg}</div>`, cls: 'sm', foot: [button(K.t('Vazgeç'), '', () => m.close()), button(okLabel, 'primary', () => { m.close(); cb(); })] });
  }
  function newList() {
    askText(K.t('Yeni izleme listesi'), '', K.t('Oluştur'), (name) => {
      const l = { id: 'l' + K.uid(), name, symbols: [] };
      lists.push(l);
      setActiveList(l.id);
      toast('"' + name + K.t('" listesi oluşturuldu'), K.t('Sembol eklemek için + düğmesini kullanın.'), 'ok');
    });
  }
  function buildListMenu() {
    const menu = $('#wlMenu');
    menu.innerHTML = '';
    const item = (label, fn, cls) => { const b = K.h('button', { class: 'dd-item ' + (cls || '') }, label); b.onclick = () => { closeMenus(); fn(); }; menu.appendChild(b); };
    menu.appendChild(K.h('div', { class: 'dd-label' }, K.esc(activeList().name)));
    item(K.t('Sembol ekle…'), () => openSearch('', 'add'));
    item(K.t('Yeni liste oluştur…'), newList);
    item(K.t('Listeyi yeniden adlandır…'), () => askText(K.t('Listeyi yeniden adlandır'), activeList().name, K.t('Kaydet'), (name) => { activeList().name = name; saveLists(); renderListTabs(); }));
    item(K.t('Listeyi sil'), () => {
      if (lists.length < 2) { toast(K.t('Son liste silinemez'), '', 'err'); return; }
      const l = activeList();
      confirmBox(K.t('Listeyi sil'), K.t('<b>{0}</b> listesi ({1} sembol) silinsin mi?', K.esc(l.name), l.symbols.length), K.t('Sil'), () => {
        lists = lists.filter((x) => x !== l);
        setActiveList(lists[0].id);
        toast(K.t('Liste silindi'), l.name, '');
      });
    });
    menu.appendChild(K.h('div', { class: 'ctx-sep' }));
    item(K.t('Listeleri dışa aktar…'), exportLists);
    item(K.t('Listeleri içe aktar…'), importLists);
    item(K.t('Varsayılan listeleri geri yükle'), () => confirmBox(K.t('Varsayılan listeler'), K.t('Tüm listeler varsayılan hâline döner. Sonradan yaptığınız liste değişiklikleri silinir.'), K.t('Geri yükle'), () => {
      lists = defaultLists();
      setActiveList(lists[0].id);
    }));
  }
  // ---- liste dışa / içe aktarma (cihazlar arasında taşımak için) ----
  function exportLists() {
    const json = JSON.stringify({ app: 'kandil', v: 1, lists: lists.map((l) => ({ name: l.name, symbols: l.symbols })) }, null, 1);
    const ta = K.h('textarea', { class: 'inp io-text', readonly: '', spellcheck: 'false' });
    ta.value = json;
    const body = K.h('div', null, `<div class="io-hint">${K.t('Bu metni kopyalayıp başka bir cihazda Listeleri içe aktar penceresine yapıştırın.')}</div>`);
    body.appendChild(ta);
    const copy = () => {
      const done = () => toast(K.t('Kopyalandı'), K.t('{0} liste panoya kopyalandı.', lists.length), 'ok');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(json).then(done, () => { ta.select(); document.execCommand('copy'); done(); });
      else { ta.select(); document.execCommand('copy'); done(); }
    };
    const save = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = 'kandil-lists.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    const m = modal({ title: K.t('Listeleri dışa aktar'), body, foot: [button(K.t('Dosya olarak kaydet'), '', save), button(K.t('Kopyala'), 'primary', copy), button(K.t('Kapat'), '', () => m.close())] });
    setTimeout(() => ta.select(), 0);
  }
  // JSON (Kandil) ya da düz sembol listesi: "BTCUSDT, ETHUSDT" veya "BINANCE:BTCUSDT" satırları
  function parseImport(text) {
    text = String(text || '').trim();
    if (!text) return [];
    try {
      const j = JSON.parse(text);
      const arr = Array.isArray(j) ? j : j && Array.isArray(j.lists) ? j.lists : null;
      if (arr) return arr.filter((l) => l && Array.isArray(l.symbols)).map((l) => ({ name: String(l.name || K.t('İçe aktarılan')).slice(0, 40), symbols: l.symbols.map(String) }));
    } catch (e) { /* düz metin */ }
    const syms = text.split(/[\s,;]+/).map((x) => x.replace(/^[A-Z0-9_]+:/i, '').replace(/[^A-Z0-9.]/gi, '').toUpperCase()).filter(Boolean);
    return syms.length ? [{ name: K.t('İçe aktarılan'), symbols: syms }] : [];
  }
  function importLists() {
    const ta = K.h('textarea', { class: 'inp io-text', spellcheck: 'false', placeholder: K.t('Dışa aktarılan metni ya da sembolleri yapıştırın (ör. BTCUSDT, ETHUSDT, AAPL)') });
    const file = K.h('input', { type: 'file', accept: '.json,.txt,.csv,application/json,text/plain', style: 'display:none' });
    file.onchange = () => { const f = file.files && file.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { ta.value = String(r.result || ''); }; r.readAsText(f); };
    const body = K.h('div', null, `<div class="io-hint">${K.t('Aynı adlı listeler güncellenir, diğerleri yeni liste olarak eklenir.')}</div>`);
    body.appendChild(ta); body.appendChild(file);
    const run = () => {
      const got = parseImport(ta.value);
      if (!got.length) { toast(K.t('İçe aktarılacak liste bulunamadı'), '', 'err'); return; }
      let nSym = 0, skipped = 0;
      got.forEach((g) => {
        const symbols = [];
        g.symbols.forEach((s0) => {
          let s = String(s0).toUpperCase();
          let sym = K.findSymbol(s);
          if (!sym && /^[A-Z0-9]+(USDT|TRY)$/.test(s)) sym = K.ensureCoin(s);
          if (sym && !symbols.includes(sym.s)) symbols.push(sym.s); else if (!sym) skipped++;
        });
        nSym += symbols.length;
        const ex = lists.find((l) => l.name === g.name);
        if (ex) ex.symbols = symbols; else lists.push({ id: 'l' + K.uid(), name: g.name, symbols });
      });
      const last = lists.find((l) => l.name === got[got.length - 1].name);
      m.close();
      setActiveList(last ? last.id : activeId);
      toast(K.t('Listeler içe aktarıldı'), K.t('{0} liste, {1} sembol', got.length, nSym) + (skipped ? ' · ' + K.t('{0} sembol tanınmadı', skipped) : ''), 'ok', 5000);
    };
    const m = modal({ title: K.t('Listeleri içe aktar'), body, foot: [button(K.t('Dosya seç…'), '', () => file.click()), button(K.t('İptal'), '', () => m.close()), button(K.t('İçe aktar'), 'primary', run)] });
    setTimeout(() => ta.focus(), 0);
  }
  function makeRow(sym) {
    const live = K.feed.isLive(sym);
    const row = K.h('div', { class: 'wl-row' },
      `<div class="sym"><span class="ico" style="background:${iconColor(sym.s)}">${iconText(sym)}<i class="src ${live ? 'live' : 'sim'}" title="${live ? K.t('Canlı veri') : K.t('Simüle veri')}"></i></span>${symLabel(sym)}</div>` +
      `<div class="num last">—</div><div class="num chg">—</div><div class="num pct">—</div><button class="rm" title="${K.t('Listeden çıkar')}">${XSVG}</button>`);
    row.dataset.s = sym.s;
    row.title = sym.name + (live ? '' : K.t(' (simüle)'));
    row.onclick = (e) => {
      if (e.target.closest('.rm')) { removeFromWatchlist(sym.s); return; }
      if (!curSym || curSym.s !== sym.s) load(sym.s, state.tf);
      if (isNarrow()) setPanel(null);
    };
    if (ticks[sym.s]) fillRow(row, sym, ticks[sym.s], false);
    return row;
  }
  function fillRow(row, sym, d, flash) {
    const prec = precOf(sym, d.price);
    const last = row.querySelector('.last');
    const prev = parseFloat(last.dataset.v);
    last.textContent = K.fmtQ(d.price, prec);
    last.dataset.v = d.price;
    if (flash && prev && d.price !== prev) {
      last.classList.remove('flash-up', 'flash-down');
      last.classList.add(d.price > prev ? 'flash-up' : 'flash-down');
      clearTimeout(last._t);
      last._t = setTimeout(() => last.classList.remove('flash-up', 'flash-down'), 700);
    }
    const cls = d.chg >= 0 ? 'up' : 'down';
    const chg = row.querySelector('.chg'), pct = row.querySelector('.pct');
    chg.textContent = K.fmtQ(d.chg, prec, true); chg.className = 'num chg ' + cls;
    pct.textContent = K.fmtPct(d.chgPct); pct.className = 'num pct ' + cls;
  }
  function syncWatchSubs() {
    const cur = wl();
    for (const s of Object.keys(wlSubs)) if (!cur.includes(s)) { wlSubs[s](); delete wlSubs[s]; }
    for (const s of cur) {
      if (wlSubs[s]) continue;
      const sym = K.findSymbol(s);
      wlSubs[s] = K.feed.subscribeTicker(sym, (d) => onTicker(sym, d));
    }
  }
  function onTicker(sym, d) {
    ticks[sym.s] = d;
    const row = document.querySelector(`.wl-row[data-s="${sym.s}"]`);
    if (row) fillRow(row, sym, d, true);
    if (curSym && sym.s === curSym.s) renderDetails();
    onPrice(sym.s, d.price);
  }
  function subscribeDetails(sym) {
    if (detUnsub) { detUnsub(); detUnsub = null; }
    if (!wl().includes(sym.s)) detUnsub = K.feed.subscribeTicker(sym, (d) => onTicker(sym, d));
    renderDetails();
  }
  function markActiveRow() { $$('.wl-row').forEach((r) => r.classList.toggle('active', r.dataset.s === state.symbol)); }
  function addToWatchlist(s) {
    if (wl().includes(s)) return;
    activeList().symbols.push(s);
    saveLists();
    renderWatchlist();
    if (curSym) subscribeDetails(curSym);
  }
  function removeFromWatchlist(s) {
    activeList().symbols = wl().filter((x) => x !== s);
    saveLists();
    renderWatchlist();
    if (curSym && curSym.s === s) subscribeDetails(curSym);
  }
  function renderDetails() {
    const sym = curSym;
    if (!sym) return;
    // Günlük mumun açılış saati yerel saatle (Türkiye'de 03:00)
    const dayHM = () => new Date(K.dayStartUTC()).toLocaleTimeString(K.locale, { hour: '2-digit', minute: '2-digit' });
    const d = ticks[sym.s], live = K.feed.isLive(sym);
    const prec = d ? precOf(sym, d.price) : 2;
    const typeLabel = (K.TYPES.find((t) => t[0] === sym.type) || ['', ''])[1];
    let html = `<div class="det-head"><div class="det-logo" style="background:${iconColor(sym.s)}">${iconText(sym)}</div><div><div class="det-sym">${sym.s}</div><div class="det-name">${K.esc(sym.name)} · ${sym.ex}</div></div></div>`;
    if (d) {
      const cls = d.chg >= 0 ? 'up' : 'down';
      const pos = d.high > d.low ? K.clamp(((d.price - d.low) / (d.high - d.low)) * 100, 0, 100) : 50;
      html += `<div class="det-price"><span class="big">${K.fmtQ(d.price, prec)}</span><span class="cur">${sym.cur}</span></div>` +
        `<div class="det-chg ${cls}">${K.fmtQ(d.chg, prec, true)} (${K.fmtPct(d.chgPct)}) <span style="color:var(--muted);font-size:12px" title="${K.t('Değişim, günlük mumun açılış fiyatına (UTC 00:00) göre hesaplanır.')}">${K.t('{0} açılışından beri', dayHM())}</span></div>` +
        `<div class="det-badge ${live ? 'live' : 'sim'}">${live ? K.t('● Canlı · ') + K.esc(K.sourceLabel(sym)) : K.t('● Simüle veri — gerçek fiyat değildir')}</div>` +
        `<div class="det-range"><div class="lbl">${K.t('Günlük aralık')}</div><div class="bar"><div class="mk" style="left:${pos}%"></div></div><div class="ends"><span>${K.fmtQ(d.low, prec)}</span><span>${K.fmtQ(d.high, prec)}</span></div></div>` +
        `<div class="det-grid"><span class="k">${K.t('Açılış ({0})', dayHM())}</span><span class="v">${K.fmtQ(d.open, prec)}</span>` +
        `<span class="k">${K.t('Hacim (günlük)')}</span><span class="v">${K.fmtVol(d.vol)}${live ? (sym.src === 'binance' && sym.m === 'spot' && sym.cur === 'TRY' ? ' TRY' : ' USDT') : ''}</span>` +
        `<span class="k">${K.t('Tür')}</span><span class="v">${typeLabel}</span><span class="k">${K.t('Para birimi')}</span><span class="v">${sym.cur}</span></div>`;
    } else html += ('<div class="det-note">' + K.t('Fiyat bekleniyor…') + '</div>');
    if (live && sym.src === 'sim' && sym.yf) html += '<div class="det-note">' + K.t('Fiyatlar Yahoo Finance\'ten gelir ve borsaya göre 15 dakikaya kadar gecikmeli olabilir.') + '</div>';
    else if (!live) html += ('<div class="det-note">' + K.t('Bu sembol için ücretsiz canlı veri kaynağı olmadığından fiyatlar, gerçek bir başlangıç fiyatından rastgele yürüyüş modeliyle üretilir. Yatırım kararında kullanmayın.') + (sym.yf ? ' ' + K.t('Masaüstü ve Android uygulamasında bu sembol gerçek (gecikmeli) veri ve uzun geçmişle gösterilir.') : '') + '</div>');
    else if (sym.perp) html += ('<div class="det-note">' + K.t('Fiyat, Binance TradFi sürekli vadeli kontratından gelir. Borsa kapalıyken de işlem gördüğü için spot hisse/emtia fiyatından biraz sapabilir.') + ' ' + (sym.yf ? (K.feed.native() ? K.t('Kontrat listelenmeden önceki geçmiş Yahoo Finance verisiyle tamamlanır (fiyat farkı oranla eşitlenir).') : K.t('Bu kaynaktaki veri, kontratın Binance\'te listelendiği tarihte başlar. Daha uzun geçmiş masaüstü ve Android uygulamasında var.')) : '') + '</div>');
    else if (sym.src === 'mcap') html += '<div class="det-note">' + K.t('Yaklaşık değer: CoinGecko toplam piyasa değeri ve arz verisi ile Binance\'teki en büyük coinlerin fiyatlarından hesaplanır. Stablecoin değerleri sabit kabul edilir; uzun geçmişte sapma olabilir.') + '</div>';
    else if (sym.src === 'derived') html += '<div class="det-note">' + (sym.note ? K.esc(sym.note) : K.esc(sym.legs.join(sym.op === 'div' ? ' ÷ ' : ' × ')) + (sym.gram ? K.t(' ÷ 31,1035 (ons → gram)') : sym.k && sym.k !== 1 ? ' × ' + sym.k : '') + K.t(' ile anlık hesaplanır.')) + '</div>';
    else if (sym.src === 'fng') { const fi = K.feed.fngInfo(); html += '<div class="det-note">' + (fi ? '<b>' + K.esc(({ 'Extreme Fear': K.t('Aşırı korku'), Fear: K.t('Korku'), Neutral: K.t('Nötr'), Greed: K.t('Açgözlülük'), 'Extreme Greed': K.t('Aşırı açgözlülük') })[fi.cls] || fi.cls || '') + '</b> · ' : '') + K.t('Kaynak: alternative.me Crypto Fear & Greed Index. 0–24 aşırı korku, 25–44 korku, 45–55 nötr, 56–75 açgözlülük, 76–100 aşırı açgözlülük. Günde bir kez güncellenir.') + '</div>'; }
    $('#details').innerHTML = html;
  }

  // ---------- modallar ----------
  function modal(o) {
    const back = K.h('div', { class: 'modal-back' });
    const m = K.h('div', { class: 'modal ' + (o.cls || '') }, `<div class="modal-head"><span>${o.title}</span><button class="icon-btn" data-close title="${K.t('Kapat')}">${XSVG}</button></div>`);
    const body = K.h('div', { class: 'modal-body' });
    if (typeof o.body === 'string') body.innerHTML = o.body; else body.appendChild(o.body);
    m.appendChild(body);
    if (o.foot) { const f = K.h('div', { class: 'modal-foot' }); o.foot.forEach((b) => f.appendChild(b)); m.appendChild(f); }
    back.appendChild(m);
    $('#modalRoot').appendChild(back);
    let closed = false;
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const close = () => {
      if (closed) return;
      closed = true;
      back.remove();
      document.removeEventListener('keydown', onKey, true);
      if (o.onClose) o.onClose();
    };
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('pointerdown', (e) => { if (e.target === back) close(); });
    m.querySelector('[data-close]').onclick = close;
    return { el: m, body, close };
  }
  const button = (text, cls, onclick) => K.h('button', { class: 'btn ' + (cls || ''), onclick }, text);
  const modalOpen = () => $('#modalRoot').children.length > 0;

  function openSearch(initial, mode) {
    mode = mode || 'chart';
    let cat = 'all', sel = 0, results = [];
    const wrap = K.h('div', null,
      `<div class="search-wrap">${svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<input class="inp search-inp" placeholder="${K.t('Sembol veya isim ara… (ör. BTC, THYAO, altın)')}" spellcheck="false" autocomplete="off"></div>` +
      '<div class="tabs"></div><div class="res-list"></div>');
    const inp = $('input', wrap), tabs = $('.tabs', wrap), list = $('.res-list', wrap);
    [['all', K.t('Tümü')]].concat(K.TYPES).forEach(([k, l]) => {
      const t = K.h('button', { class: 'tab' + (k === cat ? ' active' : '') }, l);
      t.onclick = () => { cat = k; $$('.tab', tabs).forEach((x) => x.classList.remove('active')); t.classList.add('active'); update(); inp.focus(); };
      tabs.appendChild(t);
    });
    const pick = typeof mode === 'function' ? mode : null;
    const m = modal({ title: pick ? K.t('Karşılaştırılacak sembol') : mode === 'add' ? '"' + K.esc(activeList().name) + K.t('" listesine sembol ekle') : K.t('Sembol ara'), body: wrap });
    function update() {
      const q = K.trLower(inp.value.trim());
      results = K.SYMBOLS.filter((s) => (cat === 'all' || s.type === cat) && (!q || K.trLower(s.s).includes(q) || K.trLower(s.name).includes(q)));
      if (q) results.sort((a, b) => (K.trLower(b.s).startsWith(q) ? 1 : 0) - (K.trLower(a.s).startsWith(q) ? 1 : 0));
      const uni = K.feed.cachedUniverse();
      if (uni && q && (cat === 'all' || cat === 'kripto')) {
        const Q = q.toUpperCase();
        uni.filter((u) => u.s.includes(Q) && !K.findSymbol(u.s)).sort((a, b) => (b.s.startsWith(Q) - a.s.startsWith(Q)) || b.vol - a.vol).slice(0, 60)
          .forEach((u) => results.push({ s: u.s, name: K.t('Binance spot paritesi'), ex: 'BINANCE', type: 'kripto', src: 'binance', virtual: true, price: u.price }));
      }
      results = results.slice(0, 200);
      sel = 0;
      render();
    }
    function render() {
      list.innerHTML = '';
      if (!results.length) { list.innerHTML = ('<div class="res-empty">' + K.t('Sonuç bulunamadı') + '</div>'); return; }
      results.forEach((s, i) => {
        const live = K.feed.isLive(s), inWl = wl().includes(s.s);
        const r = K.h('div', { class: 'res-row' + (i === sel ? ' sel' : '') },
          `<span class="ico" style="background:${iconColor(s.s)}">${iconText(s)}</span><span class="s">${s.s}</span><span class="n">${K.esc(s.name)}</span>` +
          `<span class="x">${mode === 'add' && inWl ? ('<span class="up">' + K.t('✓ listede') + '</span>') : ''}<span class="tag ${live ? 'live' : 'sim'}">${live ? K.t('CANLI') : K.t('SİMÜLE')}</span>${s.ex}</span>`);
        r.onclick = () => choose(s);
        list.appendChild(r);
      });
    }
    function choose(s) {
      if (s.virtual) { s = K.ensureCoin(s.s, s.price); if (!s) return; }
      if (pick) { m.close(); pick(s); return; }
      if (mode === 'add') { addToWatchlist(s.s); render(); toast(s.s + ' → ' + activeList().name, K.t('Listeye eklendi'), 'ok', 1800); }
      else { m.close(); load(s.s, state.tf); }
    }
    inp.addEventListener('input', update);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = K.clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, results.length - 1);
        render();
        const el = list.children[sel];
        if (el) el.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && results[sel]) choose(results[sel]);
    });
    inp.value = initial || '';
    update();
    if (!K.feed.cachedUniverse() && !K.feed.down.spot) K.feed.universe().then(() => { if (document.body.contains(inp)) update(); }).catch(() => {});
    setTimeout(() => inp.focus(), 0);
  }

  function openIndicators() {
    // yeni göstergeler kategorisini kendi tanımındaki `cat` alanından alır
    const byCat = (c, ids) => ids.concat(Object.keys(K.IND).filter((id) => K.IND[id].cat === c && !ids.includes(id)));
    const CATS = [
      ['all', K.t('Tümü')], ['ma', K.t('Ortalamalar'), byCat('ma', ['sma', 'ema', 'wma', 'hma', 'vwma', 'vwap'])],
      ['trend', K.t('Trend & Kanallar'), byCat('trend', ['bb', 'keltner', 'donchian', 'ichimoku', 'st', 'psar', 'pivot'])],
      ['osc', K.t('Osilatörler'), byCat('osc', ['rsi', 'stochrsi', 'stoch', 'macd', 'cci', 'willr', 'roc', 'ao', 'aroon', 'adx'])],
      ['vol', K.t('Hacim & Oynaklık'), byCat('vol', ['vol', 'vpvr', 'obv', 'mfi', 'cmf', 'atr'])],
      ['custom', K.t('Kendi betiklerim'), byCat('custom', [])],
      ['on', K.t('Ekli olanlar')],
    ];
    let cat = 'all';
    const wrap = K.h('div', null, `<div class="search-wrap">${svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<input class="inp search-inp" placeholder="${K.t('Gösterge ara… ({0} gösterge)', Object.keys(K.IND).length)}" spellcheck="false"></div><div class="tabs"></div><div></div>`);
    const inp = $('input', wrap), tabs = $('.tabs', wrap), list = wrap.lastElementChild;
    CATS.forEach(([k, l]) => {
      const t = K.h('button', { class: 'tab' + (k === cat ? ' active' : '') }, l);
      t.onclick = () => { cat = k; $$('.tab', tabs).forEach((x) => x.classList.toggle('active', x === t)); render(); inp.focus(); };
      tabs.appendChild(t);
    });
    const newBtn = K.h('button', { class: 'btn ind-new' }, '＋ ' + K.esc(K.t('Kendi göstergeni / stratejini yaz')));
    wrap.insertBefore(newBtn, wrap.firstChild);
    const im = modal({ title: K.t('Göstergeler'), body: wrap });
    newBtn.onclick = () => { im.close(); openStrategy(); };
    function render() {
      const q = K.trLower(inp.value.trim());
      const allow = cat === 'all' ? null : cat === 'on' ? chart.indicators.map((i) => i.id) : CATS.find((c) => c[0] === cat)[2];
      list.innerHTML = '';
      Object.keys(K.IND).forEach((id) => {
        const d = K.IND[id];
        if (allow && !allow.includes(id)) return;
        if (q && !K.trLower(d.name + ' ' + d.desc + ' ' + id).includes(q)) return;
        const cnt = chart.indicators.filter((i) => i.id === id).length;
        const r = K.h('div', { class: 'ind-row' },
          `<div><div class="nm">${K.esc(d.name)} ${cnt ? `<span class="cnt">· ${K.t('{0} aktif', cnt)}</span>` : ''}</div><div class="ds">${K.esc(d.desc)}</div></div><span class="pl">${d.overlay ? K.t('Grafik üzerinde') : K.t('Ayrı panel')}</span>`);
        r.onclick = () => {
          const ind = chart.addIndicator(id);
          toast(ind ? d.name + ' eklendi' : d.name + K.t(' zaten ekli'), '', ind ? 'ok' : '', 1600);
          render();
        };
        list.appendChild(r);
      });
      if (!list.children.length) list.innerHTML = ('<div class="res-empty">' + K.t('Sonuç bulunamadı') + '</div>');
    }
    inp.addEventListener('input', render);
    render();
    setTimeout(() => inp.focus(), 0);
  }

  function openIndSettings(uid) {
    const ind = chart.getInd(uid);
    if (!ind) return;
    const def = K.IND[ind.id], orig = Object.assign({}, ind.params);
    const form = K.h('div');
    def.params.forEach((p) => {
      const row = K.h('div', { class: 'form-row' });
      row.appendChild(K.h('label', null, K.esc(p.label)));
      let input;
      if (p.type === 'select') {
        input = K.h('select', { class: 'inp' });
        p.options.forEach(([v, l]) => { const o = K.h('option', { value: v }, l); if (ind.params[p.k] === v) o.selected = true; input.appendChild(o); });
      } else if (p.type === 'color') input = K.h('input', { type: 'color', value: ind.params[p.k] });
      else {
        input = K.h('input', { class: 'inp', type: 'number', value: ind.params[p.k], step: p.step || (p.type === 'int' ? 1 : 0.1) });
        if (p.min != null) input.min = p.min;
        if (p.max != null) input.max = p.max;
      }
      input.dataset.k = p.k;
      input.addEventListener('input', apply);
      row.appendChild(input);
      form.appendChild(row);
    });
    function read() {
      const out = {};
      $$('[data-k]', form).forEach((el) => {
        const p = def.params.find((x) => x.k === el.dataset.k);
        let v = el.value;
        if (p.type === 'int' || p.type === 'float') {
          v = p.type === 'int' ? parseInt(v, 10) : parseFloat(v);
          if (!isFinite(v)) v = ind.params[p.k];
          if (p.min != null) v = Math.max(p.min, v);
          if (p.max != null) v = Math.min(p.max, v);
        }
        out[p.k] = v;
      });
      return out;
    }
    function apply() { chart.setIndicatorParams(uid, read()); }
    const m = modal({
      title: K.esc(def.name), body: form, cls: 'sm', onClose: saveState,
      foot: [
        button(K.t('Varsayılan'), '', () => { chart.setIndicatorParams(uid, K.defaultParams(ind.id)); m.close(); }),
        button(K.t('İptal'), '', () => { chart.setIndicatorParams(uid, orig); m.close(); }),
        button(K.t('Tamam'), 'primary', () => m.close()),
      ],
    });
  }

  function openHelp() {
    const rows = [
      [K.t('Sembol ara'), K.t('Herhangi bir harf')], [K.t('Yakınlaştır / uzaklaştır'), K.t('Fare tekerleği · ↑ ↓')], [K.t('Kaydır'), K.t('Sürükle · ← → · Shift+tekerlek')],
      [K.t('Fiyat ölçeğini esnet'), K.t('Fiyat ekseninde sürükle')], [K.t('Otomatik ölçek'), K.t('Fiyat eksenine çift tıkla')], [K.t('Görünümü sıfırla'), K.t('Zaman eksenine çift tıkla')],
      [K.t('Trend çizgisi'), 'Alt+T'], [K.t('Yatay çizgi'), 'Alt+H'], [K.t('Yatay ışın'), 'Alt+J'], [K.t('Dikey çizgi'), 'Alt+V'], [K.t('Dikdörtgen'), 'Alt+R'], ['Fibonacci', 'Alt+F'],
      [K.t('Ölçüm'), K.t('Shift + tıkla')], [K.t('Alarm oluştur'), 'Alt+A'], [K.t('Seçili çizimi sil'), 'Delete'], [K.t('Geri al'), 'Ctrl+Z'], [K.t('Aracı bırak / seçimi kaldır'), 'Esc'],
    ];
    modal({ title: K.t('Klavye kısayolları'), cls: 'sm', body: `<div class="keys">${rows.map((r) => `<span>${r[0]}</span><kbd>${r[1]}</kbd>`).join('')}</div>` });
  }

  onChart('textedit', (initial, cb) => {
    const inp = K.h('input', { class: 'inp', placeholder: K.t('Metin yazın…'), maxlength: '120' });
    inp.value = initial || '';
    const ok = () => { const v = inp.value.trim(); m.close(); cb(v); };
    const m = modal({ title: K.t('Metin'), body: inp, cls: 'sm', foot: [button(K.t('İptal'), '', () => m.close()), button(K.t('Tamam'), 'primary', ok)] });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    setTimeout(() => inp.focus(), 0);
  });

  // ---------- çizim seçimi araç çubuğu ----------
  function renderDrawbar(it) {
    const bar = $('#drawbar');
    if (!it) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    bar.innerHTML = '';
    bar.appendChild(K.h('span', { class: 'db-name' }, DRAW_NAMES[it.type] || K.t('Çizim')));
    SWATCHES.forEach((c) => {
      const sw = K.h('button', { class: 'sw' + (it.color === c ? ' active' : ''), style: `background:${c}`, title: K.t('Renk') });
      sw.onclick = () => { chart.drawings.update(it, { color: c }); renderDrawbar(it); };
      bar.appendChild(sw);
    });
    bar.appendChild(K.h('span', { class: 'db-sep' }));
    if (it.type === 'text' || it.type === 'note') {
      const b = K.h('button', { class: 'db-btn', title: K.t('Metni düzenle') }, svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'));
      b.onclick = () => chart.emit('textedit', it.text, (txt) => { if (txt) chart.drawings.update(it, { text: txt }); });
      bar.appendChild(b);
    } else {
      [1, 2, 3, 4].forEach((w) => {
        const b = K.h('button', { class: 'db-btn' + (it.width === w ? ' active' : ''), title: w + ' px' }, svg(`<path d="M4 12h16" stroke-width="${w}"/>`));
        b.onclick = () => { chart.drawings.update(it, { width: w }); renderDrawbar(it); };
        bar.appendChild(b);
      });
    }
    bar.appendChild(K.h('span', { class: 'db-sep' }));
    const del = K.h('button', { class: 'db-btn', title: K.t('Sil (Delete)') }, TRASH);
    del.onclick = () => chart.drawings.remove(it);
    bar.appendChild(del);
  }
  onChart('select', renderDrawbar);
  onChart('drawings', (items, slot) => { if (slot.sym) K.store.set('draw.' + slot.sym.s, items); });
  onChart('tool', updateTools);
  onChart('indicators', saveState);
  onChart('layout', saveState);
  onChart('scale', updateScaleBtns);
  onChart('symbol-click', () => openSearch(''));
  onChart('indicator-settings', openIndSettings);
  onChart('interact', () => { hideCtx(); closeMenus(); });

  // ---------- bağlam menüsü ----------
  onChart('contextmenu', (info) => {
    const items = [];
    if (info.hit) {
      const it = info.hit.item;
      items.push([TRASH + K.t('Çizimi sil'), () => chart.drawings.remove(it), 'danger']);
      items.push([svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>') + K.t('Çizimi kopyala'), () => {
        chart.drawings.snapshot();
        const cp = JSON.parse(JSON.stringify(it));
        cp.id = K.uid();
        const ms = K.TF[chart.tf].ms * 3;
        cp.points.forEach((q) => { q.t += ms; });
        chart.drawings.items.push(cp); chart.drawings.save(); chart.drawings.select(cp);
      }]);
      items.push('-');
    }
    if (info.price != null) {
      const pr = K.fmt(info.price, chart.prec);
      items.push([svg('<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.8"/>') + K.t('Alarm ekle: {0}', pr), () => openAlertModal(info.price)]);
      items.push([svg('<path d="M2 12h20"/>') + K.t('Yatay çizgi çiz: {0}', pr), () => chart.drawings.addHLine(info.price)]);
      const tq = () => $('#trQty') && $('#trQty').value;
      items.push([svg('<path d="M12 19V5M6 11l6-6 6 6"/>') + K.t('Sanal limit AL: {0}', pr), () => { if (!tq()) { setPanel('trade'); toast(K.t('Önce miktar girin'), K.t('Sanal İşlem panelindeki Miktar alanını doldurun.'), '', 3500); return; } placeOrder({ sym: curSym.s, side: 'buy', type: 'limit', qty: tq(), price: info.price }); }]);
      items.push([svg('<path d="M12 5v14M6 13l6 6 6-6"/>') + K.t('Sanal limit SAT: {0}', pr), () => { if (!tq()) { setPanel('trade'); toast(K.t('Önce miktar girin'), K.t('Sanal İşlem panelindeki Miktar alanını doldurun.'), '', 3500); return; } placeOrder({ sym: curSym.s, side: 'sell', type: 'limit', qty: tq(), price: info.price }); }]);
      items.push([svg('<path d="M5 5v14"/><path d="M19 5L8 12l11 7z"/>') + K.t('Bu bardan tekrar oynat'), () => { replayPause(); chart.startReplay(chart.idxF(info.x)); }]);
      items.push('-');
    }
    items.push([svg('<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/>') + K.t('Grafiği sıfırla'), () => chart.resetView(8)]);
    items.push([svg('<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>') + K.t('Otomatik ölçek'), () => chart.setAuto(true)]);
    items.push([svg('<path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3"/>') + (chart.scale.invert ? K.t('Ölçeği normale çevir') : K.t('Ölçeği ters çevir')), () => { chart.scale.invert = !chart.scale.invert; state.invert = chart.scale.invert; saveState(); chart.invalidate(); }]);
    items.push([svg('<path d="M10 19c-2 0-2.5-1.5-2-4l1.6-8C10.1 4.6 11 4 13 4M7 10h6"/>') + K.t('Göstergeler…'), openIndicators]);
    items.push('-');
    items.push([TRASH + K.t('Tüm çizimleri kaldır'), () => chart.drawings.clear(), 'danger']);
    showCtx(info.clientX, info.clientY, items);
  });
  function showCtx(x, y, items) {
    const m = $('#ctxMenu');
    m.innerHTML = '';
    items.forEach((it) => {
      if (it === '-') { m.appendChild(K.h('div', { class: 'ctx-sep' })); return; }
      const b = K.h('button', { class: 'ctx-item ' + (it[2] || '') }, it[0]);
      b.onclick = () => { hideCtx(); it[1](); };
      m.appendChild(b);
    });
    m.classList.remove('hidden');
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 8)) + 'px';
    m.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 8)) + 'px';
  }
  function hideCtx() { $('#ctxMenu').classList.add('hidden'); }
  // Açılır menüler sabit (fixed) konumda açılır: üst çubuk / panel taşmayı kırptığı için menü grafiğin arkasında kalmasın.
  function toggleMenu(menu) {
    const open = menu.classList.contains('hidden');
    closeMenus();
    if (!open) return;
    menu.classList.remove('hidden');
    const a = (menu.parentElement || menu).getBoundingClientRect();
    const w = menu.offsetWidth;
    let left = menu.classList.contains('right') ? a.right - w : a.left;
    left = Math.max(4, Math.min(left, innerWidth - w - 4));
    Object.assign(menu.style, {
      position: 'fixed', top: Math.round(a.bottom + 4) + 'px', left: Math.round(left) + 'px', right: 'auto',
      maxHeight: Math.max(160, innerHeight - a.bottom - 12) + 'px', overflowY: 'auto',
    });
  }
  function closeMenus() { $$('.dd-menu').forEach((m) => m.classList.add('hidden')); }
  window.addEventListener('resize', closeMenus);
  $('#topbar').addEventListener('scroll', closeMenus, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.dd')) closeMenus();
    if (!e.target.closest('#ctxMenu')) hideCtx();
  });

  // ---------- üst çubuk ----------
  const tfOk = (sym, tf) => !(K.TF[tf].spotOnly && sym && (sym.src === 'derived' || sym.src === 'mcap' || (sym.src === 'binance' && sym.m === 'fut'))) && !(sym && sym.dailyOnly && K.isIntraday(tf));
  function setTF(tf) { if (curSym) load(curSym.s, tf); }
  function buildTF() {
    const g = $('#tfGroup');
    g.innerHTML = '';
    K.TF_ORDER.filter((tf) => state.favTF.includes(tf)).forEach((tf) => {
      const b = K.h('button', { class: 'tf-btn', title: K.TF[tf].name }, K.TF[tf].label);
      b.dataset.tf = tf;
      b.onclick = () => setTF(tf);
      g.appendChild(b);
    });
    const dd = K.h('div', { class: 'dd' });
    tfMoreBtn = K.h('button', { class: 'tf-btn', title: K.t('Tüm zaman dilimleri') });
    const menu = K.h('div', { class: 'dd-menu hidden tf-menu' });
    let grp = '';
    K.TF_ORDER.forEach((tf) => {
      const T = K.TF[tf];
      if (T.group !== grp) { grp = T.group; menu.appendChild(K.h('div', { class: 'dd-label' }, grp)); }
      const fav = state.favTF.includes(tf);
      const it = K.h('div', { class: 'dd-item tf-item' + (tf === state.tf ? ' active' : '') },
        `<span>${T.name}</span><span class="kbd">${T.label}</span><button class="star${fav ? ' on' : ''}" title="${fav ? K.t('Favorilerden çıkar') : K.t('Üst çubuğa ekle')}">${fav ? '★' : '☆'}</button>`);
      it.dataset.tf = tf;
      it.onclick = (e) => {
        if (e.target.closest('.star')) {
          e.stopPropagation();
          state.favTF = fav ? state.favTF.filter((x) => x !== tf) : state.favTF.concat(tf);
          saveState(); buildTF(); updateTF();
          $('#tfGroup .tf-menu').classList.remove('hidden');
          return;
        }
        closeMenus(); setTF(tf);
      };
      menu.appendChild(it);
    });
    tfMoreBtn.onclick = (e) => { e.stopPropagation(); toggleMenu(menu); };
    dd.append(tfMoreBtn, menu);
    g.appendChild(dd);
  }
  function updateTF() {
    $$('#tfGroup .tf-btn[data-tf]').forEach((b) => b.classList.toggle('active', b.dataset.tf === state.tf));
    $$('#tfGroup .tf-item').forEach((b) => b.classList.toggle('active', b.dataset.tf === state.tf));
    const fav = state.favTF.includes(state.tf);
    tfMoreBtn.innerHTML = (fav ? '' : K.TF[state.tf].label + ' ') + svg('<path d="M6 9l6 6 6-6"/>', ' style="width:14px;height:14px"');
    tfMoreBtn.classList.toggle('active', !fav);
  }
  function buildTypeMenu() {
    const menu = $('#typeMenu');
    menu.innerHTML = ('<div class="dd-label">' + K.t('Grafik tipi') + '</div>');
    CHART_TYPES.forEach(([id, name, ico]) => {
      if (id === 'baseline') menu.appendChild(K.h('div', { class: 'dd-label' }, K.esc(K.t('Diğer'))));
      if (id === 'renko') menu.appendChild(K.h('div', { class: 'dd-label' }, K.esc(K.t('Zamandan bağımsız'))));
      const b = K.h('button', { class: 'dd-item' + (state.type === id ? ' active' : '') }, svg(ico) + name);
      b.onclick = () => { state.type = id; slots.forEach((sl) => sl.chart.setType(id)); saveState(); closeMenus(); buildTypeMenu(); };
      menu.appendChild(b);
    });
    const cur = CHART_TYPES.find((t) => t[0] === state.type);
    $('#typeBtn').innerHTML = svg(cur[2]);
    $('#typeBtn').title = K.t('Grafik tipi: ') + cur[1];
  }
  function pickTool(G, id) {
    state.toolPick[G.g] = id;
    saveState();
    chart.drawings.setTool(id);
  }
  let toolFly = null;
  function closeToolFly() { if (toolFly) { toolFly.remove(); toolFly = null; document.removeEventListener('pointerdown', flyOutside, true); } }
  function flyOutside(e) { if (toolFly && !e.target.closest('.tool-fly') && !e.target.closest('#lefttools .has-more')) closeToolFly(); }
  function openToolFly(G, btn) {
    const same = toolFly && toolFly.dataset.g === G.g;
    closeToolFly();
    if (same) return;
    toolFly = K.h('div', { class: 'tool-fly' });
    toolFly.dataset.g = G.g;
    G.tools.forEach((t) => {
      const it = K.h('button', { class: 'dd-item' + (t.id === chart.drawings.tool ? ' active' : '') }, svg(t.i) + `<span>${K.esc(t.t)}</span>`);
      it.onclick = () => { closeToolFly(); pickTool(G, t.id); };
      toolFly.appendChild(it);
    });
    document.body.appendChild(toolFly);
    const r = btn.getBoundingClientRect();
    toolFly.style.left = Math.min(r.right + 6, innerWidth - toolFly.offsetWidth - 6) + 'px';
    toolFly.style.top = Math.max(6, Math.min(r.top, innerHeight - toolFly.offsetHeight - 8)) + 'px';
    document.addEventListener('pointerdown', flyOutside, true);
  }
  function buildTools() {
    const el = $('#lefttools');
    el.innerHTML = '';
    TOOL_GROUPS.forEach((G, gi) => {
      const b = K.h('button', { class: 'tool-btn' + (G.tools.length > 1 ? ' has-more' : '') });
      b.dataset.group = G.g;
      b.onclick = (e) => {
        const act = G.tools.some((t) => t.id === chart.drawings.tool && t.id !== 'cross');
        if (G.tools.length > 1 && (act || e.target.closest('.more'))) { openToolFly(G, b); return; }
        closeToolFly();
        const cur = G.tools.find((t) => t.id === state.toolPick[G.g]) || G.tools[0];
        pickTool(G, cur.id);
      };
      if (G.tools.length > 1) b.oncontextmenu = (e) => { e.preventDefault(); openToolFly(G, b); };
      el.appendChild(b);
      if (gi === 0) el.appendChild(K.h('div', { class: 'tool-sep' }));
    });
    el.appendChild(K.h('div', { class: 'tool-sep' }));
    TOOLS.forEach((t) => {
      if (!t || t.id) return;
      const b = K.h('button', { class: 'tool-btn', title: t.t }, svg(t.i));
      if (t.tg) {
        b.dataset.tg = t.tg;
        b.onclick = () => {
          const v = !chart.drawings[t.tg];
          slots.forEach((sl) => {
            sl.chart.drawings[t.tg] = v;
            if (t.tg === 'hidden' && v) sl.chart.drawings.select(null);
            sl.chart.invalidate();
          });
          saveState(); updateTools();
        };
      }
      if (t.act === 'clear') b.onclick = () => { if (chart.drawings.items.length) { chart.drawings.clear(); toast(K.t('Çizimler kaldırıldı'), K.t('Geri almak için Ctrl+Z'), '', 2500); } };
      el.appendChild(b);
    });
    updateTools();
  }
  function updateTools() {
    $$('#lefttools [data-group]').forEach((b) => {
      const G = TOOL_GROUPS.find((x) => x.g === b.dataset.group);
      const act = G.tools.find((t) => t.id === chart.drawings.tool);
      const cur = act || G.tools.find((t) => t.id === state.toolPick[G.g]) || G.tools[0];
      b.classList.toggle('active', !!act);
      if (b.dataset.cur !== cur.id) {
        b.dataset.cur = cur.id;
        b.title = cur.t + (G.tools.length > 1 ? ' — ' + K.t('diğer araçlar için köşedeki üçgene tıklayın') : '');
        b.innerHTML = svg(cur.i) + (G.tools.length > 1 ? '<span class="more"></span>' : '');
      }
    });
    const fab = $('#drawFab');
    if (fab) fab.classList.toggle('active', $('#app').classList.contains('tools-open') || chart.drawings.tool !== 'cross');
    $$('#lefttools [data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === chart.drawings.tool));
    $$('#lefttools [data-tg]').forEach((b) => b.classList.toggle('active', !!chart.drawings[b.dataset.tg]));
  }
  function buildRanges() {
    const el = $('#ranges');
    RANGES.forEach(([lab, title, tf, span]) => {
      const b = K.h('button', { class: 'rg-btn', title }, lab);
      b.onclick = () => {
        if (!curSym) return;
        const now = Date.now();
        const from = span === 'ytd' ? new Date(new Date().getFullYear(), 0, 1).getTime() : span === 'all' ? 0 : now - span;
        const need = span === 'all' ? 1000 : Math.ceil((now - from) / K.TF[tf].ms) + 20;
        load(curSym.s, tf, { count: K.clamp(need, 300, 3000), fitFrom: from });
      };
      el.appendChild(b);
    });
  }
  function updateScaleBtns() {
    $('#autoBtn').classList.toggle('active', chart.scale.auto);
    $('#logBtn').classList.toggle('active', chart.scale.log);
    $('#pctBtn').classList.toggle('active', !!chart.scale.pct);
  }
  function updateStatus() {
    const el = $('#dataStatus');
    if (!curSym) { el.innerHTML = ('<span class="dot">' + '</span>' + K.t('Bağlanıyor…')); return; }
    if (!K.feed.isLive(curSym)) {
      el.innerHTML = '<span class="dot sim"></span>' + (curSym.src === 'sim' ? K.t('Simüle veri') : K.t('Canlı veriye ulaşılamadı · simülasyon'));
      return;
    }
    const m = curSym.src === 'derived' ? 'fut' : curSym.m || 'spot';
    el.innerHTML = K.feed.wsConnected(m) ? ('<span class="dot live">' + '</span>' + K.t('Canlı · ')) + K.esc(K.sourceLabel(curSym)) : ('<span class="dot">' + '</span>' + K.t('Bağlanıyor…'));
  }
  K.feed.on('status', updateStatus);
  function startClock() {
    const el = $('#clock');
    const off = -new Date().getTimezoneOffset() / 60;
    const tz = 'UTC' + (off >= 0 ? '+' : '') + off;
    const tick = () => { const d = new Date(); el.textContent = `${K.pad(d.getHours())}:${K.pad(d.getMinutes())}:${K.pad(d.getSeconds())} (${tz})`; };
    tick();
    setInterval(tick, 1000);
  }
  function setPanel(p) {
    state.panel = p;
    saveState();
    $('#rightpanel').classList.toggle('collapsed', !p);
    $('#wlPanel').classList.toggle('hidden', p !== 'watchlist');
    $('#alPanel').classList.toggle('hidden', p !== 'alerts');
    $('#trPanel').classList.toggle('hidden', p !== 'trade');
    if (p === 'trade') renderPaper(); else renderTradebox();
    $$('.rs-btn').forEach((b) => b.classList.toggle('active', b.dataset.panel === p));
    if (p === 'alerts') { unseen = 0; updateBadge(); }
  }
  function applyTheme() {
    document.body.className = 'theme-' + state.theme;
    $('#app').classList.remove('theme-dark', 'theme-light');
    $('#app').classList.add('theme-' + state.theme);
    slots.forEach((sl) => sl.chart.setTheme(state.theme));
  }
  function toast(title, msg, kind, ms) {
    const t = K.h('div', { class: 'toast ' + (kind || '') }, `<div class="tt">${K.esc(title)}</div>${msg ? `<div class="tm">${K.esc(msg)}</div>` : ''}`);
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, ms || 3500);
  }

  // ---------- düğmeler ----------
  $('#symBtn').onclick = () => openSearch('');
  function buildLangMenu() {
    const menu = $('#langMenu');
    $('#langText').textContent = K.lang.toUpperCase();
    menu.innerHTML = '<div class="dd-label">' + K.t('Dil') + '</div>';
    Object.keys(K.LANGS).forEach((l) => {
      const b = K.h('button', { class: 'dd-item' + (l === K.lang ? ' active' : '') }, `<span>${K.LANGS[l]}</span><span class="kbd">${l.toUpperCase()}</span>`);
      b.onclick = () => { closeMenus(); K.setLang(l); };
      menu.appendChild(b);
    });
  }
  $('#langBtn').onclick = (e) => { e.stopPropagation(); toggleMenu($('#langMenu')); };
  $('#typeBtn').onclick = (e) => { e.stopPropagation(); toggleMenu($('#typeMenu')); };
  $('#indBtn').onclick = openIndicators;
  $('#alertBtn').onclick = () => openAlertModal();
  $('#undoBtn').onclick = () => { if (!chart.drawings.undo()) toast(K.t('Geri alınacak çizim işlemi yok'), '', '', 1800); };
  $('#themeBtn').onclick = () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); saveState(); };
  $('#fsBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  $('#helpBtn').onclick = openHelp;
  // ---------- dar ekran: tüm araçlar menüsü ve çizim araçları düğmesi ----------
  function toggleTools(force) {
    $('#app').classList.toggle('tools-open', force != null ? force : !$('#app').classList.contains('tools-open'));
    if (!$('#app').classList.contains('tools-open') && chart.drawings.tool !== 'cross') chart.drawings.setTool('cross');
    updateTools();
  }
  $('#drawFab').onclick = () => toggleTools();
  function openMore() {
    closeMenus();
    const icoOf = (id) => { const s = $('#' + id + ' svg'); return s ? s.outerHTML : ''; };
    const wrap = K.h('div', null), grid = K.h('div', { class: 'more-grid' });
    let m = null;
    const act = (label, ico, fn, on) => {
      const b = K.h('button', { class: 'more-btn' + (on ? ' active' : '') }, ico + '<span>' + K.esc(label) + '</span>');
      b.onclick = () => { m.close(); fn(); };
      grid.appendChild(b);
    };
    act(K.t('Göstergeler'), icoOf('indBtn'), openIndicators);
    act(K.t('Çizim araçları'), icoOf('drawFab'), () => toggleTools(), $('#app').classList.contains('tools-open'));
    act(K.t('Karşılaştır'), icoOf('cmpBtn'), openCompare);
    act(K.t('Alarm'), icoOf('alertBtn'), () => openAlertModal());
    act(K.t('Tekrar'), icoOf('replayBtn'), () => $('#replayBtn').click(), $('#replayBtn').classList.contains('active'));
    act(K.t('Tarayıcı'), icoOf('scanBtn'), openScanner);
    act(K.t('Strateji'), icoOf('stratBtn'), () => openStrategy());
    act(K.t('Geri al'), icoOf('undoBtn'), () => $('#undoBtn').click());
    act(K.t('Ekran görüntüsü al'), icoOf('shotBtn'), () => $('#shotBtn').click());
    act(K.t('Açık / koyu tema'), icoOf('themeBtn'), () => $('#themeBtn').click());
    act(K.t('Tam ekran'), icoOf('fsBtn'), () => $('#fsBtn').click(), !!document.fullscreenElement);
    wrap.appendChild(grid);
    wrap.appendChild(K.h('div', { class: 'more-label' }, K.esc(K.t('Grafik tipi'))));
    const types = K.h('div', { class: 'more-chips' });
    CHART_TYPES.forEach(([id, name, ico]) => {
      const b = K.h('button', { class: 'chip' + (state.type === id ? ' active' : '') }, svg(ico) + '<span>' + K.esc(name) + '</span>');
      b.onclick = () => { m.close(); state.type = id; slots.forEach((sl) => sl.chart.setType(id)); saveState(); buildTypeMenu(); };
      types.appendChild(b);
    });
    wrap.appendChild(types);
    wrap.appendChild(K.h('div', { class: 'more-label' }, K.esc(K.t('Grafik düzeni'))));
    const lays = K.h('div', { class: 'more-chips' });
    LAY_ORDER.forEach((id) => {
      const b = K.h('button', { class: 'chip' + (state.layout === id ? ' active' : '') }, svg(LAY_ICONS[id]) + '<span>' + K.esc(LAY_NAMES[id]) + '</span>');
      b.onclick = () => { m.close(); setLayout(id); };
      lays.appendChild(b);
    });
    SYNC_NAMES.forEach(([k, name]) => {
      const b = K.h('button', { class: 'chip' + (state.sync[k] ? ' active' : '') }, (state.sync[k] ? '✓ ' : '') + K.esc(name));
      b.onclick = () => { m.close(); toggleSync(k); };
      lays.appendChild(b);
    });
    wrap.appendChild(lays);
    wrap.appendChild(K.h('div', { class: 'more-label' }, K.esc(K.t('Dil'))));
    const langs = K.h('div', { class: 'more-chips' });
    Object.keys(K.LANGS).forEach((l) => {
      const b = K.h('button', { class: 'chip' + (l === K.lang ? ' active' : '') }, K.esc(K.LANGS[l]));
      b.onclick = () => { m.close(); if (l !== K.lang) K.setLang(l); };
      langs.appendChild(b);
    });
    wrap.appendChild(langs);
    m = modal({ title: K.t('Tüm araçlar'), body: wrap, cls: 'sm' });
  }
  $('#moreBtn').onclick = openMore;
  $('#shotBtn').onclick = () => {
    if (!curSym || !chart.bars.length) return;
    const a = document.createElement('a');
    const d = new Date();
    a.href = chart.snapshot();
    a.download = `kandil-${curSym.s}-${state.tf}-${d.getFullYear()}${K.pad(d.getMonth() + 1)}${K.pad(d.getDate())}-${K.pad(d.getHours())}${K.pad(d.getMinutes())}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    toast(K.t('Ekran görüntüsü kaydedildi'), a.download, 'ok');
  };
  $('#pctBtn').onclick = () => { state.pct = !chart.scale.pct; chart.scale.pct = state.pct; chart.setAuto(true); saveState(); };
  $('#logBtn').onclick = () => { state.log = !chart.scale.log; chart.setLog(state.log); saveState(); };
  $('#autoBtn').onclick = () => chart.setAuto(!chart.scale.auto);
  $('#wlAdd').onclick = () => openSearch('', 'add');
  $('#wlMenuBtn').onclick = (e) => { e.stopPropagation(); buildListMenu(); toggleMenu($('#wlMenu')); };
  $('#alAdd').onclick = () => openAlertModal();
  $('#alClear').onclick = () => { alerts = alerts.filter((a) => a.active); saveAlerts(); };
  $$('.rs-btn').forEach((b) => { b.onclick = () => setPanel(state.panel === b.dataset.panel ? null : b.dataset.panel); });

  // ---------- klavye ----------
  document.addEventListener('keydown', (e) => {
    if (modalOpen()) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    const k = e.key;
    if (k === 'Escape') {
      hideCtx(); closeMenus();
      if (chart.mode === 'replay-pick') { chart.mode = null; if (!chart.inReplay) chart.emit('replay', false); renderReplayBar(); chart.invalidate(); return; }
      if (chart.drawings.tool !== 'cross' || chart.drawings.measure) chart.drawings.setTool('cross');
      else chart.drawings.select(null);
      return;
    }
    if ((k === 'Delete' || k === 'Backspace') && chart.drawings.sel) { e.preventDefault(); chart.drawings.remove(chart.drawings.sel); return; }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); if (!chart.drawings.undo()) toast(K.t('Geri alınacak çizim işlemi yok'), '', '', 1800); return; }
    if (e.altKey && !e.ctrlKey) {
      const map = { t: 'trend', h: 'hline', j: 'hray', v: 'vline', r: 'rect', f: 'fib', c: 'channel' };
      const kk = k.toLowerCase();
      if (map[kk]) { e.preventDefault(); chart.drawings.setTool(map[kk]); return; }
      if (kk === 'a') { e.preventDefault(); openAlertModal(); return; }
    }
    if (!chart.bars.length) return;
    if (chart.inReplay && e.shiftKey && k === 'ArrowRight') { e.preventDefault(); replayPause(); replayStepUI(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      chart.rightIdx += (k === 'ArrowLeft' ? -1 : 1) * Math.max(1, Math.round(chart.plotW / chart.spacing / 20));
      chart.clampView(); chart.invalidate();
      return;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      const ns = K.clamp(chart.spacing * (k === 'ArrowUp' ? 1.15 : 1 / 1.15), 1, 80);
      const idx = chart.idxF(chart.plotW);
      chart.spacing = ns;
      chart.rightIdx = idx - 0.5;
      chart.clampView(); chart.invalidate();
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && k.length === 1 && /^[\p{L}\p{N}]$/u.test(k)) {
      e.preventDefault();
      openSearch(k.toLocaleUpperCase('tr'));
    }
  });

  // ---------- bar tekrarı (replay) ----------
  let replayTimer = null, replaySpeed = 1000;
  const SPEEDS = [['2000', '0.5x'], ['1000', '1x'], ['500', '2x'], ['250', '4x'], ['100', '10x']];
  function replayPause() { if (replayTimer) { clearInterval(replayTimer); replayTimer = null; } }
  function replayStepUI() {
    if (!chart.replayStep()) { replayPause(); toast(K.t('Gerçek zamana ulaşıldı'), K.t('Tekrar sona erdi; çıkmak için Çık düğmesine basın.'), '', 2500); }
    renderReplayBar();
  }
  function replayToggle() {
    if (replayTimer) replayPause();
    else replayTimer = setInterval(replayStepUI, replaySpeed);
    renderReplayBar();
  }
  function renderReplayBar() {
    const bar = $('#replaybar'), on = chart.inReplay, pick = chart.mode === 'replay-pick';
    $('#replayBtn').classList.toggle('active', on || pick);
    slots.forEach((sl) => sl.el.classList.toggle('replaying', sl === active && (on || pick)));
    if (!on && !pick) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    if (pick) {
      bar.innerHTML = ('<span class="rp-hint">' + K.t('Tekrarın başlayacağı barı seçmek için grafiğe tıklayın') + '</span>' + '<button class="db-btn" data-a="cancel">' + K.t('Vazgeç') + '</button>');
    } else {
      const last = chart.bars[chart.bars.length - 1];
      bar.innerHTML =
        `<button class="db-btn" data-a="pick" title="${K.t('Yeni başlangıç noktası seç')}">${svg('<path d="M5 5v14"/><path d="M19 5L8 12l11 7z"/>')}</button>` +
        `<button class="db-btn" data-a="play" title="${K.t('Oynat / duraklat')}">${replayTimer ? svg('<path d="M8 5v14M16 5v14"/>') : svg('<path d="M7 5l12 7-12 7z" fill="currentColor"/>')}</button>` +
        `<button class="db-btn" data-a="step" title="${K.t('Bir bar ileri (Shift + →)')}">${svg('<path d="M5 5l10 7-10 7z"/><path d="M19 5v14"/>')}</button>` +
        `<select class="rp-speed" title="${K.t('Hız')}">${SPEEDS.map(([v, l]) => `<option value="${v}"${+v === replaySpeed ? ' selected' : ''}>${l}</option>`).join('')}</select>` +
        `<span class="rp-date">${last ? K.fmtDateTime(last.t, chart.tf) : ''}</span>` +
        `<button class="db-btn rp-exit" data-a="exit" title="${K.t('Gerçek zamana dön')}">${K.t('Çık')}</button>`;
      $('.rp-speed', bar).onchange = (e) => { replaySpeed = +e.target.value; if (replayTimer) { replayPause(); replayToggle(); } };
    }
    $$('[data-a]', bar).forEach((b) => {
      b.onclick = () => {
        const a = b.dataset.a;
        if (a === 'play') replayToggle();
        else if (a === 'step') { replayPause(); replayStepUI(); }
        else if (a === 'pick') { replayPause(); chart.mode = 'replay-pick'; renderReplayBar(); chart.invalidate(); }
        else if (a === 'cancel') { chart.mode = null; if (!chart.inReplay) chart.emit('replay', false); renderReplayBar(); chart.invalidate(); }
        else if (a === 'exit') { replayPause(); chart.stopReplay(); }
      };
    });
  }
  onChart('replay', (on) => { if (!on) replayPause(); renderReplayBar(); });
  $('#replayBtn').onclick = () => {
    if (chart.inReplay || chart.mode === 'replay-pick') { replayPause(); chart.stopReplay(); return; }
    if (!chart.bars.length) return;
    if (chart.src) { toast(K.t('Bu grafik tipinde tekrar kullanılamaz'), K.t('Renko, Line Break, Kagi ve P&F zamandan bağımsızdır; tekrar için mum grafiğe geçin.'), '', 4000); return; }
    chart.drawings.setTool('cross');
    chart.mode = 'replay-pick';
    renderReplayBar();
    chart.invalidate();
  };

  // ---------- sanal işlem (paper trading) ----------
  const newPaper = () => ({ cash: 100000, start: 100000, realized: 0, pos: {}, orders: [], fills: [] });
  let paper = Object.assign(newPaper(), K.store.get('paper', {}) || {});
  const ticket = { side: 'buy', type: 'market' };
  const tradeSubs = {};
  let paperTimer = null;
  const savePaper = () => K.store.set('paper', paper);
  // İşlem değerini USD'ye çevirmek için kur sembolü (fiyat = 1 USD kaç birim)
  const FX_SYM = { TRY: 'USDTTRY', JPY: 'USDJPY', BRL: 'USDBRL', MXN: 'USDMXN', ZAR: 'USDZAR', ARS: 'USDARS', COP: 'USDCOP' };
  const fxOf = (sym) => {
    if (!sym) return 1;
    if (sym.cur === 'BTC') return 1 / (lastPrice.BTCUSDT || 60000);
    if (sym.cur === 'ETH') return 1 / (lastPrice.ETHUSDT || 1700);
    const fs = FX_SYM[sym.cur];
    return fs ? lastPrice[fs] || (K.findSymbol(fs) || {}).base || 1 : 1;
  };
  const money = (v) => (v < 0 ? '-' : '') + '$' + Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fmtQty = (q) => (Math.abs(q) >= 100000 ? K.fmtVol(q) : String(+(+q).toPrecision(6)));
  const priceOf = (s) => (lastPrice[s] != null ? lastPrice[s] : curSym && curSym.s === s && chart.bars.length ? (chart.full || chart.bars)[(chart.full || chart.bars).length - 1].c : null);
  function account() {
    let upnl = 0, gross = 0, val = 0;
    for (const s in paper.pos) {
      const p = paper.pos[s], sym = K.findSymbol(s), fx = fxOf(sym), px = priceOf(s) != null ? priceOf(s) : p.avg;
      upnl += ((px - p.avg) * p.qty) / fx; gross += (Math.abs(p.qty) * px) / fx; val += (p.qty * px) / fx;
    }
    return { equity: paper.cash + val, upnl, gross };
  }
  function syncTradeSubs() {
    const need = new Set(Object.keys(paper.pos).concat(paper.orders.map((o) => o.sym)));
    if (need.size) {
      [...need].forEach((s) => { const sym = K.findSymbol(s); const fs = sym && (FX_SYM[sym.cur] || (sym.cur === 'BTC' ? 'BTCUSDT' : sym.cur === 'ETH' ? 'ETHUSDT' : null)); if (fs) need.add(fs); });
      need.add('USDTTRY');
    }
    for (const s of Object.keys(tradeSubs)) if (!need.has(s)) { tradeSubs[s](); delete tradeSubs[s]; }
    for (const s of need) {
      const sym = K.findSymbol(s);
      if (sym && !tradeSubs[s]) tradeSubs[s] = K.feed.subscribeTicker(sym, (d) => onPrice(s, d.price));
    }
  }
  function fill(s, side, qty, price, kind) {
    const sym = K.findSymbol(s), fx = fxOf(sym), sg = side === 'buy' ? 1 : -1;
    const p = paper.pos[s] || { qty: 0, avg: 0 };
    let realized = 0;
    if (p.qty === 0 || Math.sign(p.qty) === sg) {
      const nq = p.qty + sg * qty;
      p.avg = (p.avg * Math.abs(p.qty) + price * qty) / Math.abs(nq);
      p.qty = nq;
    } else {
      const close = Math.min(qty, Math.abs(p.qty));
      realized = ((price - p.avg) * close * Math.sign(p.qty)) / fx;
      p.qty += sg * close;
      const rest = qty - close;
      if (rest > 1e-12) { p.qty = sg * rest; p.avg = price; } else if (Math.abs(p.qty) < 1e-12) { p.qty = 0; p.avg = 0; }
    }
    paper.cash -= (sg * qty * price) / fx;
    paper.realized += realized;
    if (p.qty === 0) delete paper.pos[s]; else paper.pos[s] = p;
    paper.fills.unshift({ id: K.uid(), sym: s, side, qty, price, t: Date.now(), kind, realized });
    paper.fills = paper.fills.slice(0, 300);
    savePaper(); syncTradeSubs(); renderPaper(); updateChartTrade();
    toast(K.t('{0} gerçekleşti ({1})', side === 'buy' ? K.t('Alış') : K.t('Satış'), kind), `${s} ${fmtQty(qty)} @ ${K.fmtQ(price, precOf(sym, price))}${realized ? ' · ' + K.t('K/Z') + ' ' + money(realized) : ''}`, 'ok');
  }
  function placeOrder(o) {
    const sym = K.findSymbol(o.sym);
    if (!sym) return;
    const qty = +o.qty;
    if (!(qty > 0)) { toast(K.t('Geçersiz miktar'), K.t('Miktar 0’dan büyük olmalı.'), 'err'); return; }
    const px = priceOf(o.sym);
    if (px == null) { toast(K.t('Fiyat bekleniyor'), K.t('Bu sembol için henüz fiyat gelmedi.'), 'err'); return; }
    if (o.type !== 'market') {
      const lp = +o.price;
      if (!(lp > 0)) { toast(K.t('Geçersiz fiyat'), '', 'err'); return; }
      paper.orders.push({ id: K.uid(), sym: o.sym, side: o.side, type: o.type, qty, price: lp, created: Date.now() });
      savePaper(); syncTradeSubs(); renderPaper(); updateChartTrade();
      toast(K.t('Emir girildi'), `${o.sym} ${o.side === 'buy' ? K.t('AL') : K.t('SAT')} ${o.type === 'limit' ? K.t('Limit') : K.t('Stop')} ${fmtQty(qty)} @ ${K.fmtQ(lp, precOf(sym, lp))}`, 'ok');
      return;
    }
    const a = account(), fx = fxOf(sym), cur = paper.pos[o.sym] ? paper.pos[o.sym].qty : 0, nq = cur + (o.side === 'buy' ? qty : -qty);
    const grossAfter = a.gross - (Math.abs(cur) * px) / fx + (Math.abs(nq) * px) / fx;
    if (Math.abs(nq) > Math.abs(cur) && grossAfter > a.equity * state.lev + 1e-9) {
      toast(K.t('Yetersiz bakiye'), K.t('Gereken pozisyon büyüklüğü {0}, kullanılabilir {1} ({2}x).', money(grossAfter), money(Math.max(0, a.equity * state.lev)), state.lev), 'err', 5000);
      return;
    }
    fill(o.sym, o.side, qty, px, K.t('Piyasa'));
  }
  function paperOnPrice(s, price) {
    if (paper.orders.length) {
      const hit = paper.orders.filter((o) => o.sym === s && (o.type === 'limit' ? (o.side === 'buy' ? price <= o.price : price >= o.price) : (o.side === 'buy' ? price >= o.price : price <= o.price)));
      if (hit.length) {
        paper.orders = paper.orders.filter((o) => !hit.includes(o));
        hit.forEach((o) => fill(o.sym, o.side, o.qty, o.type === 'limit' ? (o.side === 'buy' ? Math.min(price, o.price) : Math.max(price, o.price)) : price, o.type === 'limit' ? 'Limit' : 'Stop'));
      }
    }
    if (curSym && s === curSym.s) updateChartTrade();
    if (state.panel === 'trade' && !paperTimer) paperTimer = setTimeout(() => { paperTimer = null; renderPaper(); }, 600);
  }
  function updateChartTrade() {
    if (!curSym) return;
    const s = curSym.s, lines = [];
    const p = paper.pos[s];
    if (p) {
      const px = priceOf(s) != null ? priceOf(s) : p.avg, pnl = ((px - p.avg) * p.qty) / fxOf(curSym);
      lines.push({ price: p.avg, color: pnl >= 0 ? '#26a69a' : '#ef5350', text: `${p.qty > 0 ? K.t('Uzun') : K.t('Kısa')} ${fmtQty(Math.abs(p.qty))} · ${K.t('K/Z')} ${money(pnl)}` });
    }
    for (const o of paper.orders) if (o.sym === s) lines.push({ price: o.price, color: o.side === 'buy' ? '#4f8cff' : '#f5a524', text: `${o.side === 'buy' ? K.t('AL') : K.t('SAT')} ${o.type === 'limit' ? K.t('Limit') : K.t('Stop')} ${fmtQty(o.qty)}` });
    chart.tradeLines = lines;
    chart.execs = paper.fills.filter((f) => f.sym === s).slice(0, 200).map((f) => ({ t: f.t, side: f.side, price: f.price }));
    chart.invalidate();
    renderTradebox();
  }
  function ticketQtyFor(pct) {
    if (!curSym) return '';
    const px = priceOf(curSym.s);
    if (!px) return '';
    const pos = paper.pos[curSym.s];
    if (pos && ((ticket.side === 'sell' && pos.qty > 0) || (ticket.side === 'buy' && pos.qty < 0))) return +(Math.abs(pos.qty) * pct / 100).toPrecision(6);
    const a = account();
    return +(((Math.max(0, a.equity * state.lev - a.gross) * pct) / 100) * fxOf(curSym) / px).toPrecision(6);
  }
  function renderTradebox() {
    const el = $('#tradebox');
    if (state.panel !== 'trade' || !curSym) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    if (!el.dataset.built) {
      el.innerHTML = `<button class="tbx sell" data-side="sell"><span>${K.t('SAT')}</span><b></b></button><input class="tbx-qty" type="number" min="0" step="any" placeholder="${K.t('Miktar')}" title="${K.t('Miktar')}"><button class="tbx buy" data-side="buy"><span>${K.t('AL')}</span><b></b></button>`;
      el.dataset.built = '1';
      $('.tbx-qty', el).oninput = (e) => { const q = $('#trQty'); if (q) q.value = e.target.value; updateTicketEst(); };
      $$('.tbx', el).forEach((b) => { b.onclick = () => placeOrder({ sym: curSym.s, side: b.dataset.side, type: 'market', qty: $('.tbx-qty', el).value }); });
    }
    const px = priceOf(curSym.s), txt = px != null ? K.fmtQ(px, precOf(curSym, px)) : '—';
    $$('.tbx b', el).forEach((b) => { b.textContent = txt; });
  }
  function updateTicketEst() {
    const est = $('#trEst');
    if (!est || !curSym) return;
    const qty = +$('#trQty').value, px = ticket.type === 'market' ? priceOf(curSym.s) : +$('#trPrice').value;
    est.textContent = qty > 0 && px > 0 ? K.t('Tutar ≈ {0}{1}', money((qty * px) / fxOf(curSym)), curSym.cur === 'TRY' ? ' (' + K.fmt(qty * px, 2) + ' TRY)' : '') : K.t('Tutar —');
  }
  function renderPaper() {
    const el = $('#trPanel');
    if (!el) return;
    if (!el.dataset.built) {
      el.innerHTML =
        `<div class="panel-head"><span class="panel-title">${K.t('Sanal İşlem')}</span><div class="panel-actions"><button class="icon-btn" id="trReset" title="${K.t('Hesabı sıfırla')}">${svg('<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/>')}</button></div></div>` +
        '<div class="tr-body"><div class="tr-acct" id="trAcct"></div><div class="tr-ticket">' +
        '<div class="tr-sym" id="trSym"></div>' +
        `<div class="tr-sides"><button class="tr-side sell" data-side="sell">${K.t('SAT')}</button><button class="tr-side buy" data-side="buy">${K.t('AL')}</button></div>` +
        `<div class="tr-types"><button data-type="market">${K.t('Piyasa')}</button><button data-type="limit">${K.t('Limit')}</button><button data-type="stop">${K.t('Stop')}</button></div>` +
        `<div class="tr-row" id="trPriceRow"><label>${K.t('Fiyat')}</label><input class="inp" id="trPrice" type="number" step="any"></div>` +
        `<div class="tr-row"><label>${K.t('Miktar')}</label><input class="inp" id="trQty" type="number" step="any" min="0" placeholder="0"></div>` +
        '<div class="tr-pcts">' + [10, 25, 50, 100].map((x) => `<button data-pct="${x}">${K.lang === 'tr' ? '%' + x : x + '%'}</button>`).join('') + '</div>' +
        `<div class="tr-row"><label>${K.t('Kaldıraç')}</label><select class="inp" id="trLev">` + [1, 2, 3, 5, 10, 20].map((x) => `<option value="${x}">${x}x</option>`).join('') + '</select></div>' +
        '<div class="tr-est" id="trEst"></div><button class="btn tr-submit" id="trSubmit"></button></div>' +
        ('<div class="tr-sec">' + K.t('Pozisyonlar') + '</div>' + '<div id="trPos">' + '</div>') +
        ('<div class="tr-sec">' + K.t('Bekleyen emirler') + '</div>' + '<div id="trOrd">' + '</div>') +
        ('<div class="tr-sec">' + K.t('İşlem geçmişi') + '</div>' + '<div id="trHist">' + '</div>') +
        '<div class="det-note" style="padding:0 14px 14px">' + K.t('Bu sanal bir hesaptır: gerçek para ya da gerçek emir yoktur. Fiyatlar uygulamadaki canlı veya simüle veriden alınır.') + '</div></div>';
      el.dataset.built = '1';
      $$('.tr-side', el).forEach((b) => { b.onclick = () => { ticket.side = b.dataset.side; renderPaper(); }; });
      $$('.tr-types button', el).forEach((b) => { b.onclick = () => { ticket.type = b.dataset.type; if (ticket.type !== 'market' && curSym && !$('#trPrice').value) { const px = priceOf(curSym.s); if (px) $('#trPrice').value = K.fmtInput(px, precOf(curSym, px)); } renderPaper(); }; });
      $$('.tr-pcts button', el).forEach((b) => { b.onclick = () => { $('#trQty').value = ticketQtyFor(+b.dataset.pct); const t = $('#tradebox .tbx-qty'); if (t) t.value = $('#trQty').value; updateTicketEst(); }; });
      $('#trQty').oninput = () => { const t = $('#tradebox .tbx-qty'); if (t) t.value = $('#trQty').value; updateTicketEst(); };
      $('#trPrice').oninput = updateTicketEst;
      $('#trLev').value = String(state.lev);
      $('#trLev').onchange = (e) => { state.lev = +e.target.value; saveState(); renderPaper(); };
      $('#trSubmit').onclick = () => { if (curSym) placeOrder({ sym: curSym.s, side: ticket.side, type: ticket.type, qty: $('#trQty').value, price: $('#trPrice').value }); };
      $('#trReset').onclick = () => confirmBox(K.t('Sanal hesabı sıfırla'), K.t('Tüm sanal pozisyonlar, emirler ve geçmiş silinir; bakiye $100,000’a döner.'), K.t('Sıfırla'), () => {
        paper = newPaper(); savePaper(); syncTradeSubs(); renderPaper(); updateChartTrade();
      });
    }
    const a = account(), tot = a.equity - paper.start;
    $('#trAcct').innerHTML =
      `<div><span>${K.t('Özsermaye')}</span><b>${money(a.equity)}</b></div><div><span>${K.t('Toplam K/Z')}</span><b class="${tot >= 0 ? 'up' : 'down'}">${money(tot)}</b></div>` +
      `<div><span>${K.t('Nakit')}</span><b>${money(paper.cash)}</b></div><div><span>${K.t('Açık K/Z')}</span><b class="${a.upnl >= 0 ? 'up' : 'down'}">${money(a.upnl)}</b></div>`;
    if (curSym) {
      const px = priceOf(curSym.s);
      $('#trSym').innerHTML = `<b>${curSym.s}</b><span>${px != null ? K.fmtQ(px, precOf(curSym, px)) : '—'} ${curSym.cur}</span>`;
    }
    $$('.tr-side', $('#trPanel')).forEach((b) => b.classList.toggle('active', b.dataset.side === ticket.side));
    $$('.tr-types button', $('#trPanel')).forEach((b) => b.classList.toggle('active', b.dataset.type === ticket.type));
    $('#trPriceRow').classList.toggle('hidden', ticket.type === 'market');
    const sub = $('#trSubmit');
    sub.textContent = K.t('{0} · {1}', ticket.side === 'buy' ? K.t('AL') : K.t('SAT'), ({ market: K.t('Piyasa'), limit: K.t('Limit'), stop: K.t('Stop') })[ticket.type]);
    sub.className = 'btn tr-submit ' + ticket.side;
    updateTicketEst();
    const syms = Object.keys(paper.pos);
    $('#trPos').innerHTML = syms.length ? '' : ('<div class="tr-empty">' + K.t('Açık pozisyon yok') + '</div>');
    syms.forEach((s) => {
      const p = paper.pos[s], sym = K.findSymbol(s), px = priceOf(s) != null ? priceOf(s) : p.avg, pnl = ((px - p.avg) * p.qty) / fxOf(sym), pct = ((px - p.avg) / p.avg) * 100 * Math.sign(p.qty);
      const row = K.h('div', { class: 'tr-item' },
        `<div><b>${s}</b> <span class="${p.qty > 0 ? 'up' : 'down'}">${p.qty > 0 ? K.t('Uzun') : K.t('Kısa')} ${fmtQty(Math.abs(p.qty))}</span><div class="sm">${K.fmtQ(p.avg, precOf(sym, p.avg))} → ${K.fmtQ(px, precOf(sym, px))}</div></div>` +
        `<div class="r"><b class="${pnl >= 0 ? 'up' : 'down'}">${money(pnl)}</b><div class="sm ${pnl >= 0 ? 'up' : 'down'}">${K.fmtPct(pct)}</div></div><button class="mini" title="${K.t('Pozisyonu piyasa fiyatından kapat')}">${K.t('Kapat')}</button>`);
      row.querySelector('button').onclick = (e) => { e.stopPropagation(); placeOrder({ sym: s, side: p.qty > 0 ? 'sell' : 'buy', type: 'market', qty: Math.abs(p.qty) }); };
      row.onclick = () => { if (!curSym || curSym.s !== s) load(s, state.tf); };
      $('#trPos').appendChild(row);
    });
    $('#trOrd').innerHTML = paper.orders.length ? '' : ('<div class="tr-empty">' + K.t('Bekleyen emir yok') + '</div>');
    paper.orders.forEach((o) => {
      const sym = K.findSymbol(o.sym);
      const row = K.h('div', { class: 'tr-item' },
        `<div><b>${o.sym}</b> <span class="${o.side === 'buy' ? 'up' : 'down'}">${o.side === 'buy' ? K.t('AL') : K.t('SAT')} ${o.type === 'limit' ? K.t('Limit') : K.t('Stop')}</span><div class="sm">${fmtQty(o.qty)} @ ${K.fmtQ(o.price, precOf(sym, o.price))}</div></div><div></div><button class="mini">${K.t('İptal')}</button>`);
      row.querySelector('button').onclick = () => { paper.orders = paper.orders.filter((x) => x !== o); savePaper(); syncTradeSubs(); renderPaper(); updateChartTrade(); };
      $('#trOrd').appendChild(row);
    });
    $('#trHist').innerHTML = paper.fills.length ? '' : ('<div class="tr-empty">' + K.t('Henüz işlem yok') + '</div>');
    paper.fills.slice(0, 40).forEach((f) => {
      const sym = K.findSymbol(f.sym), d = new Date(f.t);
      $('#trHist').appendChild(K.h('div', { class: 'tr-item hist' },
        `<div><b>${f.sym}</b> <span class="${f.side === 'buy' ? 'up' : 'down'}">${f.side === 'buy' ? K.t('AL') : K.t('SAT')}</span> <span class="sm">${f.kind}</span><div class="sm">${fmtQty(f.qty)} @ ${sym ? K.fmtQ(f.price, precOf(sym, f.price)) : f.price}</div></div>` +
        `<div class="r"><div class="sm">${K.pad(d.getDate())}.${K.pad(d.getMonth() + 1)} ${K.pad(d.getHours())}:${K.pad(d.getMinutes())}</div>${f.realized ? `<div class="sm ${f.realized >= 0 ? 'up' : 'down'}">${money(f.realized)}</div>` : ''}</div>`));
    });
    renderTradebox();
  }

  // ---------- kripto piyasa tarayıcısı ----------
  function openScanner() {
    let sortKey = 'vol', sortDir = -1, quote = 'USDT', q = '', dirty = false, map = new Map();
    const COLS = [['s', K.t('Sembol')], ['price', K.t('Fiyat')], ['chgPct', K.t('Değişim %')], ['high', K.t('24s Yüksek')], ['low', K.t('24s Düşük')], ['vol', K.t('Hacim (24s)')]];
    const wrap = K.h('div', null,
      `<div class="sc-top"><div class="search-wrap" style="flex:1">${svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<input class="inp search-inp" placeholder="${K.t('Coin ara… (ör. PEPE, SUI)')}" spellcheck="false"></div></div>` +
      ('<div class="tabs sc-tabs">' + '</div>' + '<div class="sc-head">' + '</div>' + '<div class="sc-list">' + '<div class="res-empty">' + K.t('Binance piyasası yükleniyor…') + '</div>' + '</div>'));
    const inp = $('input', wrap), tabs = $('.sc-tabs', wrap), head = $('.sc-head', wrap), list = $('.sc-list', wrap);
    let un = () => {}, rt = null;
    const m = modal({ title: K.t('Kripto Piyasa Tarayıcısı · Binance spot'), body: wrap, cls: 'xl', onClose: () => { un(); clearInterval(rt); } });
    const PRE = [['vol', K.t('En yüksek hacim'), 'vol', -1], ['gain', K.t('En çok yükselen'), 'chgPct', -1], ['lose', K.t('En çok düşen'), 'chgPct', 1], ['USDT', K.t('USDT pariteleri')], ['TRY', K.t('TRY pariteleri')]];
    PRE.forEach(([k, l, sk, sd]) => {
      const t = K.h('button', { class: 'tab' + (k === 'vol' || k === quote ? ' active' : '') }, l);
      t.dataset.k = k;
      t.onclick = () => {
        if (k === 'USDT' || k === 'TRY') quote = k; else { sortKey = sk; sortDir = sd; }
        $$('.tab', tabs).forEach((x) => { const xk = x.dataset.k; x.classList.toggle('active', xk === quote || (xk !== 'USDT' && xk !== 'TRY' && PRE.find((p) => p[0] === xk)[2] === sortKey && PRE.find((p) => p[0] === xk)[3] === sortDir)); });
        render();
      };
      tabs.appendChild(t);
    });
    head.innerHTML = COLS.map(([k, l]) => `<span data-k="${k}">${l}</span>`).join('') + '<span></span>';
    $$('span[data-k]', head).forEach((h) => { h.onclick = () => { const k = h.dataset.k; if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = k === 's' ? 1 : -1; } render(); }; });
    function render() {
      $$('span[data-k]', head).forEach((h) => { h.classList.toggle('on', h.dataset.k === sortKey); h.dataset.dir = sortDir > 0 ? '▲' : '▼'; });
      const qq = q.toUpperCase();
      let rows = [...map.values()].filter((u) => u.s.endsWith(quote) && (!qq || u.s.includes(qq)));
      rows.sort((a, b) => (sortKey === 's' ? a.s.localeCompare(b.s) : a[sortKey] - b[sortKey]) * sortDir);
      const total = rows.length;
      rows = rows.slice(0, 250);
      list.innerHTML = '';
      if (!rows.length) { list.innerHTML = ('<div class="res-empty">' + K.t('Sonuç yok') + '</div>'); return; }
      const frag = document.createDocumentFragment();
      rows.forEach((u) => {
        const prec = K.precFor(u.price), inCat = !!K.findSymbol(u.s);
        const r = K.h('div', { class: 'sc-row' },
          `<span class="s"><span class="ico" style="background:${iconColor(u.s)}">${u.s[0]}</span>${u.s.replace(/(USDT|TRY)$/, '')}<em>${quote}</em></span>` +
          `<span>${K.fmtQ(u.price, prec)}</span><span class="${u.chgPct >= 0 ? 'up' : 'down'}">${K.fmtPct(u.chgPct)}</span>` +
          `<span>${K.fmtQ(u.high, prec)}</span><span>${K.fmtQ(u.low, prec)}</span><span>${K.fmtVol(u.vol)}</span>` +
          `<button class="mini" title="${K.t('“{0}” listesine ekle', K.esc(activeList().name))}">${wl().includes(u.s) ? '✓' : '+'}</button>`);
        r.onclick = (e) => {
          const sym = K.ensureCoin(u.s, u.price);
          if (!sym) return;
          if (e.target.closest('button')) { addToWatchlist(sym.s); e.target.closest('button').textContent = '✓'; toast(sym.s + ' → ' + activeList().name, K.t('Listeye eklendi'), 'ok', 1600); return; }
          m.close(); load(sym.s, state.tf);
        };
        r.title = inCat ? '' : K.t('Grafiği açmak için tıklayın');
        frag.appendChild(r);
      });
      list.appendChild(frag);
      if (total > rows.length) list.appendChild(K.h('div', { class: 'res-empty' }, K.t('{0} paritenin ilk {1} tanesi gösteriliyor — aramayı daraltın.', total, rows.length)));
    }
    inp.addEventListener('input', () => { q = inp.value.trim(); render(); });
    setTimeout(() => inp.focus(), 0);
    if (K.feed.down.spot) { list.innerHTML = ('<div class="res-empty">' + K.t('Binance’e ulaşılamadığı için tarayıcı kullanılamıyor.') + '</div>'); return; }
    K.feed.universe(true).then((arr) => {
      map = new Map(arr.map((u) => [u.s, Object.assign({}, u)]));
      render();
      un = K.feed.subscribeAllMini((all) => {
        for (const d of all) {
          const u = map.get(d.s);
          if (!u) continue;
          u.price = +d.c; u.open = K.feed.dayOpen(d.s) || +d.o; u.chgPct = u.open ? ((u.price - u.open) / u.open) * 100 : 0; u.high = +d.h; u.low = +d.l; u.vol = +d.q;
        }
        dirty = true;
      });
      rt = setInterval(() => { if (dirty) { dirty = false; render(); } }, 1500);
    }).catch(() => { list.innerHTML = ('<div class="res-empty">' + K.t('Piyasa verisi alınamadı.') + '</div>'); });
  }
  $('#scanBtn').onclick = openScanner;

  // ---------- başlat ----------
  const isNarrow = () => window.innerWidth <= 860;
  async function init() {
    K.translateDom(document.body);
    buildLangMenu();
    if (isNarrow()) state.panel = null;
    applyTheme();
    buildTF(); buildTypeMenu(); buildTools(); buildRanges();
    setPanel(state.panel);
    updateScaleBtns(); renderAlerts(); updateStatus(); startClock();
    $('#symText').textContent = state.symbol;
    await K.feed.probe();
    renderWatchlist();
    const c0 = state.slots[0] || {};
    await load(K.findSymbol(c0.symbol) ? c0.symbol : state.symbol, K.TF[c0.tf] ? c0.tf : state.tf, { noSync: true });
    if (state.layout !== '1') setLayout(state.layout); else buildLayoutMenu();
    const ai = +saved.active || 0;
    if (slots[ai]) activate(slots[ai]);
    syncAlertSubs();
    syncTradeSubs();
  }
  init();

  K.app = { get chart() { return chart; }, get slots() { return slots; }, setLayout, addCompare: (s) => addCompare(active, s), load, state, openSearch, openAlertModal, addAlert, toast, get alerts() { return alerts; } };
})(window.K);
