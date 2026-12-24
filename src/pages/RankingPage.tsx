import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Coins, Flame, HelpCircle, Lock, Shield, ShoppingBag, Trophy } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { computeRank, getTitleOption, LEVEL_MILESTONES, PROFILE_FRAMES } from '../data/wikiData';
import type { XpLeaderboardRow } from '../types/wiki';

type PeriodKey = '7' | '30' | 'all';

const EXTRA_LABELS = {
  en: {
    shopBtn: 'Soul Shop',
    checkinBtn: 'Daily Check-in (+15 XP / +30 Coins)',
    checkedIn: 'Checked in today',
    streak: 'day streak',
    capsNote: 'Anti-cheat: Max 2 rewarded tier lists/day, 3 posts/day, 10 comments/day. Self-likes blocked. Deleting content automatically removes all XP & Coins earned from it.',
    podiumTitle: 'Top 3 Leaders',
    coinsWord: 'Coins'
  },
  pt: {
    shopBtn: 'Soul Shop',
    checkinBtn: 'Check-in Diário (+15 XP / +30 Coins)',
    checkedIn: 'Check-in feito hoje',
    streak: 'dias seguidos',
    capsNote: 'Anti-trapaça: Máx. 2 tier lists/dia, 3 posts/dia e 10 comentários/dia com recompensa. Auto-like bloqueado. Excluir conteúdo remove todo o XP e Coins ganhos nele.',
    podiumTitle: 'Pódio Top 3',
    coinsWord: 'Coins'
  },
  es: {
    shopBtn: 'Soul Shop',
    checkinBtn: 'Check-in Diario (+15 XP / +30 Coins)',
    checkedIn: 'Check-in hecho hoy',
    streak: 'días seguidos',
    capsNote: 'Anti-trampa: Máx. 2 tier lists/día, 3 posts/día y 10 comentarios/día con recompensa. Auto-like bloqueado. Borrar contenido elimina todo el XP y Coins ganados.',
    podiumTitle: 'Podio Top 3',
    coinsWord: 'Coins'
  }
};

