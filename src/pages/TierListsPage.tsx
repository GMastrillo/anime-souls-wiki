import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BarChart3, Plus, ThumbsUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import {
  CATEGORY_LABEL_KEYS,
  HEROES_BY_ID,
  TIER_COLORS,
  TIER_KEYS
} from '../data/wikiData';
import type { Hero, TierCategory, TierKey, TierListRow } from '../types/wiki';

const EXTENDED_WEIGHTS: Record<string, number> = {
  SSS: 5,
  SS: 4.7,
  S: 4.5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  F: 1
};

function getTopHeroIds(tiers: Record<string, unknown> | undefined): string[] {
  if (!tiers) return [];
  const out: string[] = [];
  for (const key of ['SSS', 'SS', 'S']) {
    const val = tiers[key];
    if (Array.isArray(val)) {
      for (const id of val) {
        if (typeof id === 'string') out.push(id);
        if (out.length >= 6) return out;
      }
    }
  }
  if (out.length === 0) {
    for (const [k, v] of Object.entries(tiers)) {
      if (k === '_meta' || !Array.isArray(v)) continue;
      for (const id of v) {
        if (typeof id === 'string') out.push(id);
        if (out.length >= 6) return out;
      }
      if (out.length > 0) break;
    }
  }
  return out;
}

interface AveragedHero {
  hero: Hero;
  avgScore: number;
  mentions: number;
  tier: TierKey;
}

function scoreToTier(score: number): TierKey {
  if (score >= 4.5) return 'S';
  if (score >= 3.5) return 'A';
  if (score >= 2.5) return 'B';
  if (score >= 1.5) return 'C';
  return 'D';
}

