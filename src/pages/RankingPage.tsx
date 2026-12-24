import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, Lock, Shield, Trophy } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { computeRank, getTitleOption, LEVEL_MILESTONES, PROFILE_FRAMES } from '../data/wikiData';
import type { XpLeaderboardRow } from '../types/wiki';

type PeriodKey = '7' | '30' | 'all';

export function RankingPage() {
  const { profile: myProfile } = useAuth();
  const { lang } = useLang();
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
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'rankingTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'rankingSub')}
          </p>
        </div>
        <button type="button" className="hub-btn" onClick={() => setShowHelp((v) => !v)}>
          <HelpCircle size={15} /> {hubT(lang, 'howPointsWork')}
        </button>
      </div>

      {showHelp && (
        <div className="hub-card" style={{ marginBottom: 18, borderColor: 'rgba(0,158,236,0.4)' }}>
          <strong style={{ display: 'block', marginBottom: 8, color: '#009eec' }}>{hubT(lang, 'pointsRulesTitle')}</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
            <div>• {hubT(lang, 'ruleTier')}</div>
            <div>• {hubT(lang, 'rulePost')}</div>
            <div>• {hubT(lang, 'ruleLike')}</div>
            <div>• {hubT(lang, 'ruleComment')}</div>
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'rgba(255,255,255,0.6)' }}>
            {hubT(lang, 'ruleUploadNote')}
          </p>
        </div>
      )}

      <section className="hub-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ position: 'relative' }}>
              <img
                src={myProfile?.avatar_url ?? '/portraits/001.jpg'}
                alt={myProfile?.username ?? ''}
                style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${myRank.color}` }}
              />
              <span style={{ position: 'absolute', bottom: -2, right: -2, width: 24, height: 24, borderRadius: '50%', background: myRank.color, color: '#111318', fontWeight: 900, fontSize: 12, display: 'grid', placeItems: 'center', border: '2px solid #2c2d33' }}>
                {myRank.level}
              </span>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{myProfile?.username ?? hubT(lang, 'playerFallback')}</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.68)' }}>
                {myXp} {hubT(lang, 'totalXpLabel')} · <strong style={{ color: myRank.color }}>{hubT(lang, myRank.titleKey)}</strong>
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(245,196,81,0.14)', color: '#f5c451', padding: '5px 12px', borderRadius: 2, fontWeight: 800, fontSize: 13 }}>
              <Trophy size={14} /> {hubT(lang, 'levelShort')} {myRank.level}
            </span>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>
              {myRank.xpToNext > 0 ? `${myRank.xpToNext} ${hubT(lang, 'pointsToNext')}` : hubT(lang, 'maxLevel')}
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
                  borderRadius: 2,
                  background: unlocked ? 'rgba(0,158,236,0.09)' : '#1c1d21',
                  border: unlocked ? `1px solid ${m.color}` : '1px solid #33343a',
                  opacity: unlocked ? 1 : 0.65
                }}
              >
                <span style={{ width: 28, height: 28, borderRadius: '50%', background: unlocked ? m.color : 'rgba(255,255,255,0.08)', color: unlocked ? '#111318' : '#94a3b8', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 12, flexShrink: 0 }}>
                  {unlocked ? m.level : <Lock size={13} />}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{hubT(lang, 'levelShort')} {m.level} · {hubT(lang, m.titleKey)}</div>
                  <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>{m.minXp} {hubT(lang, 'pointsWord')}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {([
          { id: '7', label: hubT(lang, 'period7') },
          { id: '30', label: hubT(lang, 'period30') },
          { id: 'all', label: hubT(lang, 'periodAll') }
        ] as { id: PeriodKey; label: string }[]).map((tab) => (
          <button key={tab.id} type="button" className={`hub-btn${period === tab.id ? ' hub-btn-primary' : ''}`} onClick={() => setPeriod(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="hub-card" style={{ padding: 8 }}>
        {loading ? (
          <p style={{ padding: 14, color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'loading')}</p>
        ) : rows.length === 0 ? (
          <p style={{ padding: 18, textAlign: 'center', color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'noRankingData')}</p>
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
                    borderRadius: 2,
                    textDecoration: 'none',
                    color: 'inherit',
                    background: pos <= 3 ? 'rgba(255,255,255,0.03)' : 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: pos <= 3 ? medalColor : 'rgba(255,255,255,0.07)', color: pos <= 3 ? '#111318' : '#cbd5e1', fontWeight: 900, fontSize: 13, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      {pos}
                    </span>
                    <img src={r.avatar_url ?? '/portraits/001.jpg'} alt={r.username} style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: frame.previewStyle }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>{r.username}</span>
                        {r.role !== 'user' && <Shield size={13} color="#009eec" />}
                        <span style={{ fontSize: 11, fontWeight: 700, color: title.color, background: 'rgba(255,255,255,0.06)', padding: '1px 7px', borderRadius: 2 }}>
                          {hubT(lang, title.labelKey)}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                        {hubT(lang, 'levelShort')} {rank.level} · {r.reputation} {hubT(lang, 'likesReceived')}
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
