import { useEffect, useState } from 'react';
import { Award, Check, Coins, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

interface AchTier {
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  target: number;
  xp: number;
  coins: number;
}

interface AchievementRow {
  id: string;
  category: 'community' | 'streak' | 'collection' | 'progression' | 'secret';
  name_en: string;
  name_pt: string;
  name_es: string;
  desc_en: string;
  desc_pt: string;
  desc_es: string;
  metric: string;
  tiers: AchTier[];
  is_secret: boolean;
}

const TIER_COLORS: Record<string, string> = {
  bronze: '#d97706',
  silver: '#cbd5e1',
  gold: '#f5c451',
  platinum: '#38bdf8'
};

const LABELS = {
  en: {
    title: 'ACHIEVEMENTS',
    sub: 'Unlock Bronze → Platinum badges to earn bonus XP and Soul Coins.',
    all: 'All',
    community: 'Community',
    streak: 'Streak',
    collection: 'Collection',
    progression: 'Progression',
    secret: 'Secret',
    secretTitle: 'Secret Achievement',
    secretDesc: 'Keep participating in the Wiki to discover this achievement.',
    claim: 'Claim',
    claimed: 'Claimed',
    unlockedBy: 'of members unlocked'
  },
  pt: {
    title: 'CONQUISTAS',
    sub: 'Desbloqueie selos Bronze → Platina para ganhar XP e Soul Coins extras.',
    all: 'Todas',
    community: 'Comunidade',
    streak: 'Sequência',
    collection: 'Coleção',
    progression: 'Progressão',
    secret: 'Secreta',
    secretTitle: 'Conquista Secreta',
    secretDesc: 'Continue participando da Wiki para descobrir esta conquista.',
    claim: 'Resgatar',
    claimed: 'Resgatado',
    unlockedBy: 'dos membros têm'
  },
  es: {
    title: 'LOGROS',
    sub: 'Desbloquea insignias Bronce → Platino para ganar XP y Soul Coins extra.',
    all: 'Todos',
    community: 'Comunidad',
    streak: 'Racha',
    collection: 'Colección',
    progression: 'Progresión',
    secret: 'Secreto',
    secretTitle: 'Logro Secreto',
    secretDesc: 'Sigue participando en la Wiki para descubrir este logro.',
    claim: 'Reclamar',
    claimed: 'Reclamado',
    unlockedBy: 'de miembros lo tienen'
  }
};

export function AchievementsPage() {
  const { user, refreshProfile, openAuthModal } = useAuth();
  const { lang } = useLang();
  const t = LABELS[lang];

  const [items, setItems] = useState<AchievementRow[]>([]);
  const [prog, setProg] = useState<Record<string, number>>({});
  const [claimedSet, setClaimedSet] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<Record<string, number>>({});
  const [cat, setCat] = useState<string>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function loadAll() {
    if (!supabase) return;
    const [aRes, sRes] = await Promise.all([
      supabase.from('achievements').select('*').order('sort_order', { ascending: true }),
      supabase.rpc('get_achievement_stats')
    ]);
    setItems((aRes.data ?? []) as AchievementRow[]);
    const sMap: Record<string, number> = {};
    for (const row of (sRes.data ?? []) as { achievement_id: string; unlocked_count: number; total_profiles: number }[]) {
      sMap[row.achievement_id] = Math.round((Number(row.unlocked_count) / Math.max(1, Number(row.total_profiles))) * 100);
    }
    setStats(sMap);

    if (user) {
      const [pRes, cRes] = await Promise.all([
        supabase.rpc('get_user_progress', { p_user_id: user.id }),
        supabase.from('user_achievement_claims').select('achievement_id, tier').eq('user_id', user.id)
      ]);
      setProg((pRes.data ?? {}) as Record<string, number>);
      setClaimedSet(new Set(((cRes.data ?? []) as { achievement_id: string; tier: string }[]).map((x) => `${x.achievement_id}:${x.tier}`)));
    }
  }

  useEffect(() => {
    void loadAll();
  }, [user]);

  async function handleClaim(achId: string, tier: AchTier) {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    const key = `${achId}:${tier.tier}`;
    setBusyKey(key);
    const { error } = await supabase.rpc('claim_achievement_tier', { p_achievement_id: achId, p_tier: tier.tier });
    setBusyKey(null);
    if (!error) {
      setToast(`+${tier.xp} XP · +${tier.coins} Soul Coins!`);
      await refreshProfile();
      await loadAll();
    }
  }

  const visible = cat === 'all' ? items : items.filter((a) => a.category === cat);
  const totalTiers = items.reduce((acc, a) => acc + a.tiers.length, 0);

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{t.title}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>{t.sub}</p>
        </div>
        <span className="hub-btn" style={{ borderColor: '#c084fc', color: '#e9d5ff' }}>
          <Award size={15} /> {claimedSet.size} / {totalTiers}
        </span>
      </div>

      {toast && (
        <div className="hub-banner-notice" style={{ borderColor: '#34d399', color: '#a7f3d0', background: 'rgba(52,211,153,0.12)' }}>
          ✓ {toast}
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {(['all', 'community', 'streak', 'collection', 'progression', 'secret'] as const).map((c) => (
          <button key={c} type="button" className={`hub-btn${cat === c ? ' hub-btn-primary' : ''}`} onClick={() => setCat(c)}>
            {t[c]}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
        {visible.map((ach) => {
          const val = Number(prog[ach.metric] ?? 0);
          const anyClaimed = ach.tiers.some((tr) => claimedSet.has(`${ach.id}:${tr.tier}`));
          const hidden = ach.is_secret && !anyClaimed && val < ach.tiers[0].target;
          const name = hidden ? t.secretTitle : (lang === 'pt' ? ach.name_pt : lang === 'es' ? ach.name_es : ach.name_en);
          const desc = hidden ? t.secretDesc : (lang === 'pt' ? ach.desc_pt : lang === 'es' ? ach.desc_es : ach.desc_en);
          const nextTier = ach.tiers.find((tr) => !claimedSet.has(`${ach.id}:${tr.tier}`)) ?? ach.tiers[ach.tiers.length - 1];
          const pct = Math.min(100, Math.round((val / nextTier.target) * 100));

          return (
            <div key={ach.id} className="hub-card" style={{ background: '#1c1d21', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', color: '#009eec' }}>
                  {t[ach.category]}
                </span>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
                  {stats[ach.id] ?? 0}% {t.unlockedBy}
                </span>
              </div>

              <div>
                <h3 style={{ margin: '0 0 3px', fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {hidden ? <Lock size={14} color="#94a3b8" /> : <Award size={15} color="#f5c451" />}
                  {name}
                </h3>
                <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.65)' }}>{desc}</p>
              </div>

              {!hidden && (
                <>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'rgba(255,255,255,0.6)', marginBottom: 4 }}>
                      <span>{Math.min(val, nextTier.target)} / {nextTier.target}</span>
                      <span>{nextTier.tier.toUpperCase()}</span>
                    </div>
                    <div style={{ height: 6, background: '#23242a', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: TIER_COLORS[nextTier.tier] ?? '#009eec' }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto' }}>
                    {ach.tiers.map((tr) => {
                      const key = `${ach.id}:${tr.tier}`;
                      const isClaimed = claimedSet.has(key);
                      const ready = val >= tr.target && !isClaimed;
                      const col = TIER_COLORS[tr.tier] ?? '#94a3b8';

                      return isClaimed ? (
                        <span key={tr.tier} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700, padding: '3px 7px', borderRadius: 2, border: `1px solid ${col}`, color: col, background: 'rgba(255,255,255,0.04)' }}>
                          <Check size={11} /> {tr.tier.toUpperCase()}
                        </span>
                      ) : ready ? (
                        <button
                          key={tr.tier}
                          type="button"
                          className="hub-btn hub-btn-primary"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          disabled={busyKey === key}
                          onClick={() => void handleClaim(ach.id, tr)}
                        >
                          {t.claim} {tr.tier.toUpperCase()} (+{tr.coins} <Coins size={11} />)
                        </button>
                      ) : (
                        <span key={tr.tier} style={{ fontSize: 11, padding: '3px 7px', borderRadius: 2, border: '1px solid #33343a', color: 'rgba(255,255,255,0.45)' }}>
                          {tr.tier.toUpperCase()} ({tr.target})
                        </span>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
