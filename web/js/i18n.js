/* Kandil — dil desteği (i18n)
   Kaynak dil Türkçedir: K.t('Metin {0}', x) sözlükte karşılığı varsa çeviriyi, yoksa metnin kendisini döndürür.
   Sözlükler js/lang/<kod>.js dosyalarındadır ve tools/translations.tsv dosyasından üretilir. */
window.K = window.K || {};
(function (K) {
  'use strict';
  K.LANGS = { tr: 'Türkçe', en: 'English', de: 'Deutsch', es: 'Español', ru: 'Русский', zh: '中文' };
  K.LOCALES = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', ru: 'ru-RU', zh: 'zh-CN' };
  K.I18N = K.I18N || {};

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('kandil.lang')); } catch (e) { /* yok */ }
  const nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'])
    .map((l) => String(l).slice(0, 2).toLowerCase());
  K.lang = K.LANGS[saved] ? saved : nav.find((l) => K.LANGS[l]) || 'en';
  K.locale = K.LOCALES[K.lang];
  document.documentElement.lang = K.lang;
  // Sözlüğü senkron yükle: sonraki betikler (göstergeler, katalog) yüklenirken çeviriler hazır olmalı.
  if (K.lang !== 'tr') document.write('<script src="js/lang/' + K.lang + '.js?v=13"><\/script>');

  K.t = function (s) {
    const d = K.I18N[K.lang];
    let r = (d && d[s]) || s;
    if (arguments.length > 1) {
      const a = arguments;
      r = r.replace(/\{(\d+)\}/g, (m, i) => (a[+i + 1] != null ? a[+i + 1] : m));
    }
    return r;
  };
  K.setLang = function (l) {
    if (!K.LANGS[l] || l === K.lang) return;
    try { localStorage.setItem('kandil.lang', JSON.stringify(l)); } catch (e) { /* yok */ }
    location.reload();
  };
  // index.html içindeki sabit metinleri (metin düğümleri, title, placeholder) çevir
  K.translateDom = function (root) {
    const d = K.I18N[K.lang];
    if (!d) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach((n) => {
      const raw = n.nodeValue, k = raw.trim();
      if (k && d[k]) n.nodeValue = raw.replace(k, d[k]);
    });
    root.querySelectorAll('[title],[placeholder]').forEach((el) => {
      ['title', 'placeholder'].forEach((a) => { const v = el.getAttribute(a); if (v && d[v]) el.setAttribute(a, d[v]); });
    });
    if (d[document.title]) document.title = d[document.title];
  };
})(window.K);
