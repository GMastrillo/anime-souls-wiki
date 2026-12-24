import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Shield, Sparkles, Trophy, UserCheck, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { computeRank, getTitleOption, PROFILE_BANNERS, PROFILE_FRAMES } from '../data/wikiData';
import type { Profile } from '../types/wiki';

export function MembersPage() {
  const { profile: myProfile, openAuthModal } = useAuth();
  const { lang } = useLang();
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'xp' | 'recent'>('xp');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!supabase) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .order(sortBy === 'xp' ? 'xp' : 'created_at', { ascending: false })
        .limit(120);
      if (!active) return;
      setMembers((data ?? []) as Profile[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [sortBy]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.username.toLowerCase().includes(q) ||
        (m.bio ?? '').toLowerCase().includes(q) ||
        getTitleOption(m.title_id).label.toLowerCase().includes(q)
    );
  }, [members, search]);

  const myRank = computeRank(myProfile?.xp ?? 0);

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'membersTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'membersSub')}
          </p>
        </div>
        <Link to="/ranking" className="hub-btn hub-btn-primary">
          <Trophy size={15} /> {hubT(lang, 'viewRanking')}
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 280px) minmax(0, 1fr)', gap: 18, alignItems: 'start' }} className="hub-members-layout">
        {/* Coluna Esquerda: Seu Perfil + Filtros */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="hub-card" style={{ textAlign: 'center', padding: 20 }}>
            {myProfile ? (
              <>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: 10 }}>
                  <img
                    src={myProfile.avatar_url ?? '/portraits/001.jpg'}
                    alt={myProfile.username}
                    style={{
                      width: 78,
                      height: 78,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: (PROFILE_FRAMES.find((f) => f.id === myProfile.frame_id) ?? PROFILE_FRAMES[0]).previewStyle
                    }}
                  />
                  <span style={{ position: 'absolute', bottom: 0, right: -2, width: 26, height: 26, borderRadius: '50%', background: myRank.color, color: '#090c12', fontWeight: 900, fontSize: 12, display: 'grid', placeItems: 'center', border: '2px solid #2c2d33' }}>
                    {myRank.level}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{myProfile.username}</div>
                <div style={{ fontSize: 12, color: getTitleOption(myProfile.title_id).color, marginTop: 2 }}>
                  {getTitleOption(myProfile.title_id).label} · {myProfile.xp} XP
                </div>
                <Link to={`/perfil/${encodeURIComponent(myProfile.username)}`} className="hub-btn hub-btn-primary" style={{ width: '100%', marginTop: 14 }}>
                  {hubT(lang, 'viewProfile')}
                </Link>
              </>
            ) : (
              <>
                <Users size={36} color="#009eec" style={{ marginBottom: 8 }} />
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Entre para aparecer aqui</div>
                <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#94a3b8' }}>
                  Ganhe XP ajudando membros, personalize banner, foto e desbloqueie títulos.
                </p>
                <button type="button" className="hub-btn hub-btn-primary" style={{ width: '100%' }} onClick={openAuthModal}>
                  {hubT(lang, 'signInNow')}
                </button>
              </>
            )}
          </div>

          <div className="hub-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: 14 }}>{hubT(lang, 'findMembers')}</strong>
            <input
              className="hub-input"
              placeholder={hubT(lang, 'searchMembersPh')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`hub-btn${sortBy === 'xp' ? ' hub-btn-primary' : ''}`}
                style={{ flex: 1, padding: '7px 10px', fontSize: 12.5 }}
                onClick={() => setSortBy('xp')}
              >
                <Sparkles size={13} /> {hubT(lang, 'sortXp')}
              </button>
              <button
                type="button"
                className={`hub-btn${sortBy === 'recent' ? ' hub-btn-primary' : ''}`}
                style={{ flex: 1, padding: '7px 10px', fontSize: 12.5 }}
                onClick={() => setSortBy('recent')}
              >
                <Clock size={13} /> {hubT(lang, 'sortNewest')}
              </button>
            </div>
          </div>
        </aside>

        {/* Coluna Direita: Grade de Membros */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{hubT(lang, 'allMembers')}</h2>
            <span style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 9px', borderRadius: 999, fontSize: 12.5, color: '#cbd5e1', fontWeight: 700 }}>
              {filtered.length}
            </span>
          </div>

          {loading ? (
            <p style={{ color: '#94a3b8' }}>Carregando membros...</p>
          ) : filtered.length === 0 ? (
            <div className="hub-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ margin: 0, color: '#94a3b8' }}>Nenhum membro encontrado ainda. Faça login para ser o primeiro!</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14 }}>
              {filtered.map((m) => {
                const rank = computeRank(m.xp);
                const title = getTitleOption(m.title_id);
                const banner = PROFILE_BANNERS.find((b) => b.id === m.banner_id) ?? PROFILE_BANNERS[0];
                const frame = PROFILE_FRAMES.find((f) => f.id === m.frame_id) ?? PROFILE_FRAMES[0];
                const bannerBg = m.custom_banner_url
                  ? `url(${m.custom_banner_url}) center/cover no-repeat`
                  : banner.previewStyle;

                return (
                  <div key={m.id} className="hub-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: 58, background: bannerBg }} />
                    <div style={{ padding: '0 14px 16px', marginTop: -30, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                      <div style={{ position: 'relative' }}>
                        <img
                          src={m.avatar_url ?? '/portraits/001.jpg'}
                          alt={m.username}
                          style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: frame.previewStyle, background: '#1c1d21' }}
                        />
                        <span style={{ position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: '50%', background: rank.color, color: '#090c12', fontWeight: 900, fontSize: 11, display: 'grid', placeItems: 'center', border: '2px solid #2c2d33' }}>
                          {rank.level}
                        </span>
                      </div>

                      <div style={{ marginTop: 8, fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 4 }}>
                        {m.username}
                        {m.role !== 'user' && <Shield size={13} color="#009eec" />}
                      </div>

                      <span style={{ marginTop: 3, fontSize: 11.5, fontWeight: 700, color: title.color }}>
                        {title.label}
                      </span>

                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                        {m.xp} XP · {m.reputation} likes
                      </div>

                      <Link
                        to={`/perfil/${encodeURIComponent(m.username)}`}
                        className="hub-btn"
                        style={{ width: '100%', marginTop: 'auto', paddingTop: 8, paddingBottom: 8, fontSize: 12.5 }}
                      >
                        <UserCheck size={14} /> {hubT(lang, 'viewProfile')}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
