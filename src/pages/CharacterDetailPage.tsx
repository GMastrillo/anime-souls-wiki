import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Plus, ThumbsUp, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { findHeroByParam, HEROES_BY_ID } from '../data/wikiData';
import type { CommunityPostRow, Hero } from '../types/wiki';

export function CharacterDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useLang();
  const hero = slug ? findHeroByParam(slug) : undefined;

  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadCommunityPosts() {
      setLoadingPosts(true);
      if (!supabase || !hero) {
        setLoadingPosts(false);
        return;
      }
      const { data } = await supabase
        .from('community_posts')
        .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
        .contains('character_ids', [String(hero.id)])
        .order('upvotes_count', { ascending: false })
        .limit(5);

      if (!active) return;
      setPosts((data ?? []) as CommunityPostRow[]);
      setLoadingPosts(false);
    }
    void loadCommunityPosts();
    return () => { active = false; };
  }, [hero]);

  if (!hero) {
    return (
      <div className="hub-content">
        <div className="hub-card">
          <h2>Personagem não encontrado</h2>
          <Link to="/personagens" className="hub-btn">Voltar aos personagens</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="hub-content">
      <Link to="/personagens" className="hub-btn" style={{ marginBottom: 16 }}>
        <ArrowLeft size={15} /> {hubT(lang, 'backToChars')}
      </Link>

      <div className="hub-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginBottom: 20 }}>
        <div style={{ textAlign: 'center' }}>
          <img
            src={hero.art}
            alt={hero.name}
            style={{ width: '100%', maxWidth: 320, borderRadius: 2, border: '1px solid rgba(255,255,255,0.1)' }}
          />
          {hero.loreTitle && (
            <p style={{ margin: '10px 0 4px', fontWeight: 700, color: '#f5c451' }}>{hero.loreTitle}</p>
          )}
          {hero.lore && (
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>{hero.lore}</p>
          )}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 28 }}>{hero.name}</h1>
            <span style={{ background: 'rgba(245,196,81,0.16)', color: '#f5c451', padding: '4px 10px', borderRadius: 999, fontWeight: 800, fontSize: 12.5 }}>
              Tier {hero.communityTier}
            </span>
          </div>
          <p style={{ margin: '6px 0 16px', color: '#94a3b8', fontSize: 14 }}>
            {hero.displayRarity} · {hero.role} · {hero.element}
            {hero.firstElement ? ` (1º elemento: ${hero.firstElement})` : ''}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, marginBottom: 18 }}>
            <div style={{ background: '#1c1d21', padding: 10, borderRadius: 2 }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>HP Base</div>
              <strong style={{ fontSize: 16 }}>{hero.stats.health.base.toLocaleString('pt-BR')}</strong>
            </div>
            <div style={{ background: '#1c1d21', padding: 10, borderRadius: 2 }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>ATK Base</div>
              <strong style={{ fontSize: 16 }}>{hero.stats.attack.base.toLocaleString('pt-BR')}</strong>
            </div>
            <div style={{ background: '#1c1d21', padding: 10, borderRadius: 2 }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>DEF Base</div>
              <strong style={{ fontSize: 16 }}>{hero.stats.defense.base.toLocaleString('pt-BR')}</strong>
            </div>
            <div style={{ background: '#1c1d21', padding: 10, borderRadius: 2 }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Velocidade</div>
              <strong style={{ fontSize: 16 }}>{hero.stats.speed.base}</strong>
            </div>
            <div style={{ background: '#1c1d21', padding: 10, borderRadius: 2 }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Taxa Crítica</div>
              <strong style={{ fontSize: 16 }}>{hero.stats.critRate.base}%</strong>
            </div>
            <div style={{ background: '#1c1d21', padding: 10, borderRadius: 2 }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Dano Crítico</div>
              <strong style={{ fontSize: 16 }}>{hero.stats.critDamage.base}%</strong>
            </div>
          </div>

          <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>Habilidades</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {hero.skills.map((sk) => (
              <div key={sk.name} style={{ background: '#1c1d21', padding: 12, borderRadius: 2, borderLeft: '3px solid #009eec' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{sk.name}</strong>
                  <span style={{ fontSize: 11.5, color: '#009eec' }}>
                    {sk.kind}{sk.meta ? ` · ${sk.meta}` : ''}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.45 }}>{sk.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Integração com a Comunidade */}
      <section className="hub-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={18} color="#009eec" /> {hubT(lang, 'communityTipsTitle')}
          </h2>
          <Link to={`/comunidade?hero=${hero.id}`} className="hub-btn hub-btn-primary">
            <Plus size={15} /> {hubT(lang, 'publishWithHero')} {hero.name}
          </Link>
        </div>

        {loadingPosts ? (
          <p style={{ color: '#94a3b8' }}>{hubT(lang, 'loading')}</p>
        ) : posts.length === 0 ? (
          <p style={{ color: '#94a3b8', margin: 0 }}>
            {hubT(lang, 'noHeroTips')}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {posts.map((p) => {
              const teamHeroes = p.character_ids
                .map((cid) => HEROES_BY_ID.get(cid))
                .filter((h): h is Hero => Boolean(h));
              return (
                <article key={p.id} style={{ background: '#1c1d21', padding: 14, borderRadius: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: p.type === 'team' ? 'rgba(0,158,236,0.18)' : 'rgba(245,196,81,0.18)', color: p.type === 'team' ? '#009eec' : '#fde68a' }}>
                        {p.type === 'team' ? 'TIME' : 'DICA'}
                      </span>
                      <strong>{p.title}</strong>
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#f5c451', fontWeight: 700, fontSize: 13 }}>
                      <ThumbsUp size={13} /> {p.upvotes_count}
                    </span>
                  </div>
                  <p style={{ margin: '8px 0', fontSize: 13.5, color: '#cbd5e1', whiteSpace: 'pre-line' }}>{p.content}</p>
                  {teamHeroes.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                      <Users size={14} color="#94a3b8" />
                      {teamHeroes.map((th) => (
                        <Link key={th.id} to={`/personagens/${th.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#2c2d33', padding: '3px 7px', borderRadius: 6, textDecoration: 'none', color: '#e2e8f0', fontSize: 12 }}>
                          <img src={th.portrait} alt={th.name} style={{ width: 20, height: 20, borderRadius: 4, objectFit: 'cover' }} />
                          {th.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  <div style={{ marginTop: 8, fontSize: 12, color: '#94a3b8' }}>
                    Por{' '}
                    <Link to={`/perfil/${encodeURIComponent(p.profiles?.username ?? '')}`} style={{ color: '#009eec', textDecoration: 'none' }}>
                      {p.profiles?.username ?? 'Jogador'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
