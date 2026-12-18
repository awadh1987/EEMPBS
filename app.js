/* EEMP BRAND STUDIO — application. Hash router, multi-tenant white-labeling, EEMP platform hub, estimator & Gemini brief assistant. */
(function () {
  'use strict';

  var S = window.STUDIO_DATA, P = window.Plates, MEDIA = window.MEDIA, I18N = window.EEMP_I18N;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function curLang() { return I18N ? I18N.getLang() : 'ar'; }
  function tr(k) { return I18N ? I18N.t(k) : k; }
  function trDisc(d) { return I18N ? I18N.disc(d) : d; }

  var view = $('#view'), hdr = $('#hdr'), ledger = $('#ledger'), curtain = $('#curtain'), curtainL = $('#curtainL');
  var floatEl = $('#float'), floatImg = floatEl.querySelector('img'), cur = $('#cur'), curT = $('.cur-t', cur);
  var menu = $('#menu'), menuBtn = $('#menuBtn'), progEl = $('#prog');
  var wordmarkEl = $('#wordmark'), ledgerTenantEl = $('#ledgerTenant');
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var isMobile = function () { return window.innerWidth <= 760; };
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  // Shared cross-route handoff state from Studio Scope Estimator -> Contact Page
  var estimatorCarry = null;
  var estimatorSelection = {
    ids: ['brand-positioning', 'visual-identity', 'digital-flagship-site'],
    pace: 'standard',
    market: 'single'
  };
  var lastGeneratedBrief = null;

  // Multi-Tenant & EEMP Platform live state (backed by Firebase Firestore when signed in)
  var ACTIVE_TENANT_STORAGE_KEY = 'eemp_active_tenant_id';
  var platformState = {
    ready: false,
    user: null,
    tenants: [],
    activeTenantId: (function () {
      try { return localStorage.getItem(ACTIVE_TENANT_STORAGE_KEY) || ''; } catch (e) { return ''; }
    })(),
    integration: null,
    members: [],
    briefs: [],
    syncLogs: [],
    invites: [],
    deliverables: [],
    tab: 'analytics',
    loading: false,
    lastReceipt: null,
    notice: '',
    error: ''
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pad(n, l) { n = String(n); while (n.length < (l || 2)) n = '0' + n; return n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function activeTenant() {
    if (platformState.tenants.length) {
      var found = platformState.tenants.filter(function (t) { return t.id === platformState.activeTenantId; })[0];
      return found || platformState.tenants[0];
    }
    return S.DEFAULT_TENANT;
  }

  function hasLiveTenant() {
    return !!(platformState.user && platformState.tenants.length && activeTenant().id !== S.DEFAULT_TENANT.id);
  }

  function activeIntegration() {
    return platformState.integration || S.DEFAULT_INTEGRATION;
  }

  function safeAccent(color) {
    return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#221F20';
  }

  function formatWordmark(name) {
    var clean = String(name || 'EEMP Brand Studio').trim();
    if (/^eemp\s+brand\s+studio$/i.test(clean)) {
      return '<span>EEMP</span><i>Brand</i><span>STUDIO</span>';
    }
    var parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 3) {
      return '<span>' + esc(parts[0].toUpperCase()) + '</span><i>' + esc(parts[1]) + '</i><span>' + esc(parts.slice(2).join(' ').toUpperCase()) + '</span>';
    }
    if (parts.length === 2) {
      return '<span>' + esc(parts[0].toUpperCase()) + '</span><i>&amp;</i><span>' + esc(parts[1].toUpperCase()) + '</span>';
    }
    return '<span>' + esc(clean.toUpperCase()) + '</span><i>EEMP</i>';
  }

  function applyTenantBranding() {
    var t = activeTenant();
    var accent = safeAccent(t.accentColor);
    var thMeta = window.EEMP_THEME && window.EEMP_THEME.getThemeMeta ? window.EEMP_THEME.getThemeMeta() : null;
    if (thMeta && thMeta.mode === 'dark' && accent.toUpperCase() === '#221F20') {
      document.documentElement.style.removeProperty('--accent');
    } else {
      document.documentElement.style.setProperty('--accent', accent);
    }
    if (wordmarkEl) {
      wordmarkEl.innerHTML = formatWordmark(t.name);
      wordmarkEl.setAttribute('aria-label', t.name + ', home');
    }
    if (ledgerTenantEl) {
      ledgerTenantEl.textContent = String(t.slug || 'eemp-studio').toUpperCase().slice(0, 18);
    }
  }

  function parseFirebaseErr(err) {
    var raw = err && err.message ? err.message : String(err || 'Operation failed.');
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.error) return parsed.error;
    } catch (e) { /* plain error */ }
    return raw;
  }

  function shortDate(iso) {
    if (!iso) return '\u2014';
    try {
      var d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
      return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso.slice(0, 16);
    }
  }

  /* ---------- Firebase Multi-Tenant Sync Controller ---------- */
  function fb() { return window.EEMPFirebase || null; }

  function loadTenantDetails(tenantId) {
    var api = fb();
    if (!api || !platformState.user || !tenantId) {
      platformState.integration = null;
      platformState.members = [];
      platformState.briefs = [];
      platformState.syncLogs = [];
      platformState.invites = [];
      platformState.deliverables = [];
      return Promise.resolve();
    }
    return Promise.all([
      api.getIntegration(tenantId).catch(function () { return null; }),
      api.listMembers(tenantId).catch(function () { return []; }),
      api.listBriefs(tenantId).catch(function () { return []; }),
      api.listSyncLogs(tenantId).catch(function () { return []; }),
      api.listTenantInvites(tenantId).catch(function () { return []; }),
      api.listDeliverables(tenantId).catch(function () { return []; })
    ]).then(function (res) {
      platformState.integration = res[0];
      platformState.members = res[1] || [];
      platformState.briefs = res[2] || [];
      platformState.syncLogs = res[3] || [];
      platformState.invites = res[4] || [];
      platformState.deliverables = res[5] || [];
    });
  }

  function refreshPlatformWorkspace(preferredTenantId) {
    var api = fb();
    if (!api || !platformState.user) {
      platformState.tenants = [];
      platformState.integration = null;
      platformState.members = [];
      platformState.briefs = [];
      platformState.syncLogs = [];
      platformState.invites = [];
      platformState.deliverables = [];
      applyTenantBranding();
      refreshPlatformViewIfActive();
      return Promise.resolve();
    }
    platformState.loading = true;
    refreshPlatformViewIfActive();
    return api.listTenants().then(function (tenants) {
      platformState.tenants = tenants || [];
      if (preferredTenantId && platformState.tenants.some(function (t) { return t.id === preferredTenantId; })) {
        platformState.activeTenantId = preferredTenantId;
      } else if (!platformState.tenants.some(function (t) { return t.id === platformState.activeTenantId; })) {
        platformState.activeTenantId = platformState.tenants[0] ? platformState.tenants[0].id : '';
      }
      try { localStorage.setItem(ACTIVE_TENANT_STORAGE_KEY, platformState.activeTenantId); } catch (e) { /* noop */ }
      applyTenantBranding();
      return platformState.activeTenantId ? loadTenantDetails(platformState.activeTenantId) : Promise.resolve();
    }).catch(function (err) {
      platformState.error = parseFirebaseErr(err);
    }).finally(function () {
      platformState.loading = false;
      applyTenantBranding();
      refreshPlatformViewIfActive();
    });
  }

  function selectTenant(tenantId) {
    if (!tenantId || tenantId === platformState.activeTenantId) return;
    platformState.activeTenantId = tenantId;
    platformState.notice = '';
    platformState.error = '';
    try { localStorage.setItem(ACTIVE_TENANT_STORAGE_KEY, tenantId); } catch (e) { /* noop */ }
    applyTenantBranding();
    platformState.loading = true;
    refreshPlatformViewIfActive();
    loadTenantDetails(tenantId).catch(function (err) {
      platformState.error = parseFirebaseErr(err);
    }).finally(function () {
      platformState.loading = false;
      refreshPlatformViewIfActive();
    });
  }

  function dispatchEempSync(eventType, targetModule, payload) {
    var t = activeTenant();
    var integ = activeIntegration();
    return fetch('/api/eemp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenantSlug: t.slug || 'eemp-brand-studio',
        tenantName: t.name || 'EEMP Brand Studio',
        eempOrgId: t.eempOrgId || '',
        eempWorkspaceKey: integ.eempWorkspaceKey || '',
        environment: integ.environment || 'sandbox',
        eempBaseUrl: integ.eempBaseUrl || '',
        eventType: eventType,
        targetModule: targetModule,
        pipelineStage: integ.defaultPipelineStage || 'Qualified Studio Lead',
        utmSource: integ.utmSource || 'eemp_brand_studio',
        payload: payload || {}
      })
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data && data.error ? data.error : 'EEMP sync dispatch failed.');
        return data;
      });
    });
  }

  function refreshPlatformViewIfActive() {
    if (curRoute && curRoute.name === 'platform') {
      var mountEl = $('#plMount', view);
      if (mountEl) renderPlatformContent(mountEl);
    }
    if (curRoute && curRoute.name === 'contact') {
      var banner = $('#baTenantMeta', view);
      if (banner) {
        var t = activeTenant();
        banner.textContent = 'Workspace: ' + t.name + ' \u00b7 EEMP Org ' + (t.eempOrgId || 'unassigned');
      }
    }
  }

  function attachFirebaseBridge() {
    var api = fb();
    if (!api || platformState.ready) return;
    platformState.ready = true;
    api.onAuthChange(function (user) {
      platformState.user = user;
      platformState.error = '';
      refreshPlatformWorkspace();
    });
  }
  window.addEventListener('eemp-firebase-ready', attachFirebaseBridge);
  attachFirebaseBridge();

  function mountPlatformCharts(root) {
    var target = $('#plChartsMount', root || view);
    if (!target) return;
    if (window.EEMPCharts && typeof window.EEMPCharts.mount === 'function') {
      window.EEMPCharts.mount(target, {
        tenant: activeTenant(),
        tenants: platformState.tenants,
        briefs: platformState.briefs,
        syncLogs: platformState.syncLogs,
        hasLiveTenant: hasLiveTenant(),
        lang: curLang(),
        onSelectTenant: selectTenant
      });
    }
  }

  function unmountPlatformCharts(root) {
    var target = $('#plChartsMount', root || view);
    if (target && window.EEMPCharts && typeof window.EEMPCharts.unmount === 'function') {
      window.EEMPCharts.unmount(target);
    }
  }

  window.addEventListener('eemp-charts-ready', function () {
    if (curRoute && curRoute.name === 'platform' && platformState.tab === 'analytics') {
      mountPlatformCharts(view);
    }
  });

  function mountCreativeLab(root) {
    var target = $('#labMount', root || view);
    if (!target) return;
    if (window.EEMPCreativeLab && typeof window.EEMPCreativeLab.mount === 'function') {
      window.EEMPCreativeLab.mount(target, {
        lang: curLang(),
        tenant: activeTenant()
      });
    }
  }

  function unmountCreativeLab(root) {
    var target = $('#labMount', root || view);
    if (target && window.EEMPCreativeLab && typeof window.EEMPCreativeLab.unmount === 'function') {
      window.EEMPCreativeLab.unmount(target);
    }
  }

  window.addEventListener('eemp-lab-ready', function () {
    if (curRoute && curRoute.name === 'lab') {
      mountCreativeLab(view);
    }
  });

  function mountClientPortal(root, inviteCode) {
    var target = $('#portalMount', root || view);
    if (!target) return;
    if (window.EEMPClientPortal && typeof window.EEMPClientPortal.mount === 'function') {
      window.EEMPClientPortal.mount(target, {
        lang: curLang(),
        initialInviteCode: inviteCode || ''
      });
    }
  }

  function unmountClientPortal(root) {
    var target = $('#portalMount', root || view);
    if (target && window.EEMPClientPortal && typeof window.EEMPClientPortal.unmount === 'function') {
      window.EEMPClientPortal.unmount(target);
    }
  }

  window.addEventListener('eemp-portal-ready', function () {
    if (curRoute && curRoute.name === 'portal') {
      mountClientPortal(view, curRoute.inviteCode || '');
    }
  });

  function mountTenantAccountPanel(root) {
    var target = $('#plAccountMount', root || view);
    if (!target) return;
    if (window.EEMPAccountPanel && typeof window.EEMPAccountPanel.mount === 'function') {
      window.EEMPAccountPanel.mount(target, {
        mode: 'tenant',
        lang: curLang(),
        tenantName: activeTenant().name,
        onUserUpdated: function () {
          var api = fb();
          if (api) platformState.user = api.getUser();
          refreshPlatformViewIfActive();
        }
      });
    }
  }

  function unmountTenantAccountPanel(root) {
    var target = $('#plAccountMount', root || view);
    if (target && window.EEMPAccountPanel && typeof window.EEMPAccountPanel.unmount === 'function') {
      window.EEMPAccountPanel.unmount(target);
    }
  }

  window.addEventListener('eemp-account-panel-ready', function () {
    if (curRoute && curRoute.name === 'platform' && platformState.tab === 'portal_admin') {
      mountTenantAccountPanel(view);
    }
  });

  function mountTenantBrandExport(root) {
    var target = $('#plExportMount', root || view);
    if (!target) return;
    if (window.EEMPBrandExport && typeof window.EEMPBrandExport.mount === 'function') {
      window.EEMPBrandExport.mount(target, {
        lang: curLang(),
        tenant: activeTenant(),
        deliverables: platformState.deliverables || []
      });
    }
  }

  function unmountTenantBrandExport(root) {
    var target = $('#plExportMount', root || view);
    if (target && window.EEMPBrandExport && typeof window.EEMPBrandExport.unmount === 'function') {
      window.EEMPBrandExport.unmount(target);
    }
  }

  window.addEventListener('eemp-brand-export-ready', function () {
    if (curRoute && curRoute.name === 'platform' && platformState.tab === 'export') {
      mountTenantBrandExport(view);
    }
  });

  function renderThemePopover() {
    var pop = $('#themePop');
    var themeApi = window.EEMP_THEME;
    if (!pop || !themeApi || !themeApi.THEMES) return;
    var activeId = themeApi.getTheme();
    var isAr = curLang() === 'ar';
    pop.innerHTML = themeApi.THEMES.map(function (th) {
      var on = th.id === activeId;
      return '<button type="button" class="theme-opt' + (on ? ' is-on' : '') + '" role="menuitemradio" aria-checked="' + (on ? 'true' : 'false') + '" data-theme-pick="' + esc(th.id) + '">' +
        '<span class="theme-swatches" aria-hidden="true">' +
          th.swatches.map(function (sw) { return '<span style="background:' + esc(sw) + '"></span>'; }).join('') +
        '</span>' +
        '<span class="theme-opt-copy">' +
          '<span class="theme-opt-name">' + esc(isAr ? th.nameAr : th.nameEn) + '</span>' +
          '<span class="theme-opt-desc">' + esc(isAr ? th.descAr : th.descEn) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
  }

  function applyChromeLang() {
    var lang = curLang();
    $$('[data-i18n]').forEach(function (el) {
      el.textContent = tr(el.getAttribute('data-i18n'));
    });
    $$('.lang-btn[data-lang]').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('is-on', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (menuBtn) {
      var open = menu.classList.contains('is-open');
      $('.hdr-menu-t', menuBtn).textContent = open ? tr('close') : tr('menu');
    }
    renderThemePopover();
  }

  /* ---------- markup helpers ---------- */
  function split(text, mult) {
    var i = 0; mult = mult || 1;
    var hasArabic = /[\u0600-\u06FF]/.test(String(text));
    return String(text).split('\n').map(function (line) {
      return line.split(' ').filter(Boolean).map(function (w) {
        if (hasArabic) {
          return '<span class="wd"><span class="ch" style="--i:' + ((i++) * mult * 3) + '">' + esc(w) + '</span></span>';
        }
        return '<span class="wd">' + Array.from(w).map(function (ch) { return '<span class="ch" style="--i:' + (i++ * mult) + '">' + esc(ch) + '</span>'; }).join('') + '</span>';
      }).join(' ');
    }).join(' <br>');
  }
  function heading(tag, cls, text, label) {
    var plain = String(text).replace(/\n/g, ' ');
    return '<' + tag + ' class="disp lt ' + cls + '" aria-label="' + esc(plain) + '">' +
      (label ? '<span class="lbl-inline paren" aria-hidden="true">' + esc(label) + '</span> ' : '') +
      '<span aria-hidden="true">' + split(text) + '</span></' + tag + '>';
  }
  function plate(id, o) {
    o = o || {};
    return '<div class="plate ' + (o.cls || '') + '"' + (o.manual ? ' data-manual' : '') + (o.attrs ? ' ' + o.attrs : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' +
      '<img data-media="' + id + '" data-ratio="' + (o.ratio || 1.25) + '" alt="" crossorigin="anonymous"></div>';
  }
  var ARR = '<svg viewBox="0 0 16 10"><path d="M0 5h14M10 1l4 4-4 4"/></svg>';
  function ab(label, href, cls, tag) {
    tag = tag || 'a';
    var attr = tag === 'a' ? ' href="' + href + '"' : (tag === 'button' ? ' type="' + (href || 'button') + '"' : '');
    return '<' + tag + ' class="ab ' + (cls || '') + '"' + attr + (cls && cls.indexOf('ab-pill') > -1 ? ' data-mag' : '') + '><span class="ab-t">' + label + '</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></' + tag + '>';
  }
  function discLabel(p) { return p.disciplines.map(trDisc).join(' + '); }
  function counts() {
    var c = { All: S.PROJECTS.length };
    S.DISCIPLINES.forEach(function (d) { c[d] = S.PROJECTS.filter(function (p) { return p.disciplines.indexOf(d) > -1; }).length; });
    return c;
  }
  function filterButtons(attr) {
    var c = counts();
    return ['All'].concat(S.DISCIPLINES).map(function (d, i) {
      return '<button class="ix-btn' + (i ? '' : ' is-on') + '" type="button" ' + attr + '="' + esc(d) + '">' + esc(trDisc(d)) + '<sup>' + pad(c[d]) + '</sup></button>';
    }).join('');
  }

  /* ---------- estimator calculation engine ---------- */
  function calculateScope(ids, pace, market) {
    var items = S.ESTIMATOR_DELIVERABLES.filter(function (d) { return ids.indexOf(d.id) > -1; });
    if (!items.length) {
      return {
        items: [],
        disciplines: [],
        minWeeks: 0,
        maxWeeks: 0,
        minCost: 0,
        maxCost: 0,
        budgetTier: 'under $65k',
        teamCount: 0,
        phases: { discovery: 0, craft: 0, launch: 0 }
      };
    }

    var discMap = {};
    var byPhase = { discovery: [], craft: [], launch: [] };
    var rawMinCost = 0, rawMaxCost = 0;

    items.forEach(function (item) {
      discMap[item.discipline] = true;
      byPhase[item.phase].push(item.weeks);
      rawMinCost += item.minCost;
      rawMaxCost += item.maxCost;
    });

    var disciplines = S.DISCIPLINES.filter(function (d) { return discMap[d]; });

    function compressPhase(arr) {
      if (!arr.length) return 0;
      var sorted = arr.slice().sort(function (a, b) { return b - a; });
      var w = sorted[0];
      for (var i = 1; i < sorted.length; i++) w += sorted[i] * 0.44;
      return w;
    }

    var paceWeeks = pace === 'accelerated' ? 0.78 : (pace === 'unhurried' ? 1.24 : 1.0);
    var paceCost = pace === 'accelerated' ? 1.15 : 1.0;
    var marketMult = market === 'multi' ? 1.14 : 1.0;
    var bundleDiscount = (items.length >= 4 && disciplines.length >= 2) ? 0.94 : 1.0;

    var pDisc = Math.round(compressPhase(byPhase.discovery) * paceWeeks * marketMult);
    var pCraft = Math.round(compressPhase(byPhase.craft) * paceWeeks * marketMult);
    var pLaunch = Math.round(compressPhase(byPhase.launch) * paceWeeks * marketMult);
    if (byPhase.discovery.length && pDisc < 2) pDisc = 2;
    if (byPhase.craft.length && pCraft < 3) pCraft = 3;
    if (byPhase.launch.length && pLaunch < 2) pLaunch = 2;

    var totalWeeks = pDisc + pCraft + pLaunch;
    var minWeeks = Math.max(3, Math.round(totalWeeks * 0.9));
    var maxWeeks = Math.max(minWeeks + 2, Math.round(totalWeeks * 1.14));

    var minCost = Math.round((rawMinCost * paceCost * marketMult * bundleDiscount) / 2) * 2;
    var maxCost = Math.round((rawMaxCost * paceCost * marketMult * bundleDiscount) / 2) * 2;
    var midCost = (minCost + maxCost) / 2;
    var budgetTier = midCost < 65 ? 'under $65k' : (midCost <= 160 ? '$65\u2013160k' : '$160k or more');
    var teamCount = clamp(2 + disciplines.length + Math.floor(items.length / 3) + (pace === 'accelerated' ? 1 : 0), 3, 10);

    return {
      items: items,
      disciplines: disciplines,
      minWeeks: minWeeks,
      maxWeeks: maxWeeks,
      minCost: minCost,
      maxCost: maxCost,
      budgetTier: budgetTier,
      teamCount: teamCount,
      phases: { discovery: pDisc, craft: pCraft, launch: pLaunch }
    };
  }

  /* ---------- clocks ---------- */
  var fmtCache = {};
  function timeParts(tz) {
    var d = new Date(), h, m;
    try {
      if (!fmtCache[tz]) fmtCache[tz] = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: false, timeZone: tz });
      var s = fmtCache[tz].format(d).replace(/[^\d:]/g, '').split(':');
      h = parseInt(s[0], 10) % 24; m = parseInt(s[1], 10);
    } catch (e) { h = d.getHours(); m = d.getMinutes(); }
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return { h: h, m: m, t: h12 + ':' + pad(m), ap: h < 12 ? 'AM' : 'PM' };
  }
  var lastMin = -1;
  function tickClocks(force) {
    var nowMin = new Date().getMinutes();
    var changed = nowMin !== lastMin; lastMin = nowMin;
    if (!changed && !force) return;
    $$('.clk[data-tz]').forEach(function (el) {
      var t = timeParts(el.getAttribute('data-tz'));
      el.textContent = t.t + ' ' + t.ap;
      if (changed && !force && !RM) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
    });
    $$('.so-city[data-tz]').forEach(updateCity);
  }
  function updateCity(el) {
    var t = timeParts(el.getAttribute('data-tz'));
    $('.so-t', el).textContent = t.t; $('.so-ap', el).textContent = t.ap;
    var hr = t.h + t.m / 60, rise = 6.5, set = 19.5, day = hr >= rise && hr <= set;
    var k = day ? (hr - rise) / (set - rise) : ((hr < rise ? hr + 24 : hr) - set) / (24 - (set - rise));
    var ang = Math.PI - k * Math.PI, cx = 200 + 190 * Math.cos(ang), cy = 200 - 190 * Math.sin(ang);
    var sun = $('.sun', el), trail = $('.trail', el);
    sun.setAttribute('cx', cx.toFixed(1)); sun.setAttribute('cy', cy.toFixed(1));
    sun.classList.toggle('is-night', !day);
    trail.setAttribute('d', 'M10 200 A190 190 0 0 1 ' + cx.toFixed(1) + ' ' + cy.toFixed(1));
    var left = day ? set - hr : (hr < rise ? rise - hr : 24 - hr + rise);
    var lh = Math.floor(left), lm = Math.round((left - lh) * 60);
    $('.so-day', el).textContent = day ? 'Daylight \u2014 ' + lh + 'h ' + pad(lm) + 'm left' : 'After dark \u2014 sunrise in ' + lh + 'h ' + pad(lm) + 'm';
  }

  /* ---------- shared footer ---------- */
  function footer() {
    var st = S.STUDIOS;
    var t = activeTenant();
    var word = (function () {
      var k = 0;
      function part(txt) { return '<span class="wd">' + Array.from(txt).map(function (c) { return '<span class="ch" style="--i:' + (k++ * 10) + '">' + esc(c) + '</span>'; }).join('') + '</span>'; }
      return part('EEMP') + ' <i>' + part('Brand') + '</i> ' + part('STUDIO');
    })();
    return '<footer class="ft">' +
      '<div class="rule"></div>' +
      '<div class="g12 wrap ft-top">' +
      st.map(function (s) {
        return '<div class="ft-col"><span class="cap paren">' + esc(s.city) + '</span>' + s.addr.map(function (a) { return '<span class="cap-r">' + esc(a) + '</span>'; }).join('') +
          '<span class="cap-r">' + esc(tr('localTime')) + ' <b class="clk num" data-tz="' + s.tz + '">--:--</b></span></div>';
      }).join('') +
      '<div class="ft-col"><span class="cap paren">' + esc(tr('navHome')) + '</span><a class="cap-r ul" href="#home">' + esc(tr('navHome')) + '</a><a class="cap-r ul" href="#work">' + esc(tr('navWork')) + '</a><a class="cap-r ul" href="#about">' + esc(tr('navAbout')) + '</a><a class="cap-r ul" href="#lab">' + esc(tr('navLab')) + '</a><a class="cap-r ul" href="#portal">' + esc(tr('navPortal')) + '</a><a class="cap-r ul" href="#platform">' + esc(tr('navPlatform')) + '</a><a class="cap-r ul" href="#journal">' + esc(tr('navJournal')) + '</a><a class="cap-r ul" href="#contact">' + esc(tr('navContact')) + '</a></div>' +
      '<div class="ft-col"><span class="cap paren">' + esc(tr('writeToUs')) + '</span><a class="ft-mail ul" href="mailto:' + S.EMAIL + '">' + S.EMAIL + '</a><span class="cap-r">' + esc(tr('activeWorkspace')) + ' \u2014 ' + esc(t.name) + '</span><span class="cap-r">EEMP Org \u2014 ' + esc(t.eempOrgId || 'Unassigned') + '</span></div>' +
      '</div>' +
      '<div class="ft-word" aria-label="EEMP Brand Studio" dir="ltr"><span class="ft-word-in lt" aria-hidden="true">' + word + '</span></div>' +
      '<div class="wrap"><div class="ft-base"><span class="cap-r">' + esc(tr('footerSub')) + ' ' + esc(t.primaryCity) + ' &amp; ' + esc(t.secondaryCity) + '.</span><button class="cap-r ul" type="button" data-top>' + esc(tr('backToTop')) + '</button></div></div>' +
      '</footer>';
  }

  /* ================= TEMPLATES ================= */
  var HS_H = [78, 56, 100, 64, 86, 52, 72, 90];
  var SALON = [
    { c: '1 / span 5', ar: '4 / 5', mt: '0vw', sp: 0.6 },
    { c: '8 / span 4', ar: '1 / 1', mt: '12vw', sp: 1.2 },
    { c: '2 / span 4', ar: '3 / 4', mt: '-2vw', sp: 0.9 },
    { c: '7 / span 6', ar: '5 / 4', mt: '8vw', sp: 0.5 },
    { c: '1 / span 4', ar: '1 / 1', mt: '0vw', sp: 1.1 },
    { c: '6 / span 3', ar: '3 / 4', mt: '14vw', sp: 0.7 },
    { c: '10 / span 3', ar: '4 / 5', mt: '4vw', sp: 1.3 },
    { c: '3 / span 6', ar: '16 / 10', mt: '4vw', sp: 0.8 }
  ];
  var STRIP_AR = ['3 / 4', '4 / 5', '2 / 3', '1 / 1', '3 / 4', '5 / 6', '2 / 3', '4 / 5'];

  var T = {};

  T.home = function () {
    var P8 = S.PROJECTS;
    var t = activeTenant();
    var heroTag = curLang() === 'ar' ? tr('heroTagFallback') : (t.tagline || tr('heroTagFallback'));
    return '' +
      '<section class="hero">' +
      '<div class="hs" dir="ltr"><div class="hs-track" id="hsTrack" style="padding-top:28px">' +
      P8.map(function (p, i) {
        return '<a class="hs-it" href="#case/' + p.slug + '" style="--h:' + HS_H[i] + '%" data-cur="' + esc(tr('openCur')) + '">' +
          plate(p.slug + '-a', { style: '--pd:' + (i * 90) + 'ms' }) +
          '<span class="hs-cap cap" style="top:auto;bottom:calc(100% + 8px)">' + pad(i + 1) + ' ' + esc(p.client) + '</span></a>';
      }).join('') +
      '</div></div>' +
      '<div class="hero-txt g12">' +
      heading('h1', 'hero-h', tr('heroHeading'), t.name) +
      '<div class="hero-side"><p class="st" data-rv>' + esc(heroTag) + '</p>' +
      '<div class="est-cta-row" data-rv>' + ab(tr('exploreWork'), '#work', 'ab-pill') + '<a class="cap ul" href="#lab">' + esc(tr('openLabLink')) + '</a><a class="cap ul" href="#platform">' + esc(tr('platformSetupLink')) + '</a></div></div>' +
      '</div></section>' +
      '<div class="rule"></div>' +

      '<section class="ix" id="ix" data-view="salon">' +
      '<div class="ix-head g12 wrap">' +
      heading('h2', 'h2', tr('indexHeading'), tr('indexLabel')) +
      '<div class="ix-ctrl" data-rv>' +
      '<div class="ix-row ix-views" role="group" aria-label="Layout">' +
      '<button class="ix-btn is-on" type="button" data-v="salon">' + esc(tr('viewSalon')) + '</button><span class="sep">/</span>' +
      '<button class="ix-btn" type="button" data-v="strip">' + esc(tr('viewStrip')) + '</button><span class="sep">/</span>' +
      '<button class="ix-btn" type="button" data-v="index">' + esc(tr('viewIndex')) + '</button></div>' +
      '<div class="ix-row ix-filters" role="group" aria-label="Discipline">' + filterButtons('data-f') + '</div>' +
      '</div></div>' +
      '<div class="ix-list" id="ixList">' +
      P8.map(function (p, i) {
        return '<a class="it" href="#case/' + p.slug + '" data-d="' + esc(p.disciplines.join(',')) + '" data-media="' + p.slug + '-hero" data-cur="' + esc(tr('openCur')) + '">' +
          plate(p.slug + '-hero', { cls: 'it-plate' }) +
          '<span class="it-cap"><span class="it-no">' + pad(i + 1) + '</span><span class="it-client">' + esc(p.client) + '</span>' +
          '<span class="it-title">' + esc(p.title) + '</span><span class="it-disc">' + esc(discLabel(p)) + '</span><span class="it-year">' + p.year + '</span></span></a>';
      }).join('') +
      '</div></section>' +

      '<section class="md dark" data-dark id="md">' +
      '<div class="g12 wrap md-grid"><div class="md-left">' +
      heading('h2', 'h2', tr('methodHeading'), tr('methodLabel')) +
      '<div class="md-tabs" role="tablist">' +
      S.METHOD.map(function (m, i) {
        return '<button class="md-tab' + (i ? '' : ' is-on') + '" type="button" role="tab" data-i="' + i + '"><span class="md-tab-n">' + m.n + '</span><span class="md-tab-name">' + m.name + '</span><span class="md-tab-bar"></span></button>';
      }).join('') +
      '</div></div>' +
      '<div class="md-right"><div class="md-stage">' +
      S.METHOD.map(function (m, i) { return plate(m.media, { cls: i ? '' : 'is-on in', manual: true }); }).join('') +
      '</div><div class="md-body" id="mdBody"><p class="st in" data-rv>' + S.METHOD[0].body + '</p></div></div>' +
      '</div></section>' +

      '<section class="tk"><div class="wrap tk-head"><span class="cap paren">' + esc(tr('seasonLabel')) + '</span></div>' +
      '<div class="tk-rail" dir="ltr" aria-hidden="true">' + S.NOW.concat(S.NOW).map(function (tItem) { return '<span class="tk-item">' + esc(tItem) + '</span>'; }).join('') + '</div>' +
      '<p class="skip">' + S.NOW.join(', ') + '</p></section>';
  };

  T.work = function () {
    return '' +
      '<section class="wk-head wrap"><div class="g12">' +
      heading('h1', 'mega', tr('workHeading'), tr('workLabel')) +
      '<p class="st wk-dek" data-rv>' + esc(tr('workDek')) + '</p></div>' +
      '<div class="wk-bar" data-rv><div class="ix-row wk-filters" role="group" aria-label="Discipline">' + filterButtons('data-f') + '</div>' +
      '<div class="ix-row wk-sort" role="group" aria-label="Sort"><span class="cap-r" style="color:var(--ink-3)">' + esc(tr('sortLabel')) + '</span>' +
      '<button class="ix-btn is-on" type="button" data-s="new">' + esc(tr('sortNew')) + '</button><button class="ix-btn" type="button" data-s="old">' + esc(tr('sortOld')) + '</button><button class="ix-btn" type="button" data-s="az">' + esc(tr('sortAz')) + '</button></div></div>' +
      '</section>' +
      '<section class="wk-split g12 wrap">' +
      '<div class="wk-sticky"><div class="wk-stage">' +
      S.PROJECTS.map(function (p, i) { return plate(p.slug + '-hero', { cls: i ? '' : 'is-on in', manual: true, attrs: 'data-slug="' + p.slug + '"' }); }).join('') +
      '</div><div class="wk-stage-cap"><span class="cap num" id="wkN">01 / 08</span><span class="cap-r" id="wkC"></span></div></div>' +
      '<div class="wk-list" id="wkList">' +
      S.PROJECTS.map(function (p, i) {
        return '<a class="wk-row" href="#case/' + p.slug + '" data-slug="' + p.slug + '" data-d="' + esc(p.disciplines.join(',')) + '" data-y="' + p.year + '" data-i="' + i + '" data-cur="' + esc(tr('readCur')) + '">' +
          plate(p.slug + '-hero') +
          '<span class="wk-row-n">' + pad(i + 1) + '</span><span class="wk-row-b"><span class="cap">' + esc(p.client) + '</span>' +
          '<span class="wk-row-t">' + esc(p.title) + '</span>' +
          '<span class="wk-row-m"><span class="cap-r">' + esc(discLabel(p)) + '</span><span class="cap-r">' + esc(p.city) + '</span><span class="cap-r num">' + p.year + '</span>' + (p.deep ? '<span class="cap-r" style="color:var(--ink-3)">' + esc(tr('longRead')) + '</span>' : '') + '</span>' +
          ab(p.deep ? tr('readCase') : tr('seeProject'), '', '', 'span') + '</span></a>';
      }).join('') +
      '</div></section>';
  };

  function caseHead(p, idx) {
    var meta = [['Client', p.client + ', ' + p.city]].concat(Object.keys(p.meta).map(function (k) { return [k, p.meta[k]]; }));
    return '<section class="cs-head wrap"><div class="g12">' + heading('h1', 'mega', p.title, 'Case ' + pad(idx + 1) + ' \u2014 ' + p.year) + '</div>' +
      '<div class="cs-meta g12" data-rv>' + meta.map(function (m) { return '<div><span class="cap">' + esc(m[0]) + '</span><span class="cap-r">' + esc(m[1]) + '</span></div>'; }).join('') + '</div></section>' +
      '<div class="cs-hero" id="csHero">' + plate(p.slug + '-banner', { ratio: 0.56 }) + '</div>' +
      '<section class="cs-dek g12 wrap"><a class="cs-back cap ul" href="#work">\u2190 All work</a><p class="st" data-rv>' + esc(p.dek) + '</p></section>';
  }
  function caseNext(idx) {
    var n = S.PROJECTS[(idx + 1) % S.PROJECTS.length];
    return '<a class="cs-next" href="#case/' + n.slug + '" data-cur="Next" data-float="' + n.slug + '-hero">' +
      '<span class="cap paren">Next case</span><span class="disp mega lt" style="display:block" aria-label="' + esc(n.title) + '"><span aria-hidden="true">' + split(n.title) + '</span></span>' +
      '<span class="cap-r" style="display:block;margin-top:3vh">' + esc(n.client) + ' \u2014 ' + n.year + '</span></a>';
  }
  function outcome(o) {
    return '<span class="disp mega"><span data-count="' + o.n + '">0</span><sub>' + (o.unit || '') + '</sub></span>';
  }

  T['case'] = function (r) {
    var p = r.p, idx = S.PROJECTS.indexOf(p), s = p.slug;
    if (!p.deep) {
      return caseHead(p, idx) +
        '<section class="cs-sum g12 wrap"><span class="cap paren">In short</span><p data-rv>' + esc(p.summary) + '</p></section>' +
        '<section class="cs-sum-pair g12 wrap">' + plate(s + '-cs1', { ratio: 0.8 }) + plate(s + '-b', { ratio: 1.25 }) + '</section>' +
        '<section class="wrap"><div class="cs-one g12">' + outcome(p.outcomes[0]) + '<span class="cap">' + esc(p.outcomes[0].label) + '</span></div></section>' +
        caseNext(idx);
    }
    var ch = p.chapters;
    function chapter(i, afterMedia) {
      var c = ch[i];
      return '<article class="cs-ch" id="ch-' + i + '" data-ch="' + i + '"><span class="cap paren">' + ROMAN[i] + ' \u2014 ' + esc(c.label) + '</span>' +
        heading('h2', 'h2', c.title) +
        '<div class="cs-cols" data-rv>' + c.body.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
        (afterMedia || '') +
        (c.threeCol ? '<div class="cs-cols-3" data-rv>' + c.threeCol.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' : '') +
        (c.twoCol ? '<div class="cs-cols" data-rv>' + c.twoCol.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' : '') +
        '</article>';
    }
    return caseHead(p, idx) +
      '<section class="cs-body g12 wrap">' +
      '<aside class="cs-rail" aria-label="Chapters"><div class="cs-rail-line"><span id="railP"></span></div><div><span class="cap paren" style="display:block;margin-bottom:16px">Chapters</span><ol>' +
      ch.map(function (c, i) { return '<li><button class="cap-r" type="button" data-go="' + i + '">' + ROMAN[i] + '. ' + esc(c.label) + '</button></li>'; }).join('') +
      '</ol></div></aside>' +
      '<div class="cs-content" id="csContent">' +
      chapter(0) + chapter(1) +
      '<div class="cs-pair">' + plate(s + '-cs1', { ratio: 1.25 }) + plate(s + '-b', { ratio: 1.33 }) + '</div>' +
      chapter(2, '<figure class="cs-wide">' + plate(s + '-c', { ratio: 0.625 }) + '<figcaption class="cs-figcap cap-r">' + esc(MEDIA[s + '-c'].alt) + '</figcaption></figure>') +
      chapter(3) +
      '</div></section>' +
      '<section class="cs-quote">' + heading('blockquote', 'h1', '\u201c' + p.quote.text + '\u201d') + '<span class="cap-r" data-rv>' + esc(p.quote.by) + '</span></section>' +
      '<section class="wrap"><div class="cs-out g12">' + p.outcomes.map(function (o) { return '<div>' + outcome(o) + '<span class="cap">' + esc(o.label) + '</span></div>'; }).join('') + '</div></section>' +
      '<section class="cs-credits g12 wrap"><span class="cap paren">Credits</span><ul>' + p.credits.map(function (c) { return '<li class="cap-r">' + esc(c) + '</li>'; }).join('') + '</ul></section>' +
      caseNext(idx);
  };

  var MAN = ['EEMP Brand Studio is a multi-tenant studio of twenty-four people', { m: 's-room' }, 'working across two workshops, one in Montreal and one on Via Solferino in Milan.', { m: 's-sea' },
    'We partner with hotels, makers, publishers and enterprise marketing desks', { m: 's-pots' }, 'to turn material truth into lasting identity,', { m: 's-stems' },
    'wired directly into EEMP campaigns, DAM libraries, and full-funnel attribution.'];

  T.about = function () {
    var man = MAN.map(function (t) {
      if (typeof t === 'object') return '<span class="inl" aria-hidden="true"><img data-media="' + t.m + '" data-ratio="0.55" alt="" crossorigin="anonymous"></span>';
      return t.split(' ').map(function (w) { return '<span class="mw">' + esc(w) + '</span>'; }).join(' ');
    }).join(' ');
    var mtl = S.PEOPLE.filter(function (p) { return p.city === 'Montreal'; }).length;
    var PR = [['1 / span 1', '2 / span 9'], ['4 / span 1', '5 / span 8'], ['2 / span 1', '3 / span 9'], ['6 / span 1', '7 / span 6'], ['1 / span 1', '2 / span 10']];

    var estGroups = S.DISCIPLINES.map(function (disc, gi) {
      var list = S.ESTIMATOR_DELIVERABLES.filter(function (d) { return d.discipline === disc; });
      return '<div class="est-group">' +
        '<div class="est-group-head"><span class="cap num">' + pad(gi + 1) + '</span><span class="cap">' + esc(disc) + '</span></div>' +
        list.map(function (item) {
          var on = estimatorSelection.ids.indexOf(item.id) > -1;
          return '<button class="est-item' + (on ? ' is-on' : '') + '" type="button" data-deliv="' + esc(item.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
            '<span class="est-check" aria-hidden="true"></span>' +
            '<span class="est-item-copy"><span class="est-item-title">' + esc(item.title) + '</span><span class="est-item-desc">' + esc(item.summary) + '</span></span>' +
            '<span class="est-item-meta num"><span class="cap">' + item.weeks + ' wk</span><span class="cap-r">$' + item.minCost + '\u2013' + item.maxCost + 'k</span></span>' +
            '</button>';
        }).join('') +
        '</div>';
    }).join('');

    return '' +
      '<section class="so-open wrap"><p class="so-man" id="man">' + man + '</p></section>' +

      '<section class="so-svc wrap">' +
      '<div class="so-svc-head g12">' +
      heading('h2', 'h2', 'Four practices,\none EEMP core.', 'Services') +
      '<div class="so-svc-side" data-rv><p class="st">Every engagement blends spatial thinking, physical craft, and measured digital engineering — synchronized directly with your tenant\u2019s EEMP workspace.</p>' +
      '<div class="est-cta-row"><button class="cap ul so-svc-jump" type="button" id="jumpEstimator">Estimate scope &amp; timeline \u2193</button><a class="cap ul" href="#platform">Configure EEMP integration \u2192</a></div></div>' +
      '</div>' +
      '<div class="so-svc-grid g12" data-rv>' +
      S.SERVICES.map(function (sv) {
        return '<div class="so-svc-card"><span class="cap num">' + sv.n + '</span><h3 class="disp h3">' + esc(sv.name) + '</h3>' +
          '<p class="so-svc-lead">' + esc(sv.lead) + '</p><p class="so-svc-detail">' + esc(sv.detail) + '</p></div>';
      }).join('') +
      '</div></section>' +

      '<div class="rule"></div>' +

      '<section class="so-est wrap" id="estimator">' +
      '<div class="so-est-head g12">' +
      heading('h2', 'h2', 'Scope &amp; timeline\nestimator.', 'Planning') +
      '<p class="st so-est-dek" data-rv>Select the deliverables you have in mind to model realistic studio duration, parallel phase cadence, and an indicative investment range — then carry into a brief or commit directly to your tenant workspace.</p>' +
      '</div>' +
      '<div class="est-toolbar" data-rv>' +
      '<div class="est-toolbar-group"><span class="cap-r" style="color:var(--ink-2)">Typical commissions</span>' +
      '<div class="est-btn-row" role="group" aria-label="Scope presets">' +
      S.ESTIMATOR_PRESETS.map(function (pr) {
        return '<button class="est-ctrl-btn" type="button" data-preset="' + esc(pr.id) + '">' + esc(pr.label) + '</button>';
      }).join('') +
      '<button class="est-ctrl-btn is-quiet" type="button" data-preset="clear">Clear</button>' +
      '</div></div>' +
      '<div class="est-toolbar-right">' +
      '<div class="est-toolbar-group"><span class="cap-r" style="color:var(--ink-2)">Cadence</span>' +
      '<div class="est-seg" role="group" aria-label="Project pace">' +
      '<button class="est-seg-btn' + (estimatorSelection.pace === 'standard' ? ' is-on' : '') + '" type="button" data-pace="standard">Standard</button>' +
      '<button class="est-seg-btn' + (estimatorSelection.pace === 'accelerated' ? ' is-on' : '') + '" type="button" data-pace="accelerated">Accelerated</button>' +
      '<button class="est-seg-btn' + (estimatorSelection.pace === 'unhurried' ? ' is-on' : '') + '" type="button" data-pace="unhurried">Unhurried</button>' +
      '</div></div>' +
      '<div class="est-toolbar-group"><span class="cap-r" style="color:var(--ink-2)">Footprint</span>' +
      '<div class="est-seg" role="group" aria-label="Market footprint">' +
      '<button class="est-seg-btn' + (estimatorSelection.market === 'single' ? ' is-on' : '') + '" type="button" data-market="single">Single Market</button>' +
      '<button class="est-seg-btn' + (estimatorSelection.market === 'multi' ? ' is-on' : '') + '" type="button" data-market="multi">Multi-Region</button>' +
      '</div></div>' +
      '</div></div>' +
      '<div class="est-grid g12">' +
      '<div class="est-list" id="estList">' + estGroups + '</div>' +
      '<aside class="est-summary" id="estSummary" aria-live="polite"></aside>' +
      '</div>' +
      '</section>' +

      '<section class="so-ppl"><div class="so-ppl-head g12 wrap">' + heading('h2', 'h2', 'The people\nat the table.') +
      '<div class="ix-row so-filters" role="group" aria-label="City" data-rv>' +
      '<button class="ix-btn is-on" type="button" data-c="All">All<sup>' + pad(S.PEOPLE.length) + '</sup></button>' +
      '<button class="ix-btn" type="button" data-c="Montreal">Montreal<sup>' + pad(mtl) + '</sup></button>' +
      '<button class="ix-btn" type="button" data-c="Milan">Milan<sup>' + pad(S.PEOPLE.length - mtl) + '</sup></button></div></div>' +
      '<div class="so-list" id="soList">' +
      S.PEOPLE.map(function (p, i) {
        return '<div class="so-row" data-c="' + p.city + '" data-float="p-' + i + '"><span class="cap-r num">' + pad(i + 1) + '</span>' + plate('p-' + i) +
          '<span class="so-row-name">' + esc(p.name) + '</span><span class="cap-r">' + esc(p.role) + '</span><span class="cap-r so-row-city">' + p.city + '</span></div>';
      }).join('') +
      '</div><p class="cap-r wrap" style="margin-top:22px;color:var(--ink-2)">Plus fourteen architects, typographers, producers, and marketing engineers across both workshops.</p></section>' +

      '<section class="so-cities dark" data-dark><div class="wrap" style="margin-bottom:9vh">' + heading('h2', 'h2', 'Two cities,\nsix hours apart.') + '</div>' +
      '<div class="so-cities-grid">' +
      S.STUDIOS.map(function (s) {
        return '<div class="so-city" data-tz="' + s.tz + '"><span class="cap paren">' + esc(s.city) + '</span>' +
          '<div class="so-time"><span class="so-t">--:--</span><small class="so-ap">--</small></div>' +
          '<svg class="so-arc" viewBox="0 0 400 210" aria-hidden="true"><path class="arc" d="M10 200 A190 190 0 0 1 390 200"/><path class="trail" d="M10 200"/><line class="hz" x1="0" y1="200" x2="400" y2="200"/><circle class="sun" r="7" cx="10" cy="200"/></svg>' +
          '<span class="cap so-day">\u2014</span><span class="cap-r">' + s.addr.map(esc).join('<br>') + '</span></div>';
      }).join('') +
      '</div></section>' +

      '<section class="so-pr"><div class="wrap" style="margin-bottom:9vh"><span class="cap paren">Five things we hold to</span></div>' +
      S.PRINCIPLES.map(function (pr, i) {
        return '<div class="so-pr-row" style="--nc:' + PR[i][0] + ';--tc:' + PR[i][1] + '"><span class="cap paren">' + pr.n + '</span>' + heading('p', 'h1', pr.text) + '</div>';
      }).join('') + '</section>' +

      '<section class="so-cl"><div class="g12 wrap"><span class="cap paren" style="grid-column:1 / span 4">In good company</span>' +
      '<p class="st" style="grid-column:7 / span 6;margin:0" data-rv>A partial list of the hotels, makers, publishers, and institutions who have trusted EEMP Brand Studio since 2016.</p></div>' +
      '<div class="so-cl-grid">' + S.CLIENTS.map(function (c) { return '<span class="cap-r">' + esc(c) + '</span>'; }).join('') + '</div></section>';
  };

  T.lab = function () {
    return '' +
      '<section class="pl-hero wrap">' +
      '<div class="pl-hero-head g12">' +
      heading('h1', 'h1', tr('labHeading'), tr('labLabel')) +
      '<div class="pl-hero-side" data-rv>' +
      '<p class="st">' + esc(tr('labDek')) + '</p>' +
      '<div class="est-cta-row"><a class="cap ul" href="#platform">' + esc(tr('labToPlatform')) + '</a><a class="cap ul" href="#contact">' + esc(tr('labToBrief')) + '</a></div>' +
      '</div></div>' +
      '<div id="labMount"></div>' +
      '</section>';
  };

  T.platform = function () {
    return '' +
      '<section class="pl-hero wrap">' +
      '<div class="pl-hero-head g12">' +
      heading('h1', 'h1', tr('platformHeading'), tr('platformLabel')) +
      '<div class="pl-hero-side" data-rv>' +
      '<p class="st">' + esc(tr('platformDek')) + '</p>' +
      '<div class="est-cta-row"><a class="cap ul" href="#portal">' + esc(tr('openPortalLink')) + '</a><a class="cap ul" href="#lab">' + esc(tr('openLabLink')) + '</a><a class="cap ul" href="#contact">' + esc(tr('openBriefLink')) + '</a></div>' +
      '</div></div>' +
      '<div id="plMount"></div>' +
      '</section>';
  };

  T.portal = function () {
    return '' +
      '<section class="pl-hero wrap">' +
      '<div class="pl-hero-head g12">' +
      heading('h1', 'h1', tr('portalHeading'), tr('portalLabel')) +
      '<div class="pl-hero-side" data-rv>' +
      '<p class="st">' + esc(tr('portalDek')) + '</p>' +
      '<div class="est-cta-row"><a class="cap ul" href="#platform">' + esc(tr('platformSetupLink')) + '</a><a class="cap ul" href="#lab">' + esc(tr('openLabLink')) + '</a></div>' +
      '</div></div>' +
      '<div id="portalMount"></div>' +
      '</section>';
  };

  T.contact = function () {
    var t = activeTenant();
    function chips(group, list, multi) {
      return '<span class="ct-chips" data-group="' + group + '"' + (multi ? ' data-multi="1"' : '') + '>' +
        list.map(function (c) { return '<button class="ct-chip" type="button" aria-pressed="false" data-v="' + esc(c) + '">' + esc(trDisc(c)) + '</button>'; }).join('<span class="ct-slash">/</span>') + '</span>';
    }

    var carryBanner = estimatorCarry
      ? '<div class="ba-carry" id="baCarry">' +
          '<div class="ba-carry-txt"><span class="cap">' + esc(curLang() === 'ar' ? 'منقول من حاسبة النطاق' : 'Carried from Scope Estimator') + '</span>' +
          '<span class="cap-r num">' + estimatorCarry.deliverables.length + ' deliverables \u00b7 ' + esc(estimatorCarry.weeksLabel) + ' \u00b7 ' + esc(estimatorCarry.budgetLabel) + '</span></div>' +
          '<button class="cap-r ul" type="button" id="baCarryClear">' + esc(tr('estClear')) + '</button>' +
        '</div>'
      : '';

    return '' +
      '<section class="ba wrap" id="briefAssistant">' +
      '<div class="ba-head g12">' +
      heading('h1', 'h1', tr('contactHeading'), tr('contactLabel')) +
      '<div class="ba-head-side" data-rv>' +
      '<p class="st">' + esc(tr('contactDek')) + '</p>' +
      '<div class="est-cta-row"><button class="cap ul ba-skip" type="button" id="jumpLetter">' + esc(tr('skipLetter')) + '</button><a class="cap ul" href="#platform">' + esc(tr('manageTenantLink')) + '</a></div>' +
      '</div></div>' +
      carryBanner +
      '<div class="ba-grid g12">' +
      '<div class="ba-input-col" data-rv>' +
      '<div class="ba-starters"><span class="cap-r" style="color:var(--ink-2)">' + esc(tr('tryExample')) + '</span><div class="ba-starter-row">' +
      S.BRIEF_PROMPTS.map(function (bp, i) {
        return '<button class="est-ctrl-btn" type="button" data-prompt="' + i + '">' + esc(bp.label) + '</button>';
      }).join('') +
      '</div></div>' +
      '<div class="ba-row-2">' +
      '<label class="ba-field"><span class="cap">' + esc(tr('brandOrgLabel')) + '</span><input class="ba-in" id="baCompany" type="text" placeholder="e.g. Albergo Solare" maxlength="120"></label>' +
      '<label class="ba-field"><span class="cap">' + esc(tr('timingLabel')) + '</span><input class="ba-in" id="baTiming" type="text" placeholder="e.g. Opening spring 2027" maxlength="120"></label>' +
      '</div>' +
      '<label class="ba-field"><span class="cap">' + esc(tr('goalsLabel')) + '</span>' +
      '<textarea class="ba-textarea" id="baGoals" rows="6" maxlength="4000" placeholder="' + esc(tr('goalsPlaceholder')) + '"></textarea></label>' +
      '<div class="ba-controls">' +
      '<button class="ab ab-pill" type="button" id="baGenerate" data-mag><span class="ab-t" id="baGenLabel">' + esc(tr('draftBriefBtn')) + '</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
      '<span class="cap-r" id="baTenantMeta" style="color:var(--ink-2)">' + esc(tr('activeWorkspace')) + ': ' + esc(t.name) + ' \u00b7 EEMP Org ' + esc(t.eempOrgId || 'unassigned') + '</span>' +
      '</div>' +
      '<div class="ct-err cap" id="baErr" role="alert"></div>' +
      '</div>' +
      '<div class="ba-output-col" id="baOutput" aria-live="polite"></div>' +
      '</div>' +
      '</section>' +

      '<div class="rule"></div>' +

      '<section class="ct-head wrap" id="inquiryLetter">' +
      '<form class="ct-form" id="ctForm" novalidate data-rv>' +
      '<span class="lbl-inline paren">' + esc(tr('dearStudio')) + '</span> Hello ' + esc(t.name) + ', my name is ' +
      '<input class="ct-in" name="name" placeholder="your name" autocomplete="name" aria-label="Your name"> and I look after ' +
      '<input class="ct-in" name="role" placeholder="what you do" aria-label="Your role"> at ' +
      '<input class="ct-in" name="company" placeholder="your company" autocomplete="organization" aria-label="Company">. ' +
      'We are hoping you can help with ' + chips('help', ['Spatial Identity', 'Material Systems', 'Editorial Film', 'Digital Flagship'], true) +
      ', with a budget somewhere around ' + chips('budget', ['under $65k', '$65\u2013160k', '$160k or more']) +
      ', ideally starting ' + chips('start', ['this quarter', 'next quarter', 'flexible window']) + '. ' +
      'In short: <input class="ct-in" name="brief" placeholder="a short note on the brief" aria-label="Brief">. ' +
      'The best way to reach me is <input class="ct-in" type="email" name="email" placeholder="your email" autocomplete="email" aria-label="Email">.' +
      '<span class="ct-measure" id="ctMeasure" aria-hidden="true"></span>' +
      '<span class="ct-actions" style="display:flex">' + ab('Seal and send', 'submit', 'ab-pill', 'button') +
      '<span class="cap-r" style="max-width:34em">We reply within two working days. Signed-in tenant inquiries automatically record to your workspace and EEMP lead pipeline.</span></span>' +
      '<span class="ct-err cap" id="ctErr" role="alert" style="display:block;margin-top:18px"></span>' +
      '</form>' +
      '<div class="ct-done" id="ctDone" aria-live="polite"></div>' +
      '</section>' +

      '<section class="wrap"><div class="ct-studios g12">' +
      S.STUDIOS.map(function (s) {
        return '<div class="ct-studio"><span class="cap paren">' + esc(s.short) + '</span><span class="disp h3">' + esc(s.city) + '</span>' +
          s.addr.map(function (a) { return '<span class="cap-r">' + esc(a) + '</span>'; }).join('') +
          '<a class="cap-r ul" style="width:max-content" href="tel:' + s.phone.replace(/\s/g, '') + '">' + s.phone + '</a>' +
          '<span class="cap-r ct-studio-time">Local time <b class="clk" data-tz="' + s.tz + '">--:--</b></span></div>';
      }).join('') +
      '<div class="ct-studio"><span class="cap paren">Platform &amp; partnerships</span><span class="disp h3">EEMP Desk</span>' +
      '<a class="cap-r ul" style="width:max-content" href="mailto:' + S.EMAIL + '">' + S.EMAIL + '</a><span class="cap-r">Multi-tenant onboarding &amp; EEMP API inquiries.</span></div>' +
      '</div></section>' +

      '<section class="ct-faq"><div class="wrap ct-faq-head">' + heading('h2', 'h2', 'Before you write.', 'Notes') + '</div>' +
      '<div class="ct-faq-list">' +
      S.FAQ.map(function (f, i) {
        return '<div class="qa"><button class="qa-q" type="button" aria-expanded="false"><span class="cap num">' + pad(i + 1) + '</span><span class="disp h3">' + esc(f.q) + '</span><span class="qa-plus" aria-hidden="true"></span></button>' +
          '<div class="qa-a"><div><p>' + esc(f.a) + '</p></div></div></div>';
      }).join('') +
      '</div></section>';
  };

  T.journal = function (r) {
    var list = S.JOURNAL || [];
    var topics = ['All'].concat(S.DISCIPLINES);
    var active = r.slug ? list.filter(function (x) { return x.slug === r.slug; })[0] : null;
    if (active) {
      var idx = list.indexOf(active);
      var next = list[(idx + 1) % list.length];
      return '' +
        '<section class="jn-read wrap">' +
        '<div class="jn-read-bar"><a class="cap ul" href="#journal">\u2190 All dispatches</a><span class="cap-r">' + esc(active.city) + ' \u2014 ' + esc(active.date) + ' \u00b7 ' + active.readMin + ' min read</span></div>' +
        '<div class="g12 jn-read-head">' +
        '<div class="jn-read-title">' + heading('h1', 'h1', active.title, 'No. ' + active.n + ' \u2014 ' + active.topic) + '</div>' +
        '<p class="st jn-read-dek" data-rv>' + esc(active.dek) + '</p>' +
        '</div>' +
        '<div class="jn-read-hero">' + plate(active.media, { ratio: 0.56 }) + '</div>' +
        '<div class="g12 jn-read-body">' +
        '<aside class="jn-read-meta"><span class="cap">Written by</span><span class="cap-r">' + esc(active.author) + '</span><span class="cap" style="margin-top:16px">Workshop</span><span class="cap-r">' + esc(active.city) + '</span><span class="cap" style="margin-top:16px">Practice</span><span class="cap-r">' + esc(active.topic) + '</span></aside>' +
        '<div class="jn-read-prose" data-rv>' +
        '<p class="jn-lead">' + esc(active.body[0]) + '</p>' +
        '<blockquote class="jn-quote disp h2">\u201c' + esc(active.pullQuote) + '\u201d</blockquote>' +
        active.body.slice(1).map(function (para) { return '<p>' + esc(para) + '</p>'; }).join('') +
        '</div></div>' +
        '<div class="rule"></div>' +
        '<a class="jn-next" href="#journal/' + next.slug + '" data-cur="Read">' +
        '<span class="cap paren">Next dispatch</span><span class="disp h2">' + esc(next.title) + '</span>' +
        '<span class="cap-r">' + esc(next.author) + ' \u2014 ' + esc(next.city) + ', ' + esc(next.date) + '</span></a>' +
        '</section>';
    }
    var lead = list[0];
    return '' +
      '<section class="jn-head wrap"><div class="g12">' +
      heading('h1', 'mega', 'Notes from\ntwo workshops.', 'Journal') +
      '<p class="st jn-dek" data-rv>Occasional dispatches on spatial typography, wet-strength paper stocks, dawn photography, and building EEMP-connected digital flagships between Montreal and Milan.</p></div>' +
      '<div class="wk-bar" data-rv><div class="ix-row jn-filters" role="group" aria-label="Topic">' +
      topics.map(function (t, i) {
        var cnt = t === 'All' ? list.length : list.filter(function (x) { return x.topic === t; }).length;
        return '<button class="ix-btn' + (i ? '' : ' is-on') + '" type="button" data-jt="' + esc(t) + '">' + esc(t) + '<sup>' + pad(cnt) + '</sup></button>';
      }).join('') +
      '</div><span class="cap-r" style="color:var(--ink-2)">Montreal &amp; Milan \u2014 2025</span></div></section>' +
      (lead ? '<section class="jn-feat wrap"><a class="jn-feat-card g12" href="#journal/' + lead.slug + '" data-cur="Read">' +
        '<div class="jn-feat-img">' + plate(lead.media, { ratio: 0.72 }) + '</div>' +
        '<div class="jn-feat-txt"><span class="cap paren">Lead essay \u2014 ' + esc(lead.topic) + '</span>' +
        '<h2 class="disp h2">' + esc(lead.title) + '</h2>' +
        '<p class="st">' + esc(lead.dek) + '</p>' +
        '<div class="jn-feat-meta"><span class="cap-r">' + esc(lead.author) + ' \u00b7 ' + esc(lead.city) + '</span><span class="cap-r">' + lead.readMin + ' min read \u2192</span></div></div></a></section>' : '') +
      '<section class="jn-list wrap" id="jnList">' +
      list.map(function (e) {
        return '<a class="jn-row" href="#journal/' + e.slug + '" data-topic="' + esc(e.topic) + '" data-float="' + esc(e.media) + '" data-cur="Read">' +
          '<span class="cap-r num">(' + esc(e.n) + ')</span>' +
          '<span class="jn-row-t disp h3">' + esc(e.title) + '</span>' +
          '<span class="cap-r">' + esc(e.topic) + '</span>' +
          '<span class="cap-r">' + esc(e.city) + '</span>' +
          '<span class="cap-r num">' + e.readMin + ' min</span>' +
          '</a>';
      }).join('') +
      '</section>';
  };

  /* ================= PLATFORM HUB RENDERER ================= */
  function buildEmbedSnippet(t, integ) {
    return [
      '<!-- EEMP Brand Studio Multi-Tenant Embed -->',
      '<script',
      '  src="https://cdn.eemp.example/brand-studio-sdk.v1.js"',
      '  data-tenant="' + (t.slug || 'eemp-brand-studio') + '"',
      '  data-eemp-org="' + (t.eempOrgId || 'eemp_org_flagship_01') + '"',
      '  data-workspace-key="' + (integ.eempWorkspaceKey || 'ws_eemp_default') + '"',
      '  data-environment="' + (integ.environment || 'sandbox') + '"',
      '  data-accent="' + safeAccent(t.accentColor) + '"',
      '  data-modules="' + (integ.enabledModules || []).join(',') + '"',
      '  data-utm-source="' + (integ.utmSource || 'eemp_brand_studio') + '"',
      '  defer></script>'
    ].join('\n');
  }

  function renderPlatformContent(root) {
    var user = platformState.user;
    var t = activeTenant();
    var integ = activeIntegration();
    var live = hasLiveTenant();

    var authBarHtml = user
      ? '<div class="pl-auth-bar">' +
          '<div class="pl-auth-info">' +
            '<span class="cap">' + esc(tr('signedInPrefix')) + ' \u00b7 ' + esc(user.displayName) + '</span>' +
            '<span class="cap-r" style="color:var(--ink-2)">' + esc(user.email) + ' \u00b7 ' + platformState.tenants.length + ' Firestore</span>' +
          '</div>' +
          '<div class="pl-auth-actions">' +
            '<button class="est-ctrl-btn" type="button" id="plSeedBtn">' + esc(tr('loadSamples')) + '</button>' +
            '<button class="cap-r ul" type="button" id="plSignOutBtn">' + esc(tr('signOut')) + '</button>' +
          '</div>' +
        '</div>'
      : '<div class="pl-auth-bar">' +
          '<div class="pl-auth-info">' +
            '<span class="cap">' + esc(tr('previewBlueprint')) + '</span>' +
            '<span class="cap-r" style="color:var(--ink-2)">' + esc(tr('previewDesc')) + '</span>' +
          '</div>' +
          '<div class="pl-auth-actions">' +
            '<button class="ab ab-pill" type="button" id="plSignInBtn" data-mag><span class="ab-t">' + esc(tr('signInGoogle')) + '</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
          '</div>' +
        '</div>';

    var kpisHtml =
      '<div class="pl-kpis">' +
        '<div class="pl-kpi"><span class="cap">' + esc(tr('kpiActiveTenant')) + '</span><span class="pl-kpi-val">' + esc(t.name) + '</span><span class="cap-r pl-kpi-sub">' + esc(t.slug) + ' \u00b7 ' + esc(t.plan) + ' \u00b7 ' + esc(t.status) + '</span></div>' +
        '<div class="pl-kpi"><span class="cap">' + esc(tr('kpiEempOrg')) + '</span><span class="pl-kpi-val num">' + esc(t.eempOrgId || 'Unassigned') + '</span><span class="cap-r pl-kpi-sub">' + esc(integ.environment) + ' \u00b7 ' + esc(integ.syncMode) + '</span></div>' +
        '<div class="pl-kpi"><span class="cap">' + esc(tr('kpiEempMods')) + '</span><span class="pl-kpi-val num">' + pad((integ.enabledModules || []).length) + ' / ' + pad(S.EEMP_MODULES.length) + '</span><span class="cap-r pl-kpi-sub num">' + (integ.webhookEvents || []).length + ' webhooks</span></div>' +
        '<div class="pl-kpi"><span class="cap">' + esc(tr('kpiPipeline')) + '</span><span class="pl-kpi-val num">' + pad(platformState.briefs.length) + ' ' + esc(tr('briefsUnit')) + '</span><span class="cap-r pl-kpi-sub num">' + platformState.syncLogs.length + ' ' + esc(tr('syncEventsLogged')) + '</span></div>' +
      '</div>';

    var tabsHtml =
      '<div class="pl-tabs" role="tablist">' +
        '<button class="pl-tab' + (platformState.tab === 'analytics' ? ' is-on' : '') + '" type="button" data-pltab="analytics">' + esc(tr('tabAnalytics')) + '</button>' +
        '<button class="pl-tab' + (platformState.tab === 'tenants' ? ' is-on' : '') + '" type="button" data-pltab="tenants">' + esc(tr('tabTenants')) + '</button>' +
        '<button class="pl-tab' + (platformState.tab === 'eemp' ? ' is-on' : '') + '" type="button" data-pltab="eemp">' + esc(tr('tabEemp')) + '</button>' +
        '<button class="pl-tab' + (platformState.tab === 'pipeline' ? ' is-on' : '') + '" type="button" data-pltab="pipeline">' + esc(tr('tabPipeline')) + '</button>' +
        '<button class="pl-tab' + (platformState.tab === 'portal_admin' ? ' is-on' : '') + '" type="button" data-pltab="portal_admin">' + esc(tr('tabPortalAdmin')) + '</button>' +
        '<button class="pl-tab' + (platformState.tab === 'export' ? ' is-on' : '') + '" type="button" data-pltab="export">' + esc(tr('tabBrandExport')) + '</button>' +
      '</div>';

    var feedbackHtml =
      (platformState.error ? '<div class="pl-msg is-err" role="alert" style="margin-top:18px">' + esc(platformState.error) + '</div>' : '') +
      (platformState.notice ? '<div class="pl-msg" role="status" style="margin-top:18px">' + esc(platformState.notice) + '</div>' : '');

    var bodyHtml = '';

    if (platformState.tab === 'analytics') {
      bodyHtml = '<div class="pl-section"><div id="plChartsMount"></div></div>';
    } else if (platformState.tab === 'tenants') {
      var tenantRows = platformState.tenants.length
        ? platformState.tenants.map(function (item) {
            var isOn = item.id === t.id;
            return '<button class="pl-tenant-row' + (isOn ? ' is-on' : '') + '" type="button" data-select-tenant="' + esc(item.id) + '">' +
              '<span class="pl-swatch" style="background:' + safeAccent(item.accentColor) + '"></span>' +
              '<span class="pl-tenant-meta"><span class="pl-tenant-name">' + esc(item.name) + '</span><span class="cap-r pl-tenant-sub">' + esc(item.slug) + ' \u00b7 ' + esc(item.plan) + ' \u00b7 ' + esc(item.eempOrgId || 'no org') + '</span></span>' +
              '<span class="cap">' + (isOn ? 'Active' : 'Switch') + '</span>' +
              '</button>';
          }).join('')
        : '<div style="padding:18px 0"><p class="est-note">' + (user ? 'No tenant workspaces yet. Click "Load sample tenants" above or provision your first studio tenant below.' : 'Sign in with Google to switch between isolated multi-tenant brand studios.') + '</p></div>';

      var memberRows = platformState.members.length
        ? platformState.members.map(function (m) {
            return '<div class="pl-member-row">' +
              '<div><div style="font-size:18px">' + esc(m.displayName) + '</div><div class="cap-r" style="color:var(--ink-2)">ID: ' + esc(m.userId) + '</div></div>' +
              '<span class="cap-r">' + esc(m.role) + '</span>' +
              '<span class="cap-r">' + esc(m.status) + '</span>' +
              '<div class="pl-trow-actions">' +
                (m.userId !== (user && user.uid)
                  ? '<button class="cap-r ul" type="button" data-toggle-member="' + esc(m.id) + '" data-next-status="' + (m.status === 'active' ? 'revoked' : 'active') + '">' + (m.status === 'active' ? 'Revoke' : 'Restore') + '</button>' +
                    '<button class="cap-r ul" type="button" data-del-member="' + esc(m.id) + '">Remove</button>'
                  : '<span class="cap-r" style="color:var(--ink-3)">Owner</span>') +
              '</div></div>';
          }).join('')
        : '<p class="est-note" style="padding:12px 0">Team roster populates once a live tenant workspace is selected.</p>';

      bodyHtml =
        '<div class="pl-section"><div class="pl-grid g12">' +
          '<div class="pl-col-5">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Tenant directory</h2><span class="cap-r num">' + pad(platformState.tenants.length) + ' workspaces</span></div>' +
              '<div class="pl-tenant-list">' + tenantRows + '</div>' +
            '</div>' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Provision new tenant</h2><span class="cap-r">Isolated workspace</span></div>' +
              '<form class="pl-form" id="plCreateTenantForm">' +
                '<div class="pl-form-2">' +
                  '<label class="ba-field"><span class="cap">Studio / tenant name</span><input class="ba-in" name="name" required maxlength="100" placeholder="e.g. Atelier Nord Desk"></label>' +
                  '<label class="ba-field"><span class="cap">URL slug</span><input class="ba-in" name="slug" maxlength="64" placeholder="e.g. atelier-nord"></label>' +
                '</div>' +
                '<label class="ba-field"><span class="cap">Specialty</span><input class="ba-in" name="specialty" maxlength="160" placeholder="e.g. Retail Identity &amp; EEMP Omnichannel"></label>' +
                '<div class="pl-form-2">' +
                  '<label class="ba-field"><span class="cap">Primary city</span><input class="ba-in" name="primaryCity" maxlength="60" value="Montreal"></label>' +
                  '<label class="ba-field"><span class="cap">Secondary city</span><input class="ba-in" name="secondaryCity" maxlength="60" value="Milan"></label>' +
                '</div>' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">Plan</span><select class="pl-select" name="plan"><option value="starter">Starter</option><option value="growth" selected>Growth</option><option value="enterprise">Enterprise</option></select></label>' +
                  '<label class="ba-field"><span class="cap">EEMP Org ID</span><input class="ba-in" name="eempOrgId" maxlength="80" placeholder="eemp_org_nord"></label>' +
                  '<label class="ba-field"><span class="cap">Accent ink</span><div class="pl-color-wrap"><input class="pl-color-in" type="color" name="accentColor" value="#221F20"></div></label>' +
                '</div>' +
                '<div class="pl-actions">' +
                  '<button class="ab ab-pill" type="submit"' + (!user ? ' disabled' : '') + '><span class="ab-t">Provision tenant</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
                  (!user ? '<span class="cap-r" style="color:var(--ink-2)">Sign in first</span>' : '') +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="pl-col-7">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">White-label identity &amp; routing</h2><span class="cap-r">' + esc(t.slug) + '</span></div>' +
              '<form class="pl-form" id="plEditTenantForm">' +
                '<div class="pl-form-2">' +
                  '<label class="ba-field"><span class="cap">Display studio name</span><input class="ba-in" name="name" required maxlength="100" value="' + esc(t.name) + '"></label>' +
                  '<label class="ba-field"><span class="cap">EEMP Org ID</span><input class="ba-in" name="eempOrgId" maxlength="80" value="' + esc(t.eempOrgId || '') + '"></label>' +
                '</div>' +
                '<label class="ba-field"><span class="cap">Studio specialty</span><input class="ba-in" name="specialty" maxlength="160" value="' + esc(t.specialty || '') + '"></label>' +
                '<label class="ba-field"><span class="cap">Hero positioning statement</span><input class="ba-in" name="tagline" maxlength="200" value="' + esc(t.tagline || '') + '"></label>' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">Primary city</span><input class="ba-in" name="primaryCity" maxlength="60" value="' + esc(t.primaryCity || 'Montreal') + '"></label>' +
                  '<label class="ba-field"><span class="cap">Secondary city</span><input class="ba-in" name="secondaryCity" maxlength="60" value="' + esc(t.secondaryCity || 'Milan') + '"></label>' +
                  '<label class="ba-field"><span class="cap">Accent ink</span><div class="pl-color-wrap"><input class="pl-color-in" type="color" name="accentColor" value="' + safeAccent(t.accentColor) + '"><span class="cap-r num">' + safeAccent(t.accentColor) + '</span></div></label>' +
                '</div>' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">Custom host domain</span><input class="ba-in" name="customDomain" maxlength="120" value="' + esc(t.customDomain || '') + '" placeholder="studio.client.example"></label>' +
                  '<label class="ba-field"><span class="cap">Plan tier</span><select class="pl-select" name="plan">' +
                    ['starter', 'growth', 'enterprise'].map(function (pl) { return '<option value="' + pl + '"' + (t.plan === pl ? ' selected' : '') + '>' + pl.toUpperCase() + '</option>'; }).join('') +
                  '</select></label>' +
                  '<label class="ba-field"><span class="cap">Lifecycle status</span><select class="pl-select" name="status">' +
                    ['active', 'sandbox', 'archived'].map(function (st) { return '<option value="' + st + '"' + (t.status === st ? ' selected' : '') + '>' + st.toUpperCase() + '</option>'; }).join('') +
                  '</select></label>' +
                '</div>' +
                '<div class="pl-actions">' +
                  '<button class="ab ab-pill" type="submit"' + (!live ? ' disabled' : '') + '><span class="ab-t">Save tenant identity</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
                  (live ? '<button class="cap-r ul" type="button" id="plDeleteTenantBtn">Delete workspace</button>' : '<span class="cap-r" style="color:var(--ink-2)">Select or provision a live tenant to persist edits</span>') +
                '</div>' +
              '</form>' +
            '</div>' +

            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Tenant team &amp; RBAC</h2><span class="cap-r num">' + pad(platformState.members.length) + ' members</span></div>' +
              '<div>' + memberRows + '</div>' +
              '<form class="pl-form" id="plAddMemberForm">' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">Collaborator name</span><input class="ba-in" name="displayName" required maxlength="100" placeholder="e.g. Elena Rossi"></label>' +
                  '<label class="ba-field"><span class="cap">User UID / handle</span><input class="ba-in" name="userId" maxlength="64" placeholder="e.g. elena-rossi"></label>' +
                  '<label class="ba-field"><span class="cap">Role</span><select class="pl-select" name="role"><option value="strategist">Strategist</option><option value="operator">EEMP Operator</option><option value="viewer">Viewer</option><option value="owner">Owner</option></select></label>' +
                '</div>' +
                '<div class="pl-actions">' +
                  '<button class="est-ctrl-btn" type="submit"' + (!live ? ' disabled' : '') + '>Add tenant collaborator</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div></div>';
    } else if (platformState.tab === 'eemp') {
      var modChecks = S.EEMP_MODULES.map(function (m) {
        var on = (integ.enabledModules || []).indexOf(m.id) > -1;
        return '<button class="pl-check-item' + (on ? ' is-on' : '') + '" type="button" data-eemp-mod="' + esc(m.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="pl-check-box" aria-hidden="true"></span>' +
          '<span class="pl-check-copy"><span class="cap">' + esc(m.name) + '</span><span class="pl-check-detail">' + esc(m.detail) + '</span></span>' +
          '</button>';
      }).join('');

      var hookChecks = S.EEMP_WEBHOOK_EVENTS.map(function (ev) {
        var on = (integ.webhookEvents || []).indexOf(ev.id) > -1;
        return '<button class="pl-check-item' + (on ? ' is-on' : '') + '" type="button" data-eemp-hook="' + esc(ev.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="pl-check-box" aria-hidden="true"></span>' +
          '<span class="pl-check-copy"><span class="cap">' + esc(ev.label) + '</span><span class="pl-check-detail">' + esc(ev.detail) + '</span></span>' +
          '</button>';
      }).join('');

      var snippet = buildEmbedSnippet(t, integ);
      var receiptText = platformState.lastReceipt
        ? JSON.stringify(platformState.lastReceipt, null, 2)
        : '// Run "Verify & test EEMP dispatch" to inspect a live HMAC-SHA256 signed envelope.';

      bodyHtml =
        '<div class="pl-section"><div class="pl-grid g12">' +
          '<div class="pl-col-7">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">EEMP connector configuration</h2><span class="cap-r">' + esc(integ.syncHealth || 'connected') + ' \u00b7 ' + (integ.lastSyncedAt ? 'Last sync ' + esc(shortDate(integ.lastSyncedAt)) : 'Ready to verify') + '</span></div>' +
              '<form class="pl-form" id="plEempForm">' +
                '<div class="pl-form-2">' +
                  '<label class="ba-field"><span class="cap">EEMP HTTPS ingest URL</span><input class="ba-in" name="eempBaseUrl" maxlength="240" value="' + esc(integ.eempBaseUrl || '') + '" placeholder="https://api.eemp.example/v1/ingest"></label>' +
                  '<label class="ba-field"><span class="cap">EEMP workspace key</span><input class="ba-in" name="eempWorkspaceKey" maxlength="80" value="' + esc(integ.eempWorkspaceKey || '') + '" placeholder="ws_eemp_prod_01"></label>' +
                '</div>' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">Environment</span><select class="pl-select" name="environment">' +
                    ['sandbox', 'staging', 'production'].map(function (env) { return '<option value="' + env + '"' + (integ.environment === env ? ' selected' : '') + '>' + env.toUpperCase() + '</option>'; }).join('') +
                  '</select></label>' +
                  '<label class="ba-field"><span class="cap">Sync cadence</span><select class="pl-select" name="syncMode">' +
                    ['realtime', 'batch', 'manual'].map(function (sm) { return '<option value="' + sm + '"' + (integ.syncMode === sm ? ' selected' : '') + '>' + sm.toUpperCase() + '</option>'; }).join('') +
                  '</select></label>' +
                  '<label class="ba-field"><span class="cap">Connector state</span><select class="pl-select" name="syncHealth">' +
                    ['connected', 'pending', 'paused'].map(function (sh) { return '<option value="' + sh + '"' + (integ.syncHealth === sh ? ' selected' : '') + '>' + sh.toUpperCase() + '</option>'; }).join('') +
                  '</select></label>' +
                '</div>' +
                '<div class="pl-form-2">' +
                  '<label class="ba-field"><span class="cap">Default EEMP CRM pipeline stage</span><input class="ba-in" name="defaultPipelineStage" maxlength="80" value="' + esc(integ.defaultPipelineStage || 'Qualified Studio Lead') + '"></label>' +
                  '<label class="ba-field"><span class="cap">Attribution UTM source</span><input class="ba-in" name="utmSource" maxlength="64" value="' + esc(integ.utmSource || 'eemp_brand_studio') + '"></label>' +
                '</div>' +
                '<label class="pl-toggle-row">' +
                  '<span><span class="cap" style="display:block">Auto-sync inquiries &amp; briefs to EEMP</span><span class="pl-check-detail">Automatically dispatch signed CRM &amp; Brief Pipeline events on submission.</span></span>' +
                  '<input type="checkbox" name="autoSyncBriefs"' + (integ.autoSyncBriefs ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--accent)">' +
                '</label>' +
                '<div class="ba-field"><span class="cap">Enabled EEMP modules</span><div class="pl-check-grid" id="plModGrid">' + modChecks + '</div></div>' +
                '<div class="ba-field"><span class="cap">Subscribed outbound webhook events</span><div class="pl-check-grid" id="plHookGrid">' + hookChecks + '</div></div>' +
                '<div class="pl-actions">' +
                  '<button class="ab ab-pill" type="submit"' + (!live ? ' disabled' : '') + '><span class="ab-t">Save EEMP configuration</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
                  '<button class="est-ctrl-btn" type="button" id="plTestDispatchBtn">Verify &amp; test EEMP dispatch</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="pl-col-5">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Embeddable tenant SDK</h2><button class="cap-r ul" type="button" id="plCopySnippetBtn">Copy snippet</button></div>' +
              '<p class="est-note">Drop this tenant-scoped script into your EEMP portal or client microsite to mount the Studio Scope Estimator and Gemini Brief Assistant under this tenant\u2019s branding and attribution tags.</p>' +
              '<pre class="pl-code" id="plSnippetCode">' + esc(snippet) + '</pre>' +
            '</div>' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Signed dispatch receipt</h2><span class="cap-r">HMAC-SHA256</span></div>' +
              '<pre class="pl-code" id="plReceiptCode">' + esc(receiptText) + '</pre>' +
            '</div>' +
          '</div>' +
        '</div></div>';
    } else {
      var briefRows = platformState.briefs.length
        ? platformState.briefs.map(function (b) {
            return '<div class="pl-trow">' +
              '<div><div style="font-size:20px;line-height:1.2">' + esc(b.title) + '</div><div class="cap-r" style="color:var(--ink-2)">' + esc(b.clientCompany || 'Studio brief') + ' \u00b7 ' + esc(String(b.source || '').replace(/_/g, ' ')) + '</div></div>' +
              '<div><div class="cap-r">' + esc(b.timelineLabel || '\u2014') + '</div><div class="cap-r num" style="color:var(--ink-2)">' + esc(b.budgetTier || '') + '</div></div>' +
              '<div><div class="cap">' + esc(b.status) + '</div><div class="cap-r num" style="color:var(--ink-2)">' + esc(b.eempRecordId || 'Not pushed') + '</div></div>' +
              '<div class="pl-trow-actions">' +
                (b.status === 'draft' ? '<button class="cap-r ul" type="button" data-approve-brief="' + esc(b.id) + '">Approve</button>' : '') +
                '<button class="est-ctrl-btn" type="button" data-push-brief="' + esc(b.id) + '">' + (b.status === 'synced' ? 'Re-sync EEMP' : 'Push to EEMP') + '</button>' +
                '<button class="cap-r ul" type="button" data-del-brief="' + esc(b.id) + '">Delete</button>' +
              '</div></div>';
          }).join('')
        : '<p class="est-note" style="padding:18px 0">No briefs or scope estimates saved in this workspace yet. Save one from the Studio Scope Estimator or Gemini Brief Assistant.</p>';

      var logRows = platformState.syncLogs.length
        ? platformState.syncLogs.map(function (lg) {
            return '<div class="pl-log-row">' +
              '<span class="cap">' + esc(lg.eventType) + '</span>' +
              '<span class="pl-log-sum">' + esc(lg.payloadSummary) + ' <span class="cap-r" style="color:var(--ink-3)">(' + esc(lg.targetModule) + ')</span></span>' +
              '<span class="cap-r num">HTTP ' + esc(lg.httpStatus) + '</span>' +
              '<span class="cap-r num" style="color:var(--ink-2)">' + esc(lg.eempRef || shortDate(lg.createdAt)) + '</span>' +
              '</div>';
          }).join('')
        : '<p class="est-note" style="padding:14px 0">No EEMP synchronization events recorded yet.</p>';

      bodyHtml =
        '<div class="pl-section"><div class="pl-grid g12">' +
          '<div class="pl-col-7">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Tenant briefs &amp; scope pipeline</h2><a class="cap-r ul" href="#contact">+ Draft new brief</a></div>' +
              '<div class="pl-table">' +
                '<div class="pl-trow pl-trow-head"><span class="cap-r">Project brief</span><span class="cap-r">Schedule &amp; tier</span><span class="cap-r">EEMP status</span><span class="cap-r" style="text-align:right">Actions</span></div>' +
                briefRows +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pl-col-5">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">Immutable EEMP sync log</h2><span class="cap-r num">' + pad(platformState.syncLogs.length) + ' events</span></div>' +
              '<div class="pl-log-list">' + logRows + '</div>' +
            '</div>' +
          '</div>' +
        '</div></div>';
    }

    if (platformState.tab === 'portal_admin') {
      var isAr = curLang() === 'ar';
      var inviteRows = platformState.invites.length
        ? platformState.invites.map(function (inv) {
            return '<div class="pl-member-row">' +
              '<div>' +
                '<div style="font-size:18px">' + esc(inv.stakeholderName || inv.stakeholderEmail) + '</div>' +
                '<div class="cap-r" style="color:var(--ink-2)">' + esc(inv.stakeholderEmail) + ' \u00b7 <span class="num">' + esc(inv.inviteCode) + '</span></div>' +
              '</div>' +
              '<span class="cap-r">' + esc(inv.stakeholderRole) + '</span>' +
              '<span class="cap-r">' + esc(inv.status) + '</span>' +
              '<div class="pl-trow-actions">' +
                '<button class="cap-r ul" type="button" data-copy-invite="' + esc(inv.inviteCode) + '">' + (isAr ? 'نسخ الرابط' : 'Copy link') + '</button>' +
                '<button class="cap-r ul" type="button" data-toggle-invite="' + esc(inv.inviteCode) + '" data-next-status="' + (inv.status === 'revoked' ? 'active' : 'revoked') + '" data-claimed-uid="' + esc(inv.claimedByUid || '') + '">' + (inv.status === 'revoked' ? (isAr ? 'تفعيل' : 'Restore') : (isAr ? 'إلغاء' : 'Revoke')) + '</button>' +
                '<button class="cap-r ul" type="button" data-del-invite="' + esc(inv.inviteCode) + '" data-claimed-uid="' + esc(inv.claimedByUid || '') + '">' + (isAr ? 'حذف' : 'Remove') + '</button>' +
              '</div></div>';
          }).join('')
        : '<p class="est-note" style="padding:12px 0">' + (isAr ? 'لا توجد دعوات لبوابة العملاء بعد. أنشئ دعوة أدناه لربط بريد العميل برمز دعوة موثّق.' : 'No client portal invitations yet. Invite a stakeholder email below to generate a verified portal code.') + '</p>';

      var delivRows = platformState.deliverables.length
        ? platformState.deliverables.map(function (d) {
            return '<div class="pl-member-row">' +
              '<div>' +
                '<div style="font-size:18px"><strong class="num">' + esc(d.milestoneCode) + '</strong> \u2014 ' + esc(d.title) + '</div>' +
                '<div class="cap-r" style="color:var(--ink-2)">' + esc(d.phase) + ' \u00b7 ' + esc(d.version) + (d.signOffByName ? ' \u00b7 ' + (isAr ? 'توقيع: ' : 'Signed: ') + esc(d.signOffByName) : '') + '</div>' +
              '</div>' +
              '<span class="cap-r">' + esc(d.dueDate || '\u2014') + '</span>' +
              '<span class="cap-r">' + esc(d.status) + '</span>' +
              '<div class="pl-trow-actions">' +
                (d.status === 'in_progress' ? '<button class="cap-r ul" type="button" data-review-deliv="' + esc(d.id) + '">' + (isAr ? 'إرسال للمراجعة' : 'Send to review') + '</button>' : '') +
                '<button class="cap-r ul" type="button" data-del-deliv="' + esc(d.id) + '">' + (isAr ? 'حذف' : 'Delete') + '</button>' +
              '</div></div>';
          }).join('')
        : '<p class="est-note" style="padding:12px 0">' + (isAr ? 'لا توجد مخرجات منشورة في بوابة العملاء لهذا المستأجر بعد.' : 'No deliverables published to this tenant\u2019s Client Portal yet.') + '</p>';

      bodyHtml =
        '<div class="pl-section"><div class="pl-grid g12">' +
          '<div class="pl-col-6a">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">' + (isAr ? 'دعوات أصحاب المصلحة (بوابة العملاء)' : 'Client Portal Stakeholder Invites') + '</h2><a class="cap-r ul" href="#portal">' + esc(tr('openPortalLink')) + '</a></div>' +
              '<div>' + inviteRows + '</div>' +
              '<form class="pl-form" id="plInviteStakeholderForm">' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'اسم العميل' : 'Stakeholder name') + '</span><input class="ba-in" name="stakeholderName" required maxlength="100" placeholder="' + (isAr ? 'مثال: سارة المنصور' : 'e.g. Sara Al-Mansour') + '"></label>' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'البريد الإلكتروني' : 'Verified email') + '</span><input class="ba-in" type="email" name="stakeholderEmail" required maxlength="160" placeholder="client@company.com"></label>' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'الصلاحية' : 'Role') + '</span><select class="pl-select" name="stakeholderRole"><option value="approver">' + (isAr ? 'معتمد مراحل (Approver)' : 'Approver (Sign-Off)') + '</option><option value="executive">' + (isAr ? 'تنفيذي (Executive)' : 'Executive (Sign-Off)') + '</option><option value="reviewer">' + (isAr ? 'مراجع فقط (Reviewer)' : 'Reviewer (Read Only)') + '</option></select></label>' +
                '</div>' +
                '<div class="pl-actions">' +
                  '<button class="ab ab-pill" type="submit"' + (!live ? ' disabled' : '') + '><span class="ab-t">' + (isAr ? 'إنشاء دعوة بوابة عميل' : 'Create stakeholder invite') + '</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
                  (!live ? '<span class="cap-r" style="color:var(--ink-2)">' + (isAr ? 'سجّل الدخول واختر مستأجراً أولاً' : 'Sign in & select a live tenant first') + '</span>' : '') +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="pl-col-6b">' +
            '<div class="pl-card">' +
              '<div class="pl-card-head"><h2 class="disp pl-card-title">' + (isAr ? 'مخرجات ومراحل البوابة' : 'Portal Deliverables & Milestones') + '</h2>' +
                (live ? '<button class="est-ctrl-btn" type="button" id="plSeedDelivsBtn">' + (isAr ? 'تحميل 4 مراحل نموذجية' : 'Load 4 sample milestones') + '</button>' : '<span class="cap-r num">' + pad(platformState.deliverables.length) + '</span>') +
              '</div>' +
              '<div>' + delivRows + '</div>' +
              '<form class="pl-form" id="plCreateDelivForm">' +
                '<div class="pl-form-3">' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'الرمز' : 'Code') + '</span><input class="ba-in" name="milestoneCode" value="M' + (platformState.deliverables.length + 1) + '" maxlength="24" required></label>' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'المرحلة' : 'Phase') + '</span><select class="pl-select" name="phase"><option value="discovery">Discovery</option><option value="identity" selected>Identity</option><option value="production">Production</option><option value="launch">Launch</option></select></label>' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'الإصدار' : 'Version') + '</span><input class="ba-in" name="version" value="v1.0" maxlength="24"></label>' +
                '</div>' +
                '<div class="pl-form-2">' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'عنوان المخرج' : 'Deliverable title') + '</span><input class="ba-in" name="title" required maxlength="140" placeholder="' + (isAr ? 'مثال: دليل الهوية البصرية الكامل' : 'e.g. Visual Identity & Guidelines') + '"></label>' +
                  '<label class="ba-field"><span class="cap">' + (isAr ? 'تاريخ الاستحقاق' : 'Due date') + '</span><input class="ba-in" type="date" name="dueDate" value="2027-02-15"></label>' +
                '</div>' +
                '<label class="ba-field"><span class="cap">' + (isAr ? 'ملخص المراجعة' : 'Review summary') + '</span><input class="ba-in" name="summary" maxlength="600" placeholder="' + (isAr ? 'وصف مختصر لما سيراجعه العميل ويوقّع عليه...' : 'Brief description of what stakeholders should review & approve...') + '"></label>' +
                '<div class="pl-actions">' +
                  '<button class="est-ctrl-btn is-active-dark" type="submit"' + (!live ? ' disabled' : '') + '>' + (isAr ? 'نشر المخرج للمراجعة' : 'Publish deliverable for sign-off') + '</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="margin-top:28px" id="plAccountMount"></div>' +
        '</div>';
    } else if (platformState.tab === 'export') {
      bodyHtml = '<div class="pl-section"><div id="plExportMount"></div></div>';
    }

    unmountPlatformCharts(root);
    unmountTenantAccountPanel(root);
    unmountTenantBrandExport(root);
    root.innerHTML = authBarHtml + kpisHtml + tabsHtml + feedbackHtml + bodyHtml;
    wirePlatformEvents(root);
    if (platformState.tab === 'analytics') mountPlatformCharts(root);
    if (platformState.tab === 'portal_admin') mountTenantAccountPanel(root);
    if (platformState.tab === 'export') mountTenantBrandExport(root);
  }

  function wirePlatformEvents(root) {
    var api = fb();
    var t = activeTenant();
    var integ = activeIntegration();

    var signInBtn = $('#plSignInBtn', root);
    if (signInBtn) {
      signInBtn.addEventListener('click', function () {
        if (!api) return;
        platformState.error = '';
        api.signInWithGoogle().catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    var signOutBtn = $('#plSignOutBtn', root);
    if (signOutBtn) {
      signOutBtn.addEventListener('click', function () {
        if (!api) return;
        platformState.notice = '';
        platformState.error = '';
        api.signOutUser().catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    var seedBtn = $('#plSeedBtn', root);
    if (seedBtn) {
      seedBtn.addEventListener('click', function () {
        if (!api || !platformState.user) return;
        seedBtn.disabled = true;
        seedBtn.textContent = 'Seeding workspaces\u2026';
        platformState.error = '';
        api.seedSampleTenants().then(function (created) {
          platformState.notice = 'Loaded ' + created.length + ' sample multi-tenant workspaces with EEMP integration configs.';
          return refreshPlatformWorkspace(created[0] ? created[0].id : '');
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    $$('[data-pltab]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        platformState.tab = btn.getAttribute('data-pltab');
        platformState.notice = '';
        platformState.error = '';
        renderPlatformContent(root);
      });
    });

    $$('[data-select-tenant]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectTenant(btn.getAttribute('data-select-tenant'));
      });
    });

    // Provision new tenant
    var createForm = $('#plCreateTenantForm', root);
    if (createForm) {
      createForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!api || !platformState.user) return;
        var fd = new FormData(createForm);
        platformState.error = '';
        platformState.notice = 'Provisioning tenant workspace\u2026';
        renderPlatformContent(root);
        api.createTenant({
          name: fd.get('name'),
          slug: fd.get('slug'),
          specialty: fd.get('specialty'),
          primaryCity: fd.get('primaryCity'),
          secondaryCity: fd.get('secondaryCity'),
          plan: fd.get('plan'),
          eempOrgId: fd.get('eempOrgId'),
          accentColor: fd.get('accentColor')
        }).then(function (created) {
          platformState.notice = 'Provisioned "' + created.name + '" and initialized default EEMP connector.';
          return refreshPlatformWorkspace(created.id);
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          platformState.notice = '';
          renderPlatformContent(root);
        });
      });
    }

    // Edit active tenant branding & routing
    var editForm = $('#plEditTenantForm', root);
    if (editForm && hasLiveTenant()) {
      editForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!api) return;
        var fd = new FormData(editForm);
        platformState.error = '';
        api.updateTenant(t.id, {
          name: fd.get('name'),
          specialty: fd.get('specialty'),
          tagline: fd.get('tagline'),
          primaryCity: fd.get('primaryCity'),
          secondaryCity: fd.get('secondaryCity'),
          accentColor: fd.get('accentColor'),
          customDomain: fd.get('customDomain'),
          plan: fd.get('plan'),
          status: fd.get('status'),
          eempOrgId: fd.get('eempOrgId')
        }).then(function () {
          platformState.notice = 'Saved white-label identity & routing tokens for "' + fd.get('name') + '".';
          return refreshPlatformWorkspace(t.id);
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    var delTenantBtn = $('#plDeleteTenantBtn', root);
    if (delTenantBtn && hasLiveTenant()) {
      delTenantBtn.addEventListener('click', function () {
        if (!api) return;
        if (!delTenantBtn.hasAttribute('data-confirm')) {
          delTenantBtn.setAttribute('data-confirm', '1');
          delTenantBtn.textContent = 'Confirm delete workspace';
          return;
        }
        api.deleteTenant(t.id).then(function () {
          platformState.notice = 'Deleted workspace "' + t.name + '".';
          return refreshPlatformWorkspace('');
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    // Tenant RBAC
    var addMemForm = $('#plAddMemberForm', root);
    if (addMemForm && hasLiveTenant()) {
      addMemForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!api) return;
        var fd = new FormData(addMemForm);
        api.addMember(t.id, {
          displayName: fd.get('displayName'),
          userId: fd.get('userId'),
          role: fd.get('role')
        }).then(function () {
          platformState.notice = 'Added collaborator to ' + t.name + '.';
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    $$('[data-toggle-member]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.updateMember(t.id, btn.getAttribute('data-toggle-member'), {
          status: btn.getAttribute('data-next-status')
        }).then(function () {
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    $$('[data-del-member]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.removeMember(t.id, btn.getAttribute('data-del-member')).then(function () {
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    // EEMP Integration tab toggles & form
    var selectedMods = (integ.enabledModules || []).slice();
    var selectedHooks = (integ.webhookEvents || []).slice();

    $$('[data-eemp-mod]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-eemp-mod');
        var idx = selectedMods.indexOf(id);
        if (idx > -1) selectedMods.splice(idx, 1);
        else selectedMods.push(id);
        btn.classList.toggle('is-on', idx < 0);
        btn.setAttribute('aria-pressed', idx < 0 ? 'true' : 'false');
      });
    });

    $$('[data-eemp-hook]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-eemp-hook');
        var idx = selectedHooks.indexOf(id);
        if (idx > -1) selectedHooks.splice(idx, 1);
        else selectedHooks.push(id);
        btn.classList.toggle('is-on', idx < 0);
        btn.setAttribute('aria-pressed', idx < 0 ? 'true' : 'false');
      });
    });

    var eempForm = $('#plEempForm', root);
    if (eempForm) {
      eempForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!api || !hasLiveTenant()) return;
        var fd = new FormData(eempForm);
        platformState.error = '';
        api.saveIntegration(t.id, {
          eempBaseUrl: fd.get('eempBaseUrl'),
          eempWorkspaceKey: fd.get('eempWorkspaceKey'),
          environment: fd.get('environment'),
          syncMode: fd.get('syncMode'),
          syncHealth: fd.get('syncHealth'),
          defaultPipelineStage: fd.get('defaultPipelineStage'),
          utmSource: fd.get('utmSource'),
          autoSyncBriefs: eempForm.elements.autoSyncBriefs.checked,
          enabledModules: selectedMods,
          webhookEvents: selectedHooks,
          lastSyncedAt: integ.lastSyncedAt || new Date().toISOString()
        }).then(function () {
          platformState.notice = 'Saved EEMP integration rules for ' + t.name + '.';
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    var testDispatchBtn = $('#plTestDispatchBtn', root);
    if (testDispatchBtn) {
      testDispatchBtn.addEventListener('click', function () {
        testDispatchBtn.disabled = true;
        testDispatchBtn.textContent = 'Verifying handshake\u2026';
        platformState.error = '';
        var fd = eempForm ? new FormData(eempForm) : null;
        fetch('/api/eemp/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantSlug: t.slug || 'eemp-brand-studio',
            tenantName: t.name || 'EEMP Brand Studio',
            eempOrgId: t.eempOrgId || '',
            eempWorkspaceKey: fd ? fd.get('eempWorkspaceKey') : integ.eempWorkspaceKey,
            environment: fd ? fd.get('environment') : integ.environment,
            eempBaseUrl: fd ? fd.get('eempBaseUrl') : integ.eempBaseUrl,
            eventType: 'connection.verified',
            targetModule: selectedMods[0] || 'brief_pipeline',
            pipelineStage: fd ? fd.get('defaultPipelineStage') : integ.defaultPipelineStage,
            utmSource: fd ? fd.get('utmSource') : integ.utmSource,
            payload: { enabledModules: selectedMods, webhookEvents: selectedHooks }
          })
        }).then(function (res) {
          return res.json().then(function (data) {
            if (!res.ok) throw new Error(data && data.error ? data.error : 'Verification failed.');
            return data;
          });
        }).then(function (receipt) {
          platformState.lastReceipt = receipt;
          platformState.notice = receipt.note + ' (' + receipt.signaturePreview + ')';
          if (api && hasLiveTenant()) {
            return api.recordSyncLog(t.id, {
              eventType: 'connection.verified',
              targetModule: selectedMods[0] || 'brief_pipeline',
              payloadSummary: receipt.note,
              httpStatus: receipt.httpStatus,
              eempRef: receipt.eempRef
            }).then(function () { return loadTenantDetails(t.id); });
          }
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
        }).finally(function () {
          renderPlatformContent(root);
        });
      });
    }

    var copySnippetBtn = $('#plCopySnippetBtn', root);
    if (copySnippetBtn) {
      copySnippetBtn.addEventListener('click', function () {
        var code = $('#plSnippetCode', root);
        if (code && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code.textContent).then(function () {
            copySnippetBtn.textContent = 'Copied';
            setTimeout(function () { copySnippetBtn.textContent = 'Copy snippet'; }, 2000);
          });
        }
      });
    }

    // Pipeline brief actions
    $$('[data-approve-brief]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        var bid = btn.getAttribute('data-approve-brief');
        var b = platformState.briefs.filter(function (x) { return x.id === bid; })[0];
        api.updateBriefStatus(t.id, bid, 'approved', b ? b.eempRecordId : '').then(function () {
          platformState.notice = 'Brief approved and ready for EEMP campaign push.';
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    $$('[data-push-brief]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        var bid = btn.getAttribute('data-push-brief');
        var b = platformState.briefs.filter(function (x) { return x.id === bid; })[0];
        if (!b) return;
        btn.disabled = true;
        btn.textContent = 'Syncing\u2026';
        var evType = b.source === 'scope_estimator' ? 'scope.synced' : 'brief.synced';
        var mod = b.source === 'scope_estimator' ? 'scope_billing' : 'campaign_builder';
        dispatchEempSync(evType, mod, {
          briefId: b.id,
          title: b.title,
          clientCompany: b.clientCompany,
          disciplines: b.disciplines,
          deliverables: b.deliverables,
          budgetTier: b.budgetTier,
          timelineLabel: b.timelineLabel
        }).then(function (receipt) {
          platformState.lastReceipt = receipt;
          return Promise.all([
            api.updateBriefStatus(t.id, b.id, 'synced', receipt.eempRef),
            api.recordSyncLog(t.id, {
              eventType: evType,
              targetModule: mod,
              payloadSummary: 'Synced "' + b.title + '" (' + (b.clientCompany || 'workspace') + ') to EEMP.',
              httpStatus: receipt.httpStatus,
              eempRef: receipt.eempRef
            })
          ]).then(function () {
            platformState.notice = 'Pushed "' + b.title + '" to EEMP (' + receipt.eempRef + ').';
            return loadTenantDetails(t.id);
          });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
        }).finally(function () {
          renderPlatformContent(root);
        });
      });
    });

    $$('[data-del-brief]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.deleteBrief(t.id, btn.getAttribute('data-del-brief')).then(function () {
          platformState.notice = 'Removed brief from workspace.';
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    // Portal stakeholder invites & deliverables admin
    var inviteForm = $('#plInviteStakeholderForm', root);
    if (inviteForm && hasLiveTenant()) {
      inviteForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!api) return;
        var fd = new FormData(inviteForm);
        platformState.error = '';
        api.createPortalInvite(t.id, t.name, {
          stakeholderName: fd.get('stakeholderName'),
          stakeholderEmail: fd.get('stakeholderEmail'),
          stakeholderRole: fd.get('stakeholderRole')
        }).then(function (created) {
          platformState.notice = (curLang() === 'ar' ? 'تم إنشاء دعوة بوابة العميل: ' : 'Created Client Portal invite: ') + created.inviteCode;
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    $$('[data-copy-invite]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var code = btn.getAttribute('data-copy-invite');
        var url = location.origin + location.pathname + '#portal/' + code;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            btn.textContent = curLang() === 'ar' ? 'تم النسخ' : 'Copied';
            setTimeout(function () { btn.textContent = curLang() === 'ar' ? 'نسخ الرابط' : 'Copy link'; }, 2000);
          });
        }
      });
    });

    $$('[data-toggle-invite]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.updatePortalInvite(
          btn.getAttribute('data-toggle-invite'),
          { status: btn.getAttribute('data-next-status') },
          t.id,
          btn.getAttribute('data-claimed-uid') || ''
        ).then(function () {
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    $$('[data-del-invite]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.deletePortalInvite(
          btn.getAttribute('data-del-invite'),
          t.id,
          btn.getAttribute('data-claimed-uid') || ''
        ).then(function () {
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    var seedDelivsBtn = $('#plSeedDelivsBtn', root);
    if (seedDelivsBtn && hasLiveTenant()) {
      seedDelivsBtn.addEventListener('click', function () {
        if (!api) return;
        seedDelivsBtn.disabled = true;
        api.seedSampleDeliverables(t.id).then(function (list) {
          platformState.notice = (curLang() === 'ar' ? 'تم نشر ' : 'Published ') + list.length + (curLang() === 'ar' ? ' مراحل نموذجية في بوابة العملاء.' : ' sample milestones to the Client Portal.');
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    var createDelivForm = $('#plCreateDelivForm', root);
    if (createDelivForm && hasLiveTenant()) {
      createDelivForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!api) return;
        var fd = new FormData(createDelivForm);
        api.createDeliverable(t.id, {
          milestoneCode: fd.get('milestoneCode'),
          phase: fd.get('phase'),
          version: fd.get('version'),
          title: fd.get('title'),
          dueDate: fd.get('dueDate'),
          summary: fd.get('summary'),
          status: 'in_review'
        }).then(function () {
          platformState.notice = curLang() === 'ar' ? 'تم نشر المخرج في بوابة العملاء.' : 'Published deliverable to Client Portal.';
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    }

    $$('[data-review-deliv]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.updateDeliverable(t.id, btn.getAttribute('data-review-deliv'), { status: 'in_review' }).then(function () {
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });

    $$('[data-del-deliv]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!api || !hasLiveTenant()) return;
        api.deleteDeliverable(t.id, btn.getAttribute('data-del-deliv')).then(function () {
          return loadTenantDetails(t.id).then(function () { renderPlatformContent(root); });
        }).catch(function (err) {
          platformState.error = parseFirebaseErr(err);
          renderPlatformContent(root);
        });
      });
    });
  }

  /* ================= ROUTER ================= */
  function parse() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (!h || h === 'home') return { name: 'home' };
    if (h === 'work') return { name: 'work' };
    if (h === 'about' || h === 'studio') return { name: 'about' };
    if (h === 'lab' || h === 'creative' || h === 'layers' || h === 'video') return { name: 'lab' };
    if (h === 'portal' || h === 'client-portal') return { name: 'portal', inviteCode: '' };
    var pm = h.match(/^portal\/([A-Za-z0-9_-]+)$/);
    if (pm) return { name: 'portal', inviteCode: pm[1] };
    if (h === 'platform' || h === 'tenants' || h === 'eemp') return { name: 'platform' };
    if (h === 'journal') return { name: 'journal' };
    var jm = h.match(/^journal\/([\w-]+)$/);
    if (jm) return { name: 'journal', slug: jm[1] };
    if (h === 'contact') return { name: 'contact' };
    var m = h.match(/^case\/([\w-]+)$/);
    if (m) {
      var p = S.PROJECTS.filter(function (x) { return x.slug === m[1]; })[0];
      return p ? { name: 'case', p: p } : { name: 'work' };
    }
    return null;
  }
  function routeLabel(r) {
    if (r.name === 'home') return [tr('navHome'), activeTenant().name];
    if (r.name === 'work') return [tr('workLabel'), tr('navWork')];
    if (r.name === 'about') return [tr('navAbout'), tr('estLabel')];
    if (r.name === 'lab') return [tr('labLabel'), tr('navLab')];
    if (r.name === 'portal') return [tr('portalLabel'), tr('navPortal')];
    if (r.name === 'platform') return [tr('platformLabel'), tr('navPlatform')];
    if (r.name === 'journal') return [tr('journalLabel'), tr('navJournal')];
    if (r.name === 'contact') return [tr('navContact'), tr('startBrief')];
    return ['Case ' + pad(S.PROJECTS.indexOf(r.p) + 1), r.p.client];
  }
  function routeTitle(r) {
    var l = r.name === 'case' ? r.p.client + ' \u2014 ' + r.p.title : {
      home: curLang() === 'ar' ? 'استوديو العلامات التجارية لمنصة EEMP' : 'Multi-Tenant Brand Studio for EEMP',
      work: tr('navWork'),
      about: tr('navAbout'),
      lab: tr('labLabel'),
      portal: tr('portalLabel'),
      platform: tr('platformLabel'),
      journal: tr('navJournal'),
      contact: tr('navContact')
    }[r.name];
    return activeTenant().name.toUpperCase() + ' \u2014 ' + l;
  }

  var hooks = [], cleanups = [], darkEls = [], curRoute = null, revealIO = null;
  var INIT = {};

  function mount(r) {
    cleanups.forEach(function (f) { try { f(); } catch (e) { /* noop */ } });
    cleanups = []; hooks = []; setHover(null);
    curRoute = r;
    applyTenantBranding();
    view.innerHTML = T[r.name](r) + footer();
    document.title = routeTitle(r);
    document.body.setAttribute('data-route', r.name);
    $$('[data-nav]').forEach(function (a) {
      var n = a.getAttribute('data-nav');
      a.classList.toggle('is-on', n === r.name || (n === 'work' && r.name === 'case'));
    });
    window.scrollTo(0, 0);
    darkEls = $$('[data-dark]', view);
    P.hydrate(view);
    if (INIT[r.name]) INIT[r.name](r);
    initCommon();
    tickClocks(true);
    forceHooks = true;
  }

  function startReveals() {
    if (revealIO) revealIO.disconnect();
    var els = $$('.lt, [data-rv], .plate, .rule, [data-count]', view).filter(function (el) { return !el.hasAttribute('data-manual') && !el.classList.contains('in'); });
    if (RM || !('IntersectionObserver' in window)) { els.forEach(inEl); return; }
    revealIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { inEl(e.target); revealIO.unobserve(e.target); } });
    }, { rootMargin: '0px 0px 0px 0px', threshold: 0 });
    els.forEach(function (el) { revealIO.observe(el); });
  }
  function inEl(el) {
    el.classList.add('in');
    if (el.hasAttribute('data-count')) countUp(el);
  }
  function countUp(el) {
    var n = +el.getAttribute('data-count');
    var fmt = function (v) { return v >= 1000 ? v.toLocaleString('en-US') : String(v); };
    if (RM) { el.textContent = fmt(n); return; }
    var t0 = performance.now(), D = 1600;
    (function f(t) {
      var k = Math.min(1, (t - t0) / D), e = k < 0.5 ? 16 * Math.pow(k, 5) : 1 - Math.pow(-2 * k + 2, 5) / 2;
      el.textContent = fmt(Math.round(n * e));
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  var first = true, busy = false, pending = false;
  function go() {
    var r = parse();
    if (!r) {
      if (!first) return;
      r = { name: 'home' };
    }
    closeMenu();
    if (first) {
      first = false;
      mount(r);
      if (RM) { curtain.className = 'curtain'; document.body.classList.remove('is-loading'); startReveals(); return; }
      curtainL.innerHTML = '<span class="disp lt" id="cLt">' + split('EEMP Brand Studio') + '</span>';
      requestAnimationFrame(function () { var c = $('#cLt'); if (c) c.classList.add('in'); });
      setTimeout(function () {
        curtain.classList.add('anim-out');
        document.body.classList.remove('is-loading');
        setTimeout(startReveals, 140);
        setTimeout(function () { curtain.className = 'curtain'; }, 940);
      }, 760);
      return;
    }
    if (busy) { pending = true; return; }
    if (RM) { mount(r); startReveals(); return; }
    busy = true;
    var lab = routeLabel(r);
    curtainL.innerHTML = '<span class="disp lt" id="cLt"><span class="lbl-inline paren">' + esc(lab[0]) + '</span> ' + split(lab[1]) + '</span>';
    curtain.className = 'curtain';
    void curtain.offsetWidth;
    curtain.classList.add('anim-in');
    requestAnimationFrame(function () { var c = $('#cLt'); if (c) c.classList.add('in'); });
    setTimeout(function () {
      mount(r);
      setTimeout(function () {
        curtain.classList.add('anim-out');
        setTimeout(startReveals, 140);
        setTimeout(function () {
          curtain.className = 'curtain'; busy = false;
          if (pending) { pending = false; var nr = parse(); if (nr && (nr.name !== curRoute.name || nr.p !== curRoute.p || nr.slug !== curRoute.slug)) go(); }
        }, 940);
      }, 240);
    }, 920);
  }

  /* ================= COMMON BEHAVIOUR ================= */
  function initCommon() {
    var topBtn = $('[data-top]', view);
    if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
  }

  /* ---------- hover: cursor label, floating preview, magnetic ---------- */
  var hoverEl = null, curOn = false, floatOn = false;
  var mx = window.innerWidth / 2, my = window.innerHeight / 2, cx = mx, cy = my, fx = mx, fy = my;

  function resetMag(el) {
    if (!el) return;
    var pl = $('.plate', el); if (!pl) return;
    pl.classList.remove('zoom');
    var img = $('img', pl); if (img) { img.style.removeProperty('--mx'); img.style.removeProperty('--my'); }
  }
  function setHover(el) {
    if (el === hoverEl) return;
    resetMag(hoverEl);
    hoverEl = el;
    if (!el || !FINE) { cur.classList.remove('is-on'); floatEl.classList.remove('is-on'); curOn = floatOn = false; return; }
    var ix = el.closest('.ix');
    var indexMode = ix && ix.getAttribute('data-view') === 'index' && el.classList.contains('it');
    var fl = indexMode ? el.getAttribute('data-media') : el.getAttribute('data-float');
    if (fl) {
      floatImg.src = P.render(fl, 1.25);
      if (!floatOn) { fx = mx; fy = my; }
      floatEl.classList.add('is-on'); floatOn = true;
    } else { floatEl.classList.remove('is-on'); floatOn = false; }
    var lab = el.getAttribute('data-cur');
    if (lab && !indexMode) {
      curT.textContent = lab;
      cur.classList.toggle('on-dark', !!el.closest('[data-dark]'));
      if (!curOn) { cx = mx; cy = my; }
      cur.classList.add('is-on'); curOn = true;
    } else { cur.classList.remove('is-on'); curOn = false; }
    if (!indexMode && (el.classList.contains('it') || el.classList.contains('hs-it'))) { var pl = $('.plate', el); if (pl) pl.classList.add('zoom'); }
  }
  document.addEventListener('pointerover', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-cur],[data-float]') : null;
    setHover(t);
  });
  document.addEventListener('pointerleave', function () { setHover(null); });
  var magEl = null;
  document.addEventListener('pointermove', function (e) {
    mx = e.clientX; my = e.clientY;
    if (hoverEl && FINE && (hoverEl.classList.contains('it') || hoverEl.classList.contains('hs-it'))) {
      var ix = hoverEl.closest('.ix');
      if (!(ix && ix.getAttribute('data-view') === 'index')) {
        var pl = $('.plate', hoverEl), img = pl && $('img', pl);
        if (img) {
          var r = pl.getBoundingClientRect();
          var dx = clamp((mx - (r.left + r.width / 2)) / r.width, -0.5, 0.5), dy = clamp((my - (r.top + r.height / 2)) / r.height, -0.5, 0.5);
          img.style.setProperty('--mx', (dx * 20).toFixed(1) + 'px'); img.style.setProperty('--my', (dy * 20).toFixed(1) + 'px');
        }
      }
    }
    var m = e.target && e.target.closest ? e.target.closest('[data-mag]') : null;
    if (magEl && magEl !== m) { magEl.style.transform = ''; magEl = null; }
    if (m && FINE) {
      magEl = m;
      var rr = m.getBoundingClientRect();
      m.style.transform = 'translate3d(' + ((mx - rr.left - rr.width / 2) * 0.22).toFixed(1) + 'px,' + ((my - rr.top - rr.height / 2) * 0.32).toFixed(1) + 'px,0)';
    }
  }, { passive: true });

  /* ---------- frame loop ---------- */
  var lastY = -1, forceHooks = true;
  function frame() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (y !== lastY || forceHooks) {
      lastY = y; forceHooks = false;
      var vh = window.innerHeight;
      var hd = false, ld = false;
      for (var i = 0; i < darkEls.length; i++) {
        var r = darkEls[i].getBoundingClientRect();
        if (r.top <= 30 && r.bottom >= 30) hd = true;
        if (r.top <= vh - 22 && r.bottom >= vh - 22) ld = true;
      }
      hdr.classList.toggle('on-dark', hd || menu.classList.contains('is-open'));
      ledger.classList.toggle('on-dark', ld);
      var ftEl = $('.ft', view);
      ledger.classList.toggle('is-hidden', !!(ftEl && ftEl.getBoundingClientRect().top < vh - 16));
      var max = Math.max(1, document.documentElement.scrollHeight - vh);
      progEl.textContent = pad(Math.round(clamp(y / max, 0, 1) * 100), 3);
      for (var k = 0; k < hooks.length; k++) hooks[k](y, vh);
    }
    if (curOn) { cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22; cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; }
    if (floatOn) {
      fx += (mx - fx) * 0.14; fy += (my - fy) * 0.14;
      var fw = floatEl.offsetWidth, fh = floatEl.offsetHeight;
      var x = fx + 32, yy = fy - fh / 2;
      if (x + fw > window.innerWidth - 12) x = fx - fw - 32;
      yy = clamp(yy, 12, window.innerHeight - fh - 12);
      floatEl.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + yy.toFixed(1) + 'px,0)';
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', function () { forceHooks = true; });

  /* ---------- FLIP ---------- */
  function flip(groups, mutate, opts) {
    opts = opts || {};
    var all = [];
    groups.forEach(function (g) { g.els.forEach(function (el, i) { all.push({ el: el, scale: g.scale, i: i, f: el.getBoundingClientRect() }); }); });
    mutate();
    if (RM) return;
    var dur = opts.dur || 1000, st = opts.stagger == null ? 18 : opts.stagger;
    all.forEach(function (o) {
      var el = o.el;
      if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') { o.skip = true; return; }
      var l = el.getBoundingClientRect(), f = o.f;
      if (!f.width || !f.height || !l.width || !l.height) { o.skip = true; return; }
      var dx = f.left - l.left, dy = f.top - l.top;
      var sx = o.scale ? f.width / l.width : 1, sy = o.scale ? f.height / l.height : 1;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) { o.skip = true; return; }
      el.style.transition = 'none';
      el.style.transformOrigin = '0 0';
      el.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + sx + ',' + sy + ')';
    });
    void document.body.offsetWidth;
    all.forEach(function (o) {
      if (o.skip) return;
      o.el.style.transition = 'transform ' + dur + 'ms cubic-bezier(.84,0,.16,1) ' + (o.i * st) + 'ms';
      o.el.style.transform = '';
    });
    setTimeout(function () {
      all.forEach(function (o) { o.el.style.transition = ''; o.el.style.transformOrigin = ''; o.el.style.transform = ''; });
    }, dur + all.length * st + 60);
  }
  function anchored(section, fn) {
    var t0 = section.getBoundingClientRect().top;
    fn();
    var t1 = section.getBoundingClientRect().top;
    if (Math.abs(t1 - t0) > 1) window.scrollBy(0, t1 - t0);
  }

  /* ================= ROUTE INITIALISERS ================= */
  INIT.home = function () {
    var track = $('#hsTrack');
    hooks.push(function (y) { if (!isMobile()) track.style.transform = 'translate3d(' + (-y * 0.42).toFixed(1) + 'px,0,0)'; });

    var ix = $('#ix'), list = $('#ixList'), items = $$('.it', list);
    var state = { v: 'salon', f: 'All' };
    function visible() { return items.filter(function (it) { return !it.classList.contains('is-hidden'); }); }
    function layout() {
      visible().forEach(function (it, i) {
        var s = SALON[i % SALON.length];
        it.style.setProperty('--c', s.c); it.style.setProperty('--ar', s.ar); it.style.setProperty('--mt', s.mt);
        it.style.setProperty('--mmt', i % 2 ? '16vw' : '0vw'); it.style.setProperty('--mar', i % 2 ? '3 / 4' : '4 / 5');
        it.style.setProperty('--sar', STRIP_AR[i % STRIP_AR.length]);
        it.setAttribute('data-sp', s.sp);
      });
    }
    layout();
    function groups(vis) {
      return [
        { els: vis.map(function (it) { return $('.it-plate', it); }), scale: true },
        { els: vis.map(function (it) { return $('.it-title', it); }), scale: false },
        { els: vis.map(function (it) { return $('.it-client', it); }), scale: false }
      ];
    }
    function setView(v) {
      if (v === state.v) return;
      state.v = v;
      $$('.ix-views .ix-btn', ix).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v') === v); });
      var vis = visible();
      setHover(null);
      flip(groups(vis), function () {
        anchored(ix, function () {
          ix.setAttribute('data-view', v);
          list.scrollLeft = 0;
          vis.forEach(function (it) { it.classList.remove('is-fresh'); void it.offsetWidth; it.classList.add('is-fresh'); });
          $$('.it-plate img', list).forEach(function (img) { img.style.removeProperty('--py'); });
        });
      });
      setTimeout(function () { visible().forEach(function (it) { var p = $('.it-plate', it); if (!p.classList.contains('in')) { var r = p.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth) p.classList.add('in'); } }); }, 60);
      forceHooks = true;
    }
    var filterTimer = null;
    cleanups.push(function () { clearTimeout(filterTimer); });
    function setFilter(f) {
      if (f === state.f) return;
      state.f = f;
      clearTimeout(filterTimer);
      $$('.ix-filters .ix-btn', ix).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-f') === f); });
      var match = function (it) { return f === 'All' || it.getAttribute('data-d').split(',').indexOf(f) > -1; };
      items.forEach(function (it) { if (match(it)) it.classList.remove('is-out'); });
      var leaving = items.filter(function (it) { return !it.classList.contains('is-hidden') && !match(it); });
      var entering = items.filter(function (it) { return it.classList.contains('is-hidden') && match(it); });
      leaving.forEach(function (it) { it.classList.add('is-out'); });
      setHover(null);
      filterTimer = setTimeout(function () {
        if (state.f !== f) return;
        var stay = visible().filter(function (it) { return leaving.indexOf(it) < 0; });
        flip(groups(stay), function () {
          anchored(ix, function () {
            leaving.forEach(function (it) { it.classList.add('is-hidden'); it.classList.remove('is-out'); });
            entering.forEach(function (it) { it.classList.remove('is-hidden'); var p = $('.it-plate', it); p.classList.remove('in'); it.style.opacity = '0'; });
            layout();
          });
        });
        entering.forEach(function (it, i) {
          setTimeout(function () {
            if (state.f !== f) return;
            it.style.transition = 'opacity 600ms cubic-bezier(.65,.07,.075,.95)'; it.style.opacity = '1';
            var p = $('.it-plate', it); P.paint($('img', p)); p.classList.add('in');
            setTimeout(function () { it.style.transition = ''; it.style.opacity = ''; }, 700);
          }, 380 + i * 90);
        });
        forceHooks = true;
      }, leaving.length ? 320 : 0);
    }
    ix.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-v')) setView(b.getAttribute('data-v'));
      if (b.hasAttribute('data-f')) setFilter(b.getAttribute('data-f'));
    });
    list.addEventListener('scroll', function () {
      if (state.v !== 'strip') return;
      visible().forEach(function (it) { var p = $('.it-plate', it); if (!p.classList.contains('in')) { var r = p.getBoundingClientRect(); if (r.left < window.innerWidth) { P.paint($('img', p)); p.classList.add('in'); } } });
    }, { passive: true });
    hooks.push(function (y, vh) {
      if (state.v !== 'salon' || RM) return;
      visible().forEach(function (it) {
        var p = $('.it-plate', it), r = p.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var prog = (r.top + r.height / 2 - vh / 2) / vh;
        var amp = Math.min(r.height * 0.05, 30);
        $('img', p).style.setProperty('--py', clamp(-prog * amp * 2 * (+it.getAttribute('data-sp') || 1), -amp, amp).toFixed(1) + 'px');
      });
    });

    var md = $('#md'), tabs = $$('.md-tab', md), plates = $$('.md-stage .plate', md), body = $('#mdBody'), curTab = 0;
    function setTab(i) {
      if (i === curTab) return;
      var prev = curTab; curTab = i;
      tabs.forEach(function (t, k) { t.classList.remove('is-on'); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      void md.offsetWidth;
      tabs[i].classList.add('is-on');
      plates.forEach(function (p, k) { p.classList.remove('is-prev'); if (k !== i && k !== prev) p.classList.remove('is-on'); });
      plates[prev].classList.remove('is-on'); plates[prev].classList.add('is-prev');
      P.paint($('img', plates[i]));
      plates[i].classList.add('is-on', 'in');
      setTimeout(function () { plates[prev].classList.remove('is-prev'); }, 1000);
      body.innerHTML = '<p class="st" data-rv>' + S.METHOD[i].body + '</p>';
      requestAnimationFrame(function () { requestAnimationFrame(function () { var p = $('p', body); if (p) p.classList.add('in'); }); });
    }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { setTab(k); });
      if (!RM) $('.md-tab-bar', t).addEventListener('animationend', function () { if (t.classList.contains('is-on')) setTab((k + 1) % tabs.length); });
    });
    md.addEventListener('pointerenter', function () { md.classList.add('is-paused'); });
    md.addEventListener('pointerleave', function () { md.classList.remove('is-paused'); });
    S.METHOD.forEach(function (m) { P.render(m.media, 1.25); });
  };

  INIT.work = function () {
    var list = $('#wkList'), rows = $$('.wk-row', list), stage = $$('.wk-stage .plate'), nEl = $('#wkN'), cEl = $('#wkC');
    var active = null, state = { f: 'All', s: 'new' };
    function vis() { return rows.filter(function (r) { return !r.classList.contains('is-hidden'); }); }
    function setActive(slug) {
      if (slug === active) return;
      var prev = active; active = slug;
      rows.forEach(function (r) { r.classList.toggle('is-on', r.getAttribute('data-slug') === slug); });
      list.classList.add('has-active');
      stage.forEach(function (p) {
        var s = p.getAttribute('data-slug');
        p.classList.remove('is-prev');
        if (s === prev) { p.classList.remove('is-on'); p.classList.add('is-prev'); }
        else if (s !== slug) p.classList.remove('is-on');
      });
      var on = stage.filter(function (p) { return p.getAttribute('data-slug') === slug; })[0];
      if (on) { P.paint($('img', on)); on.classList.add('is-on', 'in'); }
      var v = vis(), idx = v.map(function (r) { return r.getAttribute('data-slug'); }).indexOf(slug);
      var p = S.PROJECTS.filter(function (x) { return x.slug === slug; })[0];
      nEl.textContent = pad(idx + 1) + ' / ' + pad(v.length);
      cEl.textContent = p.client + ' \u2014 ' + p.year;
    }
    setActive(rows[0].getAttribute('data-slug'));
    rows.forEach(function (r) { r.addEventListener('pointerenter', function () { if (!isMobile()) setActive(r.getAttribute('data-slug')); }); });
    hooks.push(function (y, vh) {
      if (isMobile()) return;
      var best = null, bd = 1e9;
      vis().forEach(function (r) {
        var b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - vh * 0.45);
        if (d < bd) { bd = d; best = r; }
      });
      if (best && y > 40) setActive(best.getAttribute('data-slug'));
    });
    function apply() {
      var match = function (r) { return state.f === 'All' || r.getAttribute('data-d').split(',').indexOf(state.f) > -1; };
      var order = rows.slice().sort(function (a, b) {
        if (state.s === 'az') return $('.wk-row-t', a).textContent.localeCompare($('.wk-row-t', b).textContent);
        var d = (+b.getAttribute('data-y')) - (+a.getAttribute('data-y'));
        if (state.s === 'old') d = -d;
        return d || ((+a.getAttribute('data-i')) - (+b.getAttribute('data-i')));
      });
      flip([{ els: vis(), scale: false }], function () {
        order.forEach(function (r) { list.appendChild(r); r.classList.toggle('is-hidden', !match(r)); });
        rows = order;
      }, { dur: 1000, stagger: 24 });
      var firstRow = vis()[0];
      active = null;
      if (firstRow) setActive(firstRow.getAttribute('data-slug'));
      forceHooks = true;
    }
    $('.wk-bar').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-f')) { state.f = b.getAttribute('data-f'); $$('.wk-filters .ix-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); }); }
      if (b.hasAttribute('data-s')) { state.s = b.getAttribute('data-s'); $$('.wk-sort .ix-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); }); }
      apply();
    });
  };

  INIT['case'] = function (r) {
    var hero = $('#csHero .plate'), img = hero && $('img', hero);
    hooks.push(function (y, vh) {
      if (!img || RM) return;
      var b = hero.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      var amp = b.height * 0.06;
      img.style.setProperty('--py', clamp((vh / 2 - (b.top + b.height / 2)) * 0.12, -amp, amp).toFixed(1) + 'px');
    });
    if (!r.p.deep) return;
    var content = $('#csContent'), chs = $$('.cs-ch', content), btns = $$('.cs-rail [data-go]'), rail = $('#railP');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = chs[+b.getAttribute('data-go')];
        window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 110, behavior: RM ? 'auto' : 'smooth' });
      });
    });
    hooks.push(function (y, vh) {
      var c = content.getBoundingClientRect();
      var p = clamp((vh * 0.4 - c.top) / Math.max(1, c.height), 0, 1);
      rail.style.setProperty('--p', p.toFixed(3));
      var on = 0;
      chs.forEach(function (ch, i) { if (ch.getBoundingClientRect().top < vh * 0.45) on = i; });
      btns.forEach(function (b, i) { b.classList.toggle('is-on', i === on); });
    });
  };

  INIT.lab = function () {
    mountCreativeLab(view);
    cleanups.push(function () { unmountCreativeLab(view); });
  };

  INIT.portal = function (r) {
    mountClientPortal(view, r && r.inviteCode ? r.inviteCode : '');
    cleanups.push(function () { unmountClientPortal(view); });
  };

  INIT.platform = function () {
    var mountEl = $('#plMount', view);
    if (mountEl) renderPlatformContent(mountEl);
    cleanups.push(function () {
      unmountPlatformCharts(view);
      unmountTenantAccountPanel(view);
      unmountTenantBrandExport(view);
    });
  };

  INIT.about = function () {
    var man = $('#man'), parts = $$('.mw, .inl', man);
    hooks.push(function (y, vh) {
      var line = vh * 0.8;
      for (var i = 0; i < parts.length; i++) {
        var t = parts[i].getBoundingClientRect().top;
        var on = t < line;
        if (on !== parts[i].classList.contains('ink')) {
          parts[i].classList.toggle('ink', on);
          if (on && parts[i].classList.contains('inl')) P.paint($('img', parts[i]));
        }
      }
    });

    var jumpBtn = $('#jumpEstimator');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', function () {
        var el = $('#estimator');
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 84, behavior: RM ? 'auto' : 'smooth' });
      });
    }

    /* ---------- Scope & Timeline Estimator ---------- */
    var estSec = $('#estimator'), estSum = $('#estSummary');
    function syncEstButtons() {
      $$('.est-item', estSec).forEach(function (btn) {
        var on = estimatorSelection.ids.indexOf(btn.getAttribute('data-deliv')) > -1;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $$('[data-pace]', estSec).forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-pace') === estimatorSelection.pace);
      });
      $$('[data-market]', estSec).forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-market') === estimatorSelection.market);
      });
    }

    function renderEstimate() {
      var calc = calculateScope(estimatorSelection.ids, estimatorSelection.pace, estimatorSelection.market);
      if (!calc.items.length) {
        estSum.innerHTML =
          '<div class="est-card">' +
          '<div class="est-card-top"><span class="cap paren">Estimate ledger</span><span class="cap-r num">00 selected</span></div>' +
          '<p class="disp h3 est-empty-title">Select one or more deliverables to model your studio scope.</p>' +
          '<p class="est-note">Choose individual deliverables on the left or start from a typical commission preset above.</p>' +
          '</div>';
        return;
      }

      var totalPh = Math.max(1, calc.phases.discovery + calc.phases.craft + calc.phases.launch);
      var wDisc = Math.round((calc.phases.discovery / totalPh) * 100);
      var wCraft = Math.round((calc.phases.craft / totalPh) * 100);
      var wLaunch = Math.max(0, 100 - wDisc - wCraft);
      var weeksLabel = calc.minWeeks + '\u2013' + calc.maxWeeks + ' weeks';
      var budgetLabel = '$' + calc.minCost + 'k \u2013 $' + calc.maxCost + 'k';
      var paceNote = estimatorSelection.pace === 'accelerated' ? 'Accelerated sprint staffing (+15%)' : (estimatorSelection.pace === 'unhurried' ? 'Unhurried editorial cadence' : 'Standard two-workshop cadence');

      estSum.innerHTML =
        '<div class="est-card">' +
        '<div class="est-card-top"><span class="cap paren">Indicative ledger</span><span class="cap-r num">' + pad(calc.items.length) + ' deliverables \u00b7 ' + calc.disciplines.length + ' ' + (calc.disciplines.length === 1 ? 'practice' : 'practices') + '</span></div>' +
        '<div class="est-metrics">' +
        '<div class="est-metric"><span class="cap-r">Estimated timeline</span><span class="disp h2 num">' + calc.minWeeks + '\u2013' + calc.maxWeeks + '<small> wks</small></span></div>' +
        '<div class="est-metric"><span class="cap-r">Indicative investment</span><span class="disp h2 num">$' + calc.minCost + '\u2013' + calc.maxCost + '<small>k</small></span></div>' +
        '</div>' +
        '<div class="est-meta-line cap-r num">' + calc.teamCount + ' senior leads across Montreal &amp; Milan \u00b7 ' + paceNote + '</div>' +
        '<div class="est-phases">' +
        '<span class="cap">Phased schedule</span>' +
        '<div class="est-bar" aria-hidden="true">' +
        (calc.phases.discovery ? '<span class="est-bar-seg is-d" style="width:' + wDisc + '%"></span>' : '') +
        (calc.phases.craft ? '<span class="est-bar-seg is-c" style="width:' + wCraft + '%"></span>' : '') +
        (calc.phases.launch ? '<span class="est-bar-seg is-l" style="width:' + wLaunch + '%"></span>' : '') +
        '</div>' +
        '<div class="est-phase-rows">' +
        '<div class="est-phase-row"><span class="cap-r">I. Discovery &amp; Framing</span><span class="cap-r num">' + (calc.phases.discovery ? calc.phases.discovery + ' wks' : '\u2014') + '</span></div>' +
        '<div class="est-phase-row"><span class="cap-r">II. Design &amp; Material Craft</span><span class="cap-r num">' + (calc.phases.craft ? calc.phases.craft + ' wks' : '\u2014') + '</span></div>' +
        '<div class="est-phase-row"><span class="cap-r">III. Production &amp; Launch</span><span class="cap-r num">' + (calc.phases.launch ? calc.phases.launch + ' wks' : '\u2014') + '</span></div>' +
        '</div></div>' +
        '<div class="est-selected">' +
        '<span class="cap">Selected deliverables</span>' +
        '<ul class="est-selected-list">' +
        calc.items.map(function (it) { return '<li><span>' + esc(it.title) + '</span><span class="cap-r num">' + it.weeks + 'w</span></li>'; }).join('') +
        '</ul></div>' +
        '<div class="est-cta-wrap">' +
        '<div class="est-cta-row">' +
        '<button class="ab ab-pill" type="button" id="estCarryBtn" data-mag><span class="ab-t">Carry scope into brief</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
        '<button class="est-ctrl-btn" type="button" id="estSaveWsBtn">Save to workspace</button>' +
        '</div>' +
        '<span class="cap-r est-footnote" id="estSaveMsg">Pre-fills the Gemini brief assistant or saves to ' + esc(activeTenant().name) + '.</span>' +
        '</div>' +
        '</div>';

      var carryBtn = $('#estCarryBtn', estSum);
      if (carryBtn) {
        carryBtn.addEventListener('click', function () {
          estimatorCarry = {
            deliverables: calc.items.map(function (it) { return it.title; }),
            disciplines: calc.disciplines,
            pace: estimatorSelection.pace,
            market: estimatorSelection.market,
            weeksLabel: weeksLabel,
            budgetLabel: budgetLabel,
            budgetTier: calc.budgetTier
          };
          location.hash = '#contact';
        });
      }

      var saveBtn = $('#estSaveWsBtn', estSum);
      var saveMsg = $('#estSaveMsg', estSum);
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var api = fb();
          if (!api || !hasLiveTenant()) {
            if (saveMsg) saveMsg.textContent = 'Sign in and select a workspace in Platform to save estimates to Firestore.';
            return;
          }
          var t = activeTenant();
          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving\u2026';
          api.saveBrief(t.id, {
            title: 'Scope Estimate (' + calc.items.length + ' deliverables \u00b7 ' + weeksLabel + ')',
            clientCompany: t.name,
            summary: 'Modeled ' + calc.items.length + ' deliverables across ' + calc.disciplines.join(', ') + ' (' + budgetLabel + ', ' + estimatorSelection.pace + ' cadence).',
            positioningAngle: 'Phased schedule: Discovery ' + calc.phases.discovery + 'w, Craft ' + calc.phases.craft + 'w, Launch ' + calc.phases.launch + 'w.',
            disciplines: calc.disciplines,
            deliverables: calc.items.map(function (it) { return it.title; }),
            timelineLabel: weeksLabel,
            budgetTier: calc.budgetTier,
            source: 'scope_estimator',
            status: 'draft',
            eempRecordId: ''
          }).then(function () {
            if (saveMsg) saveMsg.textContent = 'Saved estimate to ' + t.name + ' pipeline in Platform.';
            return loadTenantDetails(t.id);
          }).catch(function (err) {
            if (saveMsg) saveMsg.textContent = parseFirebaseErr(err);
          }).finally(function () {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save to workspace';
          });
        });
      }
    }

    estSec.addEventListener('click', function (e) {
      var delivBtn = e.target.closest('[data-deliv]');
      if (delivBtn) {
        var id = delivBtn.getAttribute('data-deliv');
        var idx = estimatorSelection.ids.indexOf(id);
        if (idx > -1) estimatorSelection.ids.splice(idx, 1);
        else estimatorSelection.ids.push(id);
        syncEstButtons();
        renderEstimate();
        return;
      }
      var presetBtn = e.target.closest('[data-preset]');
      if (presetBtn) {
        var pid = presetBtn.getAttribute('data-preset');
        if (pid === 'clear') {
          estimatorSelection.ids = [];
        } else {
          var found = S.ESTIMATOR_PRESETS.filter(function (x) { return x.id === pid; })[0];
          if (found) estimatorSelection.ids = found.ids.slice();
        }
        syncEstButtons();
        renderEstimate();
        return;
      }
      var paceBtn = e.target.closest('[data-pace]');
      if (paceBtn) {
        estimatorSelection.pace = paceBtn.getAttribute('data-pace');
        syncEstButtons();
        renderEstimate();
        return;
      }
      var marketBtn = e.target.closest('[data-market]');
      if (marketBtn) {
        estimatorSelection.market = marketBtn.getAttribute('data-market');
        syncEstButtons();
        renderEstimate();
      }
    });

    syncEstButtons();
    renderEstimate();

    /* ---------- Team Filter ---------- */
    var soList = $('#soList'), rows = $$('.so-row', soList), f = 'All';
    $('.so-filters').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var c = b.getAttribute('data-c'); if (c === f) return; f = c;
      $$('.so-filters .ix-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      var match = function (r) { return f === 'All' || r.getAttribute('data-c') === f; };
      var leaving = rows.filter(function (r) { return !r.classList.contains('is-hidden') && !match(r); });
      leaving.forEach(function (r) { r.classList.add('is-out'); });
      setHover(null);
      setTimeout(function () {
        var stay = rows.filter(function (r) { return !r.classList.contains('is-hidden') && leaving.indexOf(r) < 0; });
        flip([{ els: stay, scale: false }], function () {
          rows.forEach(function (r) {
            var m = match(r), was = r.classList.contains('is-hidden');
            r.classList.toggle('is-hidden', !m); r.classList.remove('is-out');
            if (m && was) { r.style.opacity = '0'; requestAnimationFrame(function () { r.style.transition = 'opacity 600ms cubic-bezier(.65,.07,.075,.95) 300ms'; r.style.opacity = '1'; setTimeout(function () { r.style.transition = ''; r.style.opacity = ''; }, 1000); }); }
          });
        }, { stagger: 30 });
      }, leaving.length ? 320 : 0);
    });
  };

  INIT.contact = function () {
    var form = $('#ctForm'), meas = $('#ctMeasure'), err = $('#ctErr'), done = $('#ctDone');
    var inputs = $$('.ct-in', form);

    function fit(inp) {
      meas.textContent = inp.value || inp.placeholder;
      var maxW = Math.max(120, form.clientWidth - 8);
      inp.style.width = Math.min(maxW, meas.offsetWidth + 10) + 'px';
    }
    inputs.forEach(function (inp) {
      fit(inp);
      inp.addEventListener('input', function () { fit(inp); inp.classList.remove('is-err'); });
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { inputs.forEach(fit); });
    var onR = function () { inputs.forEach(fit); };
    window.addEventListener('resize', onR);
    cleanups.push(function () { window.removeEventListener('resize', onR); });

    function setGroupChips(groupName, values) {
      var group = $('[data-group="' + groupName + '"]', form);
      if (!group) return;
      $$('.ct-chip', group).forEach(function (chip) {
        var on = values.indexOf(chip.getAttribute('data-v')) > -1;
        chip.classList.toggle('is-on', on);
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    // Pre-populate letter from carried estimator scope if present
    if (estimatorCarry) {
      setGroupChips('help', estimatorCarry.disciplines);
      setGroupChips('budget', [estimatorCarry.budgetTier]);
      if (!form.elements.brief.value.trim()) {
        form.elements.brief.value = estimatorCarry.deliverables.slice(0, 3).join(', ') + ' (' + estimatorCarry.weeksLabel + ')';
        fit(form.elements.brief);
      }
    }

    var jumpLetter = $('#jumpLetter');
    if (jumpLetter) {
      jumpLetter.addEventListener('click', function () {
        var target = $('#inquiryLetter');
        if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 64, behavior: RM ? 'auto' : 'smooth' });
      });
    }

    var carryClear = $('#baCarryClear');
    if (carryClear) {
      carryClear.addEventListener('click', function () {
        estimatorCarry = null;
        var el = $('#baCarry');
        if (el) el.remove();
      });
    }

    /* ---------- Gemini-Powered Brief Assistant ---------- */
    var baCompany = $('#baCompany'), baTiming = $('#baTiming'), baGoals = $('#baGoals');
    var baGenBtn = $('#baGenerate'), baGenLabel = $('#baGenLabel'), baErr = $('#baErr'), baOut = $('#baOutput');
    var isDrafting = false;

    function briefToPlainText(b) {
      var eemp = b.eempCampaignReadiness || {};
      return [
        b.projectTitle.toUpperCase(),
        'Workspace: ' + activeTenant().name + ' (' + (activeTenant().eempOrgId || 'EEMP') + ')',
        'Recommended Practices: ' + (b.recommendedDisciplines || []).join(' \u00b7 '),
        'Suggested Timeline: ' + b.suggestedTimeline,
        'Investment Tier: ' + b.estimatedBudgetTier + ' \u00b7 Kick-off: ' + b.suggestedStartWindow,
        '',
        'EXECUTIVE SUMMARY',
        b.executiveSummary,
        '',
        'STRATEGIC POSITIONING THESIS',
        '"' + b.positioningAngle + '"',
        '',
        'EEMP CAMPAIGN READINESS',
        'Funnel Stage: ' + (eemp.funnelStage || 'Category Framing'),
        'Recommended Channels: ' + (eemp.recommendedChannels || []).join(', '),
        'Attribution KPI: ' + (eemp.attributionKpi || 'Direct conversion lift'),
        '',
        'CORE CHALLENGE',
        b.coreChallenge,
        '',
        'TARGET AUDIENCE',
        b.targetAudience,
        '',
        'KEY DELIVERABLES',
        (b.keyDeliverables || []).map(function (d, i) { return (i + 1) + '. ' + d; }).join('\n'),
        '',
        'SUCCESS METRICS',
        (b.successMetrics || []).map(function (m) { return '- ' + m; }).join('\n'),
        '',
        'DISCOVERY QUESTIONS',
        (b.discoveryQuestions || []).map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n')
      ].join('\n');
    }

    function renderBriefIdle() {
      baOut.innerHTML =
        '<div class="ba-dossier is-idle">' +
        '<div class="ba-dossier-top"><span class="cap paren">Output preview</span><span class="cap-r">7 structured sections</span></div>' +
        '<h2 class="disp h3 ba-idle-h">Your EEMP-ready brand project brief will appear here.</h2>' +
        '<ol class="ba-outline">' +
        '<li><span class="cap num">01</span><span>Executive summary &amp; framing</span></li>' +
        '<li><span class="cap num">02</span><span>Plain-spoken strategic positioning thesis</span></li>' +
        '<li><span class="cap num">03</span><span>EEMP funnel stage, channels &amp; attribution KPI</span></li>' +
        '<li><span class="cap num">04</span><span>Core challenge &amp; target audience</span></li>' +
        '<li><span class="cap num">05</span><span>Matched practices &amp; tangible deliverables</span></li>' +
        '<li><span class="cap num">06</span><span>Suggested timeline &amp; investment tier</span></li>' +
        '<li><span class="cap num">07</span><span>Success metrics &amp; discovery questions</span></li>' +
        '</ol>' +
        '</div>';
    }

    function renderBriefLoading() {
      baOut.innerHTML =
        '<div class="ba-dossier is-loading-state">' +
        '<div class="ba-dossier-top"><span class="cap paren">Drafting</span><span class="cap-r">Gemini Brief Assistant</span></div>' +
        '<h2 class="disp h3">Structuring your project brief\u2026</h2>' +
        '<div class="ba-loader" aria-hidden="true"><span></span></div>' +
        '<p class="ba-load-note">Synthesizing your goals into a positioning thesis, deliverable list, EEMP campaign activation plan, and discovery agenda.</p>' +
        '</div>';
    }

    function renderBriefResult(b) {
      var eemp = b.eempCampaignReadiness || null;
      var eempHtml = eemp
        ? '<div class="ba-eemp-box">' +
            '<span class="cap">EEMP campaign readiness</span>' +
            '<div class="ba-eemp-grid">' +
              '<div><span class="cap-r" style="color:var(--ink-3)">Funnel stage</span><p>' + esc(eemp.funnelStage) + '</p></div>' +
              '<div><span class="cap-r" style="color:var(--ink-3)">Activation channels</span><p>' + esc((eemp.recommendedChannels || []).join(' \u00b7 ')) + '</p></div>' +
              '<div><span class="cap-r" style="color:var(--ink-3)">Attribution KPI</span><p>' + esc(eemp.attributionKpi) + '</p></div>' +
            '</div>' +
          '</div>'
        : '';

      baOut.innerHTML =
        '<article class="ba-dossier is-ready">' +
        '<div class="ba-dossier-top">' +
        '<span class="cap paren">Structured brief</span>' +
        '<span class="cap-r">' + esc((b.recommendedDisciplines || []).join(' \u00b7 ')) + '</span>' +
        '</div>' +
        '<h2 class="disp h2 ba-title">' + esc(b.projectTitle) + '</h2>' +
        '<p class="ba-exec">' + esc(b.executiveSummary) + '</p>' +
        '<div class="ba-thesis">' +
        '<span class="cap">Strategic positioning angle</span>' +
        '<p class="disp h3">\u201c' + esc(b.positioningAngle) + '\u201d</p>' +
        '</div>' +
        eempHtml +
        '<div class="ba-meta-strip">' +
        '<div><span class="cap">Suggested timeline</span><span class="cap-r">' + esc(b.suggestedTimeline) + '</span></div>' +
        '<div><span class="cap">Investment tier</span><span class="cap-r num">' + esc(b.estimatedBudgetTier) + '</span></div>' +
        '<div><span class="cap">Ideal start</span><span class="cap-r">' + esc(b.suggestedStartWindow) + '</span></div>' +
        '</div>' +
        '<div class="ba-two-col">' +
        '<div><span class="cap">Core challenge</span><p>' + esc(b.coreChallenge) + '</p></div>' +
        '<div><span class="cap">Target audience</span><p>' + esc(b.targetAudience) + '</p></div>' +
        '</div>' +
        '<div class="ba-two-col">' +
        '<div><span class="cap">Recommended deliverables</span><ul class="ba-list">' +
        (b.keyDeliverables || []).map(function (d, i) { return '<li><span class="cap-r num">' + pad(i + 1) + '</span><span>' + esc(d) + '</span></li>'; }).join('') +
        '</ul></div>' +
        '<div><span class="cap">Success metrics</span><ul class="ba-list">' +
        (b.successMetrics || []).map(function (m, i) { return '<li><span class="cap-r num">' + pad(i + 1) + '</span><span>' + esc(m) + '</span></li>'; }).join('') +
        '</ul></div>' +
        '</div>' +
        '<div class="ba-questions"><span class="cap">Questions for our first call</span><ol class="ba-q-list">' +
        (b.discoveryQuestions || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') +
        '</ol></div>' +
        '<div class="ba-actions">' +
        '<button class="ab ab-pill" type="button" id="baApply" data-mag><span class="ab-t">Apply to inquiry letter</span><span class="ab-i" aria-hidden="true">' + ARR + ARR + '</span></button>' +
        '<button class="est-ctrl-btn" type="button" id="baSaveWs">Save to workspace</button>' +
        '<button class="est-ctrl-btn" type="button" id="baPushEemp">Push to EEMP</button>' +
        '<button class="est-ctrl-btn is-quiet" type="button" id="baCopy">Copy brief</button>' +
        '<button class="cap-r ul" type="button" id="baClear">Clear</button>' +
        '<span class="cap-r ba-applied-msg" id="baAppliedMsg"></span>' +
        '</div>' +
        '</article>';

      var msg = $('#baAppliedMsg', baOut);

      $('#baApply', baOut).addEventListener('click', function () {
        if (baCompany.value.trim()) {
          form.elements.company.value = baCompany.value.trim();
          fit(form.elements.company);
        }
        if (b.letterSummary) {
          form.elements.brief.value = b.letterSummary;
          fit(form.elements.brief);
        }
        if (b.recommendedDisciplines && b.recommendedDisciplines.length) {
          setGroupChips('help', b.recommendedDisciplines);
        }
        if (b.estimatedBudgetTier) {
          setGroupChips('budget', [b.estimatedBudgetTier]);
        }
        if (b.suggestedStartWindow) {
          setGroupChips('start', [b.suggestedStartWindow]);
        }
        if (msg) msg.textContent = 'Applied to your inquiry letter below.';
        var target = $('#inquiryLetter');
        if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 64, behavior: RM ? 'auto' : 'smooth' });
      });

      $('#baSaveWs', baOut).addEventListener('click', function (ev) {
        var api = fb();
        if (!api || !hasLiveTenant()) {
          if (msg) msg.textContent = 'Sign in and select a tenant in Platform to save briefs to Firestore.';
          return;
        }
        var btn = ev.currentTarget;
        var t = activeTenant();
        btn.disabled = true;
        btn.textContent = 'Saving\u2026';
        api.saveBrief(t.id, {
          title: b.projectTitle,
          clientCompany: baCompany.value.trim() || t.name,
          summary: b.executiveSummary,
          positioningAngle: b.positioningAngle,
          disciplines: b.recommendedDisciplines || [],
          deliverables: b.keyDeliverables || [],
          timelineLabel: b.suggestedTimeline || '',
          budgetTier: b.estimatedBudgetTier || '$65\u2013160k',
          source: 'brief_assistant',
          status: 'draft',
          eempRecordId: ''
        }).then(function () {
          if (msg) msg.textContent = 'Saved brief to ' + t.name + ' workspace.';
          return loadTenantDetails(t.id);
        }).catch(function (error) {
          if (msg) msg.textContent = parseFirebaseErr(error);
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Save to workspace';
        });
      });

      $('#baPushEemp', baOut).addEventListener('click', function (ev) {
        var btn = ev.currentTarget;
        var api = fb();
        var t = activeTenant();
        btn.disabled = true;
        btn.textContent = 'Pushing\u2026';
        dispatchEempSync('brief.synced', 'campaign_builder', {
          title: b.projectTitle,
          clientCompany: baCompany.value.trim() || t.name,
          positioningAngle: b.positioningAngle,
          disciplines: b.recommendedDisciplines || [],
          deliverables: b.keyDeliverables || [],
          eempCampaignReadiness: b.eempCampaignReadiness || null
        }).then(function (receipt) {
          platformState.lastReceipt = receipt;
          if (api && hasLiveTenant()) {
            return Promise.all([
              api.saveBrief(t.id, {
                title: b.projectTitle,
                clientCompany: baCompany.value.trim() || t.name,
                summary: b.executiveSummary,
                positioningAngle: b.positioningAngle,
                disciplines: b.recommendedDisciplines || [],
                deliverables: b.keyDeliverables || [],
                timelineLabel: b.suggestedTimeline || '',
                budgetTier: b.estimatedBudgetTier || '$65\u2013160k',
                source: 'brief_assistant',
                status: 'synced',
                eempRecordId: receipt.eempRef
              }),
              api.recordSyncLog(t.id, {
                eventType: 'brief.synced',
                targetModule: 'campaign_builder',
                payloadSummary: 'Dispatched "' + b.projectTitle + '" to EEMP Campaign Builder.',
                httpStatus: receipt.httpStatus,
                eempRef: receipt.eempRef
              })
            ]).then(function () { return loadTenantDetails(t.id); }).then(function () { return receipt; });
          }
          return receipt;
        }).then(function (receipt) {
          if (msg) msg.textContent = 'Synced to EEMP (' + receipt.eempRef + ' \u00b7 ' + receipt.signaturePreview + ').';
        }).catch(function (error) {
          if (msg) msg.textContent = parseFirebaseErr(error);
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Push to EEMP';
        });
      });

      $('#baCopy', baOut).addEventListener('click', function (e) {
        var btn = e.currentTarget;
        var text = briefToPlainText(b);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            btn.textContent = 'Copied to clipboard';
            setTimeout(function () { btn.textContent = 'Copy brief'; }, 2200);
          }).catch(function () {
            btn.textContent = 'Copy unavailable';
          });
        }
      });

      $('#baClear', baOut).addEventListener('click', function () {
        lastGeneratedBrief = null;
        renderBriefIdle();
      });
    }

    if (lastGeneratedBrief) renderBriefResult(lastGeneratedBrief);
    else renderBriefIdle();

    $$('[data-prompt]', view).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = +btn.getAttribute('data-prompt');
        var bp = S.BRIEF_PROMPTS[idx];
        if (!bp) return;
        baCompany.value = bp.company;
        baTiming.value = bp.timeline;
        baGoals.value = bp.goals;
        baErr.textContent = '';
        baGoals.focus();
      });
    });

    baGenBtn.addEventListener('click', function () {
      if (isDrafting) return;
      var goals = baGoals.value.trim();
      if (goals.length < 10) {
        baErr.textContent = 'Share a sentence or two about your goals first, or pick an example above.';
        baGoals.focus();
        return;
      }
      baErr.textContent = '';
      isDrafting = true;
      baGenBtn.disabled = true;
      baGenLabel.textContent = tr('draftingBriefBtn');
      renderBriefLoading();

      var t = activeTenant();
      var integ = activeIntegration();
      fetch('/api/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: baCompany.value.trim(),
          timeline: baTiming.value.trim(),
          roughGoals: goals,
          language: curLang(),
          selectedDeliverables: estimatorCarry ? estimatorCarry.deliverables : [],
          tenantContext: {
            tenantName: t.name,
            tenantSpecialty: t.specialty,
            eempOrgId: t.eempOrgId,
            enabledModules: integ.enabledModules || []
          }
        })
      })
        .then(function (res) {
          return res.json().then(function (data) {
            if (!res.ok) throw new Error(data && data.error ? data.error : 'Unable to draft your brief right now.');
            return data;
          });
        })
        .then(function (data) {
          if (!data || !data.brief) throw new Error('Received an incomplete brief response. Please try again.');
          lastGeneratedBrief = data.brief;
          renderBriefResult(data.brief);
        })
        .catch(function (error) {
          baErr.textContent = error && error.message ? error.message : 'Something went wrong while drafting your brief.';
          if (lastGeneratedBrief) renderBriefResult(lastGeneratedBrief);
          else renderBriefIdle();
        })
        .finally(function () {
          isDrafting = false;
          baGenBtn.disabled = false;
          baGenLabel.textContent = tr('draftBriefBtn');
        });
    });

    /* ---------- Conversational Inquiry Letter ---------- */
    form.addEventListener('click', function (e) {
      var c = e.target.closest('.ct-chip'); if (!c) return;
      var g = c.parentNode, multi = g.hasAttribute('data-multi');
      if (!multi) $$('.ct-chip', g).forEach(function (x) { if (x !== c) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); } });
      var on = !c.classList.contains('is-on');
      c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false');
      err.textContent = '';
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name, email = form.elements.email, bad = [];
      if (!name.value.trim()) { name.classList.add('is-err'); bad.push('your name'); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { email.classList.add('is-err'); bad.push('an email we can reply to'); }
      var selectedHelp = $$('[data-group="help"] .ct-chip.is-on', form).map(function (c) { return c.getAttribute('data-v'); });
      if (!selectedHelp.length) bad.push('what we can help with');
      if (bad.length) { err.textContent = 'Almost \u2014 we still need ' + bad.join(', ') + '.'; return; }

      var selectedBudget = ($('[data-group="budget"] .ct-chip.is-on', form) || {}).getAttribute ? $('[data-group="budget"] .ct-chip.is-on', form).getAttribute('data-v') : '$65\u2013160k';
      var selectedStart = ($('[data-group="start"] .ct-chip.is-on', form) || {}).getAttribute ? $('[data-group="start"] .ct-chip.is-on', form).getAttribute('data-v') : 'next quarter';
      var companyVal = form.elements.company.value.trim() || 'Prospective Client';
      var briefVal = form.elements.brief.value.trim() || 'Direct studio inquiry';
      var mtlH = timeParts('America/Toronto').h, milH = timeParts('Europe/Rome').h;
      var awake = (mtlH >= 8 && mtlH < 20) && (milH >= 8 && milH < 20) ? 'both workshops' : (milH >= 8 && milH < 20 ? 'Milan' : 'Montreal');
      var first = name.value.trim().split(' ')[0];

      var syncNote = '';
      var api = fb();
      var t = activeTenant();
      var integ = activeIntegration();
      var persistPromise = Promise.resolve();

      if (api && hasLiveTenant()) {
        if (integ.autoSyncBriefs) {
          persistPromise = dispatchEempSync('brief.synced', 'crm_leads', {
            contactName: name.value.trim(),
            company: companyVal,
            disciplines: selectedHelp,
            budgetTier: selectedBudget,
            startWindow: selectedStart,
            brief: briefVal
          }).then(function (receipt) {
            syncNote = 'Recorded in ' + t.name + ' & synced to EEMP CRM (' + receipt.eempRef + ').';
            return Promise.all([
              api.saveBrief(t.id, {
                title: companyVal + ' \u2014 Inquiry Letter',
                clientCompany: companyVal,
                summary: briefVal,
                positioningAngle: 'Submitted by ' + name.value.trim() + ' (' + (form.elements.role.value.trim() || 'Lead') + ').',
                disciplines: selectedHelp,
                deliverables: estimatorCarry ? estimatorCarry.deliverables : selectedHelp,
                timelineLabel: 'Target start: ' + selectedStart,
                budgetTier: selectedBudget,
                source: 'inquiry_letter',
                status: 'synced',
                eempRecordId: receipt.eempRef
              }),
              api.recordSyncLog(t.id, {
                eventType: 'brief.synced',
                targetModule: 'crm_leads',
                payloadSummary: 'Routed inquiry from ' + companyVal + ' to EEMP CRM stage "' + (integ.defaultPipelineStage || 'Lead') + '".',
                httpStatus: receipt.httpStatus,
                eempRef: receipt.eempRef
              })
            ]).then(function () { return loadTenantDetails(t.id); });
          }).catch(function () {
            syncNote = 'Saved to ' + t.name + ' workspace.';
          });
        } else {
          persistPromise = api.saveBrief(t.id, {
            title: companyVal + ' \u2014 Inquiry Letter',
            clientCompany: companyVal,
            summary: briefVal,
            positioningAngle: 'Submitted by ' + name.value.trim() + '.',
            disciplines: selectedHelp,
            deliverables: estimatorCarry ? estimatorCarry.deliverables : selectedHelp,
            timelineLabel: 'Target start: ' + selectedStart,
            budgetTier: selectedBudget,
            source: 'inquiry_letter',
            status: 'draft',
            eempRecordId: ''
          }).then(function () {
            syncNote = 'Saved to ' + t.name + ' workspace in Platform.';
            return loadTenantDetails(t.id);
          }).catch(function () { /* noop */ });
        }
      }

      form.style.transition = 'opacity 400ms cubic-bezier(.65,.07,.075,.95)'; form.style.opacity = '0';
      persistPromise.finally(function () {
        setTimeout(function () {
          form.style.display = 'none';
          done.innerHTML = heading('h2', 'h1', 'Thank you, ' + first + '. Your brief is on the table in ' + awake + '.', 'Received') +
            '<p class="st" data-rv style="margin-top:4vh">Expect a reply within two working days. ' + esc(syncNote) + '</p>' +
            '<div data-rv>' + ab('Write another', '', '', 'button') + '</div>';
          done.classList.add('is-on');
          requestAnimationFrame(function () { requestAnimationFrame(function () { $$('.lt, [data-rv]', done).forEach(function (x) { x.classList.add('in'); }); }); });
          $('button', done).addEventListener('click', function () {
            form.reset(); $$('.ct-chip', form).forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
            inputs.forEach(fit); done.classList.remove('is-on'); done.innerHTML = '';
            form.style.display = ''; requestAnimationFrame(function () { form.style.opacity = '1'; });
          });
        }, 420);
      });
    });
    $$('.qa').forEach(function (qa) {
      var q = $('.qa-q', qa);
      q.addEventListener('click', function () {
        var open = !qa.classList.contains('is-open');
        qa.classList.toggle('is-open', open); q.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  };

  INIT.journal = function () {
    var btns = $$('.jn-filters [data-jt]', view);
    var rows = $$('#jnList .jn-row', view);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-jt');
        btns.forEach(function (x) { x.classList.toggle('is-on', x === b); });
        rows.forEach(function (r) {
          r.classList.toggle('is-hidden', t !== 'All' && r.getAttribute('data-topic') !== t);
        });
      });
    });
  };

  /* ---------- menu ---------- */
  function closeMenu() {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true');
    hdr.classList.remove('is-menu');
    menuBtn.setAttribute('aria-expanded', 'false'); $('.hdr-menu-t', menuBtn).textContent = tr('menu');
    forceHooks = true;
  }
  menuBtn.addEventListener('click', function () {
    var open = !menu.classList.contains('is-open');
    if (!open) { closeMenu(); return; }
    menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false');
    hdr.classList.add('is-menu');
    menuBtn.setAttribute('aria-expanded', 'true'); $('.hdr-menu-t', menuBtn).textContent = tr('close');
    forceHooks = true;
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setTimeout(closeMenu, 30); });
  /* ---------- theme templates popover (Dark, Transparent, Sand, Cobalt, Editorial) ---------- */
  var themeWrap = $('#themeWrap'), themeBtn = $('#themeBtn'), themePop = $('#themePop'), mobileThemeCycle = $('#mobileThemeCycle');
  function closeThemePop() {
    if (!themePop || !themePop.classList.contains('is-open')) return;
    themePop.classList.remove('is-open');
    if (themeBtn) themeBtn.setAttribute('aria-expanded', 'false');
  }
  if (themeBtn && themePop) {
    renderThemePopover();
    themeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !themePop.classList.contains('is-open');
      if (open) renderThemePopover();
      themePop.classList.toggle('is-open', open);
      themeBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    themePop.addEventListener('click', function (e) {
      var pick = e.target.closest('[data-theme-pick]');
      if (!pick) return;
      if (window.EEMP_THEME) window.EEMP_THEME.setTheme(pick.getAttribute('data-theme-pick'));
      closeThemePop();
    });
    document.addEventListener('click', function (e) {
      if (themeWrap && !themeWrap.contains(e.target)) closeThemePop();
    });
  }
  if (mobileThemeCycle) {
    mobileThemeCycle.addEventListener('click', function () {
      if (window.EEMP_THEME) window.EEMP_THEME.cycleTheme();
    });
  }
  window.addEventListener('eemp-theme-change', function () {
    renderThemePopover();
    applyTenantBranding();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeMenu();
      closeThemePop();
      setHover(null);
    }
  });

  /* ---------- language switch (Arabic first, English second) ---------- */
  $$('.lang-btn[data-lang]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (I18N) I18N.setLang(btn.getAttribute('data-lang'));
    });
  });
  window.addEventListener('eemp-lang-change', function () {
    applyChromeLang();
    if (curRoute) {
      mount(curRoute);
      startReveals();
    }
  });

  /* ---------- boot ---------- */
  window.addEventListener('hashchange', go);
  var clockTimer = setInterval(tickClocks, 1000);
  window.addEventListener('pagehide', function () { clearInterval(clockTimer); });
  applyChromeLang();
  applyTenantBranding();
  go();
  requestAnimationFrame(frame);

  window.__studio = {
    state: function () {
      return {
        route: curRoute && curRoute.name,
        lang: curLang(),
        theme: window.EEMP_THEME ? window.EEMP_THEME.getTheme() : 'editorial',
        busy: busy,
        activeTenant: activeTenant().slug,
        signedIn: !!platformState.user
      };
    }
  };
})();
