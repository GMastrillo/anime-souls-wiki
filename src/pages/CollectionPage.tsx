import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CheckSquare, Sparkles, Square, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { ALL_ELEMENTS, ALL_RARITIES, HEROES } from '../data/wikiData';
import type { Hero } from '../types/wiki';

const LEGACY_KEY = 'hero_codex_public_v1';

const LABELS = {
  en: {
    title: 'MY HERO COLLECTION',
    sub: 'Mark every hero you own (synced to your account & linked automatically to the Team Builder!).',
    owned: 'owned',
    searchPh: 'Search hero by name...',
    allRarities: 'All rarities',
    allElements: 'All elements',
    allRoles: 'All roles',
    ownedOnly: 'Owned only',
    selectFiltered: 'Select filtered',
    clearAll: 'Clear all',
    openBuilder: 'Open Team Builder',
    suggestBtn: 'Suggest Best Team',
    loginNote: 'Sign in to save your collection to the cloud (still works locally while signed out!).',
    saved: 'Collection synced!',
    bestTeamTitle: 'Recommended 1-2-2 Team (From Your Heroes)',
    needHeroes: 'Mark at least 1 hero you own to generate a team recommendation.'
  },
  pt: {
    title: 'MINHA COLEÇÃO DE HERÓIS',
    sub: 'Marque os heróis que você possui (salvo na sua conta e sincronizado com o Team Builder!).',
    owned: 'marcados',
    searchPh: 'Buscar herói pelo nome...',
    allRarities: 'Todas raridades',
    allElements: 'Todos elementos',
    allRoles: 'Todas funções',
    ownedOnly: 'Apenas meus',
    selectFiltered: 'Marcar filtrados',
    clearAll: 'Limpar tudo',
    openBuilder: 'Abrir Team Builder',
    suggestBtn: 'Sugerir Melhor Time',
    loginNote: 'Entre para salvar sua coleção na nuvem (funciona localmente mesmo deslogado!).',
    saved: 'Coleção sincronizada!',
    bestTeamTitle: 'Time 1-2-2 Recomendado (Dos Seus Heróis)',
    needHeroes: 'Marque pelo menos 1 herói para gerar uma sugestão de time.'
  },
  es: {
    title: 'MI COLECCIÓN DE HÉROES',
    sub: 'Marca los héroes que tienes (sincronizado con tu cuenta y el Team Builder!).',
    owned: 'marcados',
    searchPh: 'Buscar héroe por nombre...',
    allRarities: 'Todas rarezas',
    allElements: 'Todos elementos',
    allRoles: 'Todos roles',
    ownedOnly: 'Solo míos',
    selectFiltered: 'Marcar filtrados',
    clearAll: 'Limpiar todo',
    openBuilder: 'Abrir Team Builder',
    suggestBtn: 'Sugerir Mejor Equipo',
    loginNote: 'Inicia sesión para guardar tu colección en la nube (también funciona local!).',
    saved: '¡Colección sincronizada!',
    bestTeamTitle: 'Equipo 1-2-2 Recomendado (De Tus Héroes)',
    needHeroes: 'Marca al menos 1 héroe para generar una recomendación.'
  }
};

const ROLE_ORDER = ['Tank', 'Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin', 'Healer', 'Support'];

function syncToLegacyStorage(ids: Set<number>) {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const overrides = (parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {}) as Record<string, Record<string, unknown>>;
    for (const h of HEROES) {
      const k = String(h.id);
      if (ids.has(h.id)) {
        overrides[k] = { ...(overrides[k] ?? {}), owned: true };
      } else if (overrides[k]) {
        delete overrides[k].owned;
        if (Object.keys(overrides[k]).length === 0) delete overrides[k];
      }
    }
    localStorage.setItem(LEGACY_KEY, JSON.stringify({ ...parsed, overrides }));
  } catch {
    // ignore storage errors
  }
}

function readLegacyOwned(): Set<number> {
  const s = new Set<number>();
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return s;
    const parsed = JSON.parse(raw) as { overrides?: Record<string, { owned?: boolean }> };
    const ov = parsed.overrides ?? {};
    for (const [k, v] of Object.entries(ov)) {
      if (v?.owned) s.add(Number(k));
    }
  } catch {
    // ignore
  }
  return s;
}

