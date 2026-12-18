/* EEMP BRAND STUDIO — Multi-Theme Template Engine (Editorial Light, Dark Obsidian, Transparent Glass, Atelier Sand, Midnight Blueprint). */
(function () {
  'use strict';

  var STORAGE_KEY = 'eemp_theme';

  var THEMES = [
    {
      id: 'editorial',
      nameAr: 'التحريري الفاتح',
      nameEn: 'Editorial Light',
      descAr: 'خلفية ورقية ناصعة مع تباين فحمي حاد.',
      descEn: 'Archival white canvas with crisp charcoal ink.',
      mode: 'light',
      swatches: ['#FFFFFF', '#E8E4E1', '#221F20']
    },
    {
      id: 'dark',
      nameAr: 'الداكن الأوبسيديان',
      nameEn: 'Dark Obsidian',
      descAr: 'سطوح ليلية داكنة مريحة للعين مع حبر كتاني دافئ.',
      descEn: 'Deep obsidian canvas with warm linen typography.',
      mode: 'dark',
      swatches: ['#141213', '#221E20', '#EDE6E2']
    },
    {
      id: 'transparent',
      nameAr: 'الشفاف الزجاجي',
      nameEn: 'Transparent Glass',
      descAr: 'طبقات زجاجية شفافة بتأثير ضبابي ناعم فوق خلفية معمارية.',
      descEn: 'Frosted translucent glass layers over an ambient architectural wash.',
      mode: 'light',
      swatches: ['rgba(255,255,255,0.62)', '#DCE4EE', '#182230']
    },
    {
      id: 'sand',
      nameAr: 'رمال الأتيليه',
      nameEn: 'Atelier Sand',
      descAr: 'درجات حجر الترافرتين الدافئة مع حبر إسبريسو كلاسيكي.',
      descEn: 'Warm travertine stone surfaces with deep espresso ink.',
      mode: 'light',
      swatches: ['#F5EFE6', '#E8DDD0', '#291F1A']
    },
    {
      id: 'cobalt',
      nameAr: 'أزرق منتصف الليل',
      nameEn: 'Midnight Blueprint',
      descAr: 'قالب معماري كحلي عميق مع بطاقات فولاذية وتباين عاجي.',
      descEn: 'Deep architectural navy with steel panels and ivory contrast.',
      mode: 'dark',
      swatches: ['#0C1424', '#16233B', '#EEF3FA']
    }
  ];

  var VALID = {};
  THEMES.forEach(function (t) { VALID[t.id] = t; });

  var currentTheme = (function () {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && VALID[saved]) return saved;
    } catch (e) { /* noop */ }
    return 'editorial';
  })();

  function applyThemeToDom(id) {
    var meta = VALID[id] || THEMES[0];
    var html = document.documentElement;
    html.setAttribute('data-theme', meta.id);
    if (meta.mode === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }

  applyThemeToDom(currentTheme);

  window.EEMP_THEME = {
    THEMES: THEMES,
    getTheme: function () { return currentTheme; },
    getThemeMeta: function (id) { return VALID[id || currentTheme] || THEMES[0]; },
    setTheme: function (next) {
      var id = VALID[next] ? next : 'editorial';
      if (id === currentTheme) {
        applyThemeToDom(id);
        return id;
      }
      currentTheme = id;
      try { localStorage.setItem(STORAGE_KEY, id); } catch (e) { /* noop */ }
      applyThemeToDom(id);
      window.dispatchEvent(new CustomEvent('eemp-theme-change', { detail: { theme: id, meta: VALID[id] } }));
      return id;
    },
    cycleTheme: function () {
      var idx = 0;
      for (var i = 0; i < THEMES.length; i++) {
        if (THEMES[i].id === currentTheme) { idx = i; break; }
      }
      var next = THEMES[(idx + 1) % THEMES.length].id;
      return this.setTheme(next);
    }
  };
})();
