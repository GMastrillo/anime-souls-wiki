(function () {
  'use strict';

  var STORAGE_KEY = 'hero_codex_public_v1';
  var BASE_HEROES = window.WIKI_HEROES || [];
  var HERO_I18N = window.WIKI_HEROES_I18N || { pt: {}, es: {} };
  var META = window.WIKI_META || { runes: [], formations: {}, compTemplate: [], pets: {} };
  var META_151 = window.WIKI_META_151 || { tiersByHero: {}, modeHighlights: {}, beginnerGuide: null };
  var CUSTOM_TIERS_KEY = 'anime_souls_custom_tiers_v1';
  function loadCustomTiers() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_TIERS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCustomTiers() {
    try { localStorage.setItem(CUSTOM_TIERS_KEY, JSON.stringify(ui.customTiers || {})); } catch (e) {}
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
    customTiers: loadCustomTiers()
  };

  function tr(key, vars) {
    return I18N.t(ui.lang, key, vars);
  }

  function loadState() {
    var fallback = {
      lang: 'en',
      overrides: {},
      activeSlots: [null, null, null, null, null],
      activeRunes: ['ward', 'vigor', 'fury', 'fury', 'vigor'],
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

  function getHeroes() {
    return Logic.mergeHeroOverrides(BASE_HEROES, state.overrides, HERO_I18N, ui.lang);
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
    var sorted = Logic.sortHeroes(filtered, ui.sort);
    document.getElementById('results-count').textContent = tr('showingCount', { shown: sorted.length, total: heroes.length });

    var box = document.getElementById('codex-results');
    if (sorted.length === 0) {
      box.innerHTML = '<div class="empty-state">' + esc(tr('emptyCodex')) + '</div>';
      return;
    }

    var tagLabels = tr('tags');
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
              '<th class="num-col">' + esc(tr('stats.health')) + '</th>' +
              '<th class="num-col">' + esc(tr('stats.attack')) + '</th>' +
              '<th class="num-col">' + esc(tr('stats.defense')) + '</th>' +
              '<th class="num-col">' + esc(tr('stats.speed')) + '</th>' +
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
      sorted.map(function (h) {
        var tagsHtml = h.tags.slice(0, 3).map(function (t) {
          return '<span class="mini-tag">' + esc(tagLabels[t] || t) + '</span>';
        }).join('');
        var inIdx = state.activeSlots.indexOf(h.id);
        var teamLbl = inIdx !== -1 ? tr('inSlot', { n: inIdx + 1 }) : tr('addTeam');
        var lvPill = h.level >= 200 ? tr('lvSample', { lv: h.level }) : tr('lvBase');
        return (
          '<article class="hero-card' + (h.owned ? ' is-collected' : '') + '" style="--rar-color:' + rarityVar(h.baseRarity) + '">' +
            '<button type="button" class="card-media" data-open-hero="' + h.id + '">' +
              '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
              '<span class="card-badge-lv">' + esc(lvPill) + '</span>' +
              '<span class="card-tier" style="color:' + tierVar(h.communityTier) + '">' + esc(h.communityTier) + '</span>' +
            '</button>' +
            '<div class="card-body">' +
              '<button type="button" class="card-head-btn" data-open-hero="' + h.id + '">' +
                '<h3 class="card-name">' + esc(h.name) + '</h3>' +
              '</button>' +
              '<div class="card-meta-row">' +
                '<span class="meta-chip" style="color:' + rarityVar(h.baseRarity) + '">' + esc(h.baseRarity) + '</span>' +
                '<span class="meta-chip">' + esc(h.role) + '</span>' +
                '<span class="meta-chip" style="color:' + elementVar(h.element) + '">' + esc(h.element) + '</span>' +
              '</div>' +
              '<div class="card-tags">' + tagsHtml + '</div>' +
              '<div class="card-foot">' +
                '<button type="button" class="btn-mini' + (h.owned ? ' is-active-mini' : '') + '" data-toggle-col="' + h.id + '">' + esc(h.owned ? tr('ownedTag') : '+ ★') + '</button>' +
                '<button type="button" class="btn-mini" data-set-cmp="' + h.id + '">' + esc(tr('compareA')) + '</button>' +
                '<button type="button" class="btn-mini" data-quick-add="' + h.id + '">' + esc(teamLbl) + '</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('') +
      '</div>';
  }

  function renderHeroDetail() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var byId = getById(heroes);
    var h = byId[ui.detailHeroId] || heroes[0];
    if (!h) return;

    var prevId = h.id > 1 ? h.id - 1 : heroes.length;
    var nextId = h.id < heroes.length ? h.id + 1 : 1;

    var statRows = [
      [tr('stats.health'), h.stats.health, ''],
      [tr('stats.attack'), h.stats.attack, ''],
      [tr('stats.defense'), h.stats.defense, ''],
      [tr('stats.speed'), h.stats.speed, ''],
      [tr('stats.critRate'), h.stats.critRate, '%'],
      [tr('stats.critDamage'), h.stats.critDamage, '%']
    ];
    var statsHtml = statRows.map(function (r) {
      var st = r[1], unit = r[2];
      var bTxt = st.bonus ? '<span class="stat-bonus">+' + fmtNum(st.bonus) + unit + '</span>' : '';
      return '<div class="stat-row"><span>' + esc(r[0]) + '</span><span class="tabular-num">' + fmtNum(st.base) + unit + bTxt + '</span></div>';
    }).join('');

    var tagLabels = tr('tags');
    var skillsHtml = h.displaySkills.map(function (sk) {
      var desc = ui.showEnSkill ? sk.enDesc : sk.desc;
      return (
        '<div class="skill-card">' +
          '<div class="skill-head">' +
            '<span class="skill-name">' + highlightText(sk.name, ui.search) + '</span>' +
            '<span class="skill-kind">' + esc(skillKindLabel(sk.kind) + (sk.meta ? ' · ' + sk.meta : '')) + '</span>' +
          '</div>' +
          '<p class="skill-desc">' + highlightText(desc, ui.search) + '</p>' +
        '</div>'
      );
    }).join('');

    var formationSlots = (META.formations && META.formations[ui.formation] && META.formations[ui.formation].slots) || [];
    var slotButtons = formationSlots.map(function (sl, idx) {
      var active = state.activeSlots[idx] === h.id;
      var posLbl = sl.pos[ui.lang] || sl.pos.en;
      return '<button type="button" class="btn-mini' + (active ? ' is-active-mini' : '') + '" data-detail-slot="' + idx + '">' + (active ? '✓ ' : '+ ') + esc(posLbl) + '</button>';
    }).join('');

    document.getElementById('hero-detail-body').innerHTML =
      '<div class="detail-topbar">' +
        '<button type="button" class="btn-ghost" data-goto-view="codex">' + esc(tr('backToCodex')) + '</button>' +
        '<div class="action-row">' +
          '<button type="button" class="btn-ghost" data-open-hero="' + prevId + '">' + esc(tr('prevHero')) + '</button>' +
          '<button type="button" class="btn-ghost" data-open-hero="' + nextId + '">' + esc(tr('nextHero')) + '</button>' +
        '</div>' +
      '</div>' +

      '<div class="detail-layout">' +
        '<div class="detail-visual-col">' +
          '<div class="art-frame" style="--rar-color:' + rarityVar(h.baseRarity) + '">' +
            '<img src="' + esc(h.art) + '" alt="' + esc(h.name) + '">' +
          '</div>' +
          '<div class="detail-meta-block">' +
            '<div class="detail-title-row">' +
              '<h2 class="hero-full-name">' + esc(h.name) + '</h2>' +
              '<span class="tier-chip big-tier" style="color:' + tierVar(h.communityTier) + '">' + esc(h.communityTier) + '</span>' +
            '</div>' +
            '<div class="card-meta-row">' +
              '<span class="meta-chip" style="color:' + rarityVar(h.baseRarity) + '">' + esc(h.baseRarity) + '</span>' +
              '<span class="meta-chip">' + esc(h.role) + '</span>' +
              '<span class="meta-chip" style="color:' + elementVar(h.element) + '">' + esc(h.element) + '</span>' +
            '</div>' +
            renderStarsHtml(h) +
            '<div class="tabular-num muted-line">#' + String(h.id).padStart(3, '0') + ' · Power ' + fmtNum(h.power) + ' · Lv ' + h.level + '</div>' +
            '<div class="card-tags">' + h.tags.map(function (t) { return '<span class="mini-tag">' + esc(tagLabels[t] || t) + '</span>'; }).join('') + '</div>' +
            '<div class="action-row">' +
              '<button type="button" class="btn-primary" id="btn-detail-owned">' + esc(h.owned ? tr('unmarkOwned') : tr('markOwned')) + '</button>' +
              '<button type="button" class="btn-ghost" data-cmp-pair="' + h.id + '">' + esc(tr('navCompare')) + '</button>' +
            '</div>' +
            '<div class="detail-builder-box">' +
              '<div class="field-label">' + esc(tr('addToBuilderTitle')) + '</div>' +
              '<div class="slot-assign-row">' + slotButtons + '</div>' +
            '</div>' +
            '<form class="personal-editor" id="detail-note-form">' +
              '<label class="field-label">' + esc(tr('personalNotesTitle')) +
                '<textarea id="detail-note-input" rows="2" placeholder="' + esc(tr('notePlaceholder')) + '">' + esc(h.note || '') + '</textarea>' +
              '</label>' +
              '<button type="submit" class="btn-ghost">' + esc(tr('saveNote')) + '</button>' +
            '</form>' +
          '</div>' +
        '</div>' +

        '<div class="detail-spec-col">' +
          '<div class="spec-panel">' +
            '<div class="spec-panel-head">' +
              '<h3 class="panel-title">' + esc(tr('statsTitle')) + '</h3>' +
              '<span class="muted-line">' + esc(h.level >= 200 ? tr('statsSub262', { lv: h.level }) : tr('statsSub1')) + '</span>' +
            '</div>' +
            '<div class="stats-grid">' + statsHtml + '</div>' +
          '</div>' +

          '<div class="spec-panel">' +
            '<div class="spec-panel-head">' +
              '<h3 class="panel-title">' + esc(tr('skillsTitle')) + '</h3>' +
              (ui.lang !== 'en' ? ('<button type="button" class="btn-mini" id="btn-toggle-en-skill">' + esc(ui.showEnSkill ? tr('viewTranslated') : tr('viewOriginalEn')) + '</button>') : '') +
            '</div>' +
            '<div class="skills-stack">' + skillsHtml + '</div>' +
          '</div>' +

          '<div class="spec-panel">' +
            '<h3 class="panel-title">' + esc(tr('loreTitle')) + ': ' + esc(ui.showEnSkill ? h.loreTitle : h.displayLoreTitle) + '</h3>' +
            '<p class="lore-copy">' + esc(ui.showEnSkill ? h.lore : h.displayLore) + '</p>' +
          '</div>' +
        '</div>' +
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
            '<div class="muted-line tabular-num">Lv ' + h.level + ' · Power ' + fmtNum(h.power) + '</div>' +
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

    var presets = META.runeBuildPresets || [];
    var runeOptions = presets.length ? presets.map(function (pr) {
      return [pr.id, (pr.label && (pr.label[ui.lang] || pr.label.en)) || pr.id];
    }) : [
      ['fury', '7 Fury (+140% ATK)'],
      ['mixed_fp', '4 Fury + 3 Precision (+80% ATK, +30 Crit)'],
      ['ward', '7 Ward (+140% DEF)'],
      ['vigor', '7 Vigor (+140% HP)'],
      ['precision', '7 Precision (+70 Crit Rate)'],
      ['swift', '7 Swift (+70 Speed)']
    ];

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
      var curPos = formSlots[ui.selectedSlotIdx].pos[ui.lang] || formSlots[ui.selectedSlotIdx].pos.en;
      var cands = Logic.filterHeroes(heroes, { search: ui.pickerSearch, ownership: ui.pickerOnlyOwned ? 'mine' : 'all' });
      pickerHtml =
        '<div class="spec-panel" id="slot-picker-panel" style="margin-top:20px">' +
          '<div class="spec-panel-head">' +
            '<h3 class="panel-title">' + esc(tr('pickerTitle', { pos: curPos })) + '</h3>' +
            '<div class="action-row">' +
              '<input type="search" id="picker-search-input" class="compact-input" value="' + esc(ui.pickerSearch) + '" placeholder="' + esc(tr('searchPlaceholder')) + '">' +
              '<label class="checkbox-label"><input type="checkbox" id="picker-only-owned"' + (ui.pickerOnlyOwned ? ' checked' : '') + '><span>' + esc(tr('onlyOwnedFilter')) + '</span></label>' +
              '<button type="button" class="btn-ghost" id="btn-close-picker">' + esc(tr('pickerClose')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="picker-grid">' +
            cands.map(function (h) {
              return (
                '<button type="button" class="picker-item" data-assign-hero="' + h.id + '">' +
                  '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                  '<div><div class="picker-name">' + esc(h.name) + '</div><div class="muted-line">' + esc(h.role + ' · ' + h.communityTier) + '</div></div>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    }

    document.getElementById('builder-body').innerHTML =
      '<div class="page-head">' +
        '<div><h2 class="page-title">' + esc(tr('builderHeading')) + '</h2><p class="page-sub">' + esc(tr('builderSub')) + '</p></div>' +
        '<div class="segmented" role="group" aria-label="Formation">' +
          '<button type="button" class="seg-btn' + (ui.formation === '1-2-2' ? ' is-active' : '') + '" data-set-formation="1-2-2">1-2-2</button>' +
          '<button type="button" class="seg-btn' + (ui.formation === '1-1-1-1-1' ? ' is-active' : '') + '" data-set-formation="1-1-1-1-1">1-1-1-1-1</button>' +
        '</div>' +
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
  }

  function getEffectiveTier(h) {
    var map = META_151.tiersByHero || {};
    return map[h.name] || h.communityTier || 'B';
  }

  function renderTiers() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var descMap = tr('tierDesc');
    var tiers = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F'];
    var roles = ['ALL', 'Tank', 'Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin', 'Support', 'Healer'];

    var tabBar =
      '<div class="segmented tier-subtabs" role="tablist" aria-label="Tier views">' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'overall' ? ' is-active' : '') + '" data-tier-tab="overall">Overall (151)</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'class' ? ' is-active' : '') + '" data-tier-tab="class">By Class</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'modes' ? ' is-active' : '') + '" data-tier-tab="modes">By Mode</button>' +
        '<button type="button" class="seg-btn' + (ui.tierTab === 'custom' ? ' is-active' : '') + '" data-tier-tab="custom">Custom Maker</button>' +
      '</div>';

    var bodyHtml = '';

    if (ui.tierTab === 'overall' || ui.tierTab === 'class') {
      var filterBar = ui.tierTab === 'class' ? (
        '<div class="tier-class-chips">' +
          roles.map(function (r) {
            return '<button type="button" class="tag-chip' + (ui.tierClassFilter === r ? ' is-active' : '') + '" data-tier-class="' + esc(r) + '">' + esc(r === 'ALL' ? 'All Classes' : r) + '</button>';
          }).join('') +
        '</div>'
      ) : '';

      var pool = ui.tierTab === 'class' && ui.tierClassFilter !== 'ALL'
        ? heroes.filter(function (h) { return h.role === ui.tierClassFilter; })
        : heroes;

      bodyHtml = filterBar + tiers.map(function (t) {
        var grp = pool.filter(function (h) { return getEffectiveTier(h) === t; });
        if (ui.tierTab === 'class' && !grp.length) return '';
        return (
          '<div class="tier-band">' +
            '<div class="tier-band-head" style="--tier-color:' + tierVar(t) + '">' +
              '<span class="tier-band-letter">' + t + '</span>' +
              '<span class="tier-band-desc">' + esc(descMap[t] || '') + '</span>' +
              '<span class="tabular-num muted-line">' + grp.length + '</span>' +
            '</div>' +
            '<div class="tier-chips-grid">' +
              grp.map(function (h) {
                return (
                  '<button type="button" class="tier-hero-chip" data-open-hero="' + h.id + '">' +
                    '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                    '<span>' + esc(h.name) + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        );
      }).join('');
    } else if (ui.tierTab === 'modes') {
      var mh = META_151.modeHighlights || {};
      var modeDefs = [
        { key: 'campaign', title: 'Campaign (1-2-2)', sub: 'Progression, survival & anti-shield' },
        { key: 'pvp', title: 'PvP / Arena (1-2-2)', sub: 'Burst, anti-revive & CC immunity' },
        { key: 'raid', title: 'Raid Boss (1-1-1-1-1)', sub: '90s DPS, vulnerability & haste' },
        { key: 'abyss', title: 'Abyss (1-1-1-1-1)', sub: 'High DEF enemies & sustain' },
        { key: 'tower', title: 'The Tower (1-2-2)', sub: 'Fast clear & elemental safety' }
      ];
      bodyHtml = '<div class="mode-cards-grid">' + modeDefs.map(function (md) {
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
            '<h3 class="panel-title">' + esc(md.title) + '</h3>' +
            '<p class="muted-line" style="margin:2px 0 12px">' + esc(md.sub) + '</p>' +
            '<div class="tier-chips-grid">' + chips + '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    } else if (ui.tierTab === 'custom') {
      var brushes = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'F', 'NONE'];
      var toolbar =
        '<div class="spec-panel custom-maker-panel">' +
          '<div class="custom-maker-top">' +
            '<div><h3 class="panel-title">Custom Tier List Maker</h3><p class="muted-line">Pick a tier below, then tap any hero to move them. Auto-saved on your device.</p></div>' +
            '<div class="action-row">' +
              '<button type="button" class="btn-ghost" id="btn-custom-load-meta">Load Meta</button>' +
              '<button type="button" class="btn-ghost" id="btn-custom-clear">Clear</button>' +
              '<button type="button" class="btn-primary" id="btn-custom-copy">Copy JSON</button>' +
            '</div>' +
          '</div>' +
          '<div class="tier-class-chips custom-brushes">' +
            brushes.map(function (b) {
              return '<button type="button" class="tag-chip custom-brush-btn' + (ui.customBrush === b ? ' is-active' : '') + '" data-custom-brush="' + b + '">' + (b === 'NONE' ? 'Unassign' : b) + '</button>';
            }).join('') +
          '</div>' +
          '<span id="custom-maker-status" class="muted-line"></span>' +
        '</div>';

      var customBands = tiers.map(function (t) {
        var grp = heroes.filter(function (h) { return ui.customTiers[h.id] === t; });
        return (
          '<div class="tier-band">' +
            '<div class="tier-band-head" style="--tier-color:' + tierVar(t) + '">' +
              '<span class="tier-band-letter">' + t + '</span>' +
              '<span class="tier-band-desc">' + esc(descMap[t] || '') + '</span>' +
              '<span class="tabular-num muted-line">' + grp.length + '</span>' +
            '</div>' +
            '<div class="tier-chips-grid">' +
              (grp.length ? grp.map(function (h) {
                return (
                  '<button type="button" class="tier-hero-chip is-custom-chip" data-custom-hero="' + h.id + '">' +
                    '<img src="' + esc(h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
                    '<span>' + esc(h.name) + '</span>' +
                  '</button>'
                );
              }).join('') : '<span class="muted-line" style="padding:4px 8px">Tap a hero below to place here</span>') +
            '</div>' +
          '</div>'
        );
      }).join('');

      var unassigned = heroes.filter(function (h) { return !ui.customTiers[h.id]; });
      var poolHtml =
        '<div class="spec-panel" style="margin-top:16px">' +
          '<h4 class="sub-panel-title">Unassigned Pool (' + unassigned.length + ')</h4>' +
          '<div class="tier-chips-grid">' +
            unassigned.map(function (h) {
              return (
                '<button type="button" class="tier-hero-chip is-custom-chip" data-custom-hero="' + h.id + '">' +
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
      '<div class="page-head"><div><h2 class="page-title">' + esc(tr('tiersHeading')) + '</h2><p class="page-sub">' + esc(tr('tiersSub')) + ' · Updated for 151 heroes</p></div>' + tabBar + '</div>' +
      bodyHtml;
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
      '<h4 class="sub-panel-title" style="margin-top:16px">Runes at +10 (By Rarity · No Set Bonus)</h4>' +
      '<div class="table-wrap"><table class="codex-table">' +
        '<thead><tr><th>Rarity</th><th>Fury/Ward/Vigor (x1)</th><th>x7</th><th>Precision/Swift (x1)</th><th>x7</th></tr></thead>' +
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
          '<div class="muted-line">' + esc(secPet.subtitle) + ' · Every hero: ' + esc(secPet.buffs.map(function (b) { return b.value + ' ' + b.stat; }).join(' · ')) + '</div>' +
        '</div>' +
      '</div>'
    ) : '';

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
          '<h3 class="panel-title">Pet Nest Preview</h3>' +
          '<img class="guide-img" src="' + esc(pets.screenshot || 'pets/pet_eggs.jpg') + '" alt="Pet Nest Eggs Overview">' +
          '<p class="muted-line" style="margin-top:8px">' + esc((pets.pityNote && (pets.pityNote[ui.lang] || pets.pityNote.en)) || '') + '</p>' +
        '</div>' +
      '</div>';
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
    if (outMult) outMult.textContent = 'x' + mult.toFixed(3) + ' (+' + (prec * 10) + ' Crit Rate pts)';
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
          '<div class="table-wrap" style="margin-bottom:8px"><table class="codex-table"><thead><tr><th>HP</th><th>DEF</th><th>Taken</th></tr></thead><tbody>' + defRows + '</tbody></table></div>' +
          '<p class="lore-copy">' + esc(tr('mathDefRuleNote')) + '</p>' +
        '</div>' +
      '</div>' +

      '<div class="spec-panel" style="margin-bottom:16px">' +
        '<h3 class="panel-title">' + esc(tr('mathRaidTitle')) + '</h3>' +
        '<p class="page-sub" style="margin-bottom:12px">' + esc(tr('mathRaidSub')) + '</p>' +
        '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Effect</th><th>Status</th><th>Detail</th></tr></thead><tbody>' + raidRows + '</tbody></table></div>' +
      '</div>' +

      '<div class="guide-split" style="margin-bottom:16px">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathSpeedTitle')) + '</h3>' +
          '<pre class="math-code">' + esc(cm.speedFormulaCode || '') + '</pre>' +
          '<p class="lore-copy" style="margin-bottom:12px">' + esc(tr('mathSpeedNote')) + '</p>' +
          '<div class="skills-stack" style="margin-bottom:12px">' + energyRows + '</div>' +
          '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Speed (Elowen 90s)</th><th>Turn</th><th>Basics</th><th>Actives</th><th>Ults</th></tr></thead><tbody>' + elowenRows + '</tbody></table></div>' +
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
        '<p class="page-sub" style="margin-bottom:12px">' + esc(tr('mathElemCycleNote')) + '</p>' +
        '<div class="table-wrap" style="margin-bottom:12px"><table class="codex-table"><thead><tr><th>Element</th><th>Resists (-30%)</th><th>Bond Stat (Element Only)</th><th>2 / 3 / 4+</th></tr></thead><tbody>' + elBondsRows + '</tbody></table></div>' +
        '<div class="table-wrap" style="margin-bottom:12px"><table class="codex-table"><thead><tr><th>Combo Bond (Whole Team)</th><th>Requirement</th><th>Bonus</th></tr></thead><tbody>' + comboRows + '</tbody></table></div>' +
        '<div class="skills-stack">' + modesHtml + '</div>' +
      '</div>' +

      '<div class="guide-split">' +
        '<div class="spec-panel">' +
          '<h3 class="panel-title">' + esc(tr('mathRolesTitle')) + '</h3>' +
          '<div class="table-wrap"><table class="codex-table"><thead><tr><th>Role</th><th class="num-col">HP</th><th class="num-col">ATK</th><th class="num-col">DEF</th><th class="num-col">SPD</th><th class="num-col">CR</th><th class="num-col">CD</th></tr></thead><tbody>' + roleRows + '</tbody></table></div>' +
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
          '<h3 class="panel-title">Official Dev Clarifications · Patch 151 Heroes (Dec 18, 2026)</h3>' +
          '<div class="skills-stack" style="margin-top:10px">' +
            META_151.devRules.map(function (dr) {
              return '<div class="starter-card"><strong>' + esc(dr.title) + '</strong><p class="muted-line" style="margin:6px 0 0;line-height:1.5">' + esc(dr.body) + '</p></div>';
            }).join('') +
          '</div>' +
        '</div>'
      ) : '');

    updateMathCalculatorReadouts();
  }

  function renderHome() {
    var heroes = getHeroes();
    syncChromeTranslations(heroes);
    var el = document.getElementById('home-body');
    if (!el) return;

    var portals = [
      { view: 'codex', img: 'assets/banners/hero_town.jpg', badge: '151', title: 'Hero Codex', desc: 'Stats, skills, elements, roles & full hero sheets.' },
      { view: 'tiers', img: 'assets/banners/hero_summon.jpg', badge: 'SSS–F', title: 'Tier Lists & Custom Maker', desc: 'Overall, By Class, By Mode & tap-to-assign custom tiers.' },
      { view: 'builder', img: 'assets/banners/hero_camp.jpg', badge: '1-2-2', title: 'Team Builder', desc: 'Test 1-2-2 & 1-1-1-1-1 squads with live Bonds & Tank Aura.' },
      { view: 'math', img: 'assets/banners/hero_plaza.jpg', badge: 'DEV', title: 'Combat Math', desc: 'Official dev formulas, DEF calculator & patch clarifications.' },
      { view: 'beginner', img: 'assets/banners/hero_group.jpg', badge: '1–20', title: 'Beginner Guide', desc: 'Stage 1-1 to 20-50 roadmap, UP priority & starter squads.' },
      { view: 'guide', img: 'assets/banners/hero_town.jpg', badge: 'x7', title: 'Runes & Pets', desc: 'Rune tables (+10 by rarity), Pet Nest odds & Egg costs.' }
    ];

    var newest = heroes.slice(-8).reverse();

    el.innerHTML =
      '<div class="home-hero">' +
        '<img class="home-hero-bg" src="assets/banners/hero_group.jpg" alt="Anime Souls official key art">' +
        '<div class="home-hero-overlay">' +
          '<span class="home-kicker">COMMUNITY WIKI · PATCH 151 HEROES</span>' +
          '<h2 class="home-title">Anime Souls Wiki</h2>' +
          '<p class="home-lead">Everything you need in one fast, mobile-first hub: all 151 heroes, official dev Combat Math, Tier Lists, Team Builder, and beginner guide up to Stage 20-50.</p>' +
          '<div class="home-cta-row">' +
            '<button type="button" class="btn-primary home-btn-lg" data-view="codex">Explore 151 Heroes</button>' +
            '<a class="btn-roblox" href="https://www.roblox.com/games/128754285377283/Anime-Souls" target="_blank" rel="noopener noreferrer">Play on Roblox</a>' +
            '<a class="btn-discord" href="https://discord.com/invite/dznpyrXAVv" target="_blank" rel="noopener noreferrer">Join Discord</a>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="home-stats-strip">' +
        '<div class="home-stat"><strong>151</strong><span>Total Heroes</span></div>' +
        '<div class="home-stat"><strong>7</strong><span>Classes</span></div>' +
        '<div class="home-stat"><strong>6</strong><span>Elements</span></div>' +
        '<div class="home-stat"><strong>8</strong><span>Rarities</span></div>' +
      '</div>' +

      '<div class="home-section-head"><h3>Quick Navigation</h3><span class="muted-line">Jump straight into any tool</span></div>' +
      '<div class="home-portal-grid">' +
        portals.map(function (p) {
          return (
            '<button type="button" class="portal-card" data-view="' + p.view + '">' +
              '<div class="portal-card-media">' +
                '<img src="' + p.img + '" alt="' + esc(p.title) + '" loading="lazy">' +
                '<span class="portal-badge">' + esc(p.badge) + '</span>' +
              '</div>' +
              '<div class="portal-card-body">' +
                '<strong>' + esc(p.title) + '</strong>' +
                '<span>' + esc(p.desc) + '</span>' +
              '</div>' +
            '</button>'
          );
        }).join('') +
      '</div>' +

      '<div class="home-section-head"><h3>Featured New Heroes (Patch Dec 18)</h3><button type="button" class="btn-ghost" data-view="codex">View all</button></div>' +
      '<div class="home-new-strip">' +
        newest.map(function (h) {
          return (
            '<button type="button" class="home-new-card" data-open-hero="' + h.id + '">' +
              '<img src="' + esc(h.cleanArt || h.portrait) + '" alt="' + esc(h.name) + '" loading="lazy">' +
              '<div><strong>' + esc(h.name) + '</strong><span class="muted-line">' + esc(h.baseRarity) + ' · ' + esc(h.element) + '</span></div>' +
            '</button>'
          );
        }).join('') +
      '</div>' +

      '<div class="spec-panel home-links-panel">' +
        '<div class="home-links-grid">' +
          '<div>' +
            '<h3 class="panel-title">Latest Patch Highlights</h3>' +
            '<ul class="home-patch-list">' +
              '<li><strong>Winter Update (Dec 15):</strong> Chapters 31–50, Co-op EXTREME, Draft Arena, Hunts VI–X &amp; Advent Calendar.</li>' +
              '<li><strong>+20 New Heroes:</strong> 4 Unusuals, 4 Secrets, 7 Divines, 5 Mythics + <strong>Limited</strong> rarity (151 total).</li>' +
              '<li><strong>Official Combat Math:</strong> Rune Bosses use real DEF &amp; elements; Exposed × Freeze × Curses multiply!</li>' +
            '</ul>' +
            '<button type="button" class="btn-ghost" data-view="patches" style="margin-top:12px">Read Full Patch Notes →</button>' +
          '</div>' +
          '<div class="home-community-box">' +
            '<h3 class="panel-title">Official Links</h3>' +
            '<p class="muted-line" style="margin:6px 0 12px">Play the game on Roblox or join the community Discord for updates and discussions.</p>' +
            '<div class="action-row" style="flex-direction:column;align-items:stretch">' +
              '<a class="btn-roblox" href="https://www.roblox.com/games/128754285377283/Anime-Souls" target="_blank" rel="noopener noreferrer">Open Anime Souls on Roblox ↗</a>' +
              '<a class="btn-discord" href="https://discord.com/invite/dznpyrXAVv" target="_blank" rel="noopener noreferrer">Join Official Discord ↗</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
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

    document.getElementById('beginner-body').innerHTML =
      '<div class="page-head"><div><h2 class="page-title">Beginner Progression Guide</h2><p class="page-sub">Roadmap, UP priority &amp; early templates for ' + esc(bg.cap) + ' (no endgame comps spoiled).</p></div></div>' +
      '<div class="guide-callout" style="margin-bottom:18px"><strong>Key Milestones:</strong> ' + esc(bg.unlockNote) + '</div>' +
      '<div class="spec-panel" style="margin-bottom:18px"><h3 class="panel-title">UP Priority</h3><div class="up-priority-grid" style="margin-top:12px">' + upHtml + '</div></div>' +
      '<div class="spec-panel"><h3 class="panel-title">Starter Templates (Up to Stage 20-50)</h3><div class="starter-templates-grid" style="margin-top:12px">' + templatesHtml + '</div></div>';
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
      '<div class="page-head"><div><h2 class="page-title">Patch Notes</h2><p class="page-sub">Official Anime Souls update log and upcoming features.</p></div></div>' +
      (cards || '<p class="muted-line">No patch notes yet.</p>');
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
  }

  function openMobileDrawer() {
    document.getElementById('sidebar').classList.add('is-open');
    document.getElementById('sidebar-backdrop').hidden = false;
  }

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').hidden = true;
  }

  function bindEvents() {
    document.getElementById('btn-mobile-menu').addEventListener('click', openMobileDrawer);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileDrawer);

    document.getElementById('side-nav').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-view]');
      if (btn) switchView(btn.dataset.view);
    });

    var mobNav = document.getElementById('mobile-bottom-nav');
    if (mobNav) {
      mobNav.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-view]');
        if (btn) switchView(btn.dataset.view);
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

    document.getElementById('sort-select').addEventListener('change', function (e) { ui.sort = e.target.value; renderCodex(); });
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
      ui.baseRarity = 'ALL';
      ui.role = 'ALL';
      ui.element = 'ALL';
      ui.communityTier = 'ALL';
      ui.tag = 'ALL';
      document.getElementById('search-input').value = '';
      renderCodex();
    });

    document.addEventListener('click', function (e) {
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
      var brushBtn = e.target.closest('[data-custom-brush]');
      if (brushBtn) {
        ui.customBrush = brushBtn.dataset.customBrush;
        renderTiers();
        return;
      }
      var customHeroBtn = e.target.closest('[data-custom-hero]');
      if (customHeroBtn) {
        var chId = Number(customHeroBtn.dataset.customHero);
        if (ui.customBrush === 'NONE') delete ui.customTiers[chId];
        else ui.customTiers[chId] = ui.customBrush;
        saveCustomTiers();
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-load-meta')) {
        var allH = getHeroes();
        ui.customTiers = {};
        allH.forEach(function (h) { ui.customTiers[h.id] = getEffectiveTier(h); });
        saveCustomTiers();
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-clear')) {
        ui.customTiers = {};
        saveCustomTiers();
        renderTiers();
        return;
      }
      if (e.target.closest('#btn-custom-copy')) {
        var payload = JSON.stringify(ui.customTiers, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payload).catch(function () {});
        }
        var stEl = document.getElementById('custom-maker-status');
        if (stEl) stEl.textContent = 'Custom tier list JSON copied!';
        return;
      }
      var viewBtn = e.target.closest('#home-body [data-view]');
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

    document.addEventListener('change', function (e) {
      if (e.target.id === 'sel-cmp-a') { ui.compareA = Number(e.target.value); renderCompare(); }
      else if (e.target.id === 'sel-cmp-b') { ui.compareB = Number(e.target.value); renderCompare(); }
      else if (e.target.id === 'picker-only-owned') { ui.pickerOnlyOwned = e.target.checked; renderBuilder(); }
      else if (e.target.dataset && e.target.dataset.slotRune !== undefined) {
        state.activeRunes[Number(e.target.dataset.slotRune)] = e.target.value;
        saveState();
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
  switchView('home');
})();