const TIER_SCORE: Record<string, number> = { SSS: 600, SS: 500, S: 420, A: 320, B: 220, C: 140, D: 90, F: 50 };

function heroScore(h: Hero): number {
  return (TIER_SCORE[(h.communityTier ?? 'B').toUpperCase()] ?? 200) + Math.min(200, (h.power ?? 0) / 50000);
}

export function CollectionPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { lang } = useLang();
  const navigate = useNavigate();
  const t = LABELS[lang];

  const [owned, setOwned] = useState<Set<number>>(() => {
    const fromProfile = profile?.owned_hero_ids;
    if (Array.isArray(fromProfile) && fromProfile.length > 0) return new Set(fromProfile);
    return readLegacyOwned();
  });

  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState('ALL');
  const [element, setElement] = useState('ALL');
  const [role, setRole] = useState('ALL');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<{ slot: string; rune: string; hero: Hero }[] | null>(null);

  useEffect(() => {
    if (Array.isArray(profile?.owned_hero_ids) && profile.owned_hero_ids.length > 0) {
      const next = new Set(profile.owned_hero_ids);
      setOwned(next);
      syncToLegacyStorage(next);
    }
  }, [profile?.owned_hero_ids]);

  async function persist(next: Set<number>) {
    setOwned(next);
    syncToLegacyStorage(next);
    if (!user || !supabase) return;
    setSaving(true);
    const { error } = await supabase.rpc('set_owned_heroes', { p_hero_ids: Array.from(next) });
    setSaving(false);
    if (!error) {
      setToast(t.saved);
      window.setTimeout(() => setToast(null), 1600);
      void refreshProfile();
    }
  }

  const allRoles = useMemo(
    () => ROLE_ORDER.filter((r) => HEROES.some((h) => h.role === r)),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HEROES.filter((h) => {
      if (ownedOnly && !owned.has(h.id)) return false;
      if (q && !h.name.toLowerCase().includes(q)) return false;
      if (rarity !== 'ALL' && h.displayRarity !== rarity) return false;
      if (element !== 'ALL' && h.element !== element) return false;
      if (role !== 'ALL' && h.role !== role) return false;
      return true;
    });
  }, [search, rarity, element, role, ownedOnly, owned]);

  function toggleHero(id: number) {
    const next = new Set(owned);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void persist(next);
  }

  function selectFiltered() {
    const next = new Set(owned);
    for (const h of filtered) next.add(h.id);
    void persist(next);
  }

  function clearAll() {
    void persist(new Set());
    setSuggested(null);
  }

  function buildSuggestedTeam() {
    const pool = HEROES.filter((h) => owned.has(h.id)).sort((a, b) => heroScore(b) - heroScore(a));
    if (pool.length === 0) {
      setSuggested([]);
      return;
    }
    const used = new Set<number>();
    const pick = (pred: (h: Hero) => boolean): Hero | undefined => {
      const found = pool.find((h) => !used.has(h.id) && pred(h));
      if (found) used.add(found.id);
      return found;
    };
    const isDps = (h: Hero) => ['Melee DPS', 'Ranged DPS', 'Mage DPS', 'Assassin'].includes(h.role);
    const tank = pick((h) => h.role === 'Tank');
    const carry = pick(isDps);
    const healer = pick((h) => h.role === 'Healer');
    const support = pick((h) => h.role === 'Support');
    const flex = pick(isDps) ?? pick(() => true);

    const rows: { slot: string; rune: string; hero: Hero }[] = [];
    if (tank) rows.push({ slot: 'Front 1 (Tank)', rune: '7 Ward (+140% DEF)', hero: tank });
    if (flex) rows.push({ slot: 'Middle 1 (Sub-DPS / Flex)', rune: isDps(flex) ? '7 Fury (+140% ATK)' : '7 Vigor (+140% HP)', hero: flex });
    if (carry) rows.push({ slot: 'Middle 2 (Main Carry)', rune: '7 Fury (+140% ATK)', hero: carry });
    if (healer) rows.push({ slot: 'Back 1 (Healer)', rune: '7 Vigor (+140% HP)', hero: healer });
    if (support) rows.push({ slot: 'Back 2 (Support)', rune: '7 Vigor (+140% HP)', hero: support });
    while (rows.length < Math.min(5, pool.length)) {
      const extra = pick(() => true);
      if (!extra) break;
      rows.push({ slot: `Slot ${rows.length + 1}`, rune: isDps(extra) ? '7 Fury (+140% ATK)' : '7 Vigor (+140% HP)', hero: extra });
    }
    setSuggested(rows);
  }

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{t.title}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>{t.sub}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="hub-btn" style={{ borderColor: '#009eec', color: '#38bdf8' }}>
            {owned.size} / {HEROES.length} {t.owned}
          </span>
          <button type="button" className="hub-btn hub-btn-primary" onClick={buildSuggestedTeam}>
            <Sparkles size={15} /> {t.suggestBtn}
          </button>
          <button type="button" className="hub-btn" onClick={() => navigate('/wiki/builder')}>
            {t.openBuilder} →
          </button>
        </div>
      </div>

      {!user && (
        <div className="hub-banner-notice">{t.loginNote}</div>
      )}
      {toast && (
        <div className="hub-banner-notice" style={{ borderColor: '#34d399', color: '#a7f3d0', background: 'rgba(52,211,153,0.12)' }}>
          ✓ {toast} {saving ? '...' : ''}
        </div>
      )}

      {suggested && (
        <div className="hub-card" style={{ marginBottom: 16, borderColor: '#009eec' }}>
          <strong style={{ display: 'block', marginBottom: 10, fontSize: 15, color: '#009eec' }}>{t.bestTeamTitle}</strong>
          {suggested.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>{t.needHeroes}</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 10 }}>
              {suggested.map((s) => (
                <Link
                  key={s.hero.id}
                  to={`/personagens/${s.hero.slug}`}
                  style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 10, background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, textDecoration: 'none', color: '#fff' }}
                >
                  <img src={s.hero.portrait} alt={s.hero.name} style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 2 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 10.5, color: '#009eec', fontWeight: 800 }}>{s.slot}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.hero.name}</div>
                    <div style={{ fontSize: 11, color: '#f5c451' }}>{s.rune}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="hub-card" style={{ marginBottom: 14, display: 'grid', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
          <input className="hub-input" placeholder={t.searchPh} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="hub-select" value={rarity} onChange={(e) => setRarity(e.target.value)}>
            <option value="ALL">{t.allRarities}</option>
            {ALL_RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select className="hub-select" value={element} onChange={(e) => setElement(e.target.value)}>
            <option value="ALL">{t.allElements}</option>
            {ALL_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
          </select>
          <select className="hub-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="ALL">{t.allRoles}</option>
            {allRoles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`hub-btn${ownedOnly ? ' hub-btn-primary' : ''}`}
            style={{ padding: '6px 10px', fontSize: 12.5 }}
            onClick={() => setOwnedOnly((v) => !v)}
          >
            {ownedOnly ? <CheckSquare size={14} /> : <Square size={14} />} {t.ownedOnly}
          </button>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="hub-btn" style={{ padding: '6px 10px', fontSize: 12.5 }} onClick={selectFiltered}>
              <Check size={14} /> {t.selectFiltered} ({filtered.length})
            </button>
            <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '6px 10px', fontSize: 12.5 }} onClick={clearAll}>
              <Trash2 size={14} /> {t.clearAll}
            </button>
          </div>
        </div>
      </div>

      {/* Hero Multi-Select Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(108px, 1fr))', gap: 8 }}>
        {filtered.map((h) => {
          const isOwned = owned.has(h.id);
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => toggleHero(h.id)}
              style={{
                position: 'relative',
                padding: 0,
                border: isOwned ? '2px solid #009eec' : '1px solid #33343a',
                borderRadius: 2,
                overflow: 'hidden',
                background: '#1c1d21',
                cursor: 'pointer',
                textAlign: 'left',
                opacity: isOwned ? 1 : 0.62,
                transition: 'opacity 0.12s ease, border-color 0.12s ease'
              }}
              title={`${h.name} (${h.displayRarity} · ${h.role})`}
            >
              <img src={h.portrait} alt={h.name} loading="lazy" style={{ width: '100%', aspectRatio: '1 / 1.05', objectFit: 'cover', display: 'block' }} />
              {isOwned && (
                <span style={{ position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: '50%', background: '#009eec', color: '#fff', display: 'grid', placeItems: 'center' }}>
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <div style={{ padding: '4px 5px', background: 'rgba(0,0,0,0.78)', fontSize: 11, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {h.name}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