export function RankingPage() {
  const { user, profile: myProfile, refreshProfile, openAuthModal } = useAuth();
  const { lang } = useLang();
  const xt = EXTRA_LABELS[lang];
  const [period, setPeriod] = useState<PeriodKey>('7');
  const [rows, setRows] = useState<XpLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errToast, setErrToast] = useState<string | null>(null);

  async function loadLeaderboard(p: PeriodKey) {
    setLoading(true);
    if (!supabase) {
      setLoading(false);
      return;
    }
    const periodDays = p === 'all' ? null : Number(p);
    const { data } = await supabase.rpc('get_xp_leaderboard', { period_days: periodDays });
    setRows((data ?? []) as XpLeaderboardRow[]);
    setLoading(false);
  }

  useEffect(() => {
    void loadLeaderboard(period);
  }, [period]);

  const myXp = myProfile?.xp ?? 0;
  const myCoins = myProfile?.coins ?? 0;
  const myStreak = myProfile?.streak_days ?? 0;
  const myRank = computeRank(myXp);

  const todayUtc = new Date().toISOString().slice(0, 10);
  const checkedInToday = Boolean(myProfile?.last_checkin_at && myProfile.last_checkin_at.slice(0, 10) === todayUtc);

  async function handleCheckin() {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    setCheckingIn(true);
    setToast(null);
    setErrToast(null);
    const { data, error } = await supabase.rpc('claim_daily_checkin');
    setCheckingIn(false);
    if (error) {
      setErrToast(error.message);
      return;
    }
    const res = data as { xp_gained: number; coins_gained: number; bonus_coins: number; streak_days: number } | null;
    if (res) {
      setToast(`+${res.xp_gained} XP · +${res.coins_gained} Soul Coins (${res.streak_days} ${xt.streak})${res.bonus_coins ? ` · Bonus +${res.bonus_coins}!` : ''}`);
    }
    await refreshProfile();
    await loadLeaderboard(period);
  }

  const top3 = rows.slice(0, 3);
  const podiumOrder = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'rankingTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'rankingSub')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/loja" className="hub-btn hub-btn-primary">
            <ShoppingBag size={15} /> {xt.shopBtn}
          </Link>
          <button type="button" className="hub-btn" onClick={() => setShowHelp((v) => !v)}>
            <HelpCircle size={15} /> {hubT(lang, 'howPointsWork')}
          </button>
        </div>
      </div>

      {toast && (
        <div className="hub-banner-notice" style={{ borderColor: '#34d399', color: '#a7f3d0', background: 'rgba(52,211,153,0.12)' }}>
          {toast}
        </div>
      )}
      {errToast && (
        <div className="hub-banner-notice" style={{ borderColor: '#ef4444', color: '#fecaca', background: 'rgba(239,68,68,0.14)' }}>
          {errToast}
        </div>
      )}

      {showHelp && (
        <div className="hub-card" style={{ marginBottom: 18, borderColor: 'rgba(0,158,236,0.4)' }}>
          <strong style={{ display: 'block', marginBottom: 8, color: '#009eec' }}>{hubT(lang, 'pointsRulesTitle')}</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
            <div>• Daily Check-in: +15 XP / +30 Coins</div>
            <div>• Tier List: +35 XP / +50 Coins (max 2/day)</div>
            <div>• Feed Post: +20 XP / +30 Coins (max 3/day)</div>
            <div>• Comment: +8 XP / +10 Coins (max 10/day)</div>
            <div>• Like Received: +10 XP / +15 Coins</div>
            <div>• 7-Day Streak Bonus: +50 Coins</div>
          </div>
          <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#fca5a5' }}>
            {xt.capsNote}
          </p>
        </div>
      )}

      {/* Player Card with XP bar, Soul Coins & Daily Check-in */}
      <section className="hub-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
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
              <div style={{ fontWeight: 800, fontSize: 19, color: myProfile?.nick_color ?? '#fff' }}>
                {myProfile?.username ?? hubT(lang, 'playerFallback')}
              </div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.68)', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span>{myXp} {hubT(lang, 'totalXpLabel')}</span>
                <strong style={{ color: myRank.color }}>{hubT(lang, myRank.titleKey)}</strong>
                <span style={{ color: '#f5c451', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Coins size={13} /> {myCoins} {xt.coinsWord}
                </span>
                {myStreak > 0 && (
                  <span style={{ color: '#fb923c', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Flame size={13} /> {myStreak} {xt.streak}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={`hub-btn${checkedInToday ? '' : ' hub-btn-primary'}`}
              disabled={checkingIn || checkedInToday}
              onClick={() => void handleCheckin()}
            >
              <CalendarCheck size={15} /> {checkedInToday ? xt.checkedIn : xt.checkinBtn}
            </button>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(245,196,81,0.14)', color: '#f5c451', padding: '7px 12px', borderRadius: 2, fontWeight: 800, fontSize: 13 }}>
              <Trophy size={14} /> {hubT(lang, 'levelShort')} {myRank.level}
            </span>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 5 }}>
            <span>{myRank.progressPct}%</span>
            <span>{myRank.xpToNext > 0 ? `${myRank.xpToNext} ${hubT(lang, 'pointsToNext')}` : hubT(lang, 'maxLevel')}</span>
          </div>
          <div style={{ height: 10, background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${myRank.progressPct}%`, background: `linear-gradient(90deg, #009eec, ${myRank.color})`, transition: 'width 0.3s ease' }} />
          </div>
        </div>

        {/* 15-Level Roadmap */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
          {LEVEL_MILESTONES.map((m) => {
            const unlocked = myXp >= m.minXp;
            return (
              <div
                key={m.level}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 2,
                  background: unlocked ? 'rgba(0,158,236,0.09)' : '#1c1d21',
                  border: unlocked ? `1px solid ${m.color}` : '1px solid #33343a',
                  opacity: unlocked ? 1 : 0.62
                }}
              >
                <span style={{ width: 24, height: 24, borderRadius: '50%', background: unlocked ? m.color : 'rgba(255,255,255,0.08)', color: unlocked ? '#111318' : '#94a3b8', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 11, flexShrink: 0 }}>
                  {unlocked ? m.level : <Lock size={12} />}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5 }}>{hubT(lang, 'levelShort')} {m.level}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)' }}>{m.minXp} XP</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top 3 Podium */}
      {!loading && top3.length >= 2 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${podiumOrder.length}, minmax(0, 1fr))`, gap: 10, alignItems: 'end' }}>
            {podiumOrder.map((r) => {
              const rankIdx = top3.findIndex((x) => x.id === r.id) + 1;
              const color = rankIdx === 1 ? '#f5c451' : rankIdx === 2 ? '#cbd5e1' : '#d97706';
              const frame = PROFILE_FRAMES.find((f) => f.id === r.frame_id) ?? PROFILE_FRAMES[0];
              return (
                <Link
                  key={r.id}
                  to={`/perfil/${encodeURIComponent(r.username)}`}
                  className="hub-card"
                  style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    textAlign: 'center',
                    borderTop: `3px solid ${color}`,
                    padding: rankIdx === 1 ? '20px 10px' : '14px 10px',
                    background: rankIdx === 1 ? 'rgba(245,196,81,0.08)' : '#1c1d21'
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: rankIdx === 1 ? 18 : 14, color, marginBottom: 6 }}>#{rankIdx}</div>
                  <img
                    src={r.avatar_url ?? '/portraits/001.jpg'}
                    alt={r.username}
                    style={{ width: rankIdx === 1 ? 60 : 46, height: rankIdx === 1 ? 60 : 46, borderRadius: '50%', objectFit: 'cover', border: frame.previewStyle, margin: '0 auto 6px', display: 'block' }}
                  />
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: r.nick_color ?? '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.username}</div>
                  <div style={{ color: '#f5c451', fontWeight: 800, fontSize: 12.5, marginTop: 2 }}>+{r.period_xp} XP</div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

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
                        <span style={{ color: r.nick_color ?? '#fff' }}>{r.username}</span>
                        {r.role !== 'user' && <Shield size={13} color="#009eec" />}
                        <span style={{ fontSize: 11, fontWeight: 700, color: title.color, background: 'rgba(255,255,255,0.06)', padding: '1px 7px', borderRadius: 2 }}>
                          {hubT(lang, title.labelKey)}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                        {hubT(lang, 'levelShort')} {rank.level} · {r.reputation} {hubT(lang, 'likesReceived')}
                        {typeof r.coins === 'number' ? ` · 🪙 ${r.coins}` : ''}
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