export function TierListsPage() {
  const { lang } = useLang();
  const [activeTab, setActiveTab] = useState<'gallery' | 'average'>('gallery');
  const [category, setCategory] = useState<TierCategory | 'all'>('all');
  const [avgCategory, setAvgCategory] = useState<TierCategory>('general');
  const [sortBy, setSortBy] = useState<'votes' | 'recent'>('votes');
  const [items, setItems] = useState<TierListRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!supabase) {
        setLoading(false);
        return;
      }
      const query = supabase
        .from('tier_lists')
        .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
        .order(sortBy === 'votes' ? 'upvotes_count' : 'created_at', { ascending: false })
        .limit(60);

      const { data } = await query;
      if (!active) return;
      setItems((data ?? []) as TierListRow[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [sortBy]);

  const filteredItems = useMemo(() => {
    if (category === 'all') return items;
    return items.filter((t) => t.category === category);
  }, [items, category]);

  const communityAverage = useMemo(() => {
    const relevant = items.filter((t) => t.category === avgCategory);
    const acc = new Map<string, { weightedSum: number; totalWeight: number; mentions: number }>();

    for (const tl of relevant) {
      const listWeight = Math.max(1, 1 + tl.upvotes_count * 0.25);
      const rawTiers = (tl.tiers ?? {}) as Record<string, unknown>;
      for (const [tk, val] of Object.entries(rawTiers)) {
        if (tk === '_meta' || !Array.isArray(val)) continue;
        const w = EXTENDED_WEIGHTS[tk.toUpperCase()];
        if (w === undefined) continue;
        for (const hid of val) {
          if (typeof hid !== 'string') continue;
          const cur = acc.get(hid) ?? { weightedSum: 0, totalWeight: 0, mentions: 0 };
          cur.weightedSum += w * listWeight;
          cur.totalWeight += listWeight;
          cur.mentions += 1;
          acc.set(hid, cur);
        }
      }
    }

    const grouped: Record<TierKey, AveragedHero[]> = { S: [], A: [], B: [], C: [], D: [] };
    for (const [hid, stats] of acc.entries()) {
      const hero = HEROES_BY_ID.get(hid);
      if (!hero) continue;
      const avgScore = stats.weightedSum / stats.totalWeight;
      const tier = scoreToTier(avgScore);
      grouped[tier].push({ hero, avgScore, mentions: stats.mentions, tier });
    }
    for (const tk of TIER_KEYS) {
      grouped[tk].sort((a, b) => b.avgScore - a.avgScore || b.mentions - a.mentions);
    }
    return { grouped, listCount: relevant.length };
  }, [items, avgCategory]);

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'tiersTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'tiersSub')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/wiki/tiers" className="hub-btn">{hubT(lang, 'officialTiersBtn')}</Link>
          <Link to="/tier-lists/criar" className="hub-btn hub-btn-primary">
            <Plus size={15} /> {hubT(lang, 'createTierBtn')}
          </Link>
        </div>
      </div>

      {!supabase && (
        <div className="hub-banner-notice">
          Supabase ainda não configurado (<code>.env</code> pendente). Você já pode testar o{' '}
          <Link to="/tier-lists/criar" style={{ color: '#009eec' }}>Builder interativo</Link> localmente.
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`hub-btn${activeTab === 'gallery' ? ' hub-btn-primary' : ''}`}
          onClick={() => setActiveTab('gallery')}
        >
          <Award size={16} /> {hubT(lang, 'tabGallery')} ({filteredItems.length})
        </button>
        <button
          type="button"
          className={`hub-btn${activeTab === 'average' ? ' hub-btn-primary' : ''}`}
          onClick={() => setActiveTab('average')}
        >
          <BarChart3 size={16} /> {hubT(lang, 'tabAverage')}
        </button>
      </div>

      {activeTab === 'gallery' ? (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <select className="hub-select" style={{ maxWidth: 210 }} value={category} onChange={(e) => setCategory(e.target.value as TierCategory | 'all')}>
              <option value="all">{hubT(lang, 'allCategories')}</option>
              <option value="general">{hubT(lang, 'catGeneral')}</option>
              <option value="pve">{hubT(lang, 'catPve')}</option>
              <option value="raid">{hubT(lang, 'catRaid')}</option>
              <option value="pvp">{hubT(lang, 'catPvp')}</option>
              <option value="beginner">{hubT(lang, 'catBeginner')}</option>
            </select>

            <select className="hub-select" style={{ maxWidth: 190 }} value={sortBy} onChange={(e) => setSortBy(e.target.value as 'votes' | 'recent')}>
              <option value="votes">{hubT(lang, 'sortVotes')}</option>
              <option value="recent">{hubT(lang, 'sortRecent')}</option>
            </select>
          </div>

          {loading ? (
            <p style={{ color: '#94a3b8' }}>{hubT(lang, 'loading')}</p>
          ) : filteredItems.length === 0 ? (
            <div className="hub-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ margin: '0 0 12px', color: '#94a3b8' }}>{hubT(lang, 'noTiers')}</p>
              <Link to="/tier-lists/criar" className="hub-btn hub-btn-primary">{hubT(lang, 'beFirstTier')}</Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 14 }}>
              {filteredItems.map((tl) => {
                const topHeroes = getTopHeroIds(tl.tiers as unknown as Record<string, unknown>).map((id) => HEROES_BY_ID.get(id)).filter((h): h is Hero => Boolean(h));
                return (
                  <Link key={tl.id} to={`/tier-lists/${tl.id}`} className="hub-card" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 16 }}>{tl.title}</h3>
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                          {hubT(lang, CATEGORY_LABEL_KEYS[tl.category])} · {tl.patch}
                        </div>
                      </div>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(245,196,81,0.14)', color: '#f5c451', padding: '4px 9px', borderRadius: 999, fontWeight: 700, fontSize: 12.5 }}>
                        <ThumbsUp size={13} /> {tl.upvotes_count}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 44 }}>
                      {topHeroes.length > 0 ? topHeroes.map((h) => (
                        <img key={h.id} src={h.portrait} alt={h.name} title={h.name} style={{ width: 42, height: 42, borderRadius: 7, objectFit: 'cover', border: '1px solid rgba(255,93,115,0.5)' }} />
                      )) : (
                        <span style={{ fontSize: 12, color: '#64748b' }}>{hubT(lang, 'noTierS')}</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8', marginTop: 'auto', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <span>{hubT(lang, 'byWord')} <strong style={{ color: '#e2e8f0' }}>{tl.profiles?.username ?? hubT(lang, 'playerFallback')}</strong></span>
                      <span>{new Date(tl.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(['general', 'pve', 'raid', 'pvp', 'beginner'] as TierCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`hub-btn${avgCategory === cat ? ' hub-btn-primary' : ''}`}
                  onClick={() => setAvgCategory(cat)}
                >
                  {hubT(lang, CATEGORY_LABEL_KEYS[cat])}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>
              {hubT(lang, 'avgBasedOn')} <strong>{communityAverage.listCount}</strong> {hubT(lang, 'avgListsSuffix')}
            </span>
          </div>

          {communityAverage.listCount === 0 ? (
            <div className="hub-card" style={{ textAlign: 'center', padding: 32 }}>
              <p style={{ margin: 0, color: '#94a3b8' }}>{hubT(lang, 'noAvgData')}</p>
            </div>
          ) : (
            TIER_KEYS.map((tk) => (
              <div key={tk} className="hub-tier-row">
                <div className="hub-tier-label" style={{ background: TIER_COLORS[tk] }}>{tk}</div>
                <div className="hub-tier-dropzone">
                  {communityAverage.grouped[tk].map((entry) => (
                    <Link
                      key={entry.hero.id}
                      to={`/personagens/${entry.hero.slug}`}
                      className="hub-hero-chip"
                      title={`${entry.hero.name} — Média ${entry.avgScore.toFixed(2)} (${entry.mentions} listas)`}
                    >
                      <img src={entry.hero.portrait} alt={entry.hero.name} loading="lazy" />
                      <span>{entry.hero.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
