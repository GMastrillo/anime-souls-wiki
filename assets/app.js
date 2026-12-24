(function () {
  'use strict';

  var STORAGE_KEY = 'hero_codex_public_v1';
  var BASE_HEROES = window.WIKI_HEROES || [];
  var HERO_I18N = window.WIKI_HEROES_I18N || { pt: {}, es: {} };
  var META = window.WIKI_META || { runes: [], formations: {}, compTemplate: [], pets: {} };
  var META_151 = window.WIKI_META_151 || { tiersByHero: {}, modeHighlights: {}, beginnerGuide: null };
  var CUSTOM_TIERS_KEY = 'anime_souls_custom_tiers_v1';
  var CUSTOM_TIER_META_KEY = 'anime_souls_custom_tier_meta_v1';
  var CUSTOM_TIER_ORDER_KEY = 'anime_souls_custom_tier_order_v1';
  var DEFAULT_RUNES = ['ward', 'vigor', 'fury', 'vigor', 'vigor'];
  function loadCustomTiers() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_TIERS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCustomTiers() {
    try { localStorage.setItem(CUSTOM_TIERS_KEY, JSON.stringify(ui.customTiers || {})); } catch (e) {}
  }
  function loadCustomTierMeta() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_TIER_META_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCustomTierMeta() {
    try { localStorage.setItem(CUSTOM_TIER_META_KEY, JSON.stringify(ui.customTierMeta || {})); } catch (e) {}
  }
  function loadCustomTierOrder() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_TIER_ORDER_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCustomTierOrder() {
    try { localStorage.setItem(CUSTOM_TIER_ORDER_KEY, JSON.stringify(ui.customTierOrder || {})); } catch (e) {}
  }
  function syncCustomTierOrder(heroes) {
    var tiers = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F'];
    var order = ui.customTierOrder || {};
    var validSet = {};
    (heroes || []).forEach(function (h) { validSet[h.id] = true; });
    tiers.forEach(function (t) {
      var list = Array.isArray(order[t]) ? order[t].filter(function (id) { return validSet[id] && ui.customTiers[id] === t; }) : [];
      var seen = {};
      list.forEach(function (id) { seen[id] = true; });
      (heroes || []).forEach(function (h) {
        if (ui.customTiers[h.id] === t && !seen[h.id]) { list.push(h.id); seen[h.id] = true; }
      });
      order[t] = list;
    });
    ui.customTierOrder = order;
  }
  function getOrderedCustomTierHeroes(t, heroes) {
    syncCustomTierOrder(heroes);
    var map = {};
    (heroes || []).forEach(function (h) { map[h.id] = h; });
    return (ui.customTierOrder[t] || []).map(function (id) { return map[id]; }).filter(Boolean);
  }
  function moveCustomHeroTo(heroId, targetTier, beforeHeroId) {
    var tiers = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F'];
    tiers.forEach(function (t) {
      if (Array.isArray(ui.customTierOrder[t])) {
        ui.customTierOrder[t] = ui.customTierOrder[t].filter(function (id) { return id !== heroId; });
      }
    });
    if (!targetTier || targetTier === 'NONE') {
      delete ui.customTiers[heroId];
    } else {
      ui.customTiers[heroId] = targetTier;
      var arr = Array.isArray(ui.customTierOrder[targetTier]) ? ui.customTierOrder[targetTier] : [];
      var idx = beforeHeroId ? arr.indexOf(beforeHeroId) : -1;
      if (idx !== -1) arr.splice(idx, 0, heroId);
      else arr.push(heroId);
      ui.customTierOrder[targetTier] = arr;
    }
    saveCustomTiers();
    saveCustomTierOrder();
  }
  function stepCustomHeroOrder(heroId, delta) {
    var t = ui.customTiers[heroId];
    if (!t || !Array.isArray(ui.customTierOrder[t])) return;
    var arr = ui.customTierOrder[t];
    var idx = arr.indexOf(heroId);
    if (idx === -1) return;
    var next = idx + delta;
    if (next < 0 || next >= arr.length) return;
    var tmp = arr[idx];
    arr[idx] = arr[next];
    arr[next] = tmp;
    saveCustomTierOrder();
  }
  function getCustomTierName(t) {
    var m = ui.customTierMeta && ui.customTierMeta[t];
    return (m && m.name && m.name.trim()) ? m.name.trim() : t;
  }
  function getCustomTierDesc(t, descMap) {
    var m = ui.customTierMeta && ui.customTierMeta[t];
    return (m && typeof m.desc === 'string') ? m.desc : ((descMap && descMap[t]) || '');
  }
  var I18N = window.WikiI18n;
  var Logic = window.WikiLogic;

  var state = loadState();
  var ui = {
    lang: state.lang || 'en',
    activeView: 'home',
    codexMode: 'grid',
    search: '',
    ownership: 'all',
    sort: 'index',
    baseRarity: 'ALL',
    role: 'ALL',
    element: 'ALL',
    communityTier: 'ALL',
    tag: 'ALL',
    detailHeroId: 1,
    showEnSkill: false,
    compareA: 5,
    compareB: 57,
    formation: '1-2-2',
    selectedSlotIdx: null,
    pickerOnlyOwned: false,
    pickerOwnedTouched: false,
    pickerSearch: '',
    calcHp: 1000000,
    calcDef: 200000,
    calcFury: 4,
    calcPrec: 3,
    calcPetAtk: 32.3,
    calcAwake: 7,
    tierTab: 'overall',
    tierClassFilter: 'ALL',
    customBrush: 'SSS',
    customTiers: loadCustomTiers(),
    customTierMeta: loadCustomTierMeta(),
    customTierOrder: loadCustomTierOrder(),
    customSelectedHeroId: null,
    sortDir: 'desc',
    tierFilterRole: 'ALL',
    tierFilterElement: 'ALL',
    tierFilterRarity: 'ALL',
    detailTab: 'kit',
    sidebarMinimal: false,
    dismissedEventFloat: false,
    activeModeDetail: null
  };

  function rarityLabel(r) {
    return r === 'Unusual' ? 'Monarch' : r;
  }

  function elementIconSvg(el) {
    if (el === 'Ember') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2c1.5 3.5 5 5.5 5 10a5 5 0 1 1-10 0c0-2.5 1.3-4.5 2.5-6-.2 1.8.8 3 2 3-.6-2.2-.3-4.8.5-7z"/></svg>';
    if (el === 'Tide') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2.5C12 2.5 6 9.6 6 14a6 6 0 0 0 12 0c0-4.4-6-11.5-6-11.5z"/></svg>';
    if (el === 'Frost') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 2v20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1M2 12h20"/></svg>';
    if (el === 'Blossom') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3c2.2 2.2 2.8 5.2 0 7.5C9.2 8.2 9.8 5.2 12 3zm9 9c-2.2 2.2-5.2 2.8-7.5 0 2.3-2.8 5.3-2.2 7.5 0zm-9 9c-2.2-2.2-2.8-5.2 0-7.5 2.8 2.3 2.2 5.3 0 7.5zM3 12c2.2-2.2 5.2-2.8 7.5 0-2.3 2.8-5.3 2.2-7.5 0z"/></svg>';
    if (el === 'Light') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l2.6 6.8L21 12l-6.4 3.2L12 22l-2.6-6.8L3 12l6.4-3.2L12 2z"/></svg>';
    if (el === 'Shadow') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';
    if (el === 'Wind') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 8h13a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h9a2 2 0 1 1-2 2"/></svg>';
    if (el === 'Earth') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M3 19L9.5 7l4 6.5 2.5-3.5L21 19H3z"/></svg>';
    if (el === 'Electric') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>';
    if (el === 'Cosmos') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.5" transform="rotate(-25 12 12)"/></svg>';
    if (el === 'Magma') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l4 7 5 11H3l5-11 4-7z"/></svg>';
    if (el === 'Eclipse') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M15 5a7 7 0 0 0 0 14 5.5 5.5 0 0 1 0-14z" fill="#0f1116"/></svg>';
    if (el === 'Starbloom') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z"/></svg>';
    if (el === 'Storm') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M13 2L5 13h6l-1 9 9-12h-6l0-8z"/></svg>';
    if (el === 'God') return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l3 6 6 1-4.5 4.2 1.2 6.3L12 16.5 6.3 19.5l1.2-6.3L3 9l6-1 3-6z"/></svg>';
    return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="5"/></svg>';
  }

  function roleIconSvg(role) {
    if (role === 'Tank') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
    if (role === 'Melee DPS') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4"/></svg>';
    if (role === 'Ranged DPS') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>';
    if (role === 'Mage DPS') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 4V2m0 14v-2M8 9h2m10 0h2m-4.2 3.8L19 14m-4-5l.01 0M3 21l9-9m1.2-6.2L12 4"/></svg>';
    if (role === 'Assassin') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20L19 5M15 5h4v4M4 14l6 6"/></svg>';
    if (role === 'Support') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.8 5.8 21 7 14 2 9.3 9 8.5 12 2"/></svg>';
    if (role === 'Healer') return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    return '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="4"/></svg>';
  }

  function highlightSkillNums(safeHtml) {
    return safeHtml.replace(/([+-]?\d+(?:[.,]\d+)?%|\b\d+(?:[.,]\d+)?(?:x|s)\b)/g, '<span class="pw-num-hl">$1</span>');
  }

  function renderPrydwenCharCard(h) {
    return (
      '<button type="button" class="hero-card pw-char-card' + (h.owned ? ' is-collected' : '') + '" data-open-hero="' + h.id + '" style="--rar-color:' + rarityVar(h.baseRarity) + ';--el-color:' + elementVar(h.element) + '">' +
        '<div class="card-media">' +
          '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
          '<span class="pw-card-el" style="color:' + elementVar(h.element) + '" title="' + esc(h.element) + '">' + elementIconSvg(h.element) + '</span>' +
          '<span class="pw-card-tier" style="--t-col:' + tierVar(h.communityTier) + '">' + esc(h.communityTier) + '</span>' +
          (h.owned ? '<span class="pw-card-owned" title="Owned">★</span>' : '') +
          '<div class="pw-card-name-bar"><span class="card-name">' + esc(h.name) + '</span></div>' +
        '</div>' +
      '</button>'
    );
  }

  function tr(key, vars) {
    return I18N.t(ui.lang, key, vars);
  }

  function loadState() {
    var fallback = {
      lang: 'en',
      overrides: {},
      activeSlots: [null, null, null, null, null],
      activeRunes: DEFAULT_RUNES.slice(),
      savedComps: []
    };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = Logic.validateBackupPayload(raw);
      if (!parsed.ok) return fallback;
      return {
        lang: parsed.data.lang || 'en',
        overrides: parsed.data.overrides || {},
        activeSlots: parsed.data.activeSlots || fallback.activeSlots,
        activeRunes: parsed.data.activeRunes || fallback.activeRunes,
        savedComps: parsed.data.savedComps || []
      };
    } catch (e) {
      return fallback;
    }
  }

  function saveState() {
    state.lang = ui.lang;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore private browsing storage quota restrictions
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function rarityVar(r) {
    return 'var(--rar-' + String(r || 'divine').toLowerCase() + ')';
  }

  function elementVar(el) {
    var safe = String(el || 'light').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return 'var(--el-' + safe + ', var(--brass))';
  }

  function uniqueField(list, field, seedOrder) {
    var seen = {};
    var out = [];
    (seedOrder || []).forEach(function (v) {
      if (v && !seen[v]) { seen[v] = true; out.push(v); }
    });
    for (var i = 0; i < list.length; i++) {
      var val = list[i][field];
      if (val && !seen[val]) { seen[val] = true; out.push(val); }
    }
    return out;
  }

  function tierVar(t) {
    return 'var(--tier-' + String(t || 'c').toLowerCase() + ')';
  }

  var MODE_DEFS = [
    { key: 'campaign', title: 'modeCampaign', sub: 'modeCampaignSub', formation: '1-2-2' },
    { key: 'pvp', title: 'modePvp', sub: 'modePvpSub', formation: '1-2-2' },
    { key: 'raid', title: 'modeRaid', sub: 'modeRaidSub', formation: '1-1-1-1-1' },
    { key: 'abyss', title: 'modeAbyss', sub: 'modeAbyssSub', formation: '1-1-1-1-1' },
    { key: 'tower', title: 'modeTower', sub: 'modeTowerSub', formation: '1-2-2' }
  ];

  function getHeroes() {
    var merged = Logic.mergeHeroOverrides(BASE_HEROES, state.overrides, HERO_I18N, ui.lang);
    return merged.map(function (h) {
      h.communityTier = getEffectiveTier(h);
      return h;
    });
  }

  function getById(list) {
    var m = {};
    for (var i = 0; i < list.length; i++) m[list[i].id] = list[i];
    return m;
  }

  function highlightText(text, query) {
    var safe = esc(text);
    var q = (query || '').trim();
    if (!q || q.length < 2) return safe;
    var rx = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp('(' + rx + ')', 'gi'), '<mark>$1</mark>');
  }

  function skillKindLabel(kind) {
    if (kind === 'Active') return tr('activeLbl');
    if (kind === 'Passive') return tr('passiveLbl');
    if (kind === 'Ultimate') return tr('ultLbl');
    return kind;
  }

  function renderStarsHtml(h) {
    var sc = h.starColors || { gold: 0, blue: 0, pink: 0 };
    if (!h.stars) return '<span class="stars-row tabular-num">0★</span>';
    var pips = [];
    for (var p = 0; p < (sc.pink || 0); p++) pips.push('<span class="star-pip pink"></span>');
    for (var b = 0; b < (sc.blue || 0); b++) pips.push('<span class="star-pip blue"></span>');
    for (var g = 0; g < (sc.gold || 0); g++) pips.push('<span class="star-pip gold"></span>');
    return '<div class="stars-row tabular-num">' + pips.join('') + '<span>' + h.stars + '★</span></div>';
  }

  function syncChromeTranslations(heroes) {
    document.documentElement.lang = ui.lang === 'pt' ? 'pt-BR' : (ui.lang === 'es' ? 'es' : 'en');
    document.getElementById('brand-title').textContent = tr('brandTitle');
    var mobBrand = document.getElementById('mobile-brand-title');
    if (mobBrand) mobBrand.textContent = tr('brandTitle');
    document.getElementById('brand-sub').textContent = tr('brandSub', { n: heroes.length });
    document.getElementById('nav-lbl-codex').textContent = tr('navCodex');
    var heroCnt = document.getElementById('nav-hero-count');
    if (heroCnt) heroCnt.textContent = String(heroes.length);
    document.getElementById('nav-lbl-compare').textContent = tr('navCompare');
    document.getElementById('nav-lbl-builder').textContent = tr('navBuilder');
    document.getElementById('nav-lbl-tiers').textContent = tr('navTiers');
    var navMathLbl = document.getElementById('nav-lbl-math');
    if (navMathLbl) navMathLbl.textContent = tr('navMath');
    document.getElementById('nav-lbl-guide').textContent = tr('navGuide');
    var navHomeLbl = document.getElementById('nav-lbl-home');
    if (navHomeLbl) navHomeLbl.textContent = tr('navHome');
    var navPatchesLbl = document.getElementById('nav-lbl-patches');
    if (navPatchesLbl) navPatchesLbl.textContent = tr('navPatches');
    var navEventsLbl = document.getElementById('nav-lbl-events');
    if (navEventsLbl) navEventsLbl.textContent = tr('navEvents');
    var navBegLbl = document.getElementById('nav-lbl-beginner');
    if (navBegLbl) navBegLbl.textContent = tr('navBeginner');
    var navBossLbl = document.getElementById('nav-lbl-boss');
    if (navBossLbl) navBossLbl.textContent = tr('navBoss');
    var navModesLbl = document.getElementById('nav-lbl-modes');
    if (navModesLbl) navModesLbl.textContent = tr('navModes');
    var navGrpMap = { 'nav-grp-general': 'navGroupGeneral', 'nav-grp-database': 'navGroupDatabase', 'nav-grp-tools': 'navGroupTools' };
    Object.keys(navGrpMap).forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.textContent = tr(navGrpMap[id]);
    });
    var searchLbl = document.getElementById('sidebar-search-lbl');
    if (searchLbl) searchLbl.textContent = tr('searchBtn');
    var mobLblKeys = { home: 'mobHome', codex: 'mobCodex', builder: 'mobBuilder', tiers: 'mobTiers', math: 'mobMath', guide: 'mobGuide' };
    document.querySelectorAll('#mobile-bottom-nav .mob-nav-btn').forEach(function (b) {
      var sp = b.querySelector('span');
      if (sp && mobLblKeys[b.dataset.view]) sp.textContent = tr(mobLblKeys[b.dataset.view]);
    });
    document.getElementById('sidebar-collection-lbl').textContent = tr('collectionLabel');
    document.getElementById('btn-open-backup').textContent = tr('backupBtn');

    var ownedCnt = heroes.filter(function (h) { return h.owned; }).length;
    document.getElementById('sidebar-collection-val').textContent = ownedCnt + '/' + heroes.length;
    document.getElementById('nav-team-count').textContent = state.activeSlots.filter(Boolean).length + '/5';

    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.lang === ui.lang);
    });
    document.querySelectorAll('.nav-link').forEach(function (n) {
      var active = n.dataset.view === ui.activeView || (ui.activeView === 'hero-detail' && n.dataset.view === 'codex');
      n.classList.toggle('is-active', active);
    });
  }

  function syncCodexControls(heroes) {
    document.getElementById('codex-heading').textContent = tr('codexHeading');
    document.getElementById('codex-sub').textContent = tr('codexSub');
    document.getElementById('search-input').placeholder = tr('searchPlaceholder');
    document.getElementById('btn-view-grid').textContent = tr('viewGrid');
    document.getElementById('btn-view-table').textContent = tr('viewTable');
    document.getElementById('btn-view-grid').classList.toggle('is-active', ui.codexMode === 'grid');
    document.getElementById('btn-view-table').classList.toggle('is-active', ui.codexMode === 'table');

    var ownedCnt = heroes.filter(function (h) { return h.owned; }).length;
    document.getElementById('own-all').textContent = tr('ownAll') + ' (' + heroes.length + ')';
    document.getElementById('own-mine').textContent = tr('ownMine') + ' (' + ownedCnt + ')';
    document.getElementById('own-locked').textContent = tr('ownMissing') + ' (' + (heroes.length - ownedCnt) + ')';
    document.querySelectorAll('#own-filter-group .seg-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.own === ui.ownership);
    });

    document.getElementById('lbl-sort').textContent = tr('sortLabel');
    document.getElementById('lbl-rarity').textContent = tr('rarityLabel');
    document.getElementById('lbl-role').textContent = tr('roleLabel');
    document.getElementById('lbl-element').textContent = tr('elementLabel');
    document.getElementById('lbl-tier').textContent = tr('tierLabel');
    document.getElementById('btn-clear-filters').textContent = tr('clearFilters');

    var sortOpts = [
      ['index', tr('sortIndex')],
      ['tier', tr('sortTier')],
      ['baseAttack', tr('sortAtk')],
      ['baseHealth', tr('sortHp')],
      ['baseDefense', tr('sortDef')],
      ['baseSpeed', tr('sortSpd')],
      ['power', tr('sortPower')],
      ['stars', tr('sortStars')]
    ];
    var rarList = uniqueField(heroes, 'baseRarity', ['Unusual', 'Secret', 'Limited', 'Divine', 'Mythic', 'Legendary', 'Epic', 'Rare']);
    var roleList = uniqueField(heroes, 'role', ['Tank', 'Healer', 'Support', 'Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin']);
    var metaElIds = (META.elements || []).map(function (e) { return e.id; });
    var elList = uniqueField(heroes, 'element', metaElIds);
    var makeOpts = function (arr) { return [['ALL', tr('allOpt')]].concat(arr.map(function (x) { return [x, x]; })); };

    fillSelect('sort-select', sortOpts, ui.sort);
    fillSelect('filter-rarity', makeOpts(rarList), ui.baseRarity);
    fillSelect('filter-role', makeOpts(roleList), ui.role);
    fillSelect('filter-element', makeOpts(elList), ui.element);
    fillSelect('filter-tier', [['ALL', tr('allOpt')], ['SSS', 'SSS'], ['SS', 'SS'], ['S', 'S'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['F', 'F']], ui.communityTier);

    var clearSearchBtn = document.getElementById('btn-search-clear');
    if (clearSearchBtn) clearSearchBtn.hidden = !ui.search;

    var rarShort = { Unusual: 'MON', Secret: 'SEC', Limited: 'LIM', Divine: 'DIV', Mythic: 'MYT', Legendary: 'LEG', Epic: 'EPI', Rare: 'RAR' };
    var rarBox = document.getElementById('pw-rarity-btns');
    if (rarBox) {
      rarBox.innerHTML =
        '<button type="button" class="pw-fbtn' + (ui.baseRarity === 'ALL' ? ' is-active' : '') + '" data-pw-rar="ALL" title="' + esc(tr('allOpt')) + '">✱</button>' +
        rarList.map(function (r) {
          var on = ui.baseRarity === r;
          return '<button type="button" class="pw-fbtn pw-fbtn-txt' + (on ? ' is-active' : '') + '" data-pw-rar="' + esc(r) + '" style="--f-col:' + rarityVar(r) + '" title="' + esc(rarityLabel(r)) + '">' + esc(rarShort[r] || r.slice(0, 3).toUpperCase()) + '</button>';
        }).join('');
    }

    var elBox = document.getElementById('pw-element-btns');
    if (elBox) {
      elBox.innerHTML =
        '<button type="button" class="pw-fbtn' + (ui.element === 'ALL' ? ' is-active' : '') + '" data-pw-el="ALL" title="' + esc(tr('allOpt')) + '">✱</button>' +
        elList.map(function (el) {
          var on = ui.element === el;
          return '<button type="button" class="pw-fbtn' + (on ? ' is-active' : '') + '" data-pw-el="' + esc(el) + '" style="color:' + (on ? '#fff' : elementVar(el)) + ';--f-col:' + elementVar(el) + '" title="' + esc(el) + '">' + elementIconSvg(el) + '</button>';
        }).join('');
    }

    var roleBox = document.getElementById('pw-role-btns');
    if (roleBox) {
      roleBox.innerHTML =
        '<button type="button" class="pw-fbtn' + (ui.role === 'ALL' ? ' is-active' : '') + '" data-pw-role="ALL" title="' + esc(tr('allOpt')) + '">✱</button>' +
        roleList.map(function (rl) {
          var on = ui.role === rl;
          return '<button type="button" class="pw-fbtn' + (on ? ' is-active' : '') + '" data-pw-role="' + esc(rl) + '" title="' + esc(rl) + '">' + roleIconSvg(rl) + '</button>';
        }).join('');
    }

    var tagMap = tr('tags');
    var keys = ['ALL'].concat(Object.keys(tagMap));
    document.getElementById('tags-strip').innerHTML = keys.map(function (k) {
      var lbl = k === 'ALL' ? tr('allMech') : tagMap[k];
      return '<button type="button" class="tag-pill' + (ui.tag === k ? ' is-active' : '') + '" data-tag="' + esc(k) + '">' + esc(lbl) + '</button>';
    }).join('');
  }

  function fillSelect(elId, pairs, currentVal) {
    var sel = document.getElementById(elId);
    sel.innerHTML = pairs.map(function (p) {
      return '<option value="' + esc(p[0]) + '">' + esc(p[1]) + '</option>';
    }).join('');
    sel.value = currentVal;
  }

  function renderCodex() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    syncCodexControls(heroes);

    var filtered = Logic.filterHeroes(heroes, {
      search: ui.search,
      ownership: ui.ownership,
      baseRarity: ui.baseRarity,
      role: ui.role,
      element: ui.element,
      communityTier: ui.communityTier,
      tag: ui.tag
    });
    var sorted = Logic.sortHeroes(filtered, ui.sort, ui.sortDir);
    document.getElementById('results-count').textContent = tr('showingCount', { shown: sorted.length, total: heroes.length });
    syncUrlState();

    var box = document.getElementById('codex-results');
    if (sorted.length === 0) {
      box.innerHTML = '<div class="empty-state">' + esc(tr('emptyCodex')) + '</div>';
      return;
    }

    var tagLabels = tr('tags');
    var sortTh = function (col, label) {
      var active = ui.sort === col;
      var arrow = active ? (ui.sortDir === 'asc' ? ' ▲' : ' ▼') : '';
      return '<th class="num-col th-sortable' + (active ? ' is-sorted' : '') + '" data-sort-col="' + col + '" title="' + esc(tr('thSortHint')) + '"><span class="th-sort-inner">' + esc(label) + arrow + '</span></th>';
    };
    if (ui.codexMode === 'table') {
      box.innerHTML =
        '<div class="table-wrap">' +
          '<table class="codex-table">' +
            '<thead><tr>' +
              '<th>' + esc(tr('thIndex')) + '</th>' +
              '<th>' + esc(tr('thHero')) + '</th>' +
              '<th>' + esc(tr('thRarity')) + '</th>' +
              '<th>' + esc(tr('thClass')) + '</th>' +
              '<th>' + esc(tr('thElement')) + '</th>' +
              '<th>' + esc(tr('thTier')) + '</th>' +
              sortTh('baseHealth', tr('stats.health')) +
              sortTh('baseAttack', tr('stats.attack')) +
              sortTh('baseDefense', tr('stats.defense')) +
              sortTh('baseSpeed', tr('stats.speed')) +
              '<th></th>' +
            '</tr></thead>' +
            '<tbody>' +
            sorted.map(function (h) {
              return (
                '<tr class="codex-row" data-open-hero="' + h.id + '">' +
                  '<td class="tabular-num">' + String(h.id).padStart(3, '0') + '</td>' +
                  '<td class="td-hero">' +
                    '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                    '<span>' + esc(h.name) + '</span>' +
                  '</td>' +
                  '<td style="color:' + rarityVar(h.baseRarity) + '">' + esc(h.baseRarity) + '</td>' +
                  '<td>' + esc(h.role) + '</td>' +
                  '<td style="color:' + elementVar(h.element) + '">' + esc(h.element) + '</td>' +
                  '<td><span class="tier-chip" style="color:' + tierVar(h.communityTier) + '">' + esc(h.communityTier) + '</span></td>' +
                  '<td class="num-col tabular-num">' + fmtNum(h.stats.health.base) + '</td>' +
                  '<td class="num-col tabular-num">' + fmtNum(h.stats.attack.base) + '</td>' +
                  '<td class="num-col tabular-num">' + fmtNum(h.stats.defense.base) + '</td>' +
                  '<td class="num-col tabular-num">' + fmtNum(h.stats.speed.base) + '</td>' +
                  '<td class="td-actions"><button type="button" class="btn-mini" data-quick-add="' + h.id + '">' + esc(state.activeSlots.indexOf(h.id) !== -1 ? tr('inSlot', { n: state.activeSlots.indexOf(h.id) + 1 }) : tr('addTeam')) + '</button></td>' +
                '</tr>'
              );
            }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';
      return;
    }

    box.innerHTML =
      '<div class="hero-grid">' +
      sorted.map(renderPrydwenCharCard).join('') +
      '</div>';
  }

  function renderHeroDetail() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var byId = getById(heroes);
    var h = byId[ui.detailHeroId] || heroes[0];
    if (!h) return;

    var navList = Logic.sortHeroes(heroes, 'index');
    var navIdx = 0;
    for (var ni = 0; ni < navList.length; ni++) { if (navList[ni].id === h.id) { navIdx = ni; break; } }
    var prevId = navList[(navIdx - 1 + navList.length) % navList.length].id;
    var nextId = navList[(navIdx + 1) % navList.length].id;

    var statRows = [
      [tr('stats.health'), h.stats.health, ''],
      [tr('stats.attack'), h.stats.attack, ''],
      [tr('stats.defense'), h.stats.defense, ''],
      [tr('stats.speed'), h.stats.speed, ''],
      [tr('stats.critRate'), h.stats.critRate, '%'],
      [tr('stats.critDamage'), h.stats.critDamage, '%']
    ];
    var statsCardsHtml = statRows.map(function (r) {
      var st = r[1], unit = r[2];
      var bTxt = st.bonus ? '<span class="stat-bonus"> +' + fmtNum(st.bonus) + unit + '</span>' : '';
      return (
        '<div class="pw-stat-box">' +
          '<span class="pw-stat-lbl">' + esc(r[0]) + '</span>' +
          '<strong class="pw-stat-val tabular-num">' + fmtNum(st.base) + unit + bTxt + '</strong>' +
        '</div>'
      );
    }).join('');

    var tagLabels = tr('tags');
    var tierOrdOf = function (tier) { var o = Logic.TIER_ORDER[tier]; return o === undefined ? 9 : o; };
    var mhMap = META_151.modeHighlights || {};
    var isModeHero = function (md) { return (mhMap[md.key] || []).indexOf(h.name) !== -1; };
    var heroModes = MODE_DEFS.filter(isModeHero);
    var modeChipsHtml = MODE_DEFS.map(function (md) {
      var on = isModeHero(md);
      return '<span class="mode-chip' + (on ? ' is-active' : '') + '">' + (on ? '✓ ' : '· ') + esc(tr(md.title)) + '</span>';
    }).join('');
    var runeOpts = getRuneOptions();
    var runeLabelFor = function (id) {
      for (var i = 0; i < runeOpts.length; i++) { if (runeOpts[i][0] === id) return runeOpts[i][1]; }
      return id;
    };
    var roleRuneMap = { 'Tank': ['ward', 'roleReasonTank'], 'Healer': ['vigor', 'roleReasonHealer'], 'Support': ['swift', 'roleReasonSupport'] };
    var roleRune = roleRuneMap[h.role] || ['mixed_fp', 'roleReasonDps'];
    var mechanicsList = (h.tags || []).map(function (t) { return tagLabels[t] || t; }).join(', ');
    var prosH = [tr('heroTierLine', { tier: h.communityTier })];
    if (heroModes.length) prosH.push(tr('heroModesLine', { modes: heroModes.map(function (md) { return tr(md.title); }).join(', ') }));
    if (mechanicsList) prosH.push(tr('heroTagLine', { list: mechanicsList }));
    var consH = [];
    if (tierOrdOf(h.communityTier) >= 4) consH.push(tr('heroWatchLowTier'));
    if (!heroModes.length) consH.push(tr('heroWatchNoHighlights'));
    var tagSet = {};
    (h.tags || []).forEach(function (t) { tagSet[t] = true; });
    if (!tagSet.shield && !tagSet.heal && !tagSet.damage_reduction) consH.push(tr('heroWatchNoDefense'));
    if (!tagSet.cc) consH.push(tr('heroWatchNoCc'));
    if (!consH.length) consH.push(tr('heroOkBalanced'));

    var synergyHeroes = heroes.filter(function (x) { return x.element === h.element && x.id !== h.id; }).sort(function (a, b) {
      return (tierOrdOf(a.communityTier) - tierOrdOf(b.communityTier)) || (a.id - b.id);
    }).slice(0, 6);
    var synergyHtml = synergyHeroes.map(renderPrydwenCharCard).join('');

    var lastPatchH = (META_151.patchNotes || [])[0];
    var updatedLineH = lastPatchH ? lastPatchH.date : (META_151.version || '');

    var skillsHtml = h.displaySkills.map(function (sk) {
      var desc = ui.showEnSkill ? sk.enDesc : sk.desc;
      return (
        '<div class="pw-skill-card">' +
          '<div class="pw-skill-head">' +
            '<span class="pw-skill-tag">' + esc(skillKindLabel(sk.kind)) + '</span>' +
            '<strong class="pw-skill-name">' + highlightText(sk.name, ui.search) + '</strong>' +
            (sk.meta ? '<span class="pw-skill-meta tabular-num">' + esc(sk.meta) + '</span>' : '') +
          '</div>' +
          '<p class="pw-skill-desc">' + highlightSkillNums(highlightText(desc, ui.search)) + '</p>' +
        '</div>'
      );
    }).join('');

    var formationSlots = (META.formations && META.formations[ui.formation] && META.formations[ui.formation].slots) || [];
    var slotButtons = formationSlots.map(function (sl, idx) {
      var active = state.activeSlots[idx] === h.id;
      var posLbl = sl.pos[ui.lang] || sl.pos.en;
      return '<button type="button" class="btn-mini' + (active ? ' is-active-mini' : '') + '" data-detail-slot="' + idx + '">' + (active ? '✓ ' : '+ ') + esc(posLbl) + '</button>';
    }).join('');

    var dTab = ui.detailTab || 'kit';
    var elColor = elementVar(h.element);
    var tabDefs = [
      { id: 'kit', label: tr('skillsTitle'), ico: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' },
      { id: 'stats', label: tr('statsTitle'), ico: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>' },
      { id: 'builds', label: tr('heroRunesTitle'), ico: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 19 9 12 22 5 9 12 2"/></svg>' },
      { id: 'squad', label: tr('navBuilder'), ico: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>' }
    ];

    var tabContentHtml = '';
    if (dTab === 'kit') {
      tabContentHtml =
        '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('skillsTitle')) + '</h3></div>' +
          (ui.lang !== 'en' ? ('<button type="button" class="btn-ghost" id="btn-toggle-en-skill">' + esc(ui.showEnSkill ? tr('viewTranslated') : tr('viewOriginalEn')) + '</button>') : '') +
        '</div>' +
        '<div class="pw-skills-stack">' + skillsHtml + '</div>' +
        '<div class="pw-sec-head" style="margin-top:24px"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('loreTitle')) + ' — ' + esc(ui.showEnSkill ? h.loreTitle : h.displayLoreTitle) + '</h3></div></div>' +
        '<div class="spec-panel"><p class="lore-copy" style="margin:0">' + esc(ui.showEnSkill ? h.lore : h.displayLore) + '</p></div>';
    } else if (dTab === 'stats') {
      tabContentHtml =
        '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('statsTitle')) + '</h3><span class="pw-showing-count">' + esc(h.level >= 200 ? tr('statsSub262', { lv: h.level }) : tr('statsSub1')) + '</span></div></div>' +
        '<div class="pw-stats-boxes">' + statsCardsHtml + '</div>' +
        '<div class="pw-sec-head" style="margin-top:24px"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('heroQuickTitle')) + '</h3></div></div>' +
        '<div class="spec-panel">' +
          '<div class="quick-cols">' +
            '<div class="quick-block"><div class="field-label stat-up">' + esc(tr('heroProsTitle')) + '</div><ul class="quick-list">' + prosH.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>' +
            '<div class="quick-block"><div class="field-label">' + esc(tr('heroConsTitle')) + '</div><ul class="quick-list quick-list-warn">' + consH.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
          '</div>' +
          '<div class="card-tags" style="margin-top:14px">' + h.tags.map(function (t) { return '<span class="mini-tag">' + esc(tagLabels[t] || t) + '</span>'; }).join('') + '</div>' +
        '</div>';
    } else if (dTab === 'builds') {
      tabContentHtml =
        '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('heroRunesTitle')) + '</h3></div></div>' +
        '<div class="spec-panel">' +
          '<div class="rune-suggest"><span class="pw-rank-pill" style="background:' + elColor + ';color:#0f1116">' + esc(runeLabelFor(roleRune[0])) + '</span><span>' + esc(tr(roleRune[1])) + '</span></div>' +
          '<p class="muted-line" style="margin:8px 0 0">' + esc(tr('heroRunesNote')) + '</p>' +
        '</div>' +
        '<div class="pw-sec-head" style="margin-top:24px"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('heroModesTitle')) + '</h3></div></div>' +
        '<div class="spec-panel"><div class="mode-chip-row">' + modeChipsHtml + '</div></div>' +
        '<div class="pw-sec-head" style="margin-top:24px"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('heroSynergyTitle')) + '</h3></div></div>' +
        '<p class="muted-line" style="margin:0 0 10px">' + esc(tr('heroSynergyNote')) + '</p>' +
        '<div class="hero-grid pw-synergy-grid">' + synergyHtml + '</div>';
    } else {
      tabContentHtml =
        '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq" style="background:' + elColor + '"></span><h3 class="pw-sec-title">' + esc(tr('addToBuilderTitle')) + '</h3></div></div>' +
        '<div class="spec-panel" style="display:flex;flex-direction:column;gap:16px">' +
          '<div class="action-row">' +
            '<button type="button" class="btn-primary" id="btn-detail-owned">' + esc(h.owned ? tr('unmarkOwned') : tr('markOwned')) + '</button>' +
            '<button type="button" class="btn-ghost" data-cmp-pair="' + h.id + '">' + esc(tr('navCompare')) + '</button>' +
          '</div>' +
          '<div><div class="field-label" style="margin-bottom:8px">' + esc(tr('addToBuilderTitle')) + '</div><div class="slot-assign-row">' + slotButtons + '</div></div>' +
          '<form class="personal-editor" id="detail-note-form">' +
            '<label class="field-label">' + esc(tr('personalNotesTitle')) +
              '<textarea id="detail-note-input" rows="3" placeholder="' + esc(tr('notePlaceholder')) + '">' + esc(h.note || '') + '</textarea>' +
            '</label>' +
            '<button type="submit" class="btn-ghost" style="align-self:flex-start">' + esc(tr('saveNote')) + '</button>' +
          '</form>' +
        '</div>';
    }

    document.getElementById('hero-detail-body').innerHTML =
      '<div class="detail-topbar">' +
        '<button type="button" class="btn-ghost" data-goto-view="codex">' + esc(tr('backToCodex')) + '</button>' +
        '<div class="action-row">' +
          '<button type="button" class="btn-ghost" data-open-hero="' + prevId + '">' + esc(tr('prevHero')) + '</button>' +
          '<button type="button" class="btn-ghost" data-open-hero="' + nextId + '">' + esc(tr('nextHero')) + '</button>' +
        '</div>' +
      '</div>' +

      '<div class="pw-char-banner" style="--hero-accent:' + elColor + ';--rar-color:' + rarityVar(h.baseRarity) + '">' +
        '<div class="pw-char-banner-left">' +
          '<div class="pw-char-updated muted-line">#' + String(h.id).padStart(3, '0') + ' · Last updated: ' + esc(updatedLineH) + '</div>' +
          '<h1 class="pw-char-h1"><strong style="color:' + elColor + '">' + esc(h.name) + '</strong> <span>Build &amp; Kit</span></h1>' +
          '<div class="pw-char-meta-strip">' +
            '<span class="pw-meta-pill" style="color:' + rarityVar(h.baseRarity) + ';border-color:' + rarityVar(h.baseRarity) + '">' + esc(rarityLabel(h.baseRarity)) + '</span>' +
            '<span class="pw-meta-pill" style="color:' + elColor + '">' + elementIconSvg(h.element) + ' ' + esc(h.element) + (h.firstElement ? (' (' + esc(h.firstElement) + (h.secondElement ? ' + ' + esc(h.secondElement) : '') + ')') : '') + '</span>' +
            '<span class="pw-meta-pill">' + roleIconSvg(h.role) + ' ' + esc(h.role) + '</span>' +
            '<span class="pw-meta-pill pw-meta-tier" style="background:' + tierVar(h.communityTier) + ';color:#0f1116">Tier ' + esc(h.communityTier) + '</span>' +
          '</div>' +
          '<p class="pw-char-intro">' + esc(h.name) + ' is a <strong style="color:' + rarityVar(h.baseRarity) + '">' + esc(h.baseRarity) + '</strong> <strong style="color:' + elColor + '">' + esc(h.element) + '</strong> <strong>' + esc(h.role) + '</strong>' + (mechanicsList ? (' featuring ' + esc(mechanicsList) + '.') : '.') + '</p>' +
        '</div>' +
        '<div class="pw-char-banner-right">' +
          '<div class="pw-char-skew"></div>' +
          '<img class="pw-char-art" src="' + esc(h.cleanArt || h.portrait || h.art) + '" alt="' + esc(h.name) + '">' +
        '</div>' +
      '</div>' +

      '<div class="pw-detail-tabs" role="tablist" style="--hero-accent:' + elColor + '">' +
        tabDefs.map(function (tb) {
          var on = dTab === tb.id;
          return (
            '<button type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" class="pw-dtab' + (on ? ' is-active' : '') + '" data-detail-tab="' + tb.id + '">' +
              '<span class="pw-dtab-ico">' + tb.ico + '</span>' +
              '<span class="pw-dtab-lbl">' + esc(tb.label) + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>' +

      '<div class="pw-detail-content" style="--hero-accent:' + elColor + '">' +
        tabContentHtml +
      '</div>';
  }

  function renderCompare() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var byId = getById(heroes);
    var hA = byId[ui.compareA] || heroes[0];
    var hB = byId[ui.compareB] || heroes[1];

    var optionsHtml = function (selectedId) {
      return heroes.map(function (h) {
        return '<option value="' + h.id + '"' + (h.id === selectedId ? ' selected' : '') + '>#' + String(h.id).padStart(3, '0') + ' ' + esc(h.name) + ' (' + esc(h.role) + ')</option>';
      }).join('');
    };

    var statDefs = [
      ['health', tr('stats.health'), ''],
      ['attack', tr('stats.attack'), ''],
      ['defense', tr('stats.defense'), ''],
      ['speed', tr('stats.speed'), ''],
      ['critRate', tr('stats.critRate'), '%'],
      ['critDamage', tr('stats.critDamage'), '%']
    ];

    var rowsHtml = statDefs.map(function (d) {
      var va = hA.stats[d[0]].base;
      var vb = hB.stats[d[0]].base;
      var diff = va - vb;
      var diffStr = diff > 0 ? ('+' + fmtNum(diff) + d[2]) : (fmtNum(diff) + d[2]);
      var cls = diff > 0 ? 'stat-up' : (diff < 0 ? 'stat-down' : 'muted-line');
      return (
        '<tr>' +
          '<td>' + esc(d[1]) + '</td>' +
          '<td class="num-col tabular-num">' + fmtNum(va) + d[2] + '</td>' +
          '<td class="num-col tabular-num ' + cls + '">' + esc(diffStr) + '</td>' +
          '<td class="num-col tabular-num">' + fmtNum(vb) + d[2] + '</td>' +
        '</tr>'
      );
    }).join('');

    function renderCompHeroHeader(h) {
      return (
        '<div class="cmp-hero-head">' +
          '<img src="' + esc(h.art) + '" alt="' + esc(h.name) + '">' +
          '<div>' +
            '<h3 class="panel-title"><button type="button" class="link-btn" data-open-hero="' + h.id + '">' + esc(h.name) + '</button></h3>' +
            '<div class="card-meta-row">' +
              '<span class="meta-chip" style="color:' + rarityVar(h.baseRarity) + '">' + esc(h.baseRarity) + '</span>' +
              '<span class="meta-chip">' + esc(h.role) + '</span>' +
              '<span class="meta-chip" style="color:' + elementVar(h.element) + '">' + esc(h.element) + '</span>' +
              '<span class="tier-chip" style="color:' + tierVar(h.communityTier) + '">' + esc(h.communityTier) + '</span>' +
            '</div>' +
            '<div class="muted-line tabular-num">Lv ' + h.level + ' · ' + esc(tr('powerLabel')) + ' ' + fmtNum(h.power) + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderSkillsColumn(h) {
      return h.displaySkills.map(function (sk) {
        return (
          '<div class="skill-card">' +
            '<div class="skill-head"><span class="skill-name">' + esc(sk.name) + '</span><span class="skill-kind">' + esc(skillKindLabel(sk.kind) + (sk.meta ? ' · ' + sk.meta : '')) + '</span></div>' +
            '<p class="skill-desc">' + esc(sk.desc) + '</p>' +
          '</div>'
        );
      }).join('');
    }

    document.getElementById('compare-body').innerHTML =
      '<div class="page-head">' +
        '<div><h2 class="page-title">' + esc(tr('compareHeading')) + '</h2><p class="page-sub">' + esc(tr('compareSub')) + '</p></div>' +
        '<button type="button" class="btn-ghost" id="btn-swap-cmp">' + esc(tr('swapHeroes')) + '</button>' +
      '</div>' +
      '<div class="cmp-selectors">' +
        '<label class="select-field"><span class="field-label">' + esc(tr('selectHeroA')) + '</span><select id="sel-cmp-a">' + optionsHtml(hA.id) + '</select></label>' +
        '<label class="select-field"><span class="field-label">' + esc(tr('selectHeroB')) + '</span><select id="sel-cmp-b">' + optionsHtml(hB.id) + '</select></label>' +
      '</div>' +
      '<div class="cmp-headers-grid">' + renderCompHeroHeader(hA) + renderCompHeroHeader(hB) + '</div>' +
      '<div class="table-wrap" style="margin-bottom:16px">' +
        '<table class="codex-table">' +
          '<thead><tr><th>' + esc(tr('statHeader')) + '</th><th class="num-col">' + esc(hA.name) + '</th><th class="num-col">' + esc(tr('diffHeader')) + ' (A - B)</th><th class="num-col">' + esc(hB.name) + '</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="cmp-skills-grid">' +
        '<div class="skills-stack">' + renderSkillsColumn(hA) + '</div>' +
        '<div class="skills-stack">' + renderSkillsColumn(hB) + '</div>' +
      '</div>';
  }

  function renderBuilder() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var byId = getById(heroes);
    var formObj = (META.formations && META.formations[ui.formation]) || META.formations['1-2-2'];
    var formSlots = formObj.slots;

    var runeOptions = getRuneOptions();
    var ownedCount = heroes.filter(function (h) { return h.owned; }).length;

    var boardCls = ui.formation === '1-1-1-1-1' ? 'slots-board is-line' : 'slots-board';
    var slotsHtml = formSlots.map(function (sl, idx) {
      var hid = state.activeSlots[idx];
      var h = hid ? byId[hid] : null;
      var selectedCls = ui.selectedSlotIdx === idx ? ' is-selected' : '';
      var posTitle = sl.pos[ui.lang] || sl.pos.en;
      var hintTxt = sl.hint[ui.lang] || sl.hint.en;
      var curRune = state.activeRunes[idx] || 'fury';
      var runeSelHtml =
        '<label class="slot-rune-pick">' +
          '<span>' + esc(tr('runeSelectLabel')) + '</span>' +
          '<select data-slot-rune="' + idx + '">' +
            runeOptions.map(function (ro) {
              return '<option value="' + ro[0] + '"' + (ro[0] === curRune ? ' selected' : '') + '>' + esc(ro[1]) + '</option>';
            }).join('') +
          '</select>' +
        '</label>';

      var bodyHtml = h ? (
        '<div class="slot-hero-box">' +
          '<img class="slot-hero-img" src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" data-open-hero="' + h.id + '">' +
          '<div class="slot-hero-meta">' +
            '<div class="slot-hero-name">' + esc(h.name) + '</div>' +
            '<div class="muted-line">' + esc(h.role + ' · ' + h.element) + '</div>' +
            '<div class="action-row" style="margin-top:8px">' +
              '<button type="button" class="btn-mini" data-pick-slot="' + idx + '">' + esc(tr('slotChangeBtn')) + '</button>' +
              '<button type="button" class="btn-mini" data-clear-slot="' + idx + '">' + esc(tr('slotClearBtn')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      ) : (
        '<button type="button" class="slot-empty-btn" data-pick-slot="' + idx + '">+ ' + esc(tr('slotPickBtn')) + '</button>'
      );

      return (
        '<div class="slot-col' + selectedCls + '">' +
          '<div class="slot-pos">' + esc(posTitle) + '</div>' +
          '<p class="slot-goal">' + esc(hintTxt) + '</p>' +
          runeSelHtml +
          bodyHtml +
        '</div>'
      );
    }).join('');

    var diag = Logic.analyzeTeam(state.activeSlots, byId, META);
    var checks = [
      [tr('tags.damage_reduction') + ' / Tank', !!(diag.mechanics.damage_reduction || diag.mechanics.taunt || diag.roles.Tank)],
      [tr('tags.shield'), !!diag.mechanics.shield],
      [tr('tags.heal'), !!(diag.roles.Healer || diag.mechanics.heal)],
      ['DPS', !!(diag.roles['Melee DPS'] || diag.roles['Ranged DPS'] || diag.roles['Mage DPS'] || diag.roles.Assassin)],
      [tr('tags.stat_buff') + ' / ' + tr('tags.energy'), !!(diag.mechanics.stat_buff || diag.mechanics.energy || diag.roles.Support)]
    ];

    var elHtml = Object.keys(diag.elements).map(function (el) {
      return '<span class="meta-chip" style="color:' + elementVar(el) + '">' + esc(el) + ' x' + diag.elements[el] + '</span>';
    }).join('');

    var bondsParts = [];
    if (diag.tankAuraActive) {
      bondsParts.push('<span class="diag-badge is-ok">✓ ' + esc(tr('diagTankAuraOn')) + '</span>');
    }
    diag.activeElementBonds.forEach(function (eb) {
      bondsParts.push('<span class="diag-badge is-ok">' + esc(eb.element + ' ' + eb.count + 'x: ' + eb.stat + ' ' + eb.bonus) + '</span>');
    });
    diag.activeComboBonds.forEach(function (cb) {
      bondsParts.push('<span class="diag-badge is-ok">' + esc(cb.name + ': ' + cb.bonus) + '</span>');
    });
    var bondsHtml = bondsParts.length ? bondsParts.join('') : '<span class="muted-line">' + esc(tr('diagNoBonds')) + '</span>';
    var advisoriesHtml = (diag.advisoryKeys || []).map(function (ak) {
      return '<li>' + esc(tr(ak, { names: diag.dotHeroes.join(', ') })) + '</li>';
    }).join('');

    var savedHtml = state.savedComps.length === 0
      ? '<p class="muted-line">' + esc(tr('noSavedSquads')) + '</p>'
      : state.savedComps.map(function (c, cIdx) {
          var names = c.slots.map(function (id) { return id && byId[id] ? byId[id].name : '-'; }).join(' · ');
          return (
            '<div class="saved-comp-row">' +
              '<div><strong>' + esc(c.name) + '</strong> <span class="mini-tag">' + esc(c.formation || '1-2-2') + '</span><div class="muted-line">' + esc(names) + '</div></div>' +
              '<div class="action-row"><button type="button" class="btn-mini" data-load-saved-comp="' + cIdx + '">' + esc(tr('loadBtn')) + '</button><button type="button" class="btn-mini" data-del-comp="' + cIdx + '">' + esc(tr('deleteBtn')) + '</button></div>' +
            '</div>'
          );
        }).join('');

    var pickerHtml = '';
    if (ui.selectedSlotIdx !== null) {
      if (!ui.pickerOwnedTouched) ui.pickerOnlyOwned = ownedCount > 0;
      var curPos = formSlots[ui.selectedSlotIdx].pos[ui.lang] || formSlots[ui.selectedSlotIdx].pos.en;
      var cands = Logic.filterHeroes(heroes, { search: ui.pickerSearch, ownership: ui.pickerOnlyOwned ? 'mine' : 'all' });
      var pickerListHtml = cands.length ? (
        '<div class="picker-grid">' +
          cands.map(function (h) {
            return (
              '<button type="button" class="picker-item" data-assign-hero="' + h.id + '">' +
                '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                '<div><div class="picker-name">' + esc(h.name) + '</div><div class="muted-line">' + esc(h.role + ' · ' + h.communityTier) + '</div></div>' +
              '</button>'
            );
          }).join('') +
        '</div>'
      ) : (
        '<div class="picker-empty"><p class="muted-line" style="margin:0 0 10px">' + esc(ui.pickerOnlyOwned ? tr('pickerEmptyOwned') : tr('emptyCodex')) + '</p>' +
          (ui.pickerOnlyOwned ? '<button type="button" class="btn-ghost" data-goto-view="codex">' + esc(tr('ownedTeamGoCodex')) + '</button>' : '') +
        '</div>'
      );
      pickerHtml =
        '<div class="spec-panel" id="slot-picker-panel" style="margin-top:20px">' +
          '<div class="spec-panel-head">' +
            '<h3 class="panel-title">' + esc(tr('pickerTitle', { pos: curPos })) + '</h3>' +
            '<div class="action-row">' +
              '<input type="search" id="picker-search-input" class="compact-input" value="' + esc(ui.pickerSearch) + '" placeholder="' + esc(tr('searchPlaceholder')) + '">' +
              '<label class="checkbox-label"><input type="checkbox" id="picker-only-owned"' + (ui.pickerOnlyOwned ? ' checked' : '') + '><span>' + esc(tr('onlyOwnedFilter')) + ' (' + ownedCount + ')</span></label>' +
              '<button type="button" class="btn-ghost" id="btn-close-picker">' + esc(tr('pickerClose')) + '</button>' +
            '</div>' +
          '</div>' +
          pickerListHtml +
        '</div>';
    }

    document.getElementById('builder-body').innerHTML =
      '<div class="page-head">' +
        '<div><h2 class="page-title">' + esc(tr('builderHeading')) + '</h2><p class="page-sub">' + esc(tr('builderSub')) + '</p></div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn-ghost" id="btn-builder-suggest">' + esc(tr('suggestTeamBtn')) + '</button>' +
          '<div class="segmented" role="group" aria-label="Formation">' +
            '<button type="button" class="seg-btn' + (ui.formation === '1-2-2' ? ' is-active' : '') + '" data-set-formation="1-2-2">1-2-2</button>' +
            '<button type="button" class="seg-btn' + (ui.formation === '1-1-1-1-1' ? ' is-active' : '') + '" data-set-formation="1-1-1-1-1">1-1-1-1-1</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="spec-panel export-panel">' +
        '<span class="custom-export-label">' + esc(tr('teamExportLabel')) + '</span>' +
        '<div class="action-row">' +
          '<button type="button" class="btn-primary" id="btn-team-png">' + esc(tr('customDownloadPng')) + '</button>' +
          '<button type="button" class="btn-primary custom-btn-alt" id="btn-team-jpg">' + esc(tr('customDownloadJpg')) + '</button>' +
          (canShareImages() ? '<button type="button" class="btn-ghost" id="btn-team-share">' + esc(tr('customShare')) + '</button>' : '') +
          '<button type="button" class="btn-ghost" id="btn-team-link">' + esc(tr('copyTeamLink')) + '</button>' +
        '</div>' +
        '<span id="team-export-status" class="custom-status export-status" role="status"></span>' +
      '</div>' +
      '<div class="' + boardCls + '">' + slotsHtml + '</div>' +
      '<div class="workbench-lower">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('diagTitle', { n: diag.filledCount })) + '</h3>' +
          '<div class="diag-checks">' + checks.map(function (c) {
            return '<span class="diag-badge' + (c[1] ? ' is-ok' : '') + '">' + (c[1] ? '✓ ' : '· ') + esc(c[0]) + '</span>';
          }).join('') + '</div>' +
          (elHtml ? '<div class="card-meta-row" style="margin-top:8px">' + elHtml + '</div>' : '') +
          '<h4 class="sub-panel-title" style="margin-top:12px">' + esc(tr('diagBondsTitle')) + '</h4>' +
          '<div class="diag-checks">' + bondsHtml + '</div>' +
          (diag.warningKeys.length ? ('<ul class="diag-warn-list">' + diag.warningKeys.map(function (wk) { return '<li>' + esc(tr(wk)) + '</li>'; }).join('') + advisoriesHtml + '</ul>') : ((advisoriesHtml ? ('<ul class="diag-warn-list">' + advisoriesHtml + '</ul>') : '') + (diag.filledCount === 5 ? '<p class="stat-up" style="margin-top:8px">' + esc(tr('diagComplete')) + '</p>' : ''))) +
        '</div>' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('savedSquadsTitle')) + '</h3>' +
          '<form class="save-comp-form" id="save-comp-form">' +
            '<input type="text" id="comp-name-input" placeholder="' + esc(tr('squadNamePlaceholder')) + '" maxlength="48" required>' +
            '<button type="submit" class="btn-primary">' + esc(tr('saveSquadBtn')) + '</button>' +
          '</form>' +
          '<div class="saved-comps-list">' + savedHtml + '</div>' +
        '</div>' +
      '</div>' +
      pickerHtml;
    syncUrlState();
  }

  function getEffectiveTier(h) {
    var base = (META_151.tiersByHero || {})[h.name] || h.communityTier || 'B';
    var top3 = (META_151.top3TiersByHero || {})[h.name] || base;
    var mh = META_151.modeHighlights || {};
    var scoreMap = Logic.TIER_SCORE || { SSS: 7, SS: 6, S: 5, A: 4, B: 3, C: 2, F: 1 };
    var invScore = { 7: 'SSS', 6: 'SS', 5: 'S', 4: 'A', 3: 'B', 2: 'C', 1: 'F' };
    var tiers = [top3];
    MODE_DEFS.forEach(function (md) {
      var highlighted = (mh[md.key] || []).indexOf(h.name) !== -1;
      tiers.push(highlighted ? 'SSS' : base);
    });
    tiers.push(base); // class list contribution
    var sum = 0;
    tiers.forEach(function (t) { sum += (scoreMap[t] !== undefined ? scoreMap[t] : 3); });
    var avg = Math.round(sum / tiers.length);
    if (avg < 1) avg = 1;
    if (avg > 7) avg = 7;
    return invScore[avg] || 'B';
  }

  /* === CUSTOM TIER LIST IMAGE EXPORT (PNG / JPG / SHARE) === */
  function canShareImages() {
    try {
      if (!navigator.share || typeof File === 'undefined') return false;
      var probe = new File(['x'], 'probe.png', { type: 'image/png' });
      return !!(navigator.canShare && navigator.canShare({ files: [probe] }));
    } catch (e) { return false; }
  }

  function copyTextFallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyTeamLink() {
    syncUrlState();
    var url = location.href;
    var done = function (ok) {
      setExportStatus('team-export-status', tr(ok ? 'teamLinkCopied' : 'teamLinkCopyError'), !ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(copyTextFallback(url)); });
    } else {
      done(copyTextFallback(url));
    }
  }

  function setExportStatus(elId, msg, isError) {
    var el = document.getElementById(elId);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('is-error', !!isError);
  }

  function setCustomStatus(msg, isError) {
    setExportStatus('custom-maker-status', msg, isError);
  }

  function downloadBlob(blob, fileName) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function loadImageEl(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function canvasRoundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function canvasWrapText(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  function canvasFitText(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    var ell = '…';
    while (s.length > 1 && ctx.measureText(s + ell).width > maxW) s = s.slice(0, -1);
    return s + ell;
  }

  function drawCanvasCover(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var side = Math.min(iw, ih);
    ctx.drawImage(img, (iw - side) / 2, (ih - side) / 2, side, side, x, y, w, h);
  }

  function buildCustomTierCanvas() {
    return new Promise(function (resolve, reject) {
      var heroes = getHeroes();
      var descMap = tr('tierDesc') || {};
      var tiers = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F'];
      var tierColors = { SSS: '#ff7070', SS: '#ffa45b', S: '#f2d15b', A: '#6ee08e', B: '#68b8ff', C: '#73dce8', F: '#d290ff' };
      var groups = {};
      var placedCount = 0;
      tiers.forEach(function (t) {
        groups[t] = getOrderedCustomTierHeroes(t, heroes);
        placedCount += groups[t].length;
      });
      var unassigned = heroes.length - placedCount;

      var urls = {};
      tiers.forEach(function (t) { groups[t].forEach(function (h) { urls[h.portrait] = true; }); });
      var urlList = Object.keys(urls);

      Promise.all(urlList.map(loadImageEl)).then(function (imgs) {
        var imgMap = {};
        urlList.forEach(function (u, i) { imgMap[u] = imgs[i]; });

        var FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
        var MONO = '"Cascadia Mono", Consolas, monospace';
        var W = 1200, PAD = 36, SCALE = 2;
        var HEAD_W = 176, CHIP_W = 168, CHIP_H = 48, GAP = 10, ROW_GAP = 12;
        var CHIP_PAD_X = 14;
        var contentW = W - PAD * 2;
        var chipsAvailW = contentW - HEAD_W - CHIP_PAD_X * 2;
        var cols = Math.max(1, Math.floor((chipsAvailW + GAP) / (CHIP_W + GAP)));
        var HEADER_H = 128;

        var measure = document.createElement('canvas').getContext('2d');
        var rowLayouts = tiers.map(function (t) {
          var list = groups[t];
          var chipRows = Math.max(1, Math.ceil(list.length / cols));
          var chipsH = chipRows * CHIP_H + (chipRows - 1) * GAP;
          measure.font = '600 12px ' + FONT;
          var descLines = canvasWrapText(measure, getCustomTierDesc(t, descMap), HEAD_W - 28);
          var headH = 40 + (descLines.length ? 8 + descLines.length * 15 : 0) + 30;
          var rowH = Math.max(108, chipsH + 32, headH);
          return { tier: t, label: getCustomTierName(t), list: list, descLines: descLines, rowH: rowH };
        });

        var footerH = 54;
        var bodyH = rowLayouts.reduce(function (acc, r) { return acc + r.rowH + ROW_GAP; }, 0) - ROW_GAP;
        var H = HEADER_H + bodyH + 18 + footerH;

        var canvas = document.createElement('canvas');
        canvas.width = W * SCALE;
        canvas.height = H * SCALE;
        var ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('no-ctx')); return; }
        ctx.scale(SCALE, SCALE);

        // Background
        ctx.fillStyle = '#0d1017';
        ctx.fillRect(0, 0, W, H);
        var bgGlow = ctx.createRadialGradient(W * 0.82, 0, 20, W * 0.82, 0, 520);
        bgGlow.addColorStop(0, 'rgba(240, 184, 73, 0.14)');
        bgGlow.addColorStop(1, 'rgba(240, 184, 73, 0)');
        ctx.fillStyle = bgGlow;
        ctx.fillRect(0, 0, W, HEADER_H + 40);
        var topBar = ctx.createLinearGradient(0, 0, W, 0);
        topBar.addColorStop(0, '#f0b849');
        topBar.addColorStop(0.55, '#fbbf24');
        topBar.addColorStop(1, 'rgba(240, 184, 73, 0)');
        ctx.fillStyle = topBar;
        ctx.fillRect(0, 0, W, 4);

        // Header text
        var locale = ui.lang === 'pt' ? 'pt-BR' : (ui.lang === 'es' ? 'es' : 'en-US');
        var dateStr = new Date().toLocaleDateString(locale);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f0b849';
        ctx.font = '800 36px ' + FONT;
        ctx.fillText(tr('customImageTitle'), PAD, 62);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 15px ' + FONT;
        ctx.fillText(tr('customImageSub', { n: placedCount, total: heroes.length, date: dateStr }), PAD, 92);

        // Tier rows
        var y = HEADER_H;
        rowLayouts.forEach(function (row) {
          var t = row.tier;
          var color = tierColors[t] || '#f0b849';
          var rowH = row.rowH;

          canvasRoundRect(ctx, PAD, y, contentW, rowH, 14);
          ctx.fillStyle = '#161b27';
          ctx.fill();
          ctx.save();
          canvasRoundRect(ctx, PAD, y, contentW, rowH, 14);
          ctx.clip();

          // Tier label block
          ctx.fillStyle = '#1d2434';
          ctx.fillRect(PAD, y, HEAD_W, rowH);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.16;
          ctx.fillRect(PAD, y, HEAD_W, rowH);
          ctx.globalAlpha = 1;
          ctx.fillStyle = color;
          ctx.fillRect(PAD + HEAD_W - 3, y, 3, rowH);

          var labelText = row.label || t;
          var labelSize = labelText.length > 6 ? 20 : (labelText.length > 3 ? 26 : 34);
          var textBlockH = 38 + (row.descLines.length ? 8 + row.descLines.length * 15 : 0);
          var ty = y + Math.max(10, (rowH - textBlockH) / 2);
          ctx.textAlign = 'center';
          ctx.fillStyle = color;
          ctx.font = '900 ' + labelSize + 'px ' + FONT;
          ctx.fillText(labelText, PAD + (HEAD_W - 3) / 2, ty + 32);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '500 12px ' + FONT;
          row.descLines.forEach(function (ln, li) {
            ctx.fillText(ln, PAD + (HEAD_W - 3) / 2, ty + 32 + 22 + li * 15);
          });
          ctx.restore();

          // Count pill (top-right of row)
          ctx.textAlign = 'right';
          ctx.font = '600 12px ' + MONO;
          ctx.fillStyle = '#64748b';
          ctx.fillText(String(row.list.length), PAD + contentW - 16, y + 22);

          // Chips
          ctx.textAlign = 'left';
          var chipsX = PAD + HEAD_W + CHIP_PAD_X;
          if (!row.list.length) {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 13px ' + FONT;
            ctx.fillText(tr('customEmptyHint'), chipsX + 4, y + rowH / 2 + 5);
          } else {
            var chipsTop = y + Math.max(16, (rowH - (Math.ceil(row.list.length / cols) * CHIP_H + (Math.ceil(row.list.length / cols) - 1) * GAP)) / 2);
            row.list.forEach(function (h, idx) {
              var col = idx % cols;
              var line = Math.floor(idx / cols);
              var cx = chipsX + col * (CHIP_W + GAP);
              var cy = chipsTop + line * (CHIP_H + GAP);

              canvasRoundRect(ctx, cx, cy, CHIP_W, CHIP_H, 10);
              ctx.fillStyle = '#0f131c';
              ctx.fill();
              ctx.strokeStyle = 'rgba(240, 184, 73, 0.20)';
              ctx.lineWidth = 1;
              ctx.stroke();

              // Portrait
              ctx.save();
              canvasRoundRect(ctx, cx + 7, cy + 7, 34, 34, 7);
              ctx.clip();
              ctx.fillStyle = '#1d2434';
              ctx.fillRect(cx + 7, cy + 7, 34, 34);
              var img = imgMap[h.portrait];
              if (img) drawCanvasCover(ctx, img, cx + 7, cy + 7, 34, 34);
              ctx.restore();

              // Name
              ctx.fillStyle = '#f1f5f9';
              ctx.font = '600 13px ' + FONT;
              ctx.fillText(canvasFitText(ctx, h.name, CHIP_W - 7 - 34 - 9 - 10), cx + 50, cy + 29);
            });
          }

          // Row border
          canvasRoundRect(ctx, PAD + 0.5, y + 0.5, contentW - 1, rowH - 1, 14);
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.10)';
          ctx.lineWidth = 1;
          ctx.stroke();

          y += rowH + ROW_GAP;
        });

        // Footer
        y += 6;
        ctx.fillStyle = '#64748b';
        ctx.font = '600 12px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText(unassigned > 0 ? tr('customImageUnassigned', { n: unassigned }) : tr('customImageAllPlaced'), PAD, y + 16);
        ctx.textAlign = 'right';
        ctx.fillText(tr('customImageFooter'), W - PAD, y + 16);

        resolve(canvas);
      }).catch(reject);
    });
  }

  /* === SHARED IMAGE EXPORT (PNG / JPG / SHARE) === */
  function getRuneOptions() {
    var presets = META.runeBuildPresets || [];
    return presets.length ? presets.map(function (pr) {
      return [pr.id, (pr.label && (pr.label[ui.lang] || pr.label.en)) || pr.id];
    }) : [
      ['fury', '7 Fury (+140% ATK)'],
      ['mixed_fp', '4 Fury + 3 Precision (+80% ATK, +30 Crit)'],
      ['ward', '7 Ward (+140% DEF)'],
      ['vigor', '7 Vigor (+140% HP)'],
      ['precision', '7 Precision (+70 Crit Rate)'],
      ['swift', '7 Swift (+70 Speed)']
    ];
  }

  function buildTeamCanvas() {
    return new Promise(function (resolve, reject) {
      var heroes = getHeroes();
      var byId = getById(heroes);
      var formation = ui.formation === '1-1-1-1-1' ? '1-1-1-1-1' : '1-2-2';
      var formObj = (META.formations && META.formations[formation]) || (META.formations && META.formations['1-2-2']);
      var formSlots = (formObj && formObj.slots) || [];
      var runeOptions = getRuneOptions();
      var runeLabelMap = {};
      runeOptions.forEach(function (ro) { runeLabelMap[ro[0]] = ro[1]; });
      var diag = Logic.analyzeTeam(state.activeSlots, byId, META);

      var portraitUrls = {};
      for (var i = 0; i < formSlots.length; i++) {
        var hid = state.activeSlots[i];
        if (hid && byId[hid]) portraitUrls[byId[hid].portrait] = true;
      }
      var urlList = Object.keys(portraitUrls);

      Promise.all(urlList.map(loadImageEl)).then(function (imgs) {
        var imgMap = {};
        urlList.forEach(function (u, idx) { imgMap[u] = imgs[idx]; });

        var FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
        var W = 1200, PAD = 36, SCALE = 2, HEADER_H = 128, TMP_H = 1500;
        var contentW = W - PAD * 2;
        var canvas = document.createElement('canvas');
        canvas.width = W * SCALE;
        canvas.height = TMP_H * SCALE;
        var ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('no-ctx')); return; }
        ctx.scale(SCALE, SCALE);

        // Background + accents (same style as tier list image)
        ctx.fillStyle = '#0d1017';
        ctx.fillRect(0, 0, W, TMP_H);
        var bgGlow = ctx.createRadialGradient(W * 0.82, 0, 20, W * 0.82, 0, 520);
        bgGlow.addColorStop(0, 'rgba(240, 184, 73, 0.14)');
        bgGlow.addColorStop(1, 'rgba(240, 184, 73, 0)');
        ctx.fillStyle = bgGlow;
        ctx.fillRect(0, 0, W, HEADER_H + 40);
        var topBar = ctx.createLinearGradient(0, 0, W, 0);
        topBar.addColorStop(0, '#f0b849');
        topBar.addColorStop(0.55, '#fbbf24');
        topBar.addColorStop(1, 'rgba(240, 184, 73, 0)');
        ctx.fillStyle = topBar;
        ctx.fillRect(0, 0, W, 4);

        // Header
        var locale = ui.lang === 'pt' ? 'pt-BR' : (ui.lang === 'es' ? 'es' : 'en-US');
        var dateStr = new Date().toLocaleDateString(locale);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f0b849';
        ctx.font = '800 36px ' + FONT;
        ctx.fillText(tr('teamImageTitle'), PAD, 62);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 15px ' + FONT;
        ctx.fillText(tr('teamImageSub', { formation: formation, n: diag.filledCount, date: dateStr }), PAD, 92);

        // Formation cards
        var isLine = formation === '1-1-1-1-1';
        var boxes = [];
        var formationH;
        var cGap = 16, cH = 112;
        if (isLine) {
          var lGap = 12;
          var lW = (contentW - lGap * 4) / 5;
          var lH = 166;
          for (var li = 0; li < 5; li++) boxes.push({ x: PAD + li * (lW + lGap), y: HEADER_H, w: lW, h: lH });
          formationH = lH;
        } else {
          var cW = 360;
          var rowTwoStart = PAD + (contentW - (cW * 2 + cGap)) / 2;
          boxes.push({ x: PAD + (contentW - cW) / 2, y: HEADER_H, w: cW, h: cH });
          boxes.push({ x: rowTwoStart, y: HEADER_H + (cH + cGap), w: cW, h: cH });
          boxes.push({ x: rowTwoStart + cW + cGap, y: HEADER_H + (cH + cGap), w: cW, h: cH });
          boxes.push({ x: rowTwoStart, y: HEADER_H + 2 * (cH + cGap), w: cW, h: cH });
          boxes.push({ x: rowTwoStart + cW + cGap, y: HEADER_H + 2 * (cH + cGap), w: cW, h: cH });
          formationH = 3 * cH + 2 * cGap;
        }

        boxes.forEach(function (box, idx) {
          var sl = formSlots[idx] || { pos: { en: '' } };
          var posLbl = (sl.pos && (sl.pos[ui.lang] || sl.pos.en)) || '';
          var hid = state.activeSlots[idx];
          var h = hid ? byId[hid] : null;
          var x = box.x, y = box.y, w = box.w, hh = box.h;

          if (!h) {
            canvasRoundRect(ctx, x + 0.5, y + 0.5, w - 1, hh - 1, 14);
            ctx.fillStyle = '#0f131c';
            ctx.fill();
            ctx.save();
            ctx.setLineDash([6, 6]);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
            ctx.textAlign = 'center';
            if (isLine) {
              ctx.fillStyle = '#94a3b8';
              ctx.font = '700 10px ' + FONT;
              ctx.fillText(canvasFitText(ctx, String(posLbl).toUpperCase(), w - 16), x + w / 2, y + 30);
              ctx.fillStyle = '#64748b';
              ctx.font = '600 13px ' + FONT;
              ctx.fillText(canvasFitText(ctx, tr('teamSlotEmpty'), w - 16), x + w / 2, y + 100);
            } else {
              ctx.fillStyle = '#94a3b8';
              ctx.font = '700 10px ' + FONT;
              ctx.fillText(canvasFitText(ctx, String(posLbl).toUpperCase(), w - 28), x + w / 2, y + hh / 2 - 10);
              ctx.fillStyle = '#64748b';
              ctx.font = '600 13px ' + FONT;
              ctx.fillText(tr('teamSlotEmpty'), x + w / 2, y + hh / 2 + 12);
            }
            ctx.textAlign = 'left';
            return;
          }

          // Filled card
          canvasRoundRect(ctx, x, y, w, hh, 14);
          ctx.fillStyle = '#161b27';
          ctx.fill();
          ctx.save();
          canvasRoundRect(ctx, x, y, w, hh, 14);
          ctx.clip();
          ctx.fillStyle = '#f0b849';
          ctx.fillRect(x, y, w, 3);
          ctx.restore();
          canvasRoundRect(ctx, x + 0.5, y + 0.5, w - 1, hh - 1, 14);
          ctx.strokeStyle = 'rgba(240, 184, 73, 0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();

          var img = imgMap[h.portrait];
          var runeTxt = runeLabelMap[state.activeRunes[idx] || 'fury'] || '';

          if (isLine) {
            var pSize = 68;
            var px = x + (w - pSize) / 2;
            var py = y + 24;
            ctx.save();
            canvasRoundRect(ctx, px, py, pSize, pSize, 12);
            ctx.clip();
            ctx.fillStyle = '#0f131c';
            ctx.fillRect(px, py, pSize, pSize);
            if (img) drawCanvasCover(ctx, img, px, py, pSize, pSize);
            ctx.restore();
            canvasRoundRect(ctx, px + 0.5, py + 0.5, pSize - 1, pSize - 1, 12);
            ctx.strokeStyle = 'rgba(240, 184, 73, 0.30)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 9.5px ' + FONT;
            ctx.fillText(canvasFitText(ctx, String(posLbl).toUpperCase(), w - 20), x + w / 2, y + 16);
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '700 14px ' + FONT;
            ctx.fillText(canvasFitText(ctx, h.name, w - 20), x + w / 2, y + 116);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 11px ' + FONT;
            ctx.fillText(canvasFitText(ctx, h.role + ' · ' + h.element, w - 20), x + w / 2, y + 133);
            ctx.fillStyle = '#f0b849';
            ctx.font = '600 10.5px ' + FONT;
            ctx.fillText(canvasFitText(ctx, runeTxt, w - 20), x + w / 2, y + 151);
            ctx.textAlign = 'left';
          } else {
            var size = 68;
            var ix = x + 16;
            var iy = y + (hh - size) / 2;
            ctx.save();
            canvasRoundRect(ctx, ix, iy, size, size, 12);
            ctx.clip();
            ctx.fillStyle = '#0f131c';
            ctx.fillRect(ix, iy, size, size);
            if (img) drawCanvasCover(ctx, img, ix, iy, size, size);
            ctx.restore();
            canvasRoundRect(ctx, ix + 0.5, iy + 0.5, size - 1, size - 1, 12);
            ctx.strokeStyle = 'rgba(240, 184, 73, 0.30)';
            ctx.lineWidth = 1;
            ctx.stroke();

            var tx = ix + size + 16;
            var maxTxtW = x + w - tx - 14;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 10px ' + FONT;
            ctx.fillText(canvasFitText(ctx, String(posLbl).toUpperCase(), maxTxtW), tx, y + 27);
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '700 17px ' + FONT;
            ctx.fillText(canvasFitText(ctx, h.name, maxTxtW), tx, y + 49);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 12px ' + FONT;
            ctx.fillText(canvasFitText(ctx, h.role + ' · ' + h.element, maxTxtW), tx, y + 69);
            ctx.fillStyle = '#f0b849';
            ctx.font = '600 11.5px ' + FONT;
            ctx.fillText(canvasFitText(ctx, runeTxt, maxTxtW), tx, y + 89);
          }
        });

        // Summary panel: coverage, elements, bonds and warnings
        var panelPad = 20;
        var innerX = PAD + panelPad;
        var innerW = contentW - panelPad * 2;
        var checkItems = [
          [tr('tags.damage_reduction') + ' / Tank', !!(diag.mechanics.damage_reduction || diag.mechanics.taunt || diag.roles.Tank)],
          [tr('tags.shield'), !!diag.mechanics.shield],
          [tr('tags.heal'), !!(diag.roles.Healer || diag.mechanics.heal)],
          ['DPS', !!(diag.roles['Melee DPS'] || diag.roles['Ranged DPS'] || diag.roles['Mage DPS'] || diag.roles.Assassin)],
          [tr('tags.stat_buff') + ' / ' + tr('tags.energy'), !!(diag.mechanics.stat_buff || diag.mechanics.energy || diag.roles.Support)]
        ].map(function (c) {
          return {
            text: (c[1] ? '✓ ' : '· ') + c[0],
            bg: c[1] ? 'rgba(52, 211, 153, 0.14)' : '#0f131c',
            fg: c[1] ? '#34d399' : '#94a3b8',
            border: c[1] ? 'rgba(52, 211, 153, 0.35)' : 'rgba(226, 232, 240, 0.10)'
          };
        });
        var elColors = { Blossom: '#f28bb5', Tide: '#4eb8f0', Ember: '#f47a42', Frost: '#8ce0ff', Shadow: '#ad7ef5', Light: '#f6dc78' };
        var elItems = Object.keys(diag.elements).map(function (el) {
          return { text: el + ' x' + diag.elements[el], bg: '#0f131c', fg: elColors[el] || '#f0b849', border: 'rgba(226, 232, 240, 0.14)' };
        });
        var bondItems = [];
        if (diag.tankAuraActive) {
          bondItems.push({ text: '✓ ' + tr('diagTankAuraOn'), bg: 'rgba(52, 211, 153, 0.14)', fg: '#34d399', border: 'rgba(52, 211, 153, 0.35)' });
        }
        diag.activeElementBonds.forEach(function (eb) {
          bondItems.push({ text: eb.element + ' ' + eb.count + 'x: ' + eb.stat + ' ' + eb.bonus, bg: 'rgba(52, 211, 153, 0.14)', fg: '#34d399', border: 'rgba(52, 211, 153, 0.35)' });
        });
        diag.activeComboBonds.forEach(function (cb) {
          bondItems.push({ text: cb.name + ': ' + cb.bonus, bg: 'rgba(52, 211, 153, 0.14)', fg: '#34d399', border: 'rgba(52, 211, 153, 0.35)' });
        });
        var warnLines = [];
        (diag.warningKeys || []).forEach(function (wk) { warnLines.push(tr(wk)); });
        (diag.advisoryKeys || []).forEach(function (ak) { warnLines.push(tr(ak, { names: diag.dotHeroes.join(', ') })); });

        function drawPillRow(sctx, items, cx, cy, maxW, pillH, gap) {
          var x = cx;
          items.forEach(function (it) {
            sctx.font = '600 12px ' + FONT;
            var tw = sctx.measureText(it.text).width;
            var pw = Math.min(maxW, Math.ceil(tw + 24));
            if (x > cx && x + pw > cx + maxW) { x = cx; cy += pillH + gap; }
            canvasRoundRect(sctx, x, cy, pw, pillH, pillH / 2);
            sctx.fillStyle = it.bg;
            sctx.fill();
            if (it.border) {
              sctx.strokeStyle = it.border;
              sctx.lineWidth = 1;
              sctx.stroke();
            }
            sctx.fillStyle = it.fg;
            sctx.font = '600 12px ' + FONT;
            sctx.textAlign = 'left';
            sctx.textBaseline = 'middle';
            sctx.fillText(canvasFitText(sctx, it.text, pw - 20), x + 12, cy + pillH / 2 + 0.5);
            x += pw + gap;
          });
          sctx.textBaseline = 'alphabetic';
          return cy + pillH;
        }

        function drawSummary(sctx, startY, panelEndY) {
          if (panelEndY != null) {
            canvasRoundRect(sctx, PAD, startY, contentW, panelEndY - startY, 14);
            sctx.fillStyle = '#161b27';
            sctx.fill();
            canvasRoundRect(sctx, PAD + 0.5, startY + 0.5, contentW - 1, panelEndY - startY - 1, 14);
            sctx.strokeStyle = 'rgba(226, 232, 240, 0.10)';
            sctx.lineWidth = 1;
            sctx.stroke();
          }
          var cx = innerX;
          var cy;
          sctx.textAlign = 'left';
          sctx.fillStyle = '#f0b849';
          sctx.font = '700 18px ' + FONT;
          sctx.fillText(tr('diagTitle', { n: diag.filledCount }), cx, startY + 38);
          cy = startY + 54;
          cy = drawPillRow(sctx, checkItems, cx, cy, innerW, 28, 8) + 12;
          if (elItems.length) cy = drawPillRow(sctx, elItems, cx, cy, innerW, 26, 8) + 16;
          else cy += 4;

          sctx.fillStyle = '#f1f5f9';
          sctx.font = '700 13px ' + FONT;
          sctx.textAlign = 'left';
          sctx.fillText(tr('diagBondsTitle'), cx, cy + 2);
          cy += 14;
          if (bondItems.length) {
            cy = drawPillRow(sctx, bondItems, cx, cy, innerW, 28, 8);
          } else {
            sctx.fillStyle = '#94a3b8';
            sctx.font = '500 12px ' + FONT;
            sctx.fillText(tr('diagNoBonds'), cx, cy + 14);
            cy += 18;
          }

          if (warnLines.length) {
            cy += 12;
            sctx.font = '500 12px ' + FONT;
            warnLines.forEach(function (w) {
              var lines = canvasWrapText(sctx, w, innerW - 16);
              sctx.fillStyle = '#f87171';
              lines.forEach(function (ln, li) {
                if (li === 0) sctx.fillText('•', cx, cy + 13);
                sctx.fillText(ln, cx + 14, cy + 13);
                cy += 18;
              });
              cy += 3;
            });
          } else if (diag.filledCount === 5) {
            cy += 12;
            sctx.fillStyle = '#34d399';
            sctx.font = '600 12px ' + FONT;
            var okLines = canvasWrapText(sctx, tr('diagComplete'), innerW);
            okLines.forEach(function (ln) {
              sctx.fillText(ln, cx, cy + 13);
              cy += 18;
            });
          }
          return cy + 18;
        }

        var summaryStart = HEADER_H + formationH + 20;
        var measureCtx = document.createElement('canvas').getContext('2d');
        var summaryEnd = drawSummary(measureCtx, summaryStart, null);
        drawSummary(ctx, summaryStart, summaryEnd);

        // Footer
        var footY = summaryEnd + 18 + 16;
        ctx.fillStyle = '#64748b';
        ctx.font = '600 12px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText(tr('teamImageFooterLeft', { formation: formation }), PAD, footY);
        ctx.textAlign = 'right';
        ctx.fillText(tr('customImageFooter'), W - PAD, footY);

        // Crop to exact height
        var finalH = Math.ceil(footY + 22);
        var out = document.createElement('canvas');
        out.width = W * SCALE;
        out.height = finalH * SCALE;
        var octx = out.getContext('2d');
        octx.drawImage(canvas, 0, 0, W * SCALE, finalH * SCALE, 0, 0, W * SCALE, finalH * SCALE);
        resolve(out);
      }).catch(reject);
    });
  }

  var exportBusy = {};
  function exportCanvasImage(conf) {
    if (exportBusy[conf.key]) return;
    exportBusy[conf.key] = true;
    var btns = conf.buttons.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    btns.forEach(function (b) { b.disabled = true; });
    setExportStatus(conf.statusId, tr('customExporting'), false);

    var unlock = function () {
      exportBusy[conf.key] = false;
      btns.forEach(function (b) { b.disabled = false; });
    };

    conf.build().then(function (canvas) {
      var isJpeg = conf.format === 'jpeg';
      var mime = isJpeg ? 'image/jpeg' : 'image/png';
      var ext = isJpeg ? 'jpg' : 'png';
      var fileName = conf.fileBase + '.' + ext;
      canvas.toBlob(function (blob) {
        if (!blob) {
          unlock();
          setExportStatus(conf.statusId, tr('customExportError'), true);
          return;
        }
        if (conf.mode === 'share') {
          var pngBlobPromise = isJpeg ? new Promise(function (res) { canvas.toBlob(function (b) { res(b || blob); }, 'image/png'); }) : Promise.resolve(blob);
          pngBlobPromise.then(function (pngBlob) {
            var file = new File([pngBlob], conf.fileBase + '.png', { type: 'image/png' });
            return navigator.share({ files: [file], title: conf.shareTitle, text: conf.shareText });
          }).then(function () {
            unlock();
            setExportStatus(conf.statusId, tr(conf.sharedKey || 'customShared'), false);
          }).catch(function (err) {
            unlock();
            if (err && err.name === 'AbortError') { setExportStatus(conf.statusId, '', false); return; }
            downloadBlob(blob, fileName);
            setExportStatus(conf.statusId, tr('customShareFallback'), false);
          });
          return;
        }
        unlock();
        downloadBlob(blob, fileName);
        setExportStatus(conf.statusId, tr(isJpeg ? 'customJpgSaved' : 'customPngSaved'), false);
      }, mime, 0.92);
    }).catch(function () {
      unlock();
      setExportStatus(conf.statusId, tr('customExportError'), true);
    });
  }

  function exportCustomTierImage(format, mode) {
    exportCanvasImage({
      key: 'tier',
      format: format,
      mode: mode,
      build: buildCustomTierCanvas,
      fileBase: 'anime-souls-tier-list',
      statusId: 'custom-maker-status',
      buttons: ['btn-custom-png', 'btn-custom-jpg', 'btn-custom-share'],
      shareTitle: tr('customTitle'),
      shareText: tr('customShareText')
    });
  }

  function exportTeamImage(format, mode) {
    exportCanvasImage({
      key: 'team',
      format: format,
      mode: mode,
      build: buildTeamCanvas,
      fileBase: 'anime-souls-team-' + (ui.formation === '1-1-1-1-1' ? '1-1-1-1-1' : '1-2-2'),
      statusId: 'team-export-status',
      buttons: ['btn-team-png', 'btn-team-jpg', 'btn-team-share'],
      shareTitle: tr('teamImageTitle'),
      shareText: tr('teamShareText'),
      sharedKey: 'teamShared'
    });
  }

  function renderTiers() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var descMap = tr('tierDesc');
    var tiers = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F'];
    var roles = ['ALL', 'Tank', 'Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin', 'Support', 'Healer'];
    var mh = META_151.modeHighlights || {};

    var tabBar =
      '<div class="segmented tier-subtabs" role="tablist" aria-label="Tier views">' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'overall' ? ' is-active' : '') + '" data-tier-tab="overall">' + esc(tr('tierTabOverall')) + ' (' + heroes.length + ')</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'class' ? ' is-active' : '') + '" data-tier-tab="class">' + esc(tr('tierTabClass')) + '</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'modes' ? ' is-active' : '') + '" data-tier-tab="modes">' + esc(tr('tierTabModes')) + '</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'teams' ? ' is-active' : '') + '" data-tier-tab="teams">' + esc(tr('tierTabTeams')) + '</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'custom' ? ' is-active' : '') + '" data-tier-tab="custom">' + esc(tr('tierTabCustom')) + '</button>' +
      '</div>';

    var bodyHtml = '';
    var lastPatch = (META_151.patchNotes || [])[0] || null;
    var updatedDate = lastPatch ? lastPatch.date : (META_151.version || META.version || '');
    var groupForTier = function (t) {
      if (t === 'SSS' || t === 'SS') return 'tierGroupMeta';
      if (t === 'S' || t === 'A') return 'tierGroupGood';
      return 'tierGroupOff';
    };
    var infoHtml =
      '<details class="spec-panel tier-info">' +
        '<summary>' + esc(tr('tierInfoTitle')) + '</summary>' +
        '<p class="muted-line">' + esc(tr('tierInfo1')) + '</p>' +
        '<p class="muted-line">' + esc(tr('tierInfo2')) + '</p>' +
        '<p class="muted-line">' + esc(tr('tierInfo3')) + '</p>' +
        '<p class="muted-line">' + esc(tr('tierLastUpdated', { date: updatedDate })) + '</p>' +
        ((META_151.patchNotes || []).length ? '<h4 class="sub-panel-title">' + esc(tr('tierChangelogTitle')) + '</h4><ul class="home-patch-list">' + META_151.patchNotes.slice(0, 3).map(function (pn) { return '<li><strong>' + esc(pn.date) + ':</strong> ' + esc(pn.title) + '</li>'; }).join('') + '</ul>' : '') +
      '</details>';

    var tierOf = function (h) {
      if (ui.tierTab === 'class') return (META_151.tiersByHero || {})[h.name] || h.communityTier || 'B';
      return getEffectiveTier(h);
    };
    if (ui.tierTab === 'overall' || ui.tierTab === 'class') {
      var roleListT = uniqueField(heroes, 'role', ['Tank', 'Healer', 'Support', 'Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin']);
      var elListT = uniqueField(heroes, 'element', (META.elements || []).map(function (e) { return e.id; }));
      var rarListT = uniqueField(heroes, 'baseRarity', ['Unusual', 'Secret', 'Limited', 'Divine', 'Mythic', 'Legendary', 'Epic', 'Rare']);
      var selOpts = function (arr, cur) {
        return [['ALL', tr('allOpt')]].concat(arr.map(function (x) { return [x, x]; })).map(function (p) {
          return '<option value="' + esc(p[0]) + '"' + (p[0] === cur ? ' selected' : '') + '>' + esc(p[1]) + '</option>';
        }).join('');
      };
      var classChips = ui.tierTab === 'class' ? (
        '<div class="tier-class-chips">' +
          roles.map(function (r) {
            return '<button type="button" class="tag-chip' + (ui.tierClassFilter === r ? ' is-active' : '') + '" data-tier-class="' + esc(r) + '">' + esc(r === 'ALL' ? tr('allOpt') : r) + '</button>';
          }).join('') +
        '</div>'
      ) : '';
      var hasTierFilters = (ui.tierTab === 'overall' && ui.tierFilterRole !== 'ALL') || ui.tierFilterElement !== 'ALL' || ui.tierFilterRarity !== 'ALL';
      var filterBar = classChips +
        '<div class="facets-row tier-filter-row">' +
          (ui.tierTab === 'overall' ? '<label class="select-field"><span class="field-label">' + esc(tr('roleLabel')) + '</span><select id="tier-filter-role">' + selOpts(roleListT, ui.tierFilterRole) + '</select></label>' : '') +
          '<label class="select-field"><span class="field-label">' + esc(tr('elementLabel')) + '</span><select id="tier-filter-element">' + selOpts(elListT, ui.tierFilterElement) + '</select></label>' +
          '<label class="select-field"><span class="field-label">' + esc(tr('rarityLabel')) + '</span><select id="tier-filter-rarity">' + selOpts(rarListT, ui.tierFilterRarity) + '</select></label>' +
          (hasTierFilters ? '<button type="button" class="btn-ghost" id="btn-tier-clear-filters">' + esc(tr('clearFilters')) + '</button>' : '') +
        '</div>';

      var pool = heroes.filter(function (h) {
        if (ui.tierTab === 'class' && ui.tierClassFilter !== 'ALL' && h.role !== ui.tierClassFilter) return false;
        if (ui.tierTab === 'overall' && ui.tierFilterRole !== 'ALL' && h.role !== ui.tierFilterRole) return false;
        if (ui.tierFilterElement !== 'ALL' && h.element !== ui.tierFilterElement) return false;
        if (ui.tierFilterRarity !== 'ALL' && h.baseRarity !== ui.tierFilterRarity) return false;
        return true;
      });

      bodyHtml = infoHtml + filterBar + (pool.length === 0
        ? '<div class="empty-state">' + esc(tr('emptyCodex')) + '</div>'
        : tiers.map(function (t) {
            var grp = pool.filter(function (h) { return tierOf(h) === t; });
            if ((ui.tierTab === 'class' && ui.tierClassFilter !== 'ALL') && !grp.length) return '';
            return (
              '<div class="tier-band">' +
                '<div class="tier-band-head" style="--tier-color:' + tierVar(t) + '">' +
                  '<span class="tier-band-letter">' + t + '</span>' +
                  '<span class="tier-band-tag">' + esc(tr(groupForTier(t))) + '</span>' +
                  '<span class="tier-band-desc">' + esc(descMap[t] || '') + '</span>' +
                  '<span class="tabular-num muted-line">' + grp.length + '</span>' +
                '</div>' +
                '<div class="tier-chips-grid">' +
                  (grp.length ? grp.map(function (h) {
                    return (
                      '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '">' +
                        '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                        '<span>' + esc(h.name) + '</span>' +
                      '</button>'
                    );
                  }).join('') : '<span class="muted-line tier-band-empty">—</span>') +
                '</div>' +
              '</div>'
            );
          }).join(''));
    } else if (ui.tierTab === 'modes') {
      bodyHtml = infoHtml + '<div class="mode-cards-grid">' + MODE_DEFS.map(function (md) {
        var names = mh[md.key] || [];
        var chips = names.map(function (nm) {
          var h = heroes.find(function (x) { return x.name === nm; });
          if (!h) return '';
          return (
            '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '">' +
              '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
              '<span>' + esc(h.name) + '</span>' +
            '</button>'
          );
        }).join('');
        return (
          '<div class="spec-panel mode-card">' +
            '<h3 class="panel-title">' + esc(tr(md.title)) + '</h3>' +
            '<p class="muted-line" style="margin:2px 0 12px">' + esc(tr(md.sub)) + '</p>' +
            '<div class="tier-chips-grid">' + chips + '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    } else if (ui.tierTab === 'teams') {
      var avgGrade = function (grp) {
        if (!grp.length) return '-';
        var sum = 0;
        grp.forEach(function (h) { var o = Logic.TIER_ORDER[getEffectiveTier(h)]; sum += (o === undefined ? 6 : o); });
        return tiers[Math.round(sum / grp.length)] || '-';
      };
      var findHeroByName = function (nm) { return heroes.find(function (x) { return x.name === nm; }); };
      var teamCard = function (team) {
        var chips = team.heroes.map(function (h) {
          return '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '"><img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy"><span>' + esc(h.name) + '</span></button>';
        }).join('');
        return '<div class="spec-panel team-card">' +
          '<div class="team-card-head"><h3 class="panel-title">' + esc(team.title) + '</h3>' +
            (team.bond ? '<span class="nav-badge">' + esc(team.bond) + '</span>' : '') +
            '<span class="mini-tag">' + esc(tr('avgStrength', { grade: team.grade })) + '</span>' +
          '</div>' +
          '<div class="tier-chips-grid team-chips">' + chips + '</div>' +
          '<div class="action-row team-card-foot"><button type="button" class="btn-primary" data-load-team="' + team.ids.join(',') + '" data-team-formation="' + team.formation + '">' + esc(tr('openInBuilder')) + '</button></div>' +
        '</div>';
      };
      var starterTeams = ((META_151.beginnerGuide && META_151.beginnerGuide.starterTemplates) || []).map(function (st) {
        var grp = (st.heroes || []).map(findHeroByName).filter(Boolean);
        return { title: st.name, bond: st.bond || '', heroes: grp, ids: grp.map(function (h) { return h.id; }), formation: '1-2-2', grade: avgGrade(grp) };
      });
      var ownedCountT = heroes.filter(function (h) { return h.owned; }).length;
      var bestOwned = Logic.buildBestTeam(heroes, META);
      var ownedSectionHtml = bestOwned ? (
        '<section class="team-section"><h3 class="sub-panel-title">' + esc(tr('ownedTeamTitle')) + '</h3>' +
          '<p class="muted-line" style="margin:0 0 12px">' + esc(tr('ownedTeamNote', { owned: ownedCountT, total: heroes.length })) + '</p>' +
          (bestOwned.members.length < 5 ? '<p class="muted-line" style="margin:0 0 12px">' + esc(tr('ownedTeamPartial')) + '</p>' : '') +
          '<div class="teams-grid">' + teamCard({ title: tr('ownedTeamTitle'), bond: '', heroes: bestOwned.members, ids: bestOwned.slots.map(function (id) { return id || 0; }), formation: '1-2-2', grade: avgGrade(bestOwned.members) }) + '</div>' +
        '</section>'
      ) : (
        '<section class="team-section"><h3 class="sub-panel-title">' + esc(tr('ownedTeamTitle')) + '</h3>' +
          '<div class="spec-panel">' +
            '<p class="muted-line" style="margin:0 0 12px">' + esc(tr('ownedTeamEmpty')) + '</p>' +
            '<div class="action-row"><button type="button" class="btn-primary" data-goto-view="codex">' + esc(tr('ownedTeamGoCodex')) + '</button></div>' +
          '</div>' +
        '</section>'
      );
      var modeTeams = MODE_DEFS.map(function (md) {
        var list = (mh[md.key] || []).map(findHeroByName).filter(Boolean);
        var picked = [];
        var take = function (pred) {
          for (var i = 0; i < list.length && picked.length < 5; i++) {
            if (picked.indexOf(list[i]) === -1 && pred(list[i])) { picked.push(list[i]); break; }
          }
        };
        take(function (h) { return h.role === 'Tank'; });
        take(function (h) { return h.role === 'Healer'; });
        take(function (h) { return ['Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin'].indexOf(h.role) !== -1; });
        take(function (h) { return h.role === 'Support'; });
        list.forEach(function (h) { if (picked.length < 5 && picked.indexOf(h) === -1) picked.push(h); });
        picked.sort(function (a, b) {
          var pa = a.role === 'Tank' ? 0 : (a.role === 'Healer' ? 2 : 1);
          var pb = b.role === 'Tank' ? 0 : (b.role === 'Healer' ? 2 : 1);
          return pa - pb;
        });
        return { title: tr(md.title), bond: '', heroes: picked, ids: picked.map(function (h) { return h.id; }), formation: md.formation, grade: avgGrade(picked) };
      });
      bodyHtml = infoHtml +
        '<p class="page-sub tier-teams-sub">' + esc(tr('tierTeamsSub')) + '</p>' +
        ownedSectionHtml +
        '<section class="team-section"><h3 class="sub-panel-title">' + esc(tr('tierTeamsStarter')) + '</h3><div class="teams-grid">' + starterTeams.map(teamCard).join('') + '</div></section>' +
        '<section class="team-section"><h3 class="sub-panel-title">' + esc(tr('tierTeamsModes')) + '</h3><p class="muted-line" style="margin:0 0 12px">' + esc(tr('tierTeamsModeNote')) + '</p><div class="teams-grid">' + modeTeams.map(teamCard).join('') + '</div></section>';
    } else if (ui.tierTab === 'custom') {
      var brushes = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F', 'REORDER', 'NONE'];
      var selHeroObj = ui.customSelectedHeroId ? heroes.find(function (x) { return x.id === ui.customSelectedHeroId; }) : null;
      var reorderControls = (ui.customBrush === 'REORDER' || selHeroObj) ? (
        '<div class="custom-reorder-bar">' +
          '<span class="muted-line">' + (selHeroObj ? ('Selected: <strong>' + esc(selHeroObj.name) + '</strong>') : 'Tap a hero to select, then use arrows or drag &amp; drop to reorder') + '</span>' +
          (selHeroObj ? (
            '<div class="action-row">' +
              '<button type="button" class="btn-mini" id="btn-custom-move-left" title="Move left">◀</button>' +
              '<button type="button" class="btn-mini" id="btn-custom-move-right" title="Move right">▶</button>' +
              '<button type="button" class="btn-mini" id="btn-custom-deselect">✕</button>' +
            '</div>'
          ) : '') +
        '</div>'
      ) : '';
      var toolbar =
        '<div class="spec-panel custom-maker-panel">' +
          '<div class="custom-maker-top">' +
            '<div class="custom-maker-title"><h3 class="panel-title">' + esc(tr('customTitle')) + '</h3><p class="muted-line">' + esc(tr('customSub')) + ' · Drag &amp; drop or use ⇄ Reorder inside tiers.</p></div>' +
            '<div class="action-row">' +
              '<button type="button" class="btn-ghost" id="btn-custom-load-meta">' + esc(tr('customLoadMeta')) + '</button>' +
              '<button type="button" class="btn-ghost" id="btn-custom-clear">' + esc(tr('customClear')) + '</button>' +
              '<button type="button" class="btn-ghost" id="btn-custom-copy">' + esc(tr('customCopyJson')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="custom-export-row">' +
            '<span class="custom-export-label">' + esc(tr('customExportLabel')) + '</span>' +
            '<div class="action-row">' +
              '<button type="button" class="btn-primary" id="btn-custom-png">' + esc(tr('customDownloadPng')) + '</button>' +
              '<button type="button" class="btn-primary custom-btn-alt" id="btn-custom-jpg">' + esc(tr('customDownloadJpg')) + '</button>' +
              (canShareImages() ? '<button type="button" class="btn-ghost" id="btn-custom-share">' + esc(tr('customShare')) + '</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="custom-brush-row">' +
            '<div class="tier-class-chips custom-brushes">' +
              brushes.map(function (b) {
                var lbl = b === 'NONE' ? tr('customUnassign') : (b === 'REORDER' ? '⇄ Reorder' : getCustomTierName(b));
                return '<button type="button" class="tag-chip custom-brush-btn' + (ui.customBrush === b ? ' is-active' : '') + '" data-custom-brush="' + b + '">' + esc(lbl) + '</button>';
              }).join('') +
            '</div>' +
            '<span id="custom-maker-status" class="custom-status" role="status"></span>' +
          '</div>' +
          reorderControls +
        '</div>';

      var customBands = tiers.map(function (t) {
        var grp = getOrderedCustomTierHeroes(t, heroes);
        return (
          '<div class="tier-band" data-custom-drop-tier="' + t + '">' +
            '<div class="tier-band-head" style="--tier-color:' + tierVar(t) + '">' +
              '<input type="text" class="tier-band-letter tier-band-letter-input" data-custom-tier-name="' + t + '" value="' + esc(getCustomTierName(t)) + '" maxlength="16" aria-label="Tier name">' +
              '<span class="tier-band-tag">' + esc(tr(groupForTier(t))) + '</span>' +
              '<input type="text" class="tier-band-desc tier-band-desc-input" data-custom-tier-desc="' + t + '" value="' + esc(getCustomTierDesc(t, descMap)) + '" maxlength="80" aria-label="Tier description">' +
              '<span class="tabular-num muted-line">' + grp.length + '</span>' +
            '</div>' +
            '<div class="tier-chips-grid">' +
              (grp.length ? grp.map(function (h) {
                var isSel = ui.customSelectedHeroId === h.id;
                return (
                  '<button type="button" draggable="true" class="tier-hero-chip is-custom-chip' + (isSel ? ' is-selected-chip' : '') + '" data-custom-hero="' + h.id + '" data-custom-tier="' + t + '">' +
                    '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                    '<span>' + esc(h.name) + '</span>' +
                  '</button>'
                );
              }).join('') : '<span class="muted-line tier-band-empty">' + esc(tr('customEmptyHint')) + '</span>') +
            '</div>' +
          '</div>'
        );
      }).join('');

      var unassigned = heroes.filter(function (h) { return !ui.customTiers[h.id]; });
      var poolHtml =
        '<div class="spec-panel" data-custom-drop-tier="NONE" style="margin-top:16px">' +
          '<h4 class="sub-panel-title">' + esc(tr('customPoolTitle', { n: unassigned.length })) + '</h4>' +
          '<div class="tier-chips-grid">' +
            unassigned.map(function (h) {
              var isSel = ui.customSelectedHeroId === h.id;
              return (
                '<button type="button" draggable="true" class="tier-hero-chip is-custom-chip' + (isSel ? ' is-selected-chip' : '') + '" data-custom-hero="' + h.id + '" data-custom-tier="NONE">' +
                  '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                  '<span>' + esc(h.name) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>';

      bodyHtml = toolbar + customBands + poolHtml;
    }

    document.getElementById('tiers-body').innerHTML =
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('tiersHeading')) + '</h2><p class="page-sub">' + esc(tr('tiersSub')) + ' · ' + esc(tr('tiersUpdated', { n: heroes.length })) + '</p></div>' + tabBar + '</div>' +
      bodyHtml;
    syncUrlState();
  }

  function renderGuide() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var runes = META.runes || [];
    var pets = META.pets || {};
    var sp = pets.samplePet || {};

    var rRarities = (META.runeRarities || []).map(function (rr) {
      return '<tr><td><strong>' + esc(rr.rarity) + '</strong></td><td class="tabular-num">' + esc(rr.pctOne) + '</td><td class="tabular-num">' + esc(rr.pctSeven) + '</td><td class="tabular-num">' + esc(rr.flatOne) + '</td><td class="tabular-num">' + esc(rr.flatSeven) + '</td></tr>';
    }).join('');

    var runesHtml =
      '<table class="codex-table">' +
        '<thead><tr><th>' + esc(tr('colRune')) + '</th><th>' + esc(tr('colTotalStat')) + '</th><th>' + esc(tr('colPerSlot')) + '</th><th>' + esc(tr('colBestUse')) + '</th></tr></thead>' +
        '<tbody>' +
        runes.map(function (r) {
          var desc = (r.useFor && (r.useFor[ui.lang] || r.useFor.en)) || '';
          return '<tr><td><strong>' + esc(r.name) + '</strong></td><td class="tabular-num">' + esc(r.stat) + '</td><td class="tabular-num">' + esc(r.perSlot) + '</td><td>' + esc(desc) + '</td></tr>';
        }).join('') +
        '</tbody>' +
      '</table>';

    var raritiesTableHtml = rRarities ? (
      '<h4 class="sub-panel-title" style="margin-top:16px">' + esc(tr('runesMetaTitle')) + '</h4>' +
      '<div class="table-wrap"><table class="codex-table">' +
        '<thead><tr><th>' + esc(tr('thRarity')) + '</th><th>Fury/Ward/Vigor (x1)</th><th>x7</th><th>Precision/Swift (x1)</th><th>x7</th></tr></thead>' +
        '<tbody>' + rRarities + '</tbody>' +
      '</table></div>'
    ) : '';

    var petDropsHtml = (pets.prismheartEgg || []).map(function (p) {
      return '<div class="stat-row"><span><strong>' + esc(p.name) + '</strong> · ' + esc(p.rarity) + '</span><span class="tabular-num">' + esc(p.chance) + '</span></div>';
    }).join('');

    var eggsHtml = (pets.eggs || []).map(function (eg) {
      return '<div class="stat-row"><span><strong>' + esc(eg.name) + '</strong> · ' + esc(eg.cost) + '</span><span class="tabular-num muted-line">' + esc(eg.pool) + '</span></div>';
    }).join('');

    var secPet = META_151.secretPet;
    var secPetHtml = secPet ? (
      '<div class="pet-sample-box" style="margin-top:12px">' +
        '<img src="' + esc(secPet.image) + '" alt="' + esc(secPet.name) + '">' +
        '<div>' +
          '<div class="panel-title">' + esc(secPet.name) + ' · ' + esc(secPet.rarity) + ' <span class="nav-badge">' + esc(secPet.maxLevel) + '</span></div>' +
          '<div class="muted-line">' + esc(secPet.subtitle) + ' · ' + esc(tr('everyHero', { list: secPet.buffs.map(function (b) { return b.value + ' ' + b.stat; }).join(' · ') })) + '</div>' +
        '</div>' +
      '</div>'
    ) : '';

    var festivalPetsHtml =
      '<div class="spec-panel" style="margin-top:14px">' +
        '<h4 class="sub-panel-title">Winter Event — Limited Pets (Festival Egg)</h4>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' +
          '<div class="pet-sample-box" style="margin-top:0">' +
            '<img src="pets/glimmerwisp.png" alt="Glimmerwisp">' +
            '<div><div class="panel-title">Glimmerwisp</div><div class="muted-line">Festival Egg (Winter Event)</div></div>' +
          '</div>' +
          '<div class="pet-sample-box" style="margin-top:0">' +
            '<img src="pets/duskwing.png" alt="Duskwing">' +
            '<div><div class="panel-title">Duskwing</div><div class="muted-line">Festival Egg (Winter Event)</div></div>' +
          '</div>' +
          '<div class="pet-sample-box" style="margin-top:0">' +
            '<div>' +
              '<div class="panel-title">Nocthorn · Limited Unusual <span class="nav-badge">0.096%</span></div>' +
              '<div class="muted-line">Crown of the Long Night · Every hero: +15% Attack · +13% Health · +13% Defense · +6 Speed · +21% Crit damage</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    secPetHtml += festivalPetsHtml;

    document.getElementById('guide-body').innerHTML =
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('guideHeading')) + '</h2><p class="page-sub">' + esc(tr('guideSub')) + '</p></div></div>' +
      '<div class="spec-panel" style="margin-bottom:20px">' +
        '<h3 class="panel-title">' + esc(tr('runesTitle')) + '</h3>' +
        '<div class="table-wrap">' + runesHtml + '</div>' +
        raritiesTableHtml +
      '</div>' +
      '<div class="guide-split">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('petsTitle')) + '</h3>' +
          (sp.name ? (
            '<div class="pet-sample-box">' +
              '<img src="' + esc(pets.gnashmawArt || 'pets/gnashmaw.jpg') + '" alt="' + esc(sp.name) + '">' +
              '<div>' +
                '<div class="panel-title">' + esc(sp.name) + ' · ' + esc(sp.rarity) + '</div>' +
                '<div class="muted-line">' + esc(sp.buffs.map(function (b) { return b.stat + ' ' + b.value; }).join(' · ')) + '</div>' +
                '<p class="muted-line" style="margin-top:4px">' + esc((sp.note && (sp.note[ui.lang] || sp.note.en)) || '') + '</p>' +
              '</div>' +
            '</div>'
          ) : '') +
          secPetHtml +
          '<h4 class="sub-panel-title">' + esc(tr('prismTitle')) + '</h4>' +
          '<div class="stats-grid">' + petDropsHtml + '</div>' +
          '<h4 class="sub-panel-title">' + esc(tr('eggsTitle')) + '</h4>' +
          '<div class="stats-grid">' + eggsHtml + '</div>' +
        '</div>' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('petNestPreview')) + '</h3>' +
          '<img class="guide-img" src="' + esc(pets.screenshot || 'pets/pet_eggs.jpg') + '" alt="Pet Nest Eggs Overview">' +
          '<p class="muted-line" style="margin-top:8px">' + esc((pets.pityNote && (pets.pityNote[ui.lang] || pets.pityNote.en)) || '') + '</p>' +
        '</div>' +
      '</div>' +
      floatHtml;
    updateCountdowns();
    if (ui._countdownTimer) clearInterval(ui._countdownTimer);
    if (upcomingEv && !ui.dismissedEventFloat) {
      ui._countdownTimer = setInterval(function () {
        if (ui.activeView !== 'home' && ui.activeView !== 'events') { clearInterval(ui._countdownTimer); ui._countdownTimer = null; return; }
        updateCountdowns();
      }, 1000);
    }
  }

  function updateMathCalculatorReadouts() {
    var takenPct = Logic.calcDefTakenPct(ui.calcHp, ui.calcDef) * 100;
    var mitPct = 100 - takenPct;
    var fury = Math.max(0, Math.min(7, Number(ui.calcFury) || 0));
    var prec = Math.max(0, Math.min(7, Number(ui.calcPrec) || 0));
    var mult = Logic.calcStatMultiplier(fury, 20, ui.calcPetAtk, ui.calcAwake, 0);
    var outTaken = document.getElementById('calc-out-taken');
    var outMit = document.getElementById('calc-out-mit');
    var outMult = document.getElementById('calc-out-mult');
    if (outTaken) outTaken.textContent = takenPct.toFixed(1) + '%';
    if (outMit) outMit.textContent = mitPct.toFixed(1) + '%';
    if (outMult) outMult.textContent = 'x' + mult.toFixed(3) + ' (' + tr('calcCritPts', { n: prec * 10 }) + ')';
  }

  function renderCombatMath() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var cm = META.combatMath || {};
    var loc = function (obj) { return (obj && (obj[ui.lang] || obj.en)) || ''; };
    var elements = META.elements || [];
    var combos = META.comboBonds || [];
    var roleStats = META.roleBaseStats || [];
    var up = META.upcomingUpdate || {};

    var defRows = (cm.defTable || []).map(function (r) {
      return '<tr><td class="tabular-num">' + esc(r.hp) + '</td><td class="tabular-num">' + esc(r.def) + '</td><td class="tabular-num">' + esc(r.taken) + '</td></tr>';
    }).join('');

    var raidRows = (cm.raidMatrix || []).map(function (rm) {
      var w = loc(rm.works);
      var isNo = /no|não|sem|sin|off|deslig|desact/i.test(w);
      return '<tr><td><strong>' + esc(loc(rm.effect)) + '</strong></td><td class="' + (isNo ? 'stat-down' : 'stat-up') + '">' + esc(w) + '</td><td>' + esc(loc(rm.note)) + '</td></tr>';
    }).join('');

    var energyRows = (cm.energySources || []).map(function (esrc) {
      return '<div class="stat-row"><span>' + esc(loc(esrc.source)) + '</span><span class="tabular-num">' + esc(esrc.gain) + '</span></div>';
    }).join('');

    var elowenRows = (cm.elowenTest || []).map(function (et) {
      return '<tr><td class="tabular-num">' + esc(et.spd) + '</td><td class="tabular-num">' + esc(et.turn) + '</td><td class="tabular-num">' + et.basics + '</td><td class="tabular-num">' + et.actives + '</td><td class="tabular-num">' + et.ults + '</td></tr>';
    }).join('');

    var elBondsRows = elements.map(function (el) {
      return '<tr><td style="color:' + elementVar(el.id) + '"><strong>' + esc(el.id) + '</strong></td><td>' + esc(el.resists) + ' (-30%)</td><td>' + esc(el.bondStat) + '</td><td class="tabular-num">' + esc(el.bondTiers.join(' / ')) + '</td></tr>';
    }).join('');

    var comboRows = combos.map(function (c) {
      return '<tr><td><strong>' + esc(c.name) + '</strong></td><td>' + esc(c.needs) + '</td><td class="tabular-num">' + esc(c.bonus) + '</td></tr>';
    }).join('');

    var modesHtml = (cm.modesWaves || []).map(function (mw) {
      return '<div class="skill-card"><div class="skill-head"><span class="skill-name">' + esc(loc(mw.mode)) + '</span></div><p class="skill-desc">' + esc(loc(mw.rule)) + '</p></div>';
    }).join('');

    var roleRows = roleStats.map(function (rs) {
      return '<tr><td><strong>' + esc(rs.role) + '</strong></td><td class="num-col tabular-num">' + rs.hp + '</td><td class="num-col tabular-num">' + rs.atk + '</td><td class="num-col tabular-num">' + rs.def + '</td><td class="num-col tabular-num">' + rs.speed + '</td><td class="num-col tabular-num">' + esc(rs.cr) + '</td><td class="num-col tabular-num">' + esc(rs.cd) + '</td></tr>';
    }).join('');

    var boosterChips = (cm.atkHealBoosters || []).map(function (b) {
      return '<span class="mini-tag">' + esc(b) + '</span>';
    }).join('');

    document.getElementById('math-body').innerHTML =
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('mathHeading')) + '</h2><p class="page-sub">' + esc(tr('mathSub', { date: cm.verifiedDate || '17 Dec 2026' })) + '</p></div></div>' +

      '<div class="spec-panel" style="margin-bottom:16px">' +
        '<h3 class="panel-title">' + esc(tr('mathCalcTitle')) + '</h3>' +
        '<div class="facets-row" style="margin-top:12px">' +
          '<label class="select-field"><span class="field-label">' + esc(tr('mathCalcHp')) + '</span><input type="number" id="calc-in-hp" class="compact-input" min="1" step="1000" value="' + ui.calcHp + '"></label>' +
          '<label class="select-field"><span class="field-label">' + esc(tr('mathCalcDef')) + '</span><input type="number" id="calc-in-def" class="compact-input" min="0" step="1000" value="' + ui.calcDef + '"></label>' +
          '<label class="select-field"><span class="field-label">' + esc(tr('mathCalcFury')) + '</span><input type="number" id="calc-in-fury" class="compact-input" min="0" max="7" value="' + ui.calcFury + '"></label>' +
          '<label class="select-field"><span class="field-label">' + esc(tr('mathCalcPrec')) + '</span><input type="number" id="calc-in-prec" class="compact-input" min="0" max="7" value="' + ui.calcPrec + '"></label>' +
          '<label class="select-field"><span class="field-label">' + esc(tr('mathCalcPet')) + '</span><input type="number" id="calc-in-pet" class="compact-input" min="0" step="0.1" value="' + ui.calcPetAtk + '"></label>' +
          '<label class="select-field"><span class="field-label">' + esc(tr('mathCalcAwake')) + '</span><input type="number" id="calc-in-awake" class="compact-input" min="0" max="15" value="' + ui.calcAwake + '"></label>' +
        '</div>' +
        '<div class="stats-grid" style="margin-top:8px">' +
          '<div class="stat-row"><span>' + esc(tr('mathCalcTaken')) + '</span><strong class="tabular-num" id="calc-out-taken">20.0%</strong></div>' +
          '<div class="stat-row"><span>' + esc(tr('mathCalcMitigated')) + '</span><strong class="stat-up tabular-num" id="calc-out-mit">80.0%</strong></div>' +
          '<div class="stat-row"><span>' + esc(tr('mathCalcMult')) + '</span><strong class="stat-up tabular-num" id="calc-out-mult">x1.000</strong></div>' +
        '</div>' +
      '</div>' +

      '<div class="guide-split" style="margin-bottom:16px">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathHitOrderTitle')) + '</h3>' +
          '<pre class="math-code">' + esc(cm.hitOrderCode || '') + '</pre>' +
          '<p class="lore-copy">' + esc(tr('mathTankShieldNotes')) + '</p>' +
        '</div>' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathDefCurveTitle')) + '</h3>' +
          '<pre class="math-code">' + esc(cm.defFormulaCode || '') + '</pre>' +
          '<div class="table-wrap" style="margin-bottom:8px"><table class="codex-table"><thead><tr><th>HP</th><th>DEF</th><th>' + esc(tr('thTaken')) + '</th></tr></thead><tbody>' + defRows + '</tbody></table></div>' +
          '<p class="lore-copy">' + esc(tr('mathDefRuleNote')) + '</p>' +
        '</div>' +
      '</div>' +

      '<div class="spec-panel" style="margin-bottom:16px">' +
        '<h3 class="panel-title">' + esc(tr('mathRaidTitle')) + '</h3>' +
        '<p class="page-sub" style="margin-bottom:12px">' + esc(tr('mathRaidSub')) + '</p>' +
        '<div class="table-wrap"><table class="codex-table"><thead><tr><th>' + esc(tr('thEffect')) + '</th><th>' + esc(tr('thStatus')) + '</th><th>' + esc(tr('thDetail')) + '</th></tr></thead><tbody>' + raidRows + '</tbody></table></div>' +
      '</div>' +

      '<div class="guide-split" style="margin-bottom:16px">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathSpeedTitle')) + '</h3>' +
          '<pre class="math-code">' + esc(cm.speedFormulaCode || '') + '</pre>' +
          '<p class="lore-copy" style="margin-bottom:12px">' + esc(tr('mathSpeedNote')) + '</p>' +
          '<div class="skills-stack" style="margin-bottom:12px">' + energyRows + '</div>' +
          '<div class="table-wrap"><table class="codex-table"><thead><tr><th>' + esc(tr('thSpeedElowen')) + '</th><th>' + esc(tr('thTurn')) + '</th><th>' + esc(tr('thBasics')) + '</th><th>' + esc(tr('thActives')) + '</th><th>' + esc(tr('thUlts')) + '</th></tr></thead><tbody>' + elowenRows + '</tbody></table></div>' +
        '</div>' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathStatHealTitle')) + '</h3>' +
          '<pre class="math-code">' + esc((cm.statOrderSteps || []).join('\n')) + '</pre>' +
          '<p class="lore-copy" style="margin-bottom:8px">' + esc(tr('mathStatNote')) + '</p>' +
          '<p class="lore-copy" style="margin-bottom:8px">' + esc(tr('mathHealNote')) + '</p>' +
          '<div class="card-tags">' + boosterChips + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="spec-panel" style="margin-bottom:16px">' +
        '<h3 class="panel-title">' + esc(tr('mathElementsTitle')) + '</h3>' +
        '<p class="page-sub" style="margin-bottom:12px">' + esc(tr('mathElemCycleNote')) + ' · Cycle 2: Wind → Earth → Electric → Cosmos → Wind (-30%). Nobody resists God.</p>' +
        '<figure class="pw-guide-figure" style="margin-bottom:14px">' +
          '<img src="assets/guides/elements_cycles.jpg" alt="Anime Souls Elements Cycles" loading="lazy">' +
          '<figcaption>In-game Elements Chart (Cycle 1: 6 original elements · Cycle 2: Wind → Earth → Electric → Cosmos · God: no counters).</figcaption>' +
        '</figure>' +
        '<div class="table-wrap" style="margin-bottom:12px"><table class="codex-table"><thead><tr><th>' + esc(tr('elementLabel')) + '</th><th>' + esc(tr('thResists')) + '</th><th>' + esc(tr('thBondStat')) + '</th><th>' + esc(tr('thBondTiers')) + '</th></tr></thead><tbody>' + elBondsRows + '</tbody></table></div>' +
        '<h4 class="sub-panel-title" style="margin:14px 0 8px">New Team Synergy (Replaces Old Bonds in Most Modes)</h4>' +
        '<p class="muted-line" style="margin:0 0 8px">Best fitting bonus applies to whole team (including Boss Raid, Guild Raid &amp; World Boss). God heroes do not count for synergy (max 1 God per team).</p>' +
        '<div class="table-wrap" style="margin-bottom:12px"><table class="codex-table"><thead><tr><th>Team Composition</th><th class="num-col">HP</th><th class="num-col">ATK</th></tr></thead><tbody>' +
          '<tr><td>5 heroes of one element</td><td class="num-col tabular-num">+11%</td><td class="num-col tabular-num">+10%</td></tr>' +
          '<tr><td>4 heroes of one element</td><td class="num-col tabular-num">+9%</td><td class="num-col tabular-num">+7.5%</td></tr>' +
          '<tr><td>5 heroes, 5 elements</td><td class="num-col tabular-num">+8.5%</td><td class="num-col tabular-num">+7%</td></tr>' +
          '<tr><td>3 of one + 2 of another</td><td class="num-col tabular-num">+8%</td><td class="num-col tabular-num">+6.5%</td></tr>' +
          '<tr><td>3 heroes of one element</td><td class="num-col tabular-num">+6%</td><td class="num-col tabular-num">+5%</td></tr>' +
          '<tr><td>2 of one + 2 of another</td><td class="num-col tabular-num">+5%</td><td class="num-col tabular-num">+4.5%</td></tr>' +
          '<tr><td>2 heroes of one element</td><td class="num-col tabular-num">+3%</td><td class="num-col tabular-num">+2.5%</td></tr>' +
        '</tbody></table></div>' +
        '<div class="table-wrap" style="margin-bottom:12px"><table class="codex-table"><thead><tr><th>' + esc(tr('thComboBond')) + '</th><th>' + esc(tr('thRequirement')) + '</th><th>' + esc(tr('thBonus')) + '</th></tr></thead><tbody>' + comboRows + '</tbody></table></div>' +
        '<div class="skills-stack">' + modesHtml + '</div>' +
      '</div>' +

      '<div class="guide-split">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathRolesTitle')) + '</h3>' +
          '<div class="table-wrap"><table class="codex-table"><thead><tr><th>' + esc(tr('thRole')) + '</th><th class="num-col">HP</th><th class="num-col">ATK</th><th class="num-col">DEF</th><th class="num-col">SPD</th><th class="num-col">CR</th><th class="num-col">CD</th></tr></thead><tbody>' + roleRows + '</tbody></table></div>' +
        '</div>' +
        (up.image ? (
          '<div class="spec-panel">' +
            '<h3 class="panel-title">' + esc(loc(up.title)) + '</h3>' +
            '<p class="page-sub" style="margin-bottom:12px">' + esc(loc(up.desc)) + '</p>' +
            '<img class="guide-img" src="' + esc(up.image) + '" alt="Upcoming Friday Heroes Preview">' +
          '</div>'
        ) : '') +
      '</div>' +
      ((META_151.devRules && META_151.devRules.length) ? (
        '<div class="spec-panel" style="margin-top:20px">' +
          '<h3 class="panel-title">' + esc(tr('devClarTitle')) + '</h3>' +
          '<div class="skills-stack" style="margin-top:10px">' +
            META_151.devRules.map(function (dr) {
              return '<div class="starter-card"><strong>' + esc(dr.title) + '</strong><p class="muted-line" style="margin:6px 0 0;line-height:1.5">' + esc(dr.body) + '</p></div>';
            }).join('') +
          '</div>' +
        '</div>'
      ) : '');

    updateMathCalculatorReadouts();
  }

  function renderNightmareBoss() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var el = document.getElementById('boss-body');
    if (!el) return;
    function card(name, desc) {
      return '<div class="skill-card"><div class="skill-head"><span class="skill-name">' + esc(name) + '</span></div><p class="skill-desc">' + esc(desc) + '</p></div>';
    }
    el.innerHTML =
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('bossHeading')) + '</h2><p class="page-sub">' + esc(tr('bossSub')) + '</p></div></div>' +
      '<div class="guide-split" style="margin-bottom:16px">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('bossIntelTitle')) + '</h3>' +
          '<div class="card-tags" style="margin-bottom:10px"><span class="mini-tag">' + esc(tr('bossIntelMode')) + '</span><span class="mini-tag">' + esc(tr('bossIntelForms')) + '</span><span class="mini-tag">' + esc(tr('bossIntelPower')) + '</span></div>' +
          '<div class="skills-stack" style="margin-bottom:12px">' +
            card(tr('bossForm1Name'), tr('bossForm1Desc')) +
            card(tr('bossForm2Name'), tr('bossForm2Desc')) +
          '</div>' +
          '<p class="lore-copy">' + esc(tr('bossTankNote')) + '</p>' +
        '</div>' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('bossBeatTitle')) + '</h3>' +
          '<p class="lore-copy">' + esc(tr('bossBeatDesc')) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="spec-panel" style="margin-bottom:16px">' +
        '<h3 class="panel-title">' + esc(tr('bossMechTitle')) + '</h3>' +
        '<div class="skills-stack" style="margin-top:10px">' +
          card(tr('bossGuardName'), tr('bossGuardDesc')) +
          card(tr('bossOpeningName'), tr('bossOpeningDesc')) +
          card(tr('bossChainName'), tr('bossChainDesc')) +
        '</div>' +
        '<div class="guide-callout" style="margin-top:14px"><strong>' + esc(tr('bossShieldTip')) + '</strong></div>' +
      '</div>' +
      '<div class="guide-split" style="margin-bottom:16px">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('bossTimelineTitle')) + '</h3>' +
          '<div class="skills-stack" style="margin-top:10px">' +
            card(tr('bossPhase50Name'), tr('bossPhase50Desc')) +
            card(tr('bossPhase20Name'), tr('bossPhase20Desc')) +
          '</div>' +
        '</div>' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('bossControlTitle')) + '</h3>' +
          '<p class="lore-copy" style="margin-bottom:8px">' + esc(tr('bossControlDesc')) + '</p>' +
          '<p class="lore-copy" style="margin-bottom:8px">' + esc(tr('bossControlManual')) + '</p>' +
          '<p class="lore-copy">' + esc(tr('bossControlAuto')) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="spec-panel">' +
        '<h3 class="panel-title">' + esc(tr('bossTeamTitle')) + '</h3>' +
        '<p class="lore-copy" style="margin-bottom:8px">' + esc(tr('bossTeamDesc')) + '</p>' +
        '<p class="lore-copy" style="margin-bottom:12px">' + esc(tr('bossTeamSurvive')) + '</p>' +
        '<button type="button" class="btn-primary" data-view="builder">' + esc(tr('bossTeamBuilderBtn')) + '</button>' +
        '<p class="muted-line" style="margin-top:12px">' + esc(tr('bossSourceNote')) + '</p>' +
      '</div>';
  }

  function renderHome() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var el = document.getElementById('home-body');
    if (!el) return;

    var arrowSvg = '<svg class="pw-cat-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>';
    var dbCards = [
      { view: 'codex', img: 'assets/banners/hero_town.jpg', title: tr('portalCodexTitle'), pill: '179', pillKind: 'info' },
      { view: 'tiers', img: 'assets/banners/hero_summon.jpg', title: tr('portalTiersTitle'), pill: 'UPD', pillKind: 'new' },
      { view: 'prism', img: 'assets/banners/hero_plaza.jpg', title: 'Prism Chest', pill: 'NEW', pillKind: 'new' },
      { view: 'guide', img: 'assets/banners/hero_camp.jpg', title: tr('portalGuideTitle'), pill: '', pillKind: '' },
      { view: 'compare', img: 'assets/banners/hero_group.jpg', title: tr('navCompare'), pill: '', pillKind: '' },
      { view: 'events', img: 'assets/banners/hero_summon.jpg', title: tr('navEvents'), pill: 'NEW', pillKind: 'new' }
    ];
    var guideCards = [
      { view: 'modes', img: 'assets/banners/hero_plaza.jpg', title: tr('navModes'), pill: 'NEW', pillKind: 'new' },
      { view: 'builder', img: 'assets/banners/hero_camp.jpg', title: tr('portalBuilderTitle'), pill: '', pillKind: '' },
      { view: 'beginner', img: 'assets/banners/hero_group.jpg', title: tr('portalBeginnerTitle'), pill: '', pillKind: '' },
      { view: 'boss', img: 'assets/banners/hero_plaza.jpg', title: tr('portalBossTitle'), pill: 'NM', pillKind: 'info' },
      { view: 'math', img: 'assets/banners/hero_town.jpg', title: tr('portalMathTitle'), pill: '', pillKind: '' },
      { view: 'patches', img: 'assets/banners/hero_group.jpg', title: tr('navPatches'), pill: 'UPD', pillKind: 'new' }
    ];

    var renderCatCard = function (c) {
      return (
        '<button type="button" class="pw-cat-card" data-view="' + c.view + '">' +
          '<div class="pw-cat-thumb"><img src="' + c.img + '" alt="" loading="lazy"></div>' +
          '<div class="pw-cat-main">' +
            '<span class="pw-cat-title">' + esc(c.title) + (c.pill ? (' <span class="pw-pill ' + c.pillKind + '">' + esc(c.pill) + '</span>') : '') + '</span>' +
          '</div>' +
          arrowSvg +
        '</button>'
      );
    };

    var newest = heroes.slice(-10).reverse();
    var latestPatches = (META_151.patchNotes || []).slice(0, 3);
    var locH = function (obj) { return (obj && (obj[ui.lang] || obj.en)) || ''; };
    var nowMs = Date.now();
    var upcomingEv = (META_151.events || []).find(function (ev) {
      return ev.endsAt && Date.parse(ev.endsAt) > nowMs;
    });
    var floatHtml = (upcomingEv && !ui.dismissedEventFloat) ? (
      '<aside class="pw-event-float" id="pw-event-float" aria-label="Upcoming Event">' +
        '<button type="button" class="pw-event-float-close" id="btn-close-event-float" aria-label="Dismiss">✕</button>' +
        (upcomingEv.image ? '<img class="pw-event-float-img" src="' + esc(upcomingEv.image) + '" alt="' + esc(locH(upcomingEv.name)) + '">' : '') +
        '<div class="pw-event-float-body">' +
          '<div class="pw-event-float-top">' +
            '<span class="pw-pill new">5x ODDS</span>' +
            '<span class="countdown tabular-num" ' + (upcomingEv.startsAt ? 'data-countdown-start="' + esc(upcomingEv.startsAt) + '" ' : '') + 'data-countdown-end="' + esc(upcomingEv.endsAt) + '"></span>' +
          '</div>' +
          '<strong class="pw-event-float-title">' + esc(locH(upcomingEv.name)) + '</strong>' +
          '<button type="button" class="pw-event-float-cta" data-view="events">' + esc(tr('navEvents')) + ' →</button>' +
        '</div>' +
      '</aside>'
    ) : '';

    el.innerHTML =
      '<div class="pw-home-wrap">' +
        '<div class="pw-home-atmo"><img src="assets/banners/hero_group.jpg" alt="" aria-hidden="true"></div>' +
        '<div class="pw-dashboard-hero">' +
          '<h1 class="pw-hero-h1">' + esc(tr('homeTitle')) + '</h1>' +
          '<p class="pw-hero-sub">' + esc(tr('homeLead')) + '</p>' +
        '</div>' +

        '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">Database &amp; Tier Lists</h2></div></div>' +
        '<div class="pw-cat-grid">' + dbCards.map(renderCatCard).join('') + '</div>' +

        '<div class="pw-sec-head" style="margin-top:28px"><div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">Guides &amp; Tools</h2></div></div>' +
        '<div class="pw-cat-grid">' + guideCards.map(renderCatCard).join('') + '</div>' +

        '<div class="pw-sec-head" style="margin-top:28px">' +
          '<div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">' + esc(tr('homeFeatured')) + '</h2></div>' +
          '<button type="button" class="btn-ghost" data-view="codex">' + esc(tr('viewAll')) + ' →</button>' +
        '</div>' +
        '<div class="hero-grid pw-home-chars">' + newest.map(renderPrydwenCharCard).join('') + '</div>' +

        '<div class="pw-home-bottom">' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">' + esc(tr('homePatchTitle')) + '</h3>' +
            '<ul class="home-patch-list">' +
              (latestPatches.length
                ? latestPatches.map(function (pn) { return '<li><strong>' + esc(pn.date) + ':</strong> ' + esc(pn.title) + '</li>'; }).join('')
                : ('<li>' + tr('homePatch1') + '</li><li>' + tr('homePatch2') + '</li><li>' + tr('homePatch3') + '</li>')) +
            '</ul>' +
            '<button type="button" class="btn-ghost" data-view="patches" style="margin-top:12px">' + esc(tr('homeReadPatches')) + '</button>' +
          '</div>' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">' + esc(tr('homeOfficialTitle')) + '</h3>' +
            '<p class="muted-line" style="margin:6px 0 14px">' + esc(tr('homeOfficialDesc')) + '</p>' +
            '<div class="action-row">' +
              '<a class="pw-top-btn pw-btn-play" href="https://www.roblox.com/games/128754285377283/Anime-Souls" target="_blank" rel="noopener noreferrer">' + esc(tr('homePlayRoblox')) + '</a>' +
              '<a class="pw-top-btn pw-btn-discord" href="https://discord.com/invite/dznpyrXAVv" target="_blank" rel="noopener noreferrer">' + esc(tr('homeJoinDiscord')) + '</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      floatHtml;
    updateCountdowns();
    if (ui._countdownTimer) clearInterval(ui._countdownTimer);
    if (upcomingEv && !ui.dismissedEventFloat) {
      ui._countdownTimer = setInterval(function () {
        if (ui.activeView !== 'home' && ui.activeView !== 'events') { clearInterval(ui._countdownTimer); ui._countdownTimer = null; return; }
        updateCountdowns();
      }, 1000);
    }
  }

  function renderBeginnerGuide() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var bg = META_151.beginnerGuide || { cap: 'Stage 1-1 to 20-50', unlockNote: '', upPriority: [], starterTemplates: [] };

    var upHtml = (bg.upPriority || []).map(function (up) {
      return (
        '<div class="starter-card">' +
          '<strong>' + esc(up.stage) + '</strong>' +
          '<p class="muted-line" style="margin:4px 0 10px">' + esc(up.note) + '</p>' +
          '<div class="tier-chips-grid">' +
            up.focus.map(function (nm) {
              var h = heroes.find(function (x) { return x.name === nm; });
              return h ? '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '"><img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy"><span>' + esc(h.name) + '</span></button>' : '';
            }).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');

    var templatesHtml = (bg.starterTemplates || []).map(function (st) {
      return (
        '<div class="starter-card">' +
          '<div class="starter-head"><strong>' + esc(st.name) + '</strong><span class="nav-badge">' + esc(st.bond) + '</span></div>' +
          '<div class="tier-chips-grid" style="margin-top:10px">' +
            st.heroes.map(function (nm) {
              var h = heroes.find(function (x) { return x.name === nm; });
              return h ? '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '"><img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy"><span>' + esc(h.name) + '</span></button>' : '';
            }).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');

    var heroChipByName = function (nm) {
      var h = heroes.find(function (x) { return x.name === nm; });
      return h ? '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '"><img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy"><span>' + esc(h.name) + '</span></button>' : '';
    };

    var isPt = ui.lang === 'pt';
    var isEs = ui.lang === 'es';
    var gTxt = isPt ? {
      toc1: '1. Carry & Núcleo',
      toc2: '2. História ↔ Torre',
      toc3: '3. Bloqueio 20-50 & Abismo',
      toc4: '4. Armadura Nightmare',
      toc5: '5. Bênçãos Torre 1000+',
      toc6: '6. Team Build & Times',
      s1Title: '1. Escolha e Upe UM Carry ao Máximo',
      s1Lead: 'O erro mais comum de quem começa é dividir XP, estrelas e recursos entre 5 heróis ao mesmo tempo. No início, um único Carry forte carrega o time inteiro muito mais longe.',
      s1Callout: 'Prioridade máxima: tente pegar o Varek antes de tudo. Se não vier na invocação, vá em The Gilded Tankard → Market → clique em "Pick A Hero" e compre 100x Varek Souls por 1.500 Gemas (você farma essas gemas no Co-op Nightmare). Enquanto não tiver Varek, foque em UM único Carry entre Shoro, Kageo, Yujin, Akari, Haswald ou Asena.',
      s1Fig: 'Market (The Dealer\'s Cellar): clique em "Pick A Hero" e compre 100x Varek Souls por 1.500 Gemas (farmadas no Co-op Nightmare).',
      s1SubCarries: 'Carries recomendados (escolha 1 para focar):',
      s1SubCore: 'Complete a formação 1-2-2 com Tank + Support/Healer:',
      s1CoreNote: 'Use Igrath ou Velune como Tank até desbloquear o Maharoth no Andar 100 da Torre. Para Support/Healer, priorize Helior e faça da Irisel sua Healer principal.',
      s2Title: '2. Loop de Progressão: Modo História ↔ Torre',
      s2Items: [
        'Empurre o Modo História o máximo que conseguir até o Capítulo 20-50 — esse marco libera a maioria dos modos do jogo, incluindo Abismo e Hell (não é nível 250, é o estágio 20-50 da história).',
        'Travou em alguma fase da História? Vá para a Torre. Suba o máximo de andares para farmar recursos, melhorar seu Carry e equipar Runas.',
        'Meta imediata na Torre: chegue ao Andar 100 o mais rápido possível para desbloquear o Tank Maharoth.',
        'Deixe 2 heróis Light fortes preparados para a Torre Elemental.'
      ],
      s3Title: '3. Como Quebrar o Bloqueio do Capítulo 20-50',
      s3Body: 'Ao chegar no Capítulo 20-50, você encontra uma trava obrigatória: não dá para avançar na História até atingir o Nível 400 do Abismo.',
      s3Callout: 'Caminho mínimo: chegando ao Andar 1000 da Torre (liberando as Bênçãos Divinas) você já passa fácil do Abismo 400 e destrava o resto do Modo História. No Abismo você ganha Soulbind Fragments (bem poucos no começo): foque 100% desse recurso em UM único herói (seu Carry principal, 14★) para pegar Estrela Rosa (+5% HP, ATK e DEF por rank).',
      s3Fig: 'Soulbound Awakening: exige 14★ (Full Estrela Azul) + 50 Soulbind Fragments do Abismo (1 Core + 400 Essences). Foque em 1 herói só.',
      s4Title: '4. Mid-Game: 2 Times & Farm do Nightmare Co-op',
      s4Body: 'Depois de passar do Capítulo 20-50, você precisa começar a montar uma segunda equipe e farmar bastante o Nightmare Boss no modo Co-op (The Storm-Sworn Sovereign).',
      s4Bullets: [
        'Drop de equipamento: 14,1% por vitória para cair uma peça aleatória do melhor set de 7 peças do jogo.',
        'A armadura sempre vem no Lv 1 — você upa as peças até o Lv 10 e coloca suas Runas nelas.',
        'Runs ilimitadas (Unlimited reward runs): dá para farmar em grupo ou usando Play now with AI teammates.'
      ],
      s4Fig1: 'Co-op Boss (Nightmare): drop de 14,1% por vitória e runs ilimitadas.',
      s4Fig2: 'Set completo de 7 peças upado até o Lv 10 (vem no Lv 1) onde entram as Runas.',
      s4RunesTip: 'Runas base por função: Ward + Vigor no Tank · Fury + Precision no Carry · Vigor no Healer/Support. Choque ovos no Pet Nest diariamente.',
      s5Title: '5. Bênçãos da Torre (Divine Blessings — Andar 1000+)',
      s5Body: 'Ao chegar no Andar 1000 da Torre você libera as Bênçãos (ganha 1 ponto no começo, depois 1 ponto a cada 5 andares até 1099 e 1 a cada 20 após o 1100; máximo 3 pontos por bênção e pode resetar de graça entre lutas).',
      s5Order: [
        '1º ponto (Andar 1000) — First Light (1/1): custa só 1 ponto e faz TODAS as skills começarem prontas na hora. Maior ganho imediato do jogo.',
        'Primeiros pontos (1005–1030) — Zealous Start (+30 energia inicial/pt) + Halo (escudo de 15% HP máx/pt): garante ultimate logo no início e evita morrer de hit kill.',
        'Dano e quebra de defesa (1035–1065) — Sunder (-10% DEF inimiga/pt) + Wrath of Heaven (+15% ATK Mages/Rangers/Assassins/pt) + Judgement (+20% Crit DMG/pt) e Keen Eye (+8% Crit/pt).',
        'Velocidade e controle (1070+) — Swiftwing (+8% Speed/pt), Humble the Proud (-6% ATK inimigo/pt) e Mortal Coil (-8% HP inimigo/pt). Travou em um andar? Resete entre lutas e ajuste!'
      ],
      s5Fig: 'Divine Blessings (Andar 1000+): comece com First Light (x1), depois Zealous Start + Halo e Sunder.',
      tbTitle: 'Como Montar um Time 1-2-2 (Regra de Ouro)',
      tbRules: [
        'Front (1 Tank): sempre use 1 Tank na frente (Igrath / Velune / Maharoth / Jehanne) para ativar a Aura de Tank (-20% de dano recebido no time) e segurar o foco.',
        'Mid (2 Slots): 1 Carry principal upado ao máximo (Varek ou Shoro) + 1 Sub-DPS/Buffer (Hoshimi, Haswald, Emperor Zheng, Ecrina ou Megira).',
        'Back (2 Slots): 1 Healer principal forte (Irisel, Hinae ou Elisande) + 1 Support de energia/escudo (Helior, Lucan ou Elvira).',
        'Ordem de UP de Estrelas Rosa / Equipamentos: Carry principal → 2º Carry → Tank → Healer/Support (reset agora devolve 100% da Star Essence!).',
        'Sinergia Elemental: times do mesmo elemento ganham até +11% HP e +10% ATK; 5 elementos diferentes também dão bônus forte (ativo em Story, Tower, Boss Raid, Guild Raid e World Boss).'
      ],
      subTitle: 'Guia Completo de Substituições (179 Heróis — Quem Trocar por Quem)',
      subNote: 'Nem todo mundo tira os mesmos heróis nos summons. Use qualquer opção da mesma função abaixo sem medo (incluindo os 28 novos do Natal!):',
      subGroups: [
        { role: 'Front Tank (1 por time)', note: 'Comece com Tate/Igrath/Velune e evolua para Maharoth (Torre 100), Jehanne, Kolgrim ou Sir Galvane (novo Secret!).', heroes: ['Tate', 'Igrath', 'Velune', 'Maharoth', 'Jehanne', 'Aurelian', 'Kolgrim', 'Sir Galvane'] },
        { role: 'Main Carry (Upe 1 ao máximo)', note: 'Varek é prioridade nº 1 (ou compre no Market). Novos tops: Solvane, Aeonar, Velkiros, Karneth, Mister Hallow, Madaro, Shigaru. Ótimas alts: Shoro, Kageo, Yujin, Akari, Asena, Haswald.', heroes: ['Varek', 'Solvane', 'Aeonar', 'Velkiros', 'Karneth', 'Mister Hallow', 'Madaro', 'Shigaru', 'Shoro', 'Kageo', 'Yujin', 'Akari', 'Daimonar', 'Asena', 'Haswald'] },
        { role: 'Sub-DPS / Buffer / Debuff', note: 'Amplificam o dano ou controlam: Zheng (+30% Exposed), Ecrina (2x CD), Megira (Curses), Elowen (CC), Seraphel (God), Shizuori, Malphias, Nova Rae, Thundrax, Azgareth.', heroes: ['Emperor Zheng', 'Ecrina', 'Hoshimi', 'Megira', 'Elowen', 'Seraphel', 'Moshan', 'Shizuori', 'Malphias', 'Nova Rae', 'Thundrax', 'Azgareth'] },
        { role: 'Main Healer (1 por time)', note: 'Sister Amabel (1ª Secret healer!) junta-se a Irisel e Hinae no topo. Alternativas iniciais: Elisande ou Aquelle (Revive + Cleanse).', heroes: ['Sister Amabel', 'Irisel', 'Hinae', 'Elisande', 'Aquelle'] },
        { role: 'Support / Energia / Escudo', note: 'Helior e Lucan aceleram ultimates. Elvira, Rosalind, Gryffen, Aurelia Quill e Eirwyn entram fácil no lugar.', heroes: ['Helior', 'Lucan', 'Elvira', 'Rosalind', 'Gryffen', 'Aurelia Quill', 'Eirwyn'] }
      ]
    } : isEs ? {
      toc1: '1. Carry y Núcleo',
      toc2: '2. Historia ↔ Torre',
      toc3: '3. Bloqueo 20-50 y Abismo',
      toc4: '4. Armadura Nightmare',
      toc5: '5. Bendiciones Torre 1000+',
      toc6: '6. Team Build y Equipos',
      s1Title: '1. Elige y Sube UN Carry al Máximo',
      s1Lead: 'El error más común al empezar es repartir XP, estrellas y recursos entre 5 héroes. Al principio, un solo Carry fuerte lleva a todo el equipo mucho más lejos.',
      s1Callout: 'Máxima prioridad: consigue a Varek cuanto antes. Si no te sale en invocaciones, ve a The Gilded Tankard → Market → pulsa "Pick A Hero" y compra 100x Varek Souls por 1.500 Gemas (las farmeas en Co-op Nightmare). Mientras tanto, invierte todo en UN solo Carry (Shoro, Kageo, Yujin, Akari, Haswald o Asena).',
      s1Fig: 'Market (The Dealer\'s Cellar): pulsa "Pick A Hero" y compra 100x Varek Souls por 1.500 Gemas (farmadas en Co-op Nightmare).',
      s1SubCarries: 'Carries recomendados (elige 1 para enfocar):',
      s1SubCore: 'Completa tu 1-2-2 con Tanque + Support/Healer:',
      s1CoreNote: 'Usa a Igrath o Velune de Tanque hasta desbloquear a Maharoth en el Piso 100 de la Torre. En Support/Healer, busca a Helior y usa a Irisel como Healer principal.',
      s2Title: '2. Ciclo de Progresión: Historia ↔ Torre',
      s2Items: [
        'Avanza en el Modo Historia hasta el Capítulo 20-50: ese hito desbloquea la mayoría de modos, incluidos Abismo y Hell (es la etapa 20-50 de historia, no nivel 250).',
        '¿Atascado en Historia? Pasa a la Torre. Sube pisos para farmear materiales, mejorar tu Carry/Runas y volver a avanzar.',
        'Meta rápida en la Torre: llega al Piso 100 lo antes posible para desbloquear al Tanque Maharoth.',
        'Prepara 2 héroes Light fuertes para la Torre Elemental.'
      ],
      s3Title: '3. Cómo Superar el Bloqueo del Capítulo 20-50',
      s3Body: 'Al llegar al Capítulo 20-50 hay un muro obligatorio: necesitas alcanzar el Nivel 400 del Abismo para seguir avanzando en la Historia.',
      s3Callout: 'Ruta mínima: llegando al Piso 1000 de la Torre (desbloqueando Bendiciones Divinas) ya superas fácil el Abismo 400 y destrabas la Historia. En el Abismo consigues Soulbind Fragments (muy pocos al inicio): enfoca el 100% en UN solo héroe (tu Carry principal, 14★) para despertar Estrella Rosa (+5% HP, ATK y DEF).',
      s3Fig: 'Soulbound Awakening: requiere 14★ + 50 Soulbind Fragments del Abismo (1 Core + 400 Essences). Enfócate en 1 solo héroe.',
      s4Title: '4. Mid-Game: 2 Equipos y Farmeo en Nightmare Co-op',
      s4Body: 'Tras superar el Capítulo 20-50, empieza a armar un segundo equipo y farmea bastante el Nightmare Boss en Co-op (The Storm-Sworn Sovereign).',
      s4Bullets: [
        'Drop de equipo: 14.1% por victoria para una pieza aleatoria del mejor set de 7 piezas del juego.',
        'La armadura cae en Lv 1 — súbela hasta Lv 10 para equipar tus Runas.',
        'Runs ilimitadas: puedes farmear en grupo o con Play now with AI teammates.'
      ],
      s4Fig1: 'Co-op Boss (Nightmare): 14.1% de drop por victoria y runs ilimitadas.',
      s4Fig2: 'Set completo de 7 piezas subido a Lv 10 (cae en Lv 1) donde van las Runas.',
      s4RunesTip: 'Runas base: Ward + Vigor en Tanque · Fury + Precision en Carry · Vigor en Healer/Support. Abre huevos en el Pet Nest.',
      s5Title: '5. Bendiciones de la Torre (Divine Blessings — Piso 1000+)',
      s5Body: 'Al llegar al Piso 1000 de la Torre desbloqueas las Bendiciones (ganas 1 punto al inicio, luego 1 cada 5 pisos hasta 1099 y 1 cada 20 desde 1100; máx. 3 por bendición y puedes reiniciar gratis entre combates).',
      s5Order: [
        '1er punto (Piso 1000) — First Light (1/1): cuesta solo 1 punto y hace que TODAS las habilidades empiecen listas al instante.',
        'Primeros puntos (1005–1030) — Zealous Start (+30 energía inicial/pt) + Halo (escudo de 15% HP máx/pt): asegura ultimates tempranas y evita one-shots.',
        'Daño y ruptura (1035–1065) — Sunder (-10% DEF enemiga/pt) + Wrath of Heaven (+15% ATK Mages/Rangers/Assassins/pt) + Judgement (+20% Crit DMG/pt) y Keen Eye (+8% Crit/pt).',
        'Velocidad y supervivencia (1070+) — Swiftwing (+8% Speed/pt), Humble the Proud (-6% ATK enemigo/pt) y Mortal Coil (-8% HP enemigo/pt). Puedes resetear gratis entre pisos.'
      ],
      s5Fig: 'Divine Blessings (Piso 1000+): empieza con First Light (x1), luego Zealous Start + Halo y Sunder.',
      tbTitle: 'Cómo Armar un Equipo 1-2-2 (Regla de Oro)',
      tbRules: [
        'Front (1 Tanque): siempre lleva 1 Tanque adelante (Igrath / Velune / Maharoth / Jehanne) para activar el Aura de Tanque (-20% daño recibido).',
        'Mid (2 Slots): 1 Carry principal al máximo (Varek o Shoro) + 1 Sub-DPS/Buffer (Hoshimi, Haswald, Emperor Zheng, Ecrina o Megira).',
        'Back (2 Slots): 1 Healer fuerte (Irisel, Hinae o Elisande) + 1 Support de energía/escudo (Helior, Lucan o Elvira).',
        'Prioridad de Estrellas Rosas / Equipo: Carry principal → 2º Carry → Tanque → Healer/Support (el reset ahora devuelve 100% de Star Essence!).',
        'Sinergia Elemental: equipos del mismo elemento ganan hasta +11% HP y +10% ATK; 5 elementos distintos también dan bono (activo en Story, Tower, Boss Raid, Guild Raid y World Boss).'
      ],
      subTitle: 'Guía Completa de Sustituciones (179 Héroes — Quién Reemplaza a Quién)',
      subNote: 'No todos sacan los mismos héroes. Puedes intercambiar cualquier opción dentro del mismo rol (incluidos los 28 nuevos de Navidad!):',
      subGroups: [
        { role: 'Tanque Frontal (1 por equipo)', note: 'Empieza con Tate/Igrath/Velune y evoluciona a Maharoth (Torre 100), Jehanne, Kolgrim o Sir Galvane (nuevo Secret!).', heroes: ['Tate', 'Igrath', 'Velune', 'Maharoth', 'Jehanne', 'Aurelian', 'Kolgrim', 'Sir Galvane'] },
        { role: 'Carry Principal (Sube 1 al máx.)', note: 'Varek es prioridad #1 (o en Market). Nuevos top: Solvane, Aeonar, Velkiros, Karneth, Mister Hallow, Madaro, Shigaru. Buenas alts: Shoro, Kageo, Yujin, Akari, Asena, Haswald.', heroes: ['Varek', 'Solvane', 'Aeonar', 'Velkiros', 'Karneth', 'Mister Hallow', 'Madaro', 'Shigaru', 'Shoro', 'Kageo', 'Yujin', 'Akari', 'Daimonar', 'Asena', 'Haswald'] },
        { role: 'Sub-DPS / Buffer / Debuff', note: 'Amplifican daño o controlan: Zheng (+30% Exposed), Ecrina (2x CD), Megira (Curses), Elowen (CC), Seraphel (God), Shizuori, Malphias, Nova Rae, Thundrax, Azgareth.', heroes: ['Emperor Zheng', 'Ecrina', 'Hoshimi', 'Megira', 'Elowen', 'Seraphel', 'Moshan', 'Shizuori', 'Malphias', 'Nova Rae', 'Thundrax', 'Azgareth'] },
        { role: 'Healer Principal (1 por equipo)', note: 'Sister Amabel (1ª Secret healer!) se suma a Irisel y Hinae en el top. Alternativas: Elisande o Aquelle (Revive + Cleanse).', heroes: ['Sister Amabel', 'Irisel', 'Hinae', 'Elisande', 'Aquelle'] },
        { role: 'Support / Energía / Escudo', note: 'Helior y Lucan aceleran ultimates. Elvira, Rosalind, Gryffen, Aurelia Quill y Eirwyn son excelentes reemplazos.', heroes: ['Helior', 'Lucan', 'Elvira', 'Rosalind', 'Gryffen', 'Aurelia Quill', 'Eirwyn'] }
      ]
    } : {
      toc1: '1. Carry & Core',
      toc2: '2. Story ↔ Tower',
      toc3: '3. Ch. 20-50 & Abyss',
      toc4: '4. Nightmare Gear',
      toc5: '5. Blessings (1000+)',
      toc6: '6. Team Build & Squads',
      s1Title: '1. Pick & Max ONE Early Carry',
      s1Lead: 'The biggest beginner mistake is splitting XP, stars, and upgrade materials evenly across 5 heroes. Early on, one heavily invested Carry pushes your whole squad much farther.',
      s1Callout: 'Top priority: get Varek as soon as possible. If you don\'t pull him, open The Gilded Tankard → Market → click "Pick A Hero" and buy 100x Varek Souls for 1,500 Gems (farm those colored Gems in Co-op Nightmare). Until then, funnel everything into ONE Carry (Shoro, Kageo, Yujin, Akari, Haswald, or Asena).',
      s1Fig: 'Market (The Dealer\'s Cellar): click "Pick A Hero" and buy 100x Varek Souls for 1,500 Gems (farmed in Co-op Nightmare).',
      s1SubCarries: 'Recommended Carries (pick 1 to hyper-invest):',
      s1SubCore: 'Complete your 1-2-2 with a Tank + Support/Healer:',
      s1CoreNote: 'Use Igrath or Velune as your Tank until you unlock Maharoth at Tower Floor 100. For Support/Healer, target Helior and make Irisel your main Healer.',
      s2Title: '2. Progression Loop: Story Mode ↔ Tower',
      s2Items: [
        'Push Story Mode up to Chapter 20-50 — this milestone unlocks most game modes, including Abyss and Hell (Story Stage 20-50, not hero level 250).',
        'Hit a wall in Story? Switch to the Tower. Climb as high as you can to farm materials, upgrade your Carry and Runes, then push Story again.',
        'Fast Tower milestone: reach Floor 100 as quickly as possible to unlock Maharoth (top early/mid Tank).',
        'Keep 2 strong Light heroes ready for the Elemental Tower.'
      ],
      s3Title: '3. Breaking the Chapter 20-50 Lock',
      s3Body: 'At Chapter 20-50 you hit a hard progression gate: you cannot continue Story Mode until you reach Abyss Level 400.',
      s3Callout: 'Minimum requirement: reaching Tower Floor 1000 (unlocking Divine Blessings) is already enough to beat Abyss 400 easily and unlock the rest of Story Mode. Abyss drops Soulbind Fragments (very scarce early on): focus 100% of them on ONE single hero (your main Carry, 14★) to unlock Pink Stars (+5% HP, ATK & DEF per rank).',
      s3Fig: 'Soulbound Awakening: requires 14★ + 50 Soulbind Fragments from The Abyss (1 Core + 400 Essences). Focus on 1 hero only.',
      s4Title: '4. Mid-Game: 2 Teams & Nightmare Co-op Armor',
      s4Body: 'Once you break past Chapter 20-50, start building a second team and farm the Co-op Nightmare Boss (The Storm-Sworn Sovereign) heavily.',
      s4Bullets: [
        'Gear drop: 14.1% per clear for one random piece of the best 7-piece armor set in the game.',
        'Drops at Lv 1 — level pieces up to Lv 10 and socket your Runes inside them.',
        'Unlimited reward runs: farm with friends/groups or use Play now with AI teammates.'
      ],
      s4Fig1: 'Co-op Boss (Nightmare): 14.1% gear drop per clear and unlimited reward runs.',
      s4Fig2: 'All 7 gear pieces leveled to Lv 10 (drops at Lv 1) where you socket Runes.',
      s4RunesTip: 'Starter Runes: Ward + Vigor on Tank · Fury + Precision on Carry · Vigor on Healer/Support. Hatch eggs in Pet Nest daily.',
      s5Title: '5. Tower Floor 1000+ Divine Blessings Priority',
      s5Body: 'Reaching Tower Floor 1000 unlocks Divine Blessings (1 point at first, then 1 point every 5 floors to 1099 and every 20 after; max 3 per blessing, free reset any time between fights).',
      s5Order: [
        '1st Point (Floor 1000) — First Light (1/1): costs just 1 point and makes ALL skills ready at fight start. Best single-point spike in the game.',
        'Early Points (1005–1030) — Zealous Start (+30 starting energy/pt) + Halo (15% max HP starting shield/pt): secures fast ultimates and stops turn-1 deaths.',
        'Damage & Shred (1035–1065) — Sunder (-10% enemy DEF/pt) + Wrath of Heaven (+15% ATK Mages/Rangers/Assassins/pt) + Judgement (+20% Crit DMG/pt) & Keen Eye (+8% Crit/pt).',
        'Speed & Control (1070+) — Swiftwing (+8% speed/pt), Humble the Proud (-6% enemy ATK/pt), and Mortal Coil (-8% enemy HP/pt). Stuck on a floor? Reset and adapt between fights!'
      ],
      s5Fig: 'Divine Blessings (Floor 1000+): grab First Light (x1) first, then Zealous Start + Halo and Sunder.',
      tbTitle: 'How to Build a 1-2-2 Team (Core Rules)',
      tbRules: [
        'Front (1 Tank): always run 1 Tank up front (Igrath / Velune / Maharoth / Jehanne) to keep the -20% Tank Aura active.',
        'Mid (2 Slots): 1 hyper-invested Carry (Varek or Shoro) + 1 Sub-DPS/Buffer (Hoshimi, Haswald, Emperor Zheng, Ecrina, or Megira).',
        'Back (2 Slots): 1 strong Healer (Irisel, Hinae, or Elisande) + 1 Energy/Shield Support (Helior, Lucan, or Elvira).',
        'Pink Star / Gear Priority: Main Carry → 2nd Carry → Tank → Healer/Support (Pink Star Reset now refunds 100% of Star Essence!).',
        'Elemental Synergy: matching elements grant up to +11% HP / +10% ATK; 5 different elements also grant a strong bonus (active in Story, Tower, Boss Raid, Guild Raid & World Boss).'
      ],
      subTitle: 'Complete Substitution Matrix (179 Heroes — Who Replaces Whom)',
      subNote: 'Everyone pulls different heroes. Swap any unit within the same role below (updated with all 28 Christmas heroes!):',
      subGroups: [
        { role: 'Front Tank (1 per team)', note: 'Start with Tate/Igrath/Velune and upgrade to Maharoth (Tower 100), Jehanne, Kolgrim, or Sir Galvane (new Secret!).', heroes: ['Tate', 'Igrath', 'Velune', 'Maharoth', 'Jehanne', 'Aurelian', 'Kolgrim', 'Sir Galvane'] },
        { role: 'Main Carry (Max 1 first)', note: 'Varek is #1 priority (or buy in Market). New top carries: Solvane, Aeonar, Velkiros, Karneth, Mister Hallow, Madaro, Shigaru. Great alts: Shoro, Kageo, Yujin, Akari, Asena, Haswald.', heroes: ['Varek', 'Solvane', 'Aeonar', 'Velkiros', 'Karneth', 'Mister Hallow', 'Madaro', 'Shigaru', 'Shoro', 'Kageo', 'Yujin', 'Akari', 'Daimonar', 'Asena', 'Haswald'] },
        { role: 'Sub-DPS / Buffer / Debuffer', note: 'Amplify damage or control: Zheng (+30% Exposed), Ecrina (2x CD), Megira (Curses), Elowen (CC), Seraphel (God), Shizuori, Malphias, Nova Rae, Thundrax, Azgareth.', heroes: ['Emperor Zheng', 'Ecrina', 'Hoshimi', 'Megira', 'Elowen', 'Seraphel', 'Moshan', 'Shizuori', 'Malphias', 'Nova Rae', 'Thundrax', 'Azgareth'] },
        { role: 'Main Healer (1 per team)', note: 'Sister Amabel (first Secret healer!) joins Irisel and Hinae at the top. Early alternatives: Elisande or Aquelle (Revive + Cleanse).', heroes: ['Sister Amabel', 'Irisel', 'Hinae', 'Elisande', 'Aquelle'] },
        { role: 'Support / Energy / Shield', note: 'Helior and Lucan feed ultimates. Elvira, Rosalind, Gryffen, Aurelia Quill, and Eirwyn are great drop-in swaps.', heroes: ['Helior', 'Lucan', 'Elvira', 'Rosalind', 'Gryffen', 'Aurelia Quill', 'Eirwyn'] }
      ]
    };

    var subsHtml = (gTxt.subGroups || []).map(function (sg) {
      return (
        '<div class="starter-card">' +
          '<div class="starter-head"><strong>' + esc(sg.role) + '</strong></div>' +
          '<p class="muted-line" style="margin:6px 0 10px">' + esc(sg.note) + '</p>' +
          '<div class="tier-chips-grid">' + sg.heroes.map(heroChipByName).join('') + '</div>' +
        '</div>'
      );
    }).join('');

    var quickSteps = isPt ? [
      { n: 'PASSO 1', title: 'Pegue 1 Carry forte', text: 'Foque 100% do seu XP, estrelas e itens em UM único herói de dano. Prioridade: Varek (compre no Market → Pick A Hero por 1.500 gemas). Sem ele? Use Shoro, Kageo, Akari ou Yujin.' },
      { n: 'PASSO 2', title: 'Monte seu time 1-2-2', text: 'Slot 1 (Frente): 1 Tank · Slot 2 (Meio): 1 Sub-DPS · Slot 3 (Meio): SEU CARRY · Slot 4 (Trás): 1 Healer · Slot 5 (Trás): 1 Support. (Esqueça Runas por enquanto — elas só entram no Mid-Game!)' },
      { n: 'PASSO 3', title: 'Faça esse loop simples', text: 'Jogue História → Travou? → Vá para a Torre → Suba o máximo e melhore o Carry → Volte para a História. Meta rápida: Andar 100 da Torre (libera Maharoth Tank grátis!).' },
      { n: 'PASSO 4', title: 'Destrave o Capítulo 20-50', text: 'Em 20-50 você precisa passar do Abyss 400. Chegue no Andar 1000 da Torre para liberar Bênçãos (pegue "First Light" primeiro!) e passe do Abyss 400 fácil.' },
      { n: 'PASSO 5', title: 'Mid-Game: Armadura & Runas', text: 'Runas só servem quando você mata o Boss do Co-op Nightmare e pega armadura com slot (vem Lv 1 → upe até Lv 10 e coloque as runas: DEF no Tank, ATK no Carry, HP no Healer/Support). Deixe a Infinite Dungeon rodando e pegue Aurora Fragments no Cap. 31+ (200/dia).' }
    ] : isEs ? [
      { n: 'PASO 1', title: 'Consigue 1 Carry fuerte', text: 'Pon TODO tu XP, estrellas y equipo en UN solo héroe de daño. Prioridad: Varek (Market → Pick A Hero por 1.500 gemas). ¿No lo tienes? Usa Shoro, Kageo, Akari o Yujin.' },
      { n: 'PASO 2', title: 'Arma este equipo 1-2-2', text: 'Slot 1 (Frente): 1 Tanque · Slot 2 (Medio): 1 Sub-DPS · Slot 3 (Medio): TU CARRY · Slot 4 (Atrás): 1 Healer · Slot 5 (Atrás): 1 Support. (Olvida las Runas por ahora — se desbloquean en Mid-Game!)' },
      { n: 'PASO 3', title: 'Sigue este ciclo', text: 'Historia → ¿Atascado? → Torre → Mejora tu Carry → Vuelve a Historia. Meta rápida: Piso 100 de la Torre (desbloquea al Tanque Maharoth!).' },
      { n: 'PASO 4', title: 'Pasa el Capítulo 20-50', text: 'En 20-50 necesitas Abyss 400. Llega al Piso 1000 de la Torre para desbloquear Bendiciones (elige "First Light" primero!) y supera Abyss 400 fácil.' },
      { n: 'PASO 5', title: 'Mid-Game: Armadura y Runas', text: 'Las Runas solo se usan cuando vences al Boss Co-op Nightmare y consigues armadura con slots (cae Lv 1 → súbela a Lv 10 y equipa runas: DEF Tanque, ATK Carry, HP Healer/Support). Deja Infinite Dungeon corriendo y recoge Aurora Fragments en Cap. 31+ (200/día).' }
    ] : [
      { n: 'STEP 1', title: 'Get 1 Strong Carry', text: 'Put ALL your XP, stars, and gear into ONE damage hero. Best pick: Varek (Market → Pick A Hero for 1,500 Gems). No Varek? Pick Shoro, Kageo, Akari, or Yujin.' },
      { n: 'STEP 2', title: 'Copy This 1-2-2 Team', text: 'Slot 1 (Front): 1 Tank · Slot 2 (Mid): 1 Sub-DPS · Slot 3 (Mid): YOUR CARRY · Slot 4 (Back): 1 Healer · Slot 5 (Back): 1 Support. (Ignore Runes for now — they unlock in Mid-Game!)' },
      { n: 'STEP 3', title: 'Repeat This Simple Loop', text: 'Play Story → Stuck? → Climb Tower → Upgrade your Carry → Back to Story. First big goal: Tower Floor 100 (unlocks Maharoth Tank!).' },
      { n: 'STEP 4', title: 'Pass Chapter 20-50', text: 'At 20-50 you need Abyss 400. Reach Tower Floor 1000 to unlock Divine Blessings (pick "First Light" first!) and beat Abyss 400 easily.' },
      { n: 'STEP 5', title: 'Mid-Game: Slotted Gear & Runes', text: 'You only use Runes AFTER beating the Co-op Nightmare Boss to get slotted armor (drops Lv 1 → level to Lv 10, then socket Runes: DEF on Tank, ATK on Carry, HP on Healer/Support). Run Infinite Dungeon and grab Aurora Fragments in Ch. 31+ (200/day).' }
    ];

    var quickStepsHtml =
      '<div class="spec-panel" style="margin-bottom:16px;border-color:#009eec">' +
        '<h3 class="panel-title" style="color:#009eec">' + (isPt ? 'COMECE AQUI — GUIA RÁPIDO EM 5 PASSOS' : (isEs ? 'EMPIEZA AQUÍ — GUÍA RÁPIDA EN 5 PASOS' : 'START HERE — 5-STEP CHEAT SHEET')) + '</h3>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">' +
          quickSteps.map(function (qs) {
            return '<div style="background:#1c1d21;border:1px solid #33343a;border-left:3px solid #009eec;padding:10px 12px;border-radius:2px">' +
              '<div style="font-size:10.5px;font-weight:900;color:#009eec;letter-spacing:0.06em">' + esc(qs.n) + '</div>' +
              '<div style="font-weight:800;font-size:14px;color:#fff;margin:2px 0 4px">' + esc(qs.title) + '</div>' +
              '<p style="margin:0;font-size:12.5px;line-height:1.45;color:rgba(255,255,255,0.8)">' + esc(qs.text) + '</p>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="pw-guide-callout" style="margin-top:10px">' + (isPt
          ? 'NÃO faça isso: dividir XP em 5 heróis · gastar Soulbind Fragments em vários heróis · ignorar a Torre 100 (Maharoth grátis) · montar time sem nenhum DPS Carry.'
          : (isEs
            ? 'NO hagas esto: repartir XP en 5 héroes · repartir Soulbind Fragments · saltarte la Torre 100 (Maharoth gratis) · armar equipo sin DPS Carry.'
            : 'DO NOT do this: split XP across 5 heroes · spread Soulbind Fragments across multiple heroes · skip Tower 100 (free Maharoth) · build a team with zero DPS Carry.')) + '</div>' +
      '</div>';

    document.getElementById('beginner-body').innerHTML =
      '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">' + esc(tr('beginnerHeading')) + '</h2></div></div>' +
      '<p class="page-sub" style="margin:-8px 0 14px">' + esc(tr('beginnerSub', { cap: bg.cap })) + '</p>' +
      quickStepsHtml +

      '<div class="pw-guide-toc">' +
        '<a href="#bg-sec-1" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-1\').scrollIntoView({behavior:\'smooth\'});return false;">' + esc(gTxt.toc1) + '</a>' +
        '<a href="#bg-sec-2" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-2\').scrollIntoView({behavior:\'smooth\'});return false;">' + esc(gTxt.toc2) + '</a>' +
        '<a href="#bg-sec-3" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-3\').scrollIntoView({behavior:\'smooth\'});return false;">' + esc(gTxt.toc3) + '</a>' +
        '<a href="#bg-sec-4" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-4\').scrollIntoView({behavior:\'smooth\'});return false;">' + esc(gTxt.toc4) + '</a>' +
        '<a href="#bg-sec-5" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-5\').scrollIntoView({behavior:\'smooth\'});return false;">' + esc(gTxt.toc5) + '</a>' +
        '<a href="#bg-sec-6" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-6\').scrollIntoView({behavior:\'smooth\'});return false;">' + esc(gTxt.toc6) + '</a>' +
        '<a href="#bg-sec-7" class="pw-toc-link" onclick="document.getElementById(\'bg-sec-7\').scrollIntoView({behavior:\'smooth\'});return false;">' + (isPt ? '7. Atualização (Dez/2026)' : (ui.lang === 'es' ? '7. Actualización (Dic/2026)' : '7. New Updates (Dec 2026)')) + '</a>' +
      '</div>' +

      '<div class="pw-guide-article">' +
        '<section class="spec-panel pw-guide-section" id="bg-sec-1">' +
          '<h3 class="panel-title">' + esc(gTxt.s1Title) + '</h3>' +
          '<p class="lore-copy">' + esc(gTxt.s1Lead) + '</p>' +
          '<div class="pw-guide-callout">' + esc(gTxt.s1Callout) + '</div>' +
          '<div class="field-label" style="margin:12px 0 8px">' + esc(gTxt.s1SubCarries) + '</div>' +
          '<div class="tier-chips-grid">' + ['Varek', 'Shoro', 'Kageo', 'Yujin', 'Akari', 'Haswald', 'Asena', 'Solvane', 'Aeonar', 'Velkiros'].map(heroChipByName).join('') + '</div>' +
          '<div class="field-label" style="margin:14px 0 8px">' + esc(gTxt.s1SubCore) + '</div>' +
          '<div class="tier-chips-grid">' + ['Igrath', 'Velune', 'Maharoth', 'Sir Galvane', 'Helior', 'Irisel', 'Sister Amabel'].map(heroChipByName).join('') + '</div>' +
          '<p class="muted-line" style="margin:10px 0 0">' + esc(gTxt.s1CoreNote) + '</p>' +
          '<figure class="pw-guide-figure" style="margin-top:14px">' +
            '<img src="assets/guides/market_pick_varek.jpg" alt="Market Pick A Hero Varek" loading="lazy">' +
            '<figcaption>' + esc(gTxt.s1Fig) + '</figcaption>' +
          '</figure>' +
        '</section>' +

        '<section class="spec-panel pw-guide-section" id="bg-sec-2">' +
          '<h3 class="panel-title">' + esc(gTxt.s2Title) + '</h3>' +
          '<ul class="pw-guide-list">' + gTxt.s2Items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>' +
        '</section>' +

        '<section class="spec-panel pw-guide-section" id="bg-sec-3">' +
          '<h3 class="panel-title">' + esc(gTxt.s3Title) + '</h3>' +
          '<p class="lore-copy">' + esc(gTxt.s3Body) + '</p>' +
          '<div class="pw-guide-callout">' + esc(gTxt.s3Callout) + '</div>' +
          '<figure class="pw-guide-figure" style="margin-top:14px">' +
            '<img src="assets/guides/soulbound_awakening.jpg" alt="Soulbound Awakening" loading="lazy">' +
            '<figcaption>' + esc(gTxt.s3Fig) + '</figcaption>' +
          '</figure>' +
        '</section>' +

        '<section class="spec-panel pw-guide-section" id="bg-sec-4">' +
          '<h3 class="panel-title">' + esc(gTxt.s4Title) + '</h3>' +
          '<p class="lore-copy">' + esc(gTxt.s4Body) + '</p>' +
          '<ul class="pw-guide-list">' + gTxt.s4Bullets.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>' +
          '<div class="pw-guide-media-grid">' +
            '<figure class="pw-guide-figure">' +
              '<img src="assets/guides/nightmare_coop.jpg" alt="Nightmare Co-op Boss" loading="lazy">' +
              '<figcaption>' + esc(gTxt.s4Fig1) + '</figcaption>' +
            '</figure>' +
            '<figure class="pw-guide-figure">' +
              '<img src="assets/guides/nightmare_gear.jpg" alt="Nightmare 7-Piece Armor Set" loading="lazy">' +
              '<figcaption>' + esc(gTxt.s4Fig2) + '</figcaption>' +
            '</figure>' +
          '</div>' +
          '<div class="pw-guide-callout" style="margin-top:12px">' + esc(gTxt.s4RunesTip) + '</div>' +
        '</section>' +

        '<section class="spec-panel pw-guide-section" id="bg-sec-5">' +
          '<h3 class="panel-title">' + esc(gTxt.s5Title) + '</h3>' +
          '<p class="lore-copy">' + esc(gTxt.s5Body) + '</p>' +
          '<ul class="pw-guide-list">' + gTxt.s5Order.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>' +
          '<div class="pw-guide-media-grid">' +
            '<figure class="pw-guide-figure">' +
              '<img src="assets/guides/divine_blessings.jpg" alt="Tower Divine Blessings 1" loading="lazy">' +
              '<figcaption>' + esc(gTxt.s5Fig) + '</figcaption>' +
            '</figure>' +
            '<figure class="pw-guide-figure">' +
              '<img src="assets/guides/divine_blessings_2.jpg" alt="Tower Divine Blessings 2" loading="lazy">' +
              '<figcaption>' + esc(gTxt.s5Fig) + '</figcaption>' +
            '</figure>' +
          '</div>' +
        '</section>' +

        '<section class="spec-panel pw-guide-section" id="bg-sec-6">' +
          '<h3 class="panel-title">' + esc(gTxt.tbTitle) + '</h3>' +
          '<ul class="pw-guide-list" style="margin-bottom:16px">' + gTxt.tbRules.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>' +
          '<h3 class="panel-title">' + esc(gTxt.subTitle) + '</h3>' +
          '<p class="muted-line" style="margin:0 0 10px">' + esc(gTxt.subNote) + '</p>' +
          '<div class="up-priority-grid" style="margin-bottom:18px">' + subsHtml + '</div>' +
          '<h3 class="panel-title">' + esc(tr('beginnerUpTitle')) + '</h3>' +
          '<div class="up-priority-grid" style="margin-bottom:18px">' + upHtml + '</div>' +
          '<h3 class="panel-title">' + esc(tr('beginnerTemplatesTitle')) + '</h3>' +
          '<div class="starter-templates-grid">' + templatesHtml + '</div>' +
        '</section>' +

        '<section class="spec-panel pw-guide-section" id="bg-sec-7">' +
          '<h3 class="panel-title">' + (isPt
            ? '7. O que mudou nas Últimas Atualizações (Natal & Infinite Dungeon)'
            : (ui.lang === 'es'
              ? '7. Novedades de las Últimas Actualizaciones (Navidad e Infinite Dungeon)'
              : '7. Latest Update Changes (Christmas & Infinite Dungeon)')) + '</h3>' +
          '<div class="pw-guide-callout" style="margin-bottom:12px">' + (isPt
            ? 'A raridade mais alta agora se chama Monarch (antiga Unusual). Já são 179 heróis (+28 do Natal + Rikuto Divine em 24/12).'
            : (ui.lang === 'es'
              ? 'La rareza más alta ahora se llama Monarch (antes Unusual). Ya son 179 héroes (+28 de Navidad + Rikuto Divine).'
              : 'The highest rarity is now named Monarch (formerly Unusual). Roster is now 179 heroes (+28 Christmas heroes + Rikuto Divine on Dec 24).')) + '</div>' +
          '<ul class="pw-guide-list">' + (isPt ? [
            'Infinite Dungeon (substitui Treasure Cavern): ondas infinitas sem limite diário de drops. A partir da Wave 1.000 não cai equipamento inicial e Prism Keys podem dropar.',
            '4 Novos Elementos + Sinergia de Time: Wind, Earth, Electric e Cosmos (além de Magma e God, forte contra tudo). Times do mesmo elemento ganham até +11% HP e +10% ATK; 5 elementos diferentes também dão bônus forte. Funciona em Story, Tower, Boss Raid, Guild Raid e World Boss.',
            'Abismo (Abyss): sem limite diário de Soulbind Fragments e Depth Drop a cada 6 horas. Após o Capítulo 20-50, basta passar o Abyss 400.',
            'Aurora Fragments & Pink Star Reset: até 200 Aurora Fragments/dia em replays (a partir do Cap. 31+; antes era 60). Resetar estrelas rosa agora devolve 100% da Star Essence (não metade) + 100% dos Cores.',
            'Co-op Boss & Extreme: não há mais regra de 80% de Sigil para Prism Key no Extreme; runs em loop agora dão loot completo e chance cheia de gear.',
            'Runas & Bag: bolsa expande até 2.000 slots (400 Gems por +100) + Mass Salvage por raridade ou seleção múltipla.',
            'Endgame novo: Capítulos 61–65 (The Masked Court: 3 times por fase, chefes Stage 50 exigem 4 times) e Torre 3001–4000 (The Hourglass Spire: corrida de DPS contra o tempo, rodando muito mais leve após o patch de 24/12).'
          ] : ui.lang === 'es' ? [
            'Infinite Dungeon (reemplaza Treasure Cavern): oleadas infinitas sin límite diario de drops. Desde Wave 1.000 no cae equipo inicial y pueden salir Prism Keys.',
            '4 Nuevos Elementos + Sinergia: Wind, Earth, Electric y Cosmos (más Magma y God). Mismo elemento hasta +11% HP y +10% ATK; 5 elementos distintos también dan bono. Activo en Story, Tower, Boss Raid, Guild Raid y World Boss.',
            'Abismo (Abyss): sin límite diario de Soulbind Fragments y Depth Drop cada 6 horas. Tras Cap. 20-50 solo necesitas Abyss 400.',
            'Aurora Fragments y Pink Star Reset: hasta 200/día en replays (desde Cap. 31+). Resetear estrellas rosas devuelve 100% de Star Essence + 100% de Cores.',
            'Co-op Boss y Extreme: sin regla de 80% Sigil para Prism Key; las runs en loop dan loot completo y chance completa de gear.',
            'Runas: bolsa ampliable hasta 2.000 slots (400 Gems por +100) + Mass Salvage por rareza.',
            'Nuevo Endgame: Capítulos 61–65 (The Masked Court: 3 equipos / jefes Stage 50 con 4 equipos) y Torre 3001–4000 (The Hourglass Spire: carrera de DPS).'
          ] : [
            'Infinite Dungeon (replaces Treasure Cavern): endless waves with NO daily drop limits. From Wave 1,000+ starter gear is gone and Prism Keys can drop.',
            '4 New Elements + Team Synergy: Wind, Earth, Electric & Cosmos (plus Magma and God, strong vs every element). Matching elements grant up to +11% HP / +10% ATK; 5 different elements also grant a strong bonus. Active in Story, Tower, Boss Raid, Guild Raid & World Boss.',
            'Abyss: NO daily limit on Soulbind Fragments and Depth drops every 6 hours (instead of once a day). After Chapter 20-50, you only need Abyss 400.',
            'Aurora Fragments & Pink Star Reset: up to 200 Aurora Fragments/day from replays in every Chapter 31+ (was 60). Resetting pink stars now refunds 100% of Star Essence (not half) + 100% of Cores.',
            'Co-op Boss & Extreme: no more 80% Sigil rule for the Prism Key in Extreme; looped Co-op Boss runs now give full loot and full gear chance.',
            'Runes Bag & Mass Salvage: Rune bag expands up to 2,000 slots (400 Gems per +100) + mass salvage by selection or full rarity.',
            'New Endgame: Chapters 61–65 (The Masked Court: 3-team stages & 4-team Stage 50 bosses) and Tower 3001–4000 (The Hourglass Spire: timed DPS race, smoothed in the Dec 24 patch).'
          ]).map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>' +
          '<div class="field-label" style="margin:14px 0 8px">' + (isPt ? 'Novos destaques de Natal (Monarch / Secret)' : (ui.lang === 'es' ? 'Nuevos destacados de Navidad (Monarch / Secret)' : 'New Christmas Highlights (Monarch / Secret)')) + '</div>' +
          '<div class="tier-chips-grid">' + ['Solvane', 'Mister Hallow', 'Velkiros', 'Aeonar', 'Karneth', 'Sister Amabel', 'Madaro', 'Shigaru', 'Sir Galvane'].map(heroChipByName).join('') + '</div>' +
        '</section>' +
      '</div>';
  }

  function renderPatches() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var notes = META_151.patchNotes || [];
    var cards = notes.map(function (pn) {
      var secs = (pn.sections || []).map(function (s) {
        return (
          '<div class="starter-card" style="margin-top:12px">' +
            '<h4 class="sub-panel-title" style="margin:0 0 8px">' + esc(s.heading) + '</h4>' +
            '<ul class="home-patch-list">' +
              (s.items || []).map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') +
            '</ul>' +
          '</div>'
        );
      }).join('');
      return (
        '<div class="spec-panel" style="margin-bottom:18px">' +
          '<div class="starter-head">' +
            '<h3 class="panel-title">' + esc(pn.title) + '</h3>' +
            '<span class="nav-badge">' + esc(pn.date) + '</span>' +
          '</div>' +
          secs +
          (pn.footer ? '<div class="guide-callout" style="margin-top:14px"><strong>' + esc(pn.footer) + '</strong></div>' : '') +
        '</div>'
      );
    }).join('');

    document.getElementById('patches-body').innerHTML =
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('patchesHeading')) + '</h2><p class="page-sub">' + esc(tr('patchesSub')) + '</p></div></div>' +
      (cards || '<p class="muted-line">' + esc(tr('patchesEmpty')) + '</p>');
  }

  var PRISM_ITEMS = [
    { name: 'Nullbreaker', img: 'assets/prism/nullbreaker.jpg', slot: 'Weapon', stats: 'ATK + DEF', passive: 'Every hit strips a buff or shield; +40% damage vs MAGE enemies.', rate: '0.006%' },
    { name: 'Wrathscale Aegis', img: 'assets/prism/wrathscale_aegis.jpg', slot: 'Shield', stats: 'HP + DEF', passive: 'Attackers take a 15% counter-hit; fire burst below 50% HP.', rate: '0.006%' },
    { name: 'Twin Crimson Fangs', img: 'assets/prism/twin_crimson_fangs.jpg', slot: 'Weapon', stats: 'ATK + 12 SPD', passive: 'Basic attacks hit twice and add Wound; +15% crit chance.', rate: '0.006%' },
    { name: 'Hollow Crown Scepter', img: 'assets/prism/hollow_crown_scepter.jpg', slot: 'Weapon', stats: 'ATK + HP', passive: 'Ignores the first Stun; +3% ATK to all allies.', rate: '0.006%' },
    { name: 'Sunbreaker', img: 'assets/prism/sunbreaker.jpg', slot: 'Weapon', stats: 'ATK + DEF', passive: '+4% ATK every turn; at the cap ignores 30% DEF.', rate: '0.006%' },
    { name: 'Severing Fork', img: 'assets/prism/severing_fork.jpg', slot: 'Weapon', stats: 'ATK + 15 extra CRIT', passive: 'Hits ignore shields; +50% damage vs bosses.', rate: '0.006%' },
    { name: 'Ashbloom Katana', img: 'assets/prism/ashbloom_katana.jpg', slot: 'Weapon', stats: 'ATK + 30 extra CRIT', passive: 'Hits cost 1.5% HP, deal +30% and halve the target\'s heals.', rate: '0.006%' },
    { name: 'Blinkfang Kunai', img: 'assets/prism/blinkfang_kunai.jpg', slot: 'Weapon', stats: 'ATK + 12 SPD + 20 CRIT', passive: 'Marks and blinks; an enemy hit misses, at most every 2nd turn.', rate: '0.006%' },
    { name: 'Frostlace Rapier', img: 'assets/prism/frostlace_rapier.jpg', slot: 'Weapon', stats: 'ATK + 30 extra CRIT', passive: 'Every 3rd basic: 4 sure crits that Chill; ult Freezes.', rate: '0.006%' },
    { name: 'Rendmaw Gauntlets', img: 'assets/prism/rendmaw_gauntlets.jpg', slot: 'Weapon', stats: 'ATK + HP', passive: 'Wounds, +20% on hurt targets, a rage below 40% HP.', rate: '0.006%' },
    { name: 'Redwyrm Ascent', img: 'assets/prism/redwyrm_ascent.jpg', slot: 'Weapon', stats: 'ATK + DEF', passive: 'BOOST +4% ATK every 2nd action, up to +24%.', rate: '0.006%' },
    { name: 'Whitewyrm Divide', img: 'assets/prism/whitewyrm_divide.jpg', slot: 'Weapon', stats: 'ATK + HP', passive: 'Drains the top enemy\'s ATK and DEF, takes half.', rate: '0.006%' },
    { name: 'Crescent Mercy', img: 'assets/prism/crescent_mercy.jpg', slot: 'Weapon', stats: 'ATK + HP + DEF', passive: 'Team heal + cleanse every 3rd action; saves one ally.', rate: '0.006%' },
    { name: 'Shardlight Blade', img: 'assets/prism/shardlight_blade.jpg', slot: 'Weapon', stats: 'ATK + DEF', passive: 'Team crystal shields; halves the first hit each turn.', rate: '0.006%' },
    { name: 'Pentaprism Edge', img: 'assets/prism/pentaprism_edge.jpg', slot: 'Weapon', stats: 'ATK + 10 SPD + 20 CRIT', passive: '5 gems, +4% ATK each, then a burst on every enemy.', rate: '0.006%' },
    { name: 'Ironfall', img: 'assets/prism/ironfall.jpg', slot: 'Weapon', stats: '2.5x ATK + HP + DEF + 40 CRIT, -15 SPD', passive: 'No passive: 2.5x ATK, +40 CRIT, +6% all stats.', rate: '0.005%' }
  ];

  var PRISM_PRIZES = [
    { name: '10 Prism Shards', rate: '0.6%' },
    { name: '3 Prism Shards', rate: '4%' },
    { name: '1 Prism Shard', rate: '25%' },
    { name: '1 Soul Relic', rate: '4%' },
    { name: '2 Spirit Eggs', rate: '8%' },
    { name: '50 Star Essences', rate: '10%' },
    { name: '30 Star Embers', rate: '14%' },
    { name: '200 Forge Stones', rate: '14.3%' },
    { name: '1 Gold Treasure', rate: '19.504%' },
    { name: '1 Prismheart Egg (pet egg)', rate: '0.5%' }
  ];

  function renderPrismChest() {
    var body = document.getElementById('prism-body');
    if (!body) return;

    var itemsHtml = PRISM_ITEMS.map(function (it) {
      return (
        '<div class="spec-panel" style="display:flex;gap:12px;align-items:flex-start">' +
          '<img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy" style="width:68px;height:68px;object-fit:cover;flex:0 0 68px;border:1px solid #33343a">' +
          '<div style="display:flex;flex-direction:column;gap:5px;min-width:0;flex:1">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
              '<strong style="color:var(--rar-unusual)">' + esc(it.name) + '</strong>' +
              '<span class="tag-chip tabular-num">' + esc(it.rate) + '</span>' +
            '</div>' +
            '<div class="muted-line" style="font-size:12px">' + esc(it.slot) + ' · ' + esc(it.stats) + '</div>' +
            '<p style="margin:0;font-size:13px;line-height:1.45">' + highlightSkillNums(esc(it.passive)) + '</p>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    var prizesHtml = PRISM_PRIZES.map(function (p) {
      return (
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border:1px solid #33343a;background:#1c1d21">' +
          '<span>' + esc(p.name) + '</span>' +
          '<strong class="tabular-num" style="color:#38bdf8">' + esc(p.rate) + '</strong>' +
        '</div>'
      );
    }).join('');

    body.innerHTML =
      '<div class="pw-sec-head">' +
        '<div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">Prism Chest</h2></div>' +
      '</div>' +
      '<p class="page-sub" style="margin:-8px 0 18px">Monarch item: 0.096% per chest (0.00608% each, Ironfall 0.00486%) · Pity: 750 chests (535 avg) · Stars: +2% per star (30/50/80/120/170 Prism Shards; rune socket at 3★, bonus at 5★) · Free keys: Co-op Extreme (85% solo, 100% group), Draft Arena &amp; Infinite Dungeon (Wave 1,000+)</p>' +
      '<div class="spec-panel" style="margin-bottom:16px">' +
        '<h3 class="panel-title">Monarch Items (16 · 0.096% total)</h3>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-top:12px">' +
          itemsHtml +
        '</div>' +
      '</div>' +
      '<div class="spec-panel">' +
        '<h3 class="panel-title">Other Prizes</h3>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;margin-top:12px">' +
          prizesHtml +
        '</div>' +
        '<p class="muted-line" style="margin-top:12px;font-size:12px">Prismheart Egg (Pet Nest): Monarch 0.1%, Secret 1%, Divine 3%, Mythic 95.9%. Cannot be bought or traded.</p>' +
      '</div>';
  }

  var GAME_MODES_DATA = [
    {
      id: 'infinite',
      title: 'Infinite Dungeon',
      badge: 'NEW',
      pillKind: 'new',
      img: 'assets/guides/infinite_dungeon.jpg',
      summary: 'Endless waves running while you play (unlocks Lv 10). Drops Prism Keys from Wave 1,000+.',
      body: function () {
        return (
          '<div class="pw-guide-media-grid" style="margin-bottom:14px">' +
            '<figure class="pw-guide-figure"><img src="assets/guides/infinite_dungeon.jpg" alt="Infinite Dungeon" loading="lazy"><figcaption>Infinite Dungeon: endless waves + Dungeon Coin Boosters (Skip Wave max 50, Stats +10%/lv).</figcaption></figure>' +
            '<figure class="pw-guide-figure"><img src="assets/guides/infinite_loot.jpg" alt="Infinite Dungeon Loot Table" loading="lazy"><figcaption>Loot Table (Wave 2,500+): Prism Key 6.9%/hr, Secret 2%/hr, Divine 50%/hr, Soulbind &amp; Aurora Fragments, Prism Shards.</figcaption></figure>' +
          '</div>' +
          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Core Rules &amp; Scaling</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Replaces Treasure Cavern; unlocks after Chapter 1 or at player level 10 (whichever comes first).</li>' +
              '<li>10s per wave (3s if your team has 2x wave power). Every 10th wave is a boss; losing resets to the start of the last 10 waves.</li>' +
              '<li>Enemy power: Wave 1 = 2,500 · Wave 100 = 250K · Wave 1,000 = 1B (+3M per wave after).</li>' +
              '<li>No daily drop limits on any rarity. Runes and Limited hero shards no longer drop here (Rune Dust still drops).</li>' +
              '<li>From Wave 1,000+, starter gear sets (Frostbone, Rimefang, Emberforged) stop dropping. Daily time multiplier (00:00 UTC): 1st hour x2 · Hours 1–4 x1 · After 4h x0.1.</li>' +
              '<li>Prism Keys from Wave 1,000+: ~0.072/hr in first 4 hours (no daily limit). Frames: Mushroom Grove (Wave 300), Duck Splash (Wave 750).</li>' +
            '</ul>' +
          '</div>' +
          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Average Drops Per Hour</h3>' +
            '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Rarity</th><th class="num-col">Wave 1</th><th class="num-col">Wave 100</th><th class="num-col">Wave 1,000</th><th class="num-col">Wave 2,500+</th></tr></thead><tbody>' +
              '<tr><td>Common</td><td class="num-col tabular-num">8</td><td class="num-col tabular-num">8</td><td class="num-col tabular-num">6</td><td class="num-col tabular-num">5</td></tr>' +
              '<tr><td>Uncommon</td><td class="num-col tabular-num">6</td><td class="num-col tabular-num">8</td><td class="num-col tabular-num">8</td><td class="num-col tabular-num">7</td></tr>' +
              '<tr><td>Rare</td><td class="num-col tabular-num">2</td><td class="num-col tabular-num">5</td><td class="num-col tabular-num">7</td><td class="num-col tabular-num">7</td></tr>' +
              '<tr><td>Epic</td><td class="num-col tabular-num">0.6</td><td class="num-col tabular-num">2.5</td><td class="num-col tabular-num">5</td><td class="num-col tabular-num">6</td></tr>' +
              '<tr><td>Legendary</td><td class="num-col tabular-num">0.1</td><td class="num-col tabular-num">0.8</td><td class="num-col tabular-num">2.5</td><td class="num-col tabular-num">4</td></tr>' +
              '<tr><td>Mythic</td><td class="num-col tabular-num">0.01</td><td class="num-col tabular-num">0.15</td><td class="num-col tabular-num">1</td><td class="num-col tabular-num">1.6</td></tr>' +
              '<tr><td>Divine</td><td class="num-col tabular-num">0.001</td><td class="num-col tabular-num">0.03</td><td class="num-col tabular-num">0.35</td><td class="num-col tabular-num">0.7</td></tr>' +
              '<tr><td>Secret</td><td class="num-col tabular-num">none</td><td class="num-col tabular-num">0.001</td><td class="num-col tabular-num">0.01</td><td class="num-col tabular-num">0.02</td></tr>' +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Dungeon Coins &amp; Boosters (1 Coin/Wave · Max 1,500/Day)</h3>' +
            '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Booster</th><th>Effect</th><th class="num-col">Max Lv</th><th>Price</th></tr></thead><tbody>' +
              '<tr><td>Damage, HP, DEF, Speed, Crit DMG</td><td>+10% per level</td><td class="num-col tabular-num">10 each</td><td>100 coins Lv 1, 200 Lv 2…</td></tr>' +
              '<tr><td>Skip Wave</td><td>Start 10 waves deeper/lv (max 20 below best)</td><td class="num-col tabular-num">50</td><td>300 coins each</td></tr>' +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">Wave 2,500+ Full Loot Table (Hours 2–4 Normal Rates)</h3>' +
            '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Rarity</th><th>Drops</th><th class="num-col">Rate / Hour</th></tr></thead><tbody>' +
              '<tr><td style="color:#fbbf24"><strong>Prism Key</strong></td><td>Prism Key</td><td class="num-col tabular-num">6.9%</td></tr>' +
              '<tr><td style="color:var(--rar-secret)"><strong>Secret (2%/hr)</strong></td><td>Secret Rune (1%) · Hero Souls (1%)</td><td class="num-col tabular-num">1% each</td></tr>' +
              '<tr><td style="color:var(--rar-divine)"><strong>Divine (50%/hr)</strong></td><td>Divine Treasure, Divine XP Elixir, Soul Relic, Divine Rune, Seraph Gear, Soulbind Fragment x2, Aurora Fragment x2, Star Ember x2, Worldroot Gear (6.1% ea) · Roseglass Gear (3.1%) · Prism Shard (1.9%) · Starcrown Gear (1.3%) · Soulbound Core / Aurora Core (0.31% ea)</td><td class="num-col tabular-num">0.31%–6.1%</td></tr>' +
              '<tr><td style="color:var(--rar-mythic)"><strong>Mythic (1.6/hr)</strong></td><td>Elderbark Gear, Gold Hoard, Gold Treasure, Mythic XP Elixir, Mythic Rune, Hero Souls, Voidstorm Gear (20% ea) · Gems x10 (1.1%)</td><td class="num-col tabular-num">1.1%–20%</td></tr>' +
              '<tr><td style="color:var(--rar-legendary)"><strong>Legendary (4.0/hr)</strong></td><td>Abyssal Gear, Gold Sack, Mega XP Potion, Legendary Rune, Hero Souls, Star Essence x3, Wildheart Gear (40% ea) · Guild Coin x10 (23%) · Candy Jar (14%)</td><td class="num-col tabular-num">14%–40%</td></tr>' +
              '<tr><td style="color:var(--rar-epic)"><strong>Epic (6.0/hr)</strong></td><td>Epic Rune, Hero Souls, Summon Scroll, Venomthorn Gear (1.4/hr ea) · Spirit Egg (25%)</td><td class="num-col tabular-num">25%–1.4/hr</td></tr>' +
              '<tr><td style="color:var(--rar-rare)"><strong>Rare (7.0/hr)</strong></td><td>Pet Treats x5, Emberforged Gear, Great XP Potion, Rare Rune, Hero Souls (1.4/hr ea) · Time Warp (18%)</td><td class="num-col tabular-num">18%–1.4/hr</td></tr>' +
              '<tr><td><strong>Uncommon (7.0/hr)</strong></td><td>Rune Dust x30, Forge Stone x10, Rimefang Gear, XP Potion x3</td><td class="num-col tabular-num">1.8/hr each</td></tr>' +
              '<tr><td><strong>Common (5.0/hr)</strong></td><td>Frostbone Gear, Gold Pouch x5</td><td class="num-col tabular-num">2.5/hr each</td></tr>' +
            '</tbody></table></div>' +
            '<p class="muted-line" style="margin:8px 0 0;font-size:12px">Gold, Hero EXP, Forge Stones and Candy always drop. Monarch items only come from the Prism Chest.</p>' +
          '</div>'
        );
      }
    },
    {
      id: 'coop',
      title: 'Co-op Boss (Nightmare, Hell & Extreme)',
      badge: 'BOSS',
      pillKind: 'info',
      img: 'assets/guides/nightmare_coop.jpg',
      summary: 'All 3 high-tier Co-op Bosses: The Storm-Sworn Sovereign (Nightmare), Madaro (Hell) & Kaelor (Extreme).',
      body: function () {
        return (
          '<div class="pw-guide-media-grid" style="margin-bottom:14px">' +
            '<figure class="pw-guide-figure"><img src="assets/guides/nightmare_coop.jpg" alt="Nightmare: The Storm-Sworn Sovereign" loading="lazy"><figcaption>Nightmare — The Storm-Sworn Sovereign (40.54M · 14.1% 7-piece gear · Unlimited).</figcaption></figure>' +
            '<figure class="pw-guide-figure"><img src="assets/guides/coop_hell_madaro.jpg" alt="Hell: Madaro, Ghost of the Red Clan" loading="lazy"><figcaption>Hell — Madaro, Ghost of the Red Clan (160M / 460M for 1,000 Essence · 15 kills/day).</figcaption></figure>' +
          '</div>' +
          '<figure class="pw-guide-figure" style="margin-bottom:14px"><img src="assets/guides/coop_extreme_kaelor.jpg" alt="Extreme: Kaelor, the Ringbound" loading="lazy"><figcaption>Extreme — Kaelor, the Ringbound (850M · entry 300M solo / 499.92M group · Prism Key 85% solo / 100% group · No AI).</figcaption></figure>' +

          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Nightmare — The Storm-Sworn Sovereign</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Form 1 (Sovereign on the Thunderwyrm): Storm Breath (2 beats). Form 2 at 50% HP (Storm-Sworn Sovereign): Thunder Cleave (4 beats, 4th beat comes late; ring counter 1/4–4/4 includes the delayed 4th beat). Enrages at 20% HP.</li>' +
              '<li>Guard &amp; Opening: press Guard when the white ring meets the purple circle. Clean guard opens the boss (+55% damage taken for ~5s, banner "Opening!"). Without a Tank, signatures hit everyone at full strength.</li>' +
              '<li>Ultimate Chain: ultimates during Opening chain (+35% per link after the 1st: x2 = +35%, x4 = +105%, x5 = +140%). Hint: shield before Thunder Cleave, heal after, save ultimates for Opening.</li>' +
              '<li>Drops: 14.1% per clear for 1 random piece of the 7-piece armor set (drops Lv 1 → Lv 10) + Unlimited reward runs.</li>' +
            '</ul>' +
          '</div>' +

          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Hell — Madaro, Ghost of the Red Clan</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Form 1: Burning Fan (2 beats). Form 2: Ash Storm (4 beats).</li>' +
              '<li>Power: 160.00M needed · 1,000 Star Essence at 460.00M.</li>' +
              '<li>Mechanics: bring damage and break every Hellfire Ward in time. Guard both waves of fire and save ultimates for Openings.</li>' +
              '<li>Rewards: 500–1,000 Star Essence (faster = more) + 50 Star Embers. 15 kills/day (first 10 full, last 5 half).</li>' +
            '</ul>' +
          '</div>' +

          '<div class="spec-panel">' +
            '<h3 class="panel-title">Extreme — Kaelor, the Ringbound</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Form 1: Ring Lash (2 beats). Form 2: Ringstorm (4 beats).</li>' +
              '<li>Power &amp; Entry: 850.00M needed · entry 300.00M solo / 499.92M group. Solo with 5 of your heroes or split 5 seats with friends (No AI).</li>' +
              '<li>Boss HP: 120B · 3 min limit (angry after 2:30).</li>' +
              '<li>Mechanics: tap glowing Sigils before each Guard (auto-clickers cannot). Violet rings are feints — do not guard feints. Break every Prism Ward in time or Prism Nova burns the team. No Auto here.</li>' +
              '<li>Drops: Prism Key 85% solo / 100% group · unlimited runs (need ≥10% team damage).</li>' +
            '</ul>' +
          '</div>'
        );
      }
    },
    {
      id: 'draft',
      title: 'Draft Arena',
      badge: 'NEW',
      pillKind: 'new',
      img: 'assets/guides/draft_arena.jpg',
      summary: 'Live 1v1 equalized Lv 325 / 14★ draft from 30 weekly heroes. Earn up to 12 Prism Keys/day.',
      body: function () {
        return (
          '<figure class="pw-guide-figure" style="margin-bottom:14px"><img src="assets/guides/draft_arena.jpg" alt="Draft Arena" loading="lazy"><figcaption>Draft Arena: 30 weekly equalized Lv 325 / 14★ heroes + Season Track (100/200 pts).</figcaption></figure>' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">Draft Arena Rules &amp; Rewards</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Live 1v1 (AI steps in after 30s). Weekly 30-hero pool rotates every Monday.</li>' +
              '<li>All heroes equalized to Lv 325, 14★, no gear or runes.</li>' +
              '<li>Format: Ban 1 each, then pick 5 in order (A, BB, AA, BB, AA, B), 20s per pick. Best of 3 (swap 1 hero after each round).</li>' +
              '<li>Rewards (Lv 30+): 2 Prism Keys per win vs real player (up to 6/day, +6 with win streak). Monthly track: 100 pts = DRAFT MASTER + 20 Keys · 200 pts = Draft Laurel frame + 40 Keys.</li>' +
            '</ul>' +
          '</div>'
        );
      }
    },
    {
      id: 'abyss',
      title: 'The Abyss',
      badge: 'NO CAP',
      pillKind: 'info',
      img: 'assets/guides/soulbound_awakening.jpg',
      summary: 'No daily limit on Soulbind Fragments (15%–25%/wave) & depth drop every 6 hours.',
      body: function () {
        return (
          '<div class="spec-panel">' +
            '<h3 class="panel-title">The Abyss Rules</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>No daily limit on Soulbind Fragments. Drop chance per won wave: 15%, 20%, or 25% (higher the deeper you go).</li>' +
              '<li>Depth drop arrives every 6 hours (was once a day).</li>' +
              '<li>Waves 1–1,000 are 30% easier (normal difficulty returns at wave 1,200). Reaching wave 400 unlocks Chapter 21+.</li>' +
            '</ul>' +
          '</div>'
        );
      }
    },
    {
      id: 'forest',
      title: 'Lost Forest (Hunts VI–X)',
      badge: 'RUNES',
      pillKind: 'info',
      img: 'assets/guides/lost_forest_x.jpg',
      summary: '20–30 daily rune hunts, Monarch runes (+31.25% at +10) & Unique runes (Starfall, Everbloom, Tempo).',
      body: function () {
        return (
          '<figure class="pw-guide-figure" style="margin-bottom:14px"><img src="assets/guides/lost_forest_x.jpg" alt="Lost Forest Hunt X" loading="lazy"><figcaption>Hunt X · The First Root (~3.3B power, Aurora Stars tuned): 0.25% Monarch + 0.03% Unique rune.</figcaption></figure>' +
          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Hunts VI–X Drop Rates (20 Tries/Day · 30 w/ Perk)</h3>' +
            '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Hunt</th><th>Name</th><th class="num-col">Mythic</th><th class="num-col">Divine</th><th class="num-col">Secret</th><th class="num-col">Monarch</th><th class="num-col">Dust</th></tr></thead><tbody>' +
              '<tr><td>VI</td><td>The Thornveil Hollow</td><td class="num-col tabular-num">17%</td><td class="num-col tabular-num">4%</td><td class="num-col tabular-num">-</td><td class="num-col tabular-num">-</td><td class="num-col tabular-num">110</td></tr>' +
              '<tr><td>VII</td><td>The Moonless Glade</td><td class="num-col tabular-num">24%</td><td class="num-col tabular-num">6%</td><td class="num-col tabular-num">-</td><td class="num-col tabular-num">-</td><td class="num-col tabular-num">120</td></tr>' +
              '<tr><td>VIII</td><td>The Aurora Thicket</td><td class="num-col tabular-num">28%</td><td class="num-col tabular-num">9%</td><td class="num-col tabular-num">1%</td><td class="num-col tabular-num">-</td><td class="num-col tabular-num">130</td></tr>' +
              '<tr><td>IX</td><td>The Sunken Grove</td><td class="num-col tabular-num">36%</td><td class="num-col tabular-num">12%</td><td class="num-col tabular-num">2%</td><td class="num-col tabular-num">-</td><td class="num-col tabular-num">140</td></tr>' +
              '<tr><td>X</td><td>The First Root (0.03% Unique)</td><td class="num-col tabular-num">37.75%</td><td class="num-col tabular-num">15%</td><td class="num-col tabular-num">3%</td><td class="num-col tabular-num">0.25%</td><td class="num-col tabular-num">150</td></tr>' +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">Monarch &amp; Unique Runes</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Monarch Runes (+12.5% → +31.25% at +10, +6 CRIT/SPD): Fury (8% DEF ignore), Ward (8% HP shield), Vigor (heal 3% HP/turn), Precision (+20% Crit DMG), Swift (+20 start energy).</li>' +
              '<li>Unique Runes (1 per hero): Starfall (Fury: every 3rd action 240–300% ATK ignoring shields) · Everbloom (Vigor: survive lethal at 1 HP &amp; heal 40–50%) · Tempo (Swift: start 40–50 energy, ult grants 16–20 energy to allies).</li>' +
            '</ul>' +
          '</div>'
        );
      }
    },
    {
      id: 'worldboss',
      title: 'World Boss (Ophidrax)',
      badge: '4x DAY',
      pillKind: 'info',
      img: 'assets/banners/hero_group.jpg',
      summary: 'Appears 4x/day (00:00, 06:00, 12:00, 18:00 CET) · 100T HP · Up to 50 Soul Relics/day.',
      body: function () {
        return (
          '<div class="spec-panel">' +
            '<h3 class="panel-title">World Boss Schedule &amp; Rules</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Spawns every 6 hours: 00:00, 06:00, 12:00, and 18:00 CET (60 minutes each). Unlocks at player level 5.</li>' +
              '<li>100T HP. First 2 fights per day pay rewards (max 50 Soul Relics/day).</li>' +
              '<li>0 DEF and ignores element counters; still uses the classic Element &amp; Combo Bonds.</li>' +
            '</ul>' +
          '</div>'
        );
      }
    },
    {
      id: 'chapters',
      title: 'Chapters 31–65 & Aurora Stars',
      badge: 'CH 65',
      pillKind: 'new',
      img: 'assets/banners/hero_camp.jpg',
      summary: 'Aurora Return (31–40), Three-Team Trial (41–50), Starless Sea (51–55), Prism Rift (56–60) & Masked Court (61–65).',
      body: function () {
        return (
          '<div class="spec-panel" style="margin-bottom:14px">' +
            '<h3 class="panel-title">Chapter Progression (31–65)</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Chapters 31–40 (The Aurora Return): rainbow buffs (Rage, Bloom, Rush, Ward, Siphon, Veil). Drops Aurora Fragments (50 = 1 Core; up to 200/day from replays in every chapter 31+; A7 → up to 7 Aurora Stars, +15% HP/ATK/DEF each = +105% total; Reset Aurora Stars refunds 100% Cores + 100% Star Essence).</li>' +
              '<li>Chapters 41–50 (Three-Team Trial): 3 waves per stage using 3 teams of 5 (15 different heroes).</li>' +
              '<li>Chapters 51–55 (The Starless Sea): Falling Dark (+15% enemy ATK every 5s; kills reset). 55-50: Vhorune, the Star Eater (3 forms, 3 teams, Lv 400 cap).</li>' +
              '<li>Chapters 56–60 (The Prism Rift): up to 8 enemies per fight, Lv 450 cap (levels 325+ cost 4x–10x gold/EXP). 60-50: The Prismwright.</li>' +
              '<li>Chapters 61–65 (The Masked Court): Lv 450, 3 fights per stage (3 teams / 15 heroes) + Falling Dark. Stage 50 bosses (The Jester, The Saint, The Ringmaster, The Maestro, The Masked King) have 4 masks requiring 4 teams (20 heroes; 4th mask is much weaker). Power: 14.4B (61-1) → 28.6B (65-50).</li>' +
            '</ul>' +
          '</div>' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">Tower Floors 3001–4000: The Hourglass Spire</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Win before the timer runs out (60s on 3001–3100 down to 30s on 3901–4000). No laws, no Divine Blessings, no element rules; AUTO works.</li>' +
              '<li>Power: 8B (3001) → 21B (4000). Every 100th floor: Sand Warden (heals 25% HP once at half time).</li>' +
              '<li>Sand Marks (3 marks ≤40% time, 2 ≤70%, 1 slower): every 50 marks opens a chest (60 chests total). Full 3001–4000 clear + 60 chests ≈ 4.1B Gold, 145 Soul Relics, 625 Aurora Fragments, 600 Soulbind Fragments, 3,200 Star Essence, 66,500 Candy, 400 Scrolls.</li>' +
            '</ul>' +
          '</div>'
        );
      }
    },
    {
      id: 'guilds',
      title: 'Guild Castle, Pets & Shop',
      badge: 'LV 20',
      pillKind: 'info',
      img: 'assets/guides/guild_castle.jpg',
      summary: 'Lv 20 cap (55 members, +35% gold), 5 Guild Pets, Daily Check-in & weekly Guild Shop.',
      body: function () {
        return (
          '<div class="pw-guide-media-grid" style="margin-bottom:14px">' +
            '<figure class="pw-guide-figure"><img src="assets/guides/guild_castle.jpg" alt="Guild Castle" loading="lazy"><figcaption>Snowy Guild Castle: Notice Board, Training Hall, Raid Gate, Guild Shop, Pet Nest &amp; Sparring Yard.</figcaption></figure>' +
            '<figure class="pw-guide-figure"><img src="assets/guides/guild_pets.jpg" alt="Guild Pets" loading="lazy"><figcaption>Guild Pets: Maneko (Lv 1), Puffram (Lv 3), Sir Hopsworth (Lv 5), Vesper (Lv 8), Gnashmaw (Lv 10).</figcaption></figure>' +
          '</div>' +
          '<div class="spec-panel">' +
            '<h3 class="panel-title">Guild Castle, Pets &amp; Rewards</h3>' +
            '<ul class="pw-guide-list">' +
              '<li>Guild level cap 20: up to 55 members and +35% gold. Daily check-in gives 100 Guild XP + Relics (1 + lv/5), Gems (10 + lv), Guild Coins (40 + 5×lv), 1 Time Warp.</li>' +
              '<li>Guild Pets (cosmetic, fed by daily check-ins, max 25/day): Maneko (Lv 1), Puffram (Lv 3), Sir Hopsworth (Lv 5), Vesper (Lv 8), Gnashmaw (Lv 10). Baby → Teen (70 meals) → Adult (280 meals).</li>' +
              '<li>Weekly Guild Shop: 5 Soul Relics (500, x3), 100 Gems (400, x2), 2,500 Star Essence (400, x3), 100 Star Embers (400, x2), Divine XP Elixir (700, x2), 10 Scrolls (250, x3), Divine Treasure (1,500, x1).</li>' +
            '</ul>' +
          '</div>'
        );
      }
    }
  ];

  function renderGameModes() {
    var body = document.getElementById('modes-body');
    if (!body) return;
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var arrowSvg = '<svg class="pw-cat-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>';

    if (ui.activeModeDetail) {
      var md = GAME_MODES_DATA.find(function (m) { return m.id === ui.activeModeDetail; });
      if (md) {
        body.innerHTML =
          '<div class="detail-topbar">' +
            '<button type="button" class="btn-ghost" id="btn-back-modes">← All Game Modes</button>' +
          '</div>' +
          '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">' + esc(md.title) + '</h2></div></div>' +
          '<p class="page-sub" style="margin:-8px 0 16px">' + esc(md.summary) + '</p>' +
          md.body();
        return;
      }
    }

    body.innerHTML =
      '<div class="pw-sec-head"><div class="pw-sec-title-wrap"><span class="pw-sec-sq"></span><h2 class="pw-sec-title">' + esc(tr('navModes')) + '</h2></div></div>' +
      '<p class="page-sub" style="margin:-8px 0 16px">Select any mode below to inspect wave scaling, drop rates, daily limits, and rewards.</p>' +
      '<div class="pw-cat-grid">' +
        GAME_MODES_DATA.map(function (m) {
          return (
            '<button type="button" class="pw-cat-card" data-mode-detail="' + esc(m.id) + '">' +
              '<div class="pw-cat-thumb"><img src="' + esc(m.img) + '" alt="" loading="lazy"></div>' +
              '<div class="pw-cat-main">' +
                '<span class="pw-cat-title">' + esc(m.title) + (m.badge ? (' <span class="pw-pill ' + m.pillKind + '">' + esc(m.badge) + '</span>') : '') + '</span>' +
              '</div>' +
              arrowSvg +
            '</button>'
          );
        }).join('') +
      '</div>';
  }

  function switchView(viewName) {
    ui.activeView = viewName;
    closeMobileDrawer();
    document.querySelectorAll('.view-panel').forEach(function (sec) {
      var show = sec.id === 'view-' + viewName;
      sec.hidden = !show;
    });
    document.querySelectorAll('#mobile-bottom-nav .mob-nav-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('#side-nav .nav-link').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
    if (viewName === 'home') renderHome();
    else if (viewName === 'codex') renderCodex();
    else if (viewName === 'hero-detail') renderHeroDetail();
    else if (viewName === 'compare') renderCompare();
    else if (viewName === 'builder') renderBuilder();
    else if (viewName === 'tiers') renderTiers();
    else if (viewName === 'math') renderCombatMath();
    else if (viewName === 'guide') renderGuide();
    else if (viewName === 'beginner') renderBeginnerGuide();
    else if (viewName === 'patches') renderPatches();
    else if (viewName === 'events') renderEvents();
    else if (viewName === 'boss') renderNightmareBoss();
    else if (viewName === 'prism') renderPrismChest();
    else if (viewName === 'modes') renderGameModes();
    syncUrlState();
    if (window.WikiMotion && window.WikiMotion.onViewChange) {
      requestAnimationFrame(function () { window.WikiMotion.onViewChange(viewName); });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderCurrentView() {
    if (ui.activeView === 'home') renderHome();
    else if (ui.activeView === 'codex') renderCodex();
    else if (ui.activeView === 'hero-detail') renderHeroDetail();
    else if (ui.activeView === 'compare') renderCompare();
    else if (ui.activeView === 'builder') renderBuilder();
    else if (ui.activeView === 'tiers') renderTiers();
    else if (ui.activeView === 'math') renderCombatMath();
    else if (ui.activeView === 'guide') renderGuide();
    else if (ui.activeView === 'beginner') renderBeginnerGuide();
    else if (ui.activeView === 'patches') renderPatches();
    else if (ui.activeView === 'events') renderEvents();
    else if (ui.activeView === 'boss') renderNightmareBoss();
    else if (ui.activeView === 'prism') renderPrismChest();
    else if (ui.activeView === 'modes') renderGameModes();
  }

  function formatCountdown(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    return (d > 0 ? d + 'd ' : '') + h + 'h ' + m + 'm ' + s + 's';
  }

  function updateCountdowns() {
    var nodes = document.querySelectorAll('[data-countdown-end]');
    if (!nodes.length) return;
    var now = Date.now();
    nodes.forEach(function (el) {
      var start = el.dataset.countdownStart ? Date.parse(el.dataset.countdownStart) : NaN;
      var end = Date.parse(el.dataset.countdownEnd);
      if (isNaN(end)) return;
      el.classList.remove('is-ended', 'is-upcoming');
      if (!isNaN(start) && start - now > 0) {
        el.textContent = tr('eventStartsIn', { time: formatCountdown(start - now) });
        el.classList.add('is-upcoming');
        return;
      }
      if (end - now <= 0) { el.textContent = tr('eventEnded'); el.classList.add('is-ended'); return; }
      el.textContent = tr('eventEndsIn', { time: formatCountdown(end - now) });
    });
  }

  function renderEvents() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var loc = function (obj) { return (obj && (obj[ui.lang] || obj.en)) || ''; };
    var codes = META_151.codes || [];
    var codesHtml = codes.length ? codes.map(function (c) {
      return '<div class="code-row"><code class="code-value">' + esc(c.code) + '</code>' +
        (c.reward ? '<span class="muted-line">' + esc(loc(c.reward)) + '</span>' : '') +
        (c.expiresAt ? '<span class="muted-line">' + esc(tr('codesExpires', { date: c.expiresAt })) + '</span>' : '') +
        '<button type="button" class="btn-mini" data-copy-code="' + esc(c.code) + '">' + esc(tr('codesCopy')) + '</button></div>';
    }).join('') : '<div class="empty-state">' + esc(tr('codesEmpty')) + '</div>';
    var events = META_151.events || [];
    var eventsHtml = events.map(function (ev) {
      return '<div class="event-card">' +
        '<div class="event-card-head"><h4 class="sub-panel-title" style="margin:0">' + esc(loc(ev.name)) + '</h4>' +
          (ev.endsAt ? '<span class="countdown tabular-num" ' + (ev.startsAt ? 'data-countdown-start="' + esc(ev.startsAt) + '" ' : '') + 'data-countdown-end="' + esc(ev.endsAt) + '"></span>' : '') +
        '</div>' +
        '<p class="muted-line" style="margin:6px 0 0">' + esc(loc(ev.desc)) + '</p>' +
        (ev.schedule ? '<p class="event-schedule tabular-num">' + esc(tr('eventSchedule', { schedule: ev.schedule })) + '</p>' : '') +
        (ev.image ? '<img src="' + esc(ev.image) + '" alt="' + esc(loc(ev.name)) + '" loading="lazy" style="width:100%;max-width:520px;margin-top:10px;border:1px solid #33343a;display:block">' : '') +
      '</div>';
    }).join('');
    document.getElementById('events-body').innerHTML =
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('eventsHeading')) + '</h2><p class="page-sub">' + esc(tr('eventsSub')) + '</p></div></div>' +
      '<div class="spec-panel" style="margin-bottom:16px"><h3 class="panel-title">' + esc(tr('eventsActiveTitle')) + '</h3><div class="events-stack">' + eventsHtml + '</div><p class="muted-line" style="margin-top:12px">' + esc(tr('eventsNote')) + '</p></div>' +
      '<div class="spec-panel"><h3 class="panel-title">' + esc(tr('codesTitle')) + '</h3><div class="codes-stack">' + codesHtml + '</div></div>';
    updateCountdowns();
    if (ui._countdownTimer) clearInterval(ui._countdownTimer);
    ui._countdownTimer = setInterval(function () {
      if (ui.activeView !== 'events') { clearInterval(ui._countdownTimer); ui._countdownTimer = null; return; }
      updateCountdowns();
    }, 1000);
  }

  var HASH_VIEWS = ['home', 'codex', 'hero-detail', 'compare', 'builder', 'tiers', 'math', 'guide', 'beginner', 'patches', 'events', 'boss', 'prism', 'modes'];
  var URL_FIELDS = [
    ['q', 'search', ''],
    ['own', 'ownership', 'all'],
    ['sort', 'sort', 'index'],
    ['dir', 'sortDir', 'desc'],
    ['rar', 'baseRarity', 'ALL'],
    ['role', 'role', 'ALL'],
    ['el', 'element', 'ALL'],
    ['tier', 'communityTier', 'ALL'],
    ['tag', 'tag', 'ALL'],
    ['cmode', 'codexMode', 'grid'],
    ['ttab', 'tierTab', 'overall'],
    ['tcf', 'tierClassFilter', 'ALL'],
    ['trf', 'tierFilterRole', 'ALL'],
    ['tef', 'tierFilterElement', 'ALL'],
    ['trar', 'tierFilterRarity', 'ALL']
  ];
  var URL_ENUMS = {
    own: ['all', 'mine', 'locked'],
    dir: ['asc', 'desc'],
    cmode: ['table', 'grid'],
    ttab: ['overall', 'class', 'modes', 'teams', 'custom']
  };
  function syncUrlState() {
    try {
      var p = new URLSearchParams();
      p.set('v', ui.activeView);
      URL_FIELDS.forEach(function (f) {
        var val = ui[f[1]];
        if (val !== f[2] && val !== '' && val != null) p.set(f[0], val);
      });
      if (ui.activeView === 'hero-detail' && ui.detailHeroId) p.set('hero', String(ui.detailHeroId));
      if (ui.activeView === 'builder') {
        if (state.activeSlots.some(Boolean)) p.set('t', state.activeSlots.map(function (id) { return id || 0; }).join(','));
        if (ui.formation !== '1-2-2') p.set('f', ui.formation);
        if (state.activeRunes.join(',') !== DEFAULT_RUNES.join(',')) p.set('ru', state.activeRunes.join(','));
      }
      var str = p.toString();
      history.replaceState(null, '', str ? ('#' + str) : (location.pathname + location.search));
    } catch (e) {}
  }
  function loadUrlState(reset) {
    try {
      if (reset) {
        ui.activeView = 'home';
        URL_FIELDS.forEach(function (f) { ui[f[1]] = f[2]; });
        var searchInp = document.getElementById('search-input');
        if (searchInp) searchInp.value = '';
      }
      var raw = (location.hash || '').replace(/^#/, '');
      if (!raw) return;
      var p = new URLSearchParams(raw);
      var v = p.get('v');
      if (v && HASH_VIEWS.indexOf(v) !== -1) ui.activeView = v;
      URL_FIELDS.forEach(function (f) {
        var val = p.get(f[0]);
        if (val == null || val === '') return;
        if (URL_ENUMS[f[0]] && URL_ENUMS[f[0]].indexOf(val) === -1) return;
        ui[f[1]] = val;
        if (f[0] === 'q') {
          var inp = document.getElementById('search-input');
          if (inp) inp.value = val;
        }
      });
      var hv = p.get('hero');
      if (hv) { var n = Number(hv); if (n > 0) ui.detailHeroId = n; }
      var tRaw = p.get('t');
      if (tRaw) {
        var validIds = {};
        getHeroes().forEach(function (x) { validIds[x.id] = true; });
        var seenIds = {};
        var team = tRaw.split(',').slice(0, 5).map(function (s) {
          var id = Number(s);
          if (!(id > 0) || !validIds[id] || seenIds[id]) return null;
          seenIds[id] = true;
          return id;
        });
        while (team.length < 5) team.push(null);
        state.activeSlots = team;
        saveState();
      }
      var fRaw = p.get('f');
      if (fRaw === '1-2-2' || fRaw === '1-1-1-1-1') ui.formation = fRaw;
      var ruRaw = p.get('ru');
      if (ruRaw) {
        var validRunes = {};
        getRuneOptions().forEach(function (ro) { validRunes[ro[0]] = true; });
        var rs = ruRaw.split(',');
        if (rs.length === 5) {
          state.activeRunes = rs.map(function (r, i) { return validRunes[r] ? r : (state.activeRunes[i] || DEFAULT_RUNES[i]); });
          saveState();
        }
      }
    } catch (e) {}
  }

  function openMobileDrawer() {
    document.getElementById('sidebar').classList.add('is-open');
    document.getElementById('sidebar-backdrop').hidden = false;
    document.body.classList.add('drawer-open');
  }

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').hidden = true;
    document.body.classList.remove('drawer-open');
  }

  function bindEvents() {
    document.getElementById('btn-mobile-menu').addEventListener('click', function () {
      if (window.innerWidth <= 992) {
        var sb = document.getElementById('sidebar');
        if (sb.classList.contains('is-open')) closeMobileDrawer();
        else openMobileDrawer();
      } else {
        ui.sidebarMinimal = !ui.sidebarMinimal;
        var shell = document.getElementById('app-shell');
        if (shell) shell.classList.toggle('is-minimal', ui.sidebarMinimal);
      }
    });
    var closeDrwBtn = document.getElementById('btn-close-drawer');
    if (closeDrwBtn) closeDrwBtn.addEventListener('click', closeMobileDrawer);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileDrawer);

    document.getElementById('side-nav').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-view]');
      if (btn) switchView(btn.dataset.view);
    });

    var mobNav = document.getElementById('mobile-bottom-nav');
    if (mobNav) {
      mobNav.addEventListener('click', function (e) {
        var drwBtn = e.target.closest('[data-open-drawer]');
        if (drwBtn) {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'wiki:open-drawer' }, '*');
            return;
          }
          var sb = document.getElementById('sidebar');
          if (sb.classList.contains('is-open')) closeMobileDrawer();
          else openMobileDrawer();
          return;
        }
        var btn = e.target.closest('[data-view]');
        if (btn) switchView(btn.dataset.view);
      });
    }

    var searchClearBtn = document.getElementById('btn-search-clear');
    if (searchClearBtn) {
      searchClearBtn.addEventListener('click', function () {
        ui.search = '';
        var inp = document.getElementById('search-input');
        if (inp) { inp.value = ''; inp.focus(); }
        renderCodex();
      });
    }

    document.getElementById('search-input').addEventListener('input', function (e) {
      ui.search = e.target.value;
      renderCodex();
    });

    document.getElementById('codex-view-toggle').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-codex-mode]');
      if (!btn) return;
      ui.codexMode = btn.dataset.codexMode;
      renderCodex();
    });

    document.getElementById('own-filter-group').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-own]');
      if (!btn) return;
      ui.ownership = btn.dataset.own;
      renderCodex();
    });

    document.getElementById('sort-select').addEventListener('change', function (e) { ui.sort = e.target.value; ui.sortDir = 'desc'; renderCodex(); });
    document.getElementById('filter-rarity').addEventListener('change', function (e) { ui.baseRarity = e.target.value; renderCodex(); });
    document.getElementById('filter-role').addEventListener('change', function (e) { ui.role = e.target.value; renderCodex(); });
    document.getElementById('filter-element').addEventListener('change', function (e) { ui.element = e.target.value; renderCodex(); });
    document.getElementById('filter-tier').addEventListener('change', function (e) { ui.communityTier = e.target.value; renderCodex(); });

    document.getElementById('tags-strip').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tag]');
      if (!btn) return;
      ui.tag = btn.dataset.tag;
      renderCodex();
    });

    document.getElementById('btn-clear-filters').addEventListener('click', function () {
      ui.search = '';
      ui.ownership = 'all';
      ui.sort = 'index';
      ui.sortDir = 'desc';
      ui.baseRarity = 'ALL';
      ui.role = 'ALL';
      ui.element = 'ALL';
      ui.communityTier = 'ALL';
      ui.tag = 'ALL';
      document.getElementById('search-input').value = '';
      renderCodex();
    });

    var globalSearchBtn = document.getElementById('btn-global-search');
    if (globalSearchBtn) {
      globalSearchBtn.addEventListener('click', function () {
        if (ui.activeView !== 'codex') switchView('codex');
        var inp = document.getElementById('search-input');
        if (inp) { inp.focus(); inp.select(); }
      });
    }
    window.addEventListener('hashchange', function () {
      loadUrlState(true);
      switchView(ui.activeView || 'home');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
      var modal = document.getElementById('backup-modal');
      if (modal && modal.open) return;
      e.preventDefault();
      if (ui.activeView !== 'codex') switchView('codex');
      var inp = document.getElementById('search-input');
      if (inp) inp.focus();
    });

    document.addEventListener('click', function (e) {
      var sortColEl = e.target.closest('[data-sort-col]');
      if (sortColEl) {
        var scol = sortColEl.dataset.sortCol;
        if (ui.sort === scol) ui.sortDir = ui.sortDir === 'asc' ? 'desc' : 'asc';
        else { ui.sort = scol; ui.sortDir = 'desc'; }
        renderCodex();
        return;
      }
      var langBtn = e.target.closest('[data-lang]');
      if (langBtn) {
        ui.lang = langBtn.dataset.lang;
        saveState();
        renderCurrentView();
        return;
      }
      var gotoBtn = e.target.closest('[data-goto-view]');
      if (gotoBtn) {
        switchView(gotoBtn.dataset.gotoView);
        return;
      }
      var toggleColBtn = e.target.closest('[data-toggle-col]');
      if (toggleColBtn) {
        e.stopPropagation();
        var cid = Number(toggleColBtn.dataset.toggleCol);
        var curOv = state.overrides[cid] || {};
        curOv.owned = !curOv.owned;
        state.overrides[cid] = curOv;
        saveState();
        renderCurrentView();
        return;
      }
      var quickAddBtn = e.target.closest('[data-quick-add]');
      if (quickAddBtn) {
        e.stopPropagation();
        var qid = Number(quickAddBtn.dataset.quickAdd);
        var ex = state.activeSlots.indexOf(qid);
        if (ex !== -1) state.activeSlots[ex] = null;
        else {
          var emp = state.activeSlots.indexOf(null);
          state.activeSlots[emp !== -1 ? emp : 4] = qid;
        }
        saveState();
        renderCurrentView();
        return;
      }
      var setCmpBtn = e.target.closest('[data-set-cmp]');
      if (setCmpBtn) {
        e.stopPropagation();
        var cmpId = Number(setCmpBtn.dataset.setCmp);
        ui.compareB = ui.compareA === cmpId ? ui.compareB : ui.compareA;
        ui.compareA = cmpId;
        switchView('compare');
        return;
      }
      var cmpPairBtn = e.target.closest('[data-cmp-pair]');
      if (cmpPairBtn) {
        var pid = Number(cmpPairBtn.dataset.cmpPair);
        if (ui.compareA !== pid) { ui.compareB = ui.compareA; ui.compareA = pid; }
        switchView('compare');
        return;
      }
      var openHeroEl = e.target.closest('[data-open-hero]');
      if (openHeroEl) {
        ui.detailHeroId = Number(openHeroEl.dataset.openHero);
        ui.showEnSkill = false;
        switchView('hero-detail');
        return;
      }
      if (e.target.id === 'btn-detail-owned') {
        var hov = state.overrides[ui.detailHeroId] || {};
        hov.owned = !hov.owned;
        state.overrides[ui.detailHeroId] = hov;
        saveState();
        renderHeroDetail();
        return;
      }
      if (e.target.id === 'btn-toggle-en-skill') {
        ui.showEnSkill = !ui.showEnSkill;
        renderHeroDetail();
        return;
      }
      var detailSlotBtn = e.target.closest('[data-detail-slot]');
      if (detailSlotBtn) {
        var ds = Number(detailSlotBtn.dataset.detailSlot);
        var prevS = state.activeSlots.indexOf(ui.detailHeroId);
        if (prevS !== -1) state.activeSlots[prevS] = null;
        state.activeSlots[ds] = ui.detailHeroId;
        saveState();
        renderHeroDetail();
        return;
      }
      if (e.target.id === 'btn-swap-cmp') {
        var tmp = ui.compareA;
        ui.compareA = ui.compareB;
        ui.compareB = tmp;
        renderCompare();
        return;
      }
      var formBtn = e.target.closest('[data-set-formation]');
      if (formBtn) {
        ui.formation = formBtn.dataset.setFormation;
        renderBuilder();
        return;
      }
      var pickSlotBtn = e.target.closest('[data-pick-slot]');
      if (pickSlotBtn) {
        ui.selectedSlotIdx = Number(pickSlotBtn.dataset.pickSlot);
        renderBuilder();
        return;
      }
      var clearSlotBtn = e.target.closest('[data-clear-slot]');
      if (clearSlotBtn) {
        state.activeSlots[Number(clearSlotBtn.dataset.clearSlot)] = null;
        saveState();
        renderBuilder();
        return;
      }
      if (e.target.id === 'btn-close-picker') {
        ui.selectedSlotIdx = null;
        renderBuilder();
        return;
      }
      var assignBtn = e.target.closest('[data-assign-hero]');
      if (assignBtn && ui.selectedSlotIdx !== null) {
        var aid = Number(assignBtn.dataset.assignHero);
        var prevI = state.activeSlots.indexOf(aid);
        if (prevI !== -1) state.activeSlots[prevI] = null;
        state.activeSlots[ui.selectedSlotIdx] = aid;
        ui.selectedSlotIdx = null;
        saveState();
        renderBuilder();
        return;
      }
      var loadSavedBtn = e.target.closest('[data-load-saved-comp]');
      if (loadSavedBtn) {
        var sc = state.savedComps[Number(loadSavedBtn.dataset.loadSavedComp)];
        if (sc) {
          state.activeSlots = sc.slots.slice(0, 5);
          state.activeRunes = (sc.runes || ['ward', 'vigor', 'fury', 'fury', 'vigor']).slice(0, 5);
          ui.formation = sc.formation || '1-2-2';
          saveState();
          renderBuilder();
        }
        return;
      }
      var tierTabBtn = e.target.closest('[data-tier-tab]');
      if (tierTabBtn) {
        ui.tierTab = tierTabBtn.dataset.tierTab;
        renderTiers();
        return;
      }
      var tierClassBtn = e.target.closest('[data-tier-class]');
      if (tierClassBtn) {
        ui.tierClassFilter = tierClassBtn.dataset.tierClass;
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-tier-clear-filters')) {
        ui.tierClassFilter = 'ALL';
        ui.tierFilterRole = 'ALL';
        ui.tierFilterElement = 'ALL';
        ui.tierFilterRarity = 'ALL';
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-builder-suggest')) {
        var bestOwnedTeam = Logic.buildBestTeam(getHeroes(), META);
        if (!bestOwnedTeam) {
          setExportStatus('team-export-status', tr('suggestTeamNone'), true);
          return;
        }
        state.activeSlots = bestOwnedTeam.slots.slice(0, 5);
        if (bestOwnedTeam.runes && bestOwnedTeam.runes.length === 5) {
          state.activeRunes = bestOwnedTeam.runes.slice(0, 5);
        }
        saveState();
        renderBuilder();
        setExportStatus('team-export-status', tr('suggestTeamDone', { n: bestOwnedTeam.members.length }), false);
        return;
      }
      var loadTeamBtn = e.target.closest('[data-load-team]');
      if (loadTeamBtn) {
        var rawTeam = (loadTeamBtn.dataset.loadTeam || '').split(',').slice(0, 5);
        var teamSlots = [null, null, null, null, null];
        rawTeam.forEach(function (val, i) { var id = Number(val); teamSlots[i] = id > 0 ? id : null; });
        state.activeSlots = teamSlots;
        ui.formation = loadTeamBtn.dataset.teamFormation === '1-1-1-1-1' ? '1-1-1-1-1' : '1-2-2';
        saveState();
        switchView('builder');
        return;
      }
      var copyCodeBtn = e.target.closest('[data-copy-code]');
      if (copyCodeBtn) {
        var codeVal = copyCodeBtn.dataset.copyCode || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(codeVal).catch(function () {});
        }
        copyCodeBtn.textContent = tr('codesCopied');
        return;
      }
      var brushBtn = e.target.closest('[data-custom-brush]');
      if (brushBtn) {
        ui.customBrush = brushBtn.dataset.customBrush;
        if (ui.customBrush !== 'REORDER') ui.customSelectedHeroId = null;
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-move-left') && ui.customSelectedHeroId) {
        stepCustomHeroOrder(ui.customSelectedHeroId, -1);
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-move-right') && ui.customSelectedHeroId) {
        stepCustomHeroOrder(ui.customSelectedHeroId, 1);
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-deselect')) {
        ui.customSelectedHeroId = null;
        renderTiers();
        return;
      }
      var customHeroBtn = e.target.closest('[data-custom-hero]');
      if (customHeroBtn) {
        var chId = Number(customHeroBtn.dataset.customHero);
        if (ui.customBrush === 'REORDER') {
          if (!ui.customSelectedHeroId) {
            if (ui.customTiers[chId]) ui.customSelectedHeroId = chId;
          } else if (ui.customSelectedHeroId === chId) {
            ui.customSelectedHeroId = null;
          } else if (ui.customTiers[chId]) {
            moveCustomHeroTo(ui.customSelectedHeroId, ui.customTiers[chId], chId);
            ui.customSelectedHeroId = null;
          }
          renderTiers();
          return;
        }
        moveCustomHeroTo(chId, ui.customBrush, null);
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-load-meta')) {
        var allH = getHeroes();
        ui.customTiers = {};
        ui.customTierOrder = {};
        allH.forEach(function (h) { ui.customTiers[h.id] = getEffectiveTier(h); });
        syncCustomTierOrder(allH);
        saveCustomTiers();
        saveCustomTierOrder();
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-clear')) {
        ui.customTiers = {};
        ui.customTierOrder = {};
        ui.customSelectedHeroId = null;
        saveCustomTiers();
        saveCustomTierOrder();
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-copy')) {
        var payload = JSON.stringify(ui.customTiers, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payload).catch(function () {});
        }
        setCustomStatus(tr('customJsonCopied'), false);
        return;
      }
      if (e.target.closest('#btn-custom-png')) { exportCustomTierImage('png', 'download'); return; }
      if (e.target.closest('#btn-custom-jpg')) { exportCustomTierImage('jpeg', 'download'); return; }
      if (e.target.closest('#btn-custom-share')) { exportCustomTierImage('png', 'share'); return; }
      if (e.target.closest('#btn-team-png')) { exportTeamImage('png', 'download'); return; }
      if (e.target.closest('#btn-team-jpg')) { exportTeamImage('jpeg', 'download'); return; }
      if (e.target.closest('#btn-team-share')) { exportTeamImage('png', 'share'); return; }
      if (e.target.closest('#btn-team-link')) { copyTeamLink(); return; }
      var pwRarBtn = e.target.closest('[data-pw-rar]');
      if (pwRarBtn) {
        var rv = pwRarBtn.dataset.pwRar;
        ui.baseRarity = (ui.baseRarity === rv && rv !== 'ALL') ? 'ALL' : rv;
        renderCodex();
        return;
      }
      var pwElBtn = e.target.closest('[data-pw-el]');
      if (pwElBtn) {
        var ev = pwElBtn.dataset.pwEl;
        ui.element = (ui.element === ev && ev !== 'ALL') ? 'ALL' : ev;
        renderCodex();
        return;
      }
      var pwRoleBtn = e.target.closest('[data-pw-role]');
      if (pwRoleBtn) {
        var rlv = pwRoleBtn.dataset.pwRole;
        ui.role = (ui.role === rlv && rlv !== 'ALL') ? 'ALL' : rlv;
        renderCodex();
        return;
      }
      var detailTabBtn = e.target.closest('[data-detail-tab]');
      if (detailTabBtn) {
        ui.detailTab = detailTabBtn.dataset.detailTab;
        renderHeroDetail();
        return;
      }
      if (e.target.closest('#btn-close-event-float')) {
        ui.dismissedEventFloat = true;
        var fl = document.getElementById('pw-event-float');
        if (fl) fl.remove();
        return;
      }
      var modeDetBtn = e.target.closest('[data-mode-detail]');
      if (modeDetBtn) {
        ui.activeModeDetail = modeDetBtn.dataset.modeDetail;
        renderGameModes();
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
      if (e.target.closest('#btn-back-modes')) {
        ui.activeModeDetail = null;
        renderGameModes();
        return;
      }
      var viewBtn = e.target.closest('#home-body [data-view], #boss-body [data-view], #prism-body [data-view], #modes-body [data-view]');
      if (viewBtn) {
        switchView(viewBtn.dataset.view);
        return;
      }
      var delCompBtn = e.target.closest('[data-del-comp]');
      if (delCompBtn) {
        state.savedComps.splice(Number(delCompBtn.dataset.delComp), 1);
        saveState();
        renderBuilder();
      }
    });

    var dragHeroId = null;
    document.addEventListener('dragstart', function (e) {
      var chip = e.target.closest && e.target.closest('[data-custom-hero]');
      if (!chip) return;
      dragHeroId = Number(chip.dataset.customHero);
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(dragHeroId));
      }
    });
    document.addEventListener('dragover', function (e) {
      if (!dragHeroId) return;
      var chip = e.target.closest && e.target.closest('[data-custom-hero]');
      var band = e.target.closest && e.target.closest('[data-custom-drop-tier]');
      if (chip || band) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      }
    });
    document.addEventListener('drop', function (e) {
      if (!dragHeroId) return;
      var targetChip = e.target.closest && e.target.closest('[data-custom-hero]');
      var targetBand = e.target.closest && e.target.closest('[data-custom-drop-tier]');
      if (!targetChip && !targetBand) { dragHeroId = null; return; }
      e.preventDefault();
      var srcId = dragHeroId;
      dragHeroId = null;
      if (targetChip) {
        var beforeId = Number(targetChip.dataset.customHero);
        var tgtTier = targetChip.dataset.customTier || ui.customTiers[beforeId] || 'NONE';
        if (srcId !== beforeId) {
          moveCustomHeroTo(srcId, tgtTier, tgtTier === 'NONE' ? null : beforeId);
          renderTiers();
        }
        return;
      }
      if (targetBand) {
        moveCustomHeroTo(srcId, targetBand.dataset.customDropTier, null);
        renderTiers();
      }
    });
    document.addEventListener('dragend', function () { dragHeroId = null; });

    document.addEventListener('change', function (e) {
      if (e.target.id === 'sel-cmp-a') { ui.compareA = Number(e.target.value); renderCompare(); }
      else if (e.target.id === 'sel-cmp-b') { ui.compareB = Number(e.target.value); renderCompare(); }
      else if (e.target.id === 'tier-filter-role') { ui.tierFilterRole = e.target.value; renderTiers(); }
      else if (e.target.id === 'tier-filter-element') { ui.tierFilterElement = e.target.value; renderTiers(); }
      else if (e.target.id === 'tier-filter-rarity') { ui.tierFilterRarity = e.target.value; renderTiers(); }
      else if (e.target.id === 'picker-only-owned') { ui.pickerOnlyOwned = e.target.checked; ui.pickerOwnedTouched = true; renderBuilder(); }
      else if (e.target.dataset && e.target.dataset.slotRune !== undefined) {
        state.activeRunes[Number(e.target.dataset.slotRune)] = e.target.value;
        saveState();
        syncUrlState();
      }
    });

    document.addEventListener('input', function (e) {
      if (e.target.id === 'picker-search-input') {
        ui.pickerSearch = e.target.value;
        var pos = e.target.selectionStart;
        renderBuilder();
        var el = document.getElementById('picker-search-input');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      } else if (e.target.id && e.target.id.indexOf('calc-in-') === 0) {
        if (e.target.id === 'calc-in-hp') ui.calcHp = Number(e.target.value) || 1;
        else if (e.target.id === 'calc-in-def') ui.calcDef = Number(e.target.value) || 0;
        else if (e.target.id === 'calc-in-fury') ui.calcFury = Number(e.target.value) || 0;
        else if (e.target.id === 'calc-in-prec') ui.calcPrec = Number(e.target.value) || 0;
        else if (e.target.id === 'calc-in-pet') ui.calcPetAtk = Number(e.target.value) || 0;
        else if (e.target.id === 'calc-in-awake') ui.calcAwake = Number(e.target.value) || 0;
        updateMathCalculatorReadouts();
      } else if (e.target.dataset && e.target.dataset.customTierName) {
        var tKey = e.target.dataset.customTierName;
        ui.customTierMeta[tKey] = ui.customTierMeta[tKey] || {};
        ui.customTierMeta[tKey].name = e.target.value;
        saveCustomTierMeta();
        var brushEl = document.querySelector('[data-custom-brush="' + tKey + '"]');
        if (brushEl) brushEl.textContent = getCustomTierName(tKey);
      } else if (e.target.dataset && e.target.dataset.customTierDesc) {
        var dKey = e.target.dataset.customTierDesc;
        ui.customTierMeta[dKey] = ui.customTierMeta[dKey] || {};
        ui.customTierMeta[dKey].desc = e.target.value;
        saveCustomTierMeta();
      }
    });

    document.addEventListener('submit', function (e) {
      if (e.target.id === 'detail-note-form') {
        e.preventDefault();
        var ov = state.overrides[ui.detailHeroId] || {};
        ov.note = document.getElementById('detail-note-input').value.trim();
        state.overrides[ui.detailHeroId] = ov;
        saveState();
        renderHeroDetail();
      } else if (e.target.id === 'save-comp-form') {
        e.preventDefault();
        var inp = document.getElementById('comp-name-input');
        var nm = inp.value.trim();
        if (!nm) return;
        state.savedComps.unshift({
          name: nm,
          formation: ui.formation,
          slots: state.activeSlots.slice(0, 5),
          runes: state.activeRunes.slice(0, 5)
        });
        saveState();
        renderBuilder();
      }
    });

    // Backup Modal
    document.getElementById('btn-open-backup').addEventListener('click', function () {
      document.getElementById('backup-title').textContent = tr('backupTitle');
      document.getElementById('backup-desc').textContent = tr('backupDesc');
      document.getElementById('btn-download-json').textContent = tr('downloadJson');
      document.getElementById('btn-copy-json').textContent = tr('copyJson');
      document.getElementById('btn-import-json').textContent = tr('importJson');
      document.getElementById('btn-close-backup').textContent = tr('closeBtn');
      document.getElementById('backup-textarea').placeholder = tr('backupPlaceholder');
      document.getElementById('backup-textarea').value = JSON.stringify(state, null, 2);
      document.getElementById('backup-status').textContent = '';
      document.getElementById('backup-modal').showModal();
    });
    document.getElementById('btn-close-backup').addEventListener('click', function () {
      document.getElementById('backup-modal').close();
    });
    document.getElementById('btn-download-json').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'hero-codex-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      document.getElementById('backup-status').textContent = tr('jsonDownloaded');
    });
    document.getElementById('btn-copy-json').addEventListener('click', function () {
      var ta = document.getElementById('backup-textarea');
      ta.select();
      navigator.clipboard && navigator.clipboard.writeText(ta.value);
      document.getElementById('backup-status').textContent = tr('jsonCopied');
    });
    document.getElementById('btn-import-json').addEventListener('click', function () {
      var res = Logic.validateBackupPayload(document.getElementById('backup-textarea').value);
      var st = document.getElementById('backup-status');
      if (!res.ok) {
        st.style.color = 'var(--crimson)';
        st.textContent = res.error;
        return;
      }
      state = {
        lang: res.data.lang || ui.lang,
        overrides: res.data.overrides,
        activeSlots: res.data.activeSlots || state.activeSlots,
        activeRunes: res.data.activeRunes || state.activeRunes,
        savedComps: res.data.savedComps
      };
      ui.lang = state.lang;
      saveState();
      st.style.color = 'var(--emerald)';
      st.textContent = tr('jsonRestored');
      renderCurrentView();
    });
  }

  bindEvents();
  loadUrlState();
  switchView(ui.activeView || 'home');
})();
