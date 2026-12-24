import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BarChart3, Plus, ThumbsUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import {
  CATEGORY_LABELS,
  HEROES_BY_ID,
  TIER_COLORS,
  TIER_KEYS,
  TIER_WEIGHTS
} from '../data/wikiData';
import type { Hero, TierCategory, TierKey, TierListRow } from '../types/wiki';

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
  const [avgCategory, setAvgCategory] = useState<TierCategory>('pve');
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
        .select('*, profiles(username, avatar_url, role, frame_id)')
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
      for (const tk of TIER_KEYS) {
        const ids = tl.tiers?.[tk] ?? [];
        for (const hid of ids) {
          const cur = acc.get(hid) ?? { weightedSum: 0, totalWeight: 0, mentions: 0 };
          cur.weightedSum += TIER_WEIGHTS[tk] * listWeight;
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
            <select
              className="hub-select"
              style={{ maxWidth: 210 }}
              value={category}
              onChange={(e) => setCategory(e.target.value as TierCategory | 'all')}
            >
              <option value="all">Todas as categorias</option>
              <option value="pve">PvE / História</option>
              <option value="raid">Raid / Boss</option>
              <option value="pvp">PvP / Arena</option>
              <option value="beginner">Iniciantes</option>
            </select>

            <select
              className="hub-select"
              style={{ maxWidth: 190 }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'votes' | 'recent')}
            >
              <option value="votes">Mais votadas</option>
              <option value="recent">Mais recentes</option>
            </select>
          </div>

          {loading ? (
            <p style={{ color: '#94a3b8' }}>Carregando Tier Lists...</p>
          ) : filteredItems.length === 0 ? (
            <div className="hub-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ margin: '0 0 12px', color: '#94a3b8' }}>Nenhuma Tier List publicada nesta categoria ainda.</p>
              <Link to="/tier-lists/criar" className="hub-btn hub-btn-primary">Seja o primeiro a publicar</Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 14 }}>
              {filteredItems.map((tl) => {
                const topHeroes = (tl.tiers?.S ?? []).slice(0, 6).map((id) => HEROES_BY_ID.get(id)).filter((h): h is Hero => Boolean(h));
                return (
                  <Link key={tl.id} to={`/tier-lists/${tl.id}`} className="hub-card" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 16 }}>{tl.title}</h3>
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                          {CATEGORY_LABELS[tl.category]} · {tl.patch}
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
                        <span style={{ fontSize: 12, color: '#64748b' }}>Sem heróis no Tier S</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8', marginTop: 'auto', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <span>Por <strong style={{ color: '#e2e8f0' }}>{tl.profiles?.username ?? 'Jogador'}</strong></span>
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
              {(['pve', 'raid', 'pvp', 'beginner'] as TierCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`hub-btn${avgCategory === cat ? ' hub-btn-primary' : ''}`}
                  onClick={() => setAvgCategory(cat)}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>
              Baseado em <strong>{communityAverage.listCount}</strong> Tier Lists publicadas (S=5, A=4, B=3, C=2, D=1)
            </span>
          </div>

          {communityAverage.listCount === 0 ? (
            <div className="hub-card" style={{ textAlign: 'center', padding: 32 }}>
              <p style={{ margin: 0, color: '#94a3b8' }}>Ainda não há Tier Lists publicadas em {CATEGORY_LABELS[avgCategory]} para calcular a média.</p>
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
