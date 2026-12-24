(function (root) {
  'use strict';

  var TIER_ORDER = { SSS: 0, SS: 1, S: 2, A: 3, B: 4, C: 5, F: 6 };
  var RARITY_ORDER = { Unusual: 0, Secret: 1, Limited: 2, Divine: 3, Mythic: 4, Legendary: 5, Epic: 6, Rare: 7 };

  /** Merge user localStorage collection overrides & translated descriptions without mutating baseline data. */
  function mergeHeroOverrides(heroes, overrides, heroI18n, lang) {
    var ovMap = overrides && typeof overrides === 'object' ? overrides : {};
    var trPack = (heroI18n && lang && lang !== 'en' && heroI18n[lang]) ? heroI18n[lang] : null;
    return heroes.map(function (h) {
      var ov = ovMap[h.id] || ovMap[String(h.id)];
      var tr = trPack && (trPack[h.id] || trPack[String(h.id)]);
      var displayLoreTitle = tr && tr.loreTitle ? tr.loreTitle : h.loreTitle;
      var displayLore = tr && tr.lore ? tr.lore : h.lore;
      var displaySkills = h.skills.map(function (s, idx) {
        return {
          name: s.name,
          kind: s.kind,
          meta: s.meta,
          desc: (tr && tr.skills && tr.skills[idx]) ? tr.skills[idx] : s.desc,
          enDesc: s.desc
        };
      });
      return Object.assign({}, h, {
        art: h.art || h.cleanArt || h.file || h.portrait,
        owned: ov && typeof ov.owned === 'boolean' ? ov.owned : false,
        note: ov && typeof ov.note === 'string' ? ov.note : '',
        displayLoreTitle: displayLoreTitle,
        displayLore: displayLore,
        displaySkills: displaySkills
      });
    });
  }

  /** Filter heroes across English + translated descriptions/lores, ownership, class, element, tier, and tag. */
  function filterHeroes(heroes, criteria) {
    var c = criteria || {};
    var q = (c.search || '').trim().toLowerCase();
    return heroes.filter(function (h) {
      if (c.ownership === 'mine' && !h.owned) return false;
      if (c.ownership === 'locked' && h.owned) return false;
      if (c.baseRarity && c.baseRarity !== 'ALL' && h.baseRarity !== c.baseRarity) return false;
      if (c.role && c.role !== 'ALL' && h.role !== c.role) return false;
      if (c.element && c.element !== 'ALL' && h.element !== c.element && h.firstElement !== c.element && h.secondElement !== c.element) return false;
      if (c.communityTier && c.communityTier !== 'ALL' && h.communityTier !== c.communityTier) return false;
      if (c.tag && c.tag !== 'ALL' && h.tags.indexOf(c.tag) === -1) return false;
      if (!q) return true;
      var parts = [
        h.name, h.role, h.element, h.baseRarity, h.loreTitle, h.lore,
        h.displayLoreTitle || '', h.displayLore || '', h.note || ''
      ];
      var sk = h.displaySkills || h.skills;
      for (var i = 0; i < sk.length; i++) {
        parts.push(sk[i].name, sk[i].desc, sk[i].enDesc || '');
      }
      return parts.join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  /** Sort a hero list copy by index, stars, power, base stats, or community tier. */
  function sortHeroes(heroes, sortBy, dir) {
    var list = heroes.slice();
    var key = sortBy || 'index';
    var asc = dir === 'asc';
    list.sort(function (a, b) {
      if (key === 'stars') return ((asc ? a.stars - b.stars : b.stars - a.stars)) || (a.id - b.id);
      if (key === 'power') return ((asc ? a.power - b.power : b.power - a.power)) || (a.id - b.id);
      if (key === 'baseAttack') return ((asc ? a.stats.attack.base - b.stats.attack.base : b.stats.attack.base - a.stats.attack.base)) || (a.id - b.id);
      if (key === 'baseHealth') return ((asc ? a.stats.health.base - b.stats.health.base : b.stats.health.base - a.stats.health.base)) || (a.id - b.id);
      if (key === 'baseDefense') return ((asc ? a.stats.defense.base - b.stats.defense.base : b.stats.defense.base - a.stats.defense.base)) || (a.id - b.id);
      if (key === 'baseSpeed') return ((asc ? a.stats.speed.base - b.stats.speed.base : b.stats.speed.base - a.stats.speed.base)) || (a.id - b.id);
      if (key === 'tier') {
        var ta = TIER_ORDER[a.communityTier] !== undefined ? TIER_ORDER[a.communityTier] : 99;
        var tb = TIER_ORDER[b.communityTier] !== undefined ? TIER_ORDER[b.communityTier] : 99;
        return (ta - tb) || (a.id - b.id);
      }
      var ra = RARITY_ORDER[a.baseRarity] !== undefined ? RARITY_ORDER[a.baseRarity] : 99;
      var rb = RARITY_ORDER[b.baseRarity] !== undefined ? RARITY_ORDER[b.baseRarity] : 99;
      return (ra - rb) || (a.id - b.id);
    });
    return list;
  }

  /** Calculate exact DEF mitigation factor: HP / (HP + 20 * DEF). */
  function calcDefTakenPct(hp, def) {
    var safeHp = Math.max(1, Number(hp) || 1);
    var safeDef = Math.max(0, Number(def) || 0);
    return safeHp / (safeHp + 20 * safeDef);
  }

  /** Calculate multiplier for (1 + rune% + pet%) * (1 + 5% * Awakening) * (1 + Bond%). */
  function calcStatMultiplier(runeCount, perRunePct, petPct, awakeRank, bondPct) {
    var r = 1 + (Math.max(0, Number(runeCount) || 0) * (Number(perRunePct) || 0) + (Number(petPct) || 0)) / 100;
    var a = 1 + 0.05 * Math.max(0, Number(awakeRank) || 0);
    var b = 1 + (Number(bondPct) || 0) / 100;
    return r * a * b;
  }

  function hasDotMechanic(h) {
    var txt = ((h.skills || []).map(function (s) { return s.desc; }).join(' ') || '').toLowerCase();
    return /\b(burn|burns|poison|curse|wound)\b/.test(txt);
  }

  /** Analyze any 5-slot lineup cleanly for role coverage, bonds, Tank Aura, and DoT limits. */
  function analyzeTeam(slots, heroesById, meta) {
    var members = [];
    for (var i = 0; i < (slots || []).length; i++) {
      var id = slots[i];
      if (id && heroesById[id]) members.push(heroesById[id]);
    }
    var roles = {};
    var elements = {};
    var mechanics = {};
    var dotHeroes = [];
    for (var m = 0; m < members.length; m++) {
      var h = members[m];
      roles[h.role] = (roles[h.role] || 0) + 1;
      elements[h.element] = (elements[h.element] || 0) + 1;
      if (hasDotMechanic(h)) dotHeroes.push(h.name);
      for (var k = 0; k < h.tags.length; k++) {
        mechanics[h.tags[k]] = (mechanics[h.tags[k]] || 0) + 1;
      }
    }
    var warningKeys = [];
    var advisoryKeys = [];
    var tankCount = roles.Tank || 0;
    if (members.length > 0) {
      if (!mechanics.damage_reduction && !mechanics.taunt && !roles.Tank) warningKeys.push('diagWarnFront');
      if (!mechanics.shield) warningKeys.push('diagWarnShield');
      if (!roles.Healer && !mechanics.heal) warningKeys.push('diagWarnHeal');
      if (!roles['Melee DPS'] && !roles['Ranged DPS'] && !roles['Mage DPS'] && !roles.Assassin) warningKeys.push('diagWarnDps');
      if (!mechanics.stat_buff && !mechanics.energy && !roles.Support) warningKeys.push('diagWarnSupp');
      if (dotHeroes.length >= 2) advisoryKeys.push('diagWarnMultiDot');
      if (tankCount >= 2) advisoryKeys.push('diagWarnExtraTank');
    }

    var elMeta = (meta && meta.elements) || [];
    var elMetaMap = {};
    for (var ei = 0; ei < elMeta.length; ei++) elMetaMap[elMeta[ei].id] = elMeta[ei];

    var activeElementBonds = [];
    Object.keys(elements).forEach(function (el) {
      var cnt = elements[el];
      if (cnt >= 2 && elMetaMap[el]) {
        var tierIdx = cnt >= 4 ? 2 : (cnt === 3 ? 1 : 0);
        activeElementBonds.push({
          element: el,
          count: cnt,
          stat: elMetaMap[el].bondStat,
          bonus: elMetaMap[el].bondTiers[tierIdx]
        });
      }
    });

    var comboDefs = (meta && meta.comboBonds) || [];
    var activeComboBonds = [];
    var uniqueElCount = Object.keys(elements).length;
    for (var ci = 0; ci < comboDefs.length; ci++) {
      var cb = comboDefs[ci];
      if (cb.uniqueElements && uniqueElCount >= cb.uniqueElements) {
        activeComboBonds.push({ name: cb.name, bonus: cb.bonus });
      } else if (cb.check) {
        var ok = true;
        Object.keys(cb.check).forEach(function (reqEl) {
          if ((elements[reqEl] || 0) < cb.check[reqEl]) ok = false;
        });
        if (ok) activeComboBonds.push({ name: cb.name, bonus: cb.bonus });
      }
    }

    return {
      filledCount: members.length,
      members: members,
      roles: roles,
      elements: elements,
      mechanics: mechanics,
      tankCount: tankCount,
      tankAuraActive: tankCount >= 1,
      dotHeroes: dotHeroes,
      activeElementBonds: activeElementBonds,
      activeComboBonds: activeComboBonds,
      warningKeys: warningKeys,
      advisoryKeys: advisoryKeys
    };
  }

  var TIER_SCORE = { SSS: 7, SS: 6, S: 5, A: 4, B: 3, C: 2, F: 1 };

  function heroStrength(h) {
    var t = TIER_SCORE[h.communityTier] !== undefined ? TIER_SCORE[h.communityTier] : 3;
    return t * 1000 + Math.min(h.level || 1, 300) * 2 + (h.stars || 0) * 25;
  }

  function makeProfile(h) {
    var tags = h.tags || [];
    var has = function (t) { return tags.indexOf(t) !== -1; };
    var role = h.role;
    return {
      hero: h,
      id: h.id,
      element: h.element,
      strength: heroStrength(h),
      tank: role === 'Tank',
      healer: role === 'Healer',
      support: role === 'Support',
      dps: role === 'Melee DPS' || role === 'Ranged DPS' || role === 'Mage DPS' || role === 'Assassin',
      heal: has('heal'),
      shield: has('shield'),
      dr: has('damage_reduction') || has('taunt'),
      buff: has('stat_buff') || has('energy'),
      dot: hasDotMechanic(h)
    };
  }

  function scoreLineup(team, ctx) {
    var score = 0, tanks = 0, healers = 0, dps = 0, supports = 0, dots = 0;
    var hasShield = false, hasHeal = false, hasDr = false, hasBuff = false;
    var elCounts = {};
    for (var i = 0; i < team.length; i++) {
      var p = team[i];
      score += p.strength;
      if (p.tank) tanks++;
      if (p.healer) healers++;
      if (p.dps) dps++;
      if (p.support) supports++;
      if (p.dot) dots++;
      if (p.heal) hasHeal = true;
      if (p.shield) hasShield = true;
      if (p.dr) hasDr = true;
      if (p.buff) hasBuff = true;
      elCounts[p.element] = (elCounts[p.element] || 0) + 1;
    }
    if (tanks) score += 1400;
    else if (hasDr) score += 450;
    else score -= 1200;
    if (healers) score += 1400;
    else if (hasHeal) score += 800;
    else if (hasShield) score += 300;
    else score -= 1100;
    if (dps >= 1) score += 1800;
    else score -= 2200;
    if (dps >= 2) score += 650;
    if (supports || hasBuff) score += 600;
    if (tanks > 1) score -= 1100;
    if (healers > 2) score -= 900;
    if (dots >= 2) score -= 250;
    var warnings = 0;
    if (!tanks && !hasDr) warnings++;
    if (!hasShield) warnings++;
    if (!healers && !hasHeal) warnings++;
    if (!dps) warnings++;
    if (!supports && !hasBuff) warnings++;
    score -= warnings * 500;
    // Element & combo bonds act as meaningful bonuses without overriding core roles (Tank + Carry + Healer).
    var elKeys = Object.keys(elCounts);
    elKeys.forEach(function (el) {
      var cnt = elCounts[el];
      if (cnt >= 2 && ctx.elSet[el]) score += cnt >= 4 ? 420 : (cnt === 3 ? 260 : 120);
    });
    for (var ci = 0; ci < ctx.combos.length; ci++) {
      var cb = ctx.combos[ci];
      var ok = false;
      if (cb.uniqueElements && elKeys.length >= cb.uniqueElements) ok = true;
      else if (cb.check) {
        ok = true;
        for (var req in cb.check) {
          if (Object.prototype.hasOwnProperty.call(cb.check, req) && (elCounts[req] || 0) < cb.check[req]) { ok = false; break; }
        }
      }
      if (ok) score += 180;
    }
    return score;
  }

  /** Suggest the best 5-slot team using only heroes marked as owned ("My Collection"). */
  function buildBestTeam(heroes, meta) {
    var owned = (heroes || []).filter(function (h) { return h.owned; }).map(makeProfile);
    if (!owned.length) return null;
    var ctx = { elSet: {}, combos: (meta && meta.comboBonds) || [] };
    ((meta && meta.elements) || []).forEach(function (el) { ctx.elSet[el.id] = true; });
    var cap = Math.min(5, owned.length);
    var isTank = function (p) { return p.tank; };
    var isHealer = function (p) { return p.healer; };
    var isSupport = function (p) { return p.support; };
    var isDps = function (p) { return p.dps; };

    var fill = function (order) {
      var used = {}, out = [];
      var addBest = function (pred) {
        if (out.length >= cap) return;
        var pick = null;
        for (var i = 0; i < owned.length; i++) {
          var p = owned[i];
          if (used[p.id] || !pred(p)) continue;
          if (!pick || p.strength > pick.strength || (p.strength === pick.strength && p.id < pick.id)) pick = p;
        }
        if (pick) { used[pick.id] = true; out.push(pick); }
      };
      order.forEach(addBest);
      for (var i = 0; i < owned.length && out.length < cap; i++) {
        if (!used[owned[i].id]) { used[owned[i].id] = true; out.push(owned[i]); }
      }
      return out;
    };

    var seeds = [
      [isTank, isHealer, isDps, isSupport, isDps],
      [isHealer, isTank, isDps, isDps, isSupport],
      [isDps, isTank, isHealer, isDps, isDps],
      [function () { return true; }]
    ];
    var elHeroCounts = {};
    owned.forEach(function (p) { elHeroCounts[p.element] = (elHeroCounts[p.element] || 0) + 1; });
    Object.keys(elHeroCounts).forEach(function (el) {
      if (elHeroCounts[el] < 2) return;
      var sameEl = function (p) { return p.element === el; };
      seeds.push([sameEl, sameEl, function (p) { return sameEl(p) && p.tank; }, function (p) { return sameEl(p) && p.healer; }, isDps]);
    });

    var best = null;
    seeds.forEach(function (order) {
      var team = fill(order);
      if (team.length < cap) return;
      var inTeam = {};
      team.forEach(function (p) { inTeam[p.id] = true; });
      var score = scoreLineup(team, ctx);
      for (var pass = 0; pass < 3; pass++) {
        var improved = false;
        for (var s = 0; s < team.length; s++) {
          for (var oi = 0; oi < owned.length; oi++) {
            var cand = owned[oi];
            if (inTeam[cand.id]) continue;
            var prev = team[s];
            team[s] = cand;
            var tScore = scoreLineup(team, ctx);
            if (tScore > score) {
              inTeam[prev.id] = false;
              inTeam[cand.id] = true;
              score = tScore;
              improved = true;
            } else {
              team[s] = prev;
            }
          }
        }
        if (!improved) break;
      }
      if (!best || score > best.score) best = { team: team, score: score };
    });
    if (!best) return null;
    // Assign heroes to exact semantic slots: [Tank, Secondary/Support, Main Carry DPS, Healer, Buffer/Sub-DPS]
    var pool = best.team.slice().sort(function (a, b) {
      return (b.strength - a.strength) || (a.id - b.id);
    });
    var takeFirst = function (pred) {
      for (var k = 0; k < pool.length; k++) {
        if (pred(pool[k])) return pool.splice(k, 1)[0];
      }
      return null;
    };
    var slotTank = takeFirst(function (p) { return p.tank; });
    var slotHealer = takeFirst(function (p) { return p.healer; });
    var slotCarry = takeFirst(function (p) { return p.dps; });
    var slotSupp = takeFirst(function (p) { return p.support; });
    var slotMid1 = pool.shift() || null;
    var slotBack2 = slotSupp || pool.shift() || null;
    var ordered = [slotTank, slotMid1, slotCarry, slotHealer, slotBack2].filter(Boolean);
    while (ordered.length < Math.min(5, best.team.length) && pool.length) {
      ordered.push(pool.shift());
    }
    var runeFor = function (p) {
      if (p.tank) return 'ward';
      if (p.healer || p.support) return 'vigor';
      return 'fury';
    };
    var slots = [null, null, null, null, null];
    var runes = ['ward', 'vigor', 'fury', 'vigor', 'vigor'];
    var members = ordered.map(function (p, i) {
      slots[i] = p.id;
      runes[i] = runeFor(p);
      return p.hero;
    });
    return { slots: slots, runes: runes, members: members };
  }

  /** Validate imported JSON backup payload safely. */
  function validateBackupPayload(rawText) {
    try {
      var parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, data: null, error: 'Invalid JSON object.' };
      }
      var overrides = parsed.overrides && typeof parsed.overrides === 'object' && !Array.isArray(parsed.overrides) ? parsed.overrides : {};
      var savedComps = Array.isArray(parsed.savedComps) ? parsed.savedComps.filter(function (c) {
        return c && typeof c.name === 'string' && Array.isArray(c.slots);
      }).map(function (c) {
        var norm = c.slots.slice(0, 5);
        while (norm.length < 5) norm.push(null);
        return {
          name: c.name,
          formation: c.formation === '1-1-1-1-1' ? '1-1-1-1-1' : '1-2-2',
          slots: norm,
          runes: Array.isArray(c.runes) && c.runes.length === 5 ? c.runes : ['ward', 'vigor', 'fury', 'fury', 'vigor']
        };
      }) : [];
      var activeSlots = Array.isArray(parsed.activeSlots) && parsed.activeSlots.length === 5 ? parsed.activeSlots : null;
      var activeRunes = Array.isArray(parsed.activeRunes) && parsed.activeRunes.length === 5 ? parsed.activeRunes : null;
      var lang = parsed.lang === 'pt' || parsed.lang === 'es' || parsed.lang === 'en' ? parsed.lang : 'en';
      return {
        ok: true,
        data: { overrides: overrides, savedComps: savedComps, activeSlots: activeSlots, activeRunes: activeRunes, lang: lang },
        error: null
      };
    } catch (e) {
      return { ok: false, data: null, error: 'Invalid JSON: ' + e.message };
    }
  }

  root.WikiLogic = {
    TIER_ORDER: TIER_ORDER,
    TIER_SCORE: { SSS: 7, SS: 6, S: 5, A: 4, B: 3, C: 2, F: 1 },
    calcDefTakenPct: calcDefTakenPct,
    calcStatMultiplier: calcStatMultiplier,
    mergeHeroOverrides: mergeHeroOverrides,
    filterHeroes: filterHeroes,
    sortHeroes: sortHeroes,
    analyzeTeam: analyzeTeam,
    buildBestTeam: buildBestTeam,
    validateBackupPayload: validateBackupPayload
  };
})(typeof window !== 'undefined' ? window : globalThis);
