import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, Lock, Shield, Trophy } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { computeRank, getTitleOption, LEVEL_MILESTONES, PROFILE_FRAMES } from '../data/wikiData';
import type { XpLeaderboardRow } from '../types/wiki';

type PeriodKey = '7' | '30' | 'all';

export function RankingPage() {
  const { profile: myProfile } = useAuth();
  const [period, setPeriod] = useState<PeriodKey>('7');
  const [rows, setRows] = useState<XpLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!supabase) {
        setLoading(false);
        return;
      }
      const periodDays = period === 'all' ? null : Number(period);
      const { data } = await supabase.rpc('get_xp_leaderboard', { period_days: periodDays });
      if (!active) return;
      setRows((data ?? []) as XpLeaderboardRow[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [period]);

  const myXp = myProfile?.xp ?? 0;
  const myRank = computeRank(myXp);

  return (
    <div className="hub-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={24} color="#f5c451" /> Ranking da Comunidade
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 13.5 }}>
            Suba de nível ajudando jogadores, publicando Tier Lists, Dicas e recebendo Likes.
          </p>
        </div>
        <button type="button" className="hub-btn" onClick={() => setShowHelp((v) => !v)}>
          <HelpCircle size={15} /> Como funcionam os pontos?
        </button>
      </div>

      {showHelp && (
        <div className="hub-card" style={{ marginBottom: 18, borderColor: 'rgba(56,189,248,0.35)' }}>
          <strong style={{ display: 'block', marginBottom: 8, color: '#7dd3fc' }}>Regras de XP (automáticas no servidor):</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, fontSize: 13, color: '#cbd5e1' }}>
            <div>• Publicar Tier List: <strong>+25 XP</strong></div>
            <div>• Publicar Dica ou Time: <strong>+15 XP</strong></div>
            <div>• Receber Like (post/lista/comentário): <strong>+10 XP</strong></div>
            <div>• Ajudar comentando no Feed: <strong>+5 XP</strong></div>
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#94a3b8' }}>
            A partir do <strong>Nível 4 (40 XP)</strong> você libera upload de foto de perfil e banner próprio, além de novos títulos e molduras!
          </p>
        </div>
      )}

      {/* Trilha de Níveis 1 a 9 (estilo Project Six) */}
      <section className="hub-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ position: 'relative' }}>
              <img
                src={myProfile?.avatar_url ?? '/portraits/001.jpg'}
                alt={myProfile?.username ?? 'Você'}
                style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${myRank.color}` }}
              />
              <span style={{ position: 'absolute', bottom: -2, right: -2, width: 24, height: 24, borderRadius: '50%', background: myRank.color, color: '#090c12', fontWeight: 900, fontSize: 12, display: 'grid', placeItems: 'center', border: '2px solid #141a26' }}>
                {myRank.level}
              </span>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{myProfile?.username ?? 'Visitante'}</div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>
                {myXp} XP acumulados · <strong style={{ color: myRank.color }}>{myRank.title}</strong>
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(245,196,81,0.14)', color: '#f5c451', padding: '5px 12px', borderRadius: 999, fontWeight: 800, fontSize: 13 }}>
              <Trophy size={14} /> Nível {myRank.level}
            </span>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
              {myRank.xpToNext > 0 ? `${myRank.xpToNext} pontos para subir de nível` : 'Nível máximo atingido!'}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
          {LEVEL_MILESTONES.map((m) => {
            const unlocked = myXp >= m.minXp;
            return (
              <div
                key={m.level}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: unlocked ? 'rgba(56,189,248,0.08)' : '#0e1320',
                  border: unlocked ? `1px solid ${m.color}` : '1px solid rgba(255,255,255,0.06)',
                  opacity: unlocked ? 1 : 0.65
                }}
              >
                <span style={{ width: 28, height: 28, borderRadius: '50%', background: unlocked ? m.color : 'rgba(255,255,255,0.08)', color: unlocked ? '#090c12' : '#94a3b8', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 12, flexShrink: 0 }}>
                  {unlocked ? m.level : <Lock size={13} />}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>Nível {m.level} · {m.title}</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{m.minXp} pontos</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filtros de Período */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {([
          { id: '7', label: '7 dias' },
          { id: '30', label: '30 dias' },
          { id: 'all', label: 'Período Total' }
        ] as { id: PeriodKey; label: string }[]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`hub-btn${period === tab.id ? ' hub-btn-primary' : ''}`}
            onClick={() => setPeriod(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista do Leaderboard */}
      <div className="hub-card" style={{ padding: 8 }}>
        {loading ? (
          <p style={{ padding: 14, color: '#94a3b8' }}>Carregando ranking...</p>
        ) : rows.length === 0 ? (
          <p style={{ padding: 18, textAlign: 'center', color: '#94a3b8' }}>Nenhum jogador pontuou neste período ainda.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {rows.map((r, idx) => {
              const pos = idx + 1;
              const medalColor = pos === 1 ? '#f5c451' : pos === 2 ? '#cbd5e1' : pos === 3 ? '#d97706' : '#475569';
              const rank = computeRank(r.total_xp);
              const title = getTitleOption(r.title_id);
              const frame = PROFILE_FRAMES.find((f) => f.id === r.frame_id) ?? PROFILE_FRAMES[0];

              return (
                <Link
                  key={r.id}
                  to={`/perfil/${encodeURIComponent(r.username)}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 10,
                    textDecoration: 'none',
                    color: 'inherit',
                    background: pos <= 3 ? 'rgba(255,255,255,0.03)' : 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: pos <= 3 ? medalColor : 'rgba(255,255,255,0.07)', color: pos <= 3 ? '#090c12' : '#cbd5e1', fontWeight: 900, fontSize: 13, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      {pos}
                    </span>
                    <img
                      src={r.avatar_url ?? '/portraits/001.jpg'}
                      alt={r.username}
                      style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: frame.previewStyle }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{r.username}</span>
                        {r.role !== 'user' && <Shield size={13} color="#38bdf8" />}
                        <span style={{ fontSize: 11, fontWeight: 700, color: title.color, background: 'rgba(255,255,255,0.06)', padding: '1px 7px', borderRadius: 999 }}>
                          {title.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>
                        Nível {rank.level} · {r.reputation} likes recebidos
                      </div>
                    </div>
                  </div>

                  <strong style={{ color: '#f5c451', fontSize: 15, whiteSpace: 'nowrap' }}>
                    +{r.period_xp} XP
                  </strong>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
