import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Circle, Coins, Flame, Lock, Target, Trophy } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { computeRank } from '../data/wikiData';

interface UserProgress {
  posts_count: number;
  tier_lists_count: number;
  comments_count: number;
  likes_received: number;
  streak_days: number;
  xp: number;
  coins: number;
  shop_items_owned: number;
  rank_position: number;
  total_members: number;
  week_key: string;
  week_posts: number;
  week_tier_lists: number;
  week_comments: number;
  week_checkins: number;
  has_avatar: boolean;
  has_bio: boolean;
  has_handle: boolean;
  has_content: boolean;
  profile_checklist_claimed: boolean;
}

interface AchTier {
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  target: number;
  xp: number;
  coins: number;
}

interface AchRow {
  id: string;
  category: string;
  name_en: string;
  name_pt: string;
  name_es: string;
  metric: keyof UserProgress;
  tiers: AchTier[];
  is_secret: boolean;
}

const TXT = {
  en: {
    coins: 'Soul Coins',
    viewShop: 'View shop →',
    streak: 'Streak',
    days: 'days',
    ranking: 'Ranking',
    ofMembers: 'of',
    achievements: 'Achievements',
    viewAll: 'View all →',
    checklistTitle: 'Complete your profile',
    chkAvatar: 'Add a profile photo',
    chkBio: 'Write a short bio (5+ chars)',
    chkHandle: 'Add Roblox or Discord handle',
    chkContent: 'Publish your first post or tier list',
    claimChecklist: 'Claim +25 XP / +40 Coins',
    claimed: 'Claimed ✓',
    weeklyTitle: 'Weekly Quests',
    easy: 'EASY',
    medium: 'MEDIUM',
    hard: 'HARD',
    qComments: 'Help members with 3 comments',
    qPost: 'Publish 1 feed post',
    qTierOrCheckin: '1 tier list OR 5 check-ins',
    claim: 'Claim',
    almostTitle: 'Almost There'
  },
  pt: {
    coins: 'Soul Coins',
    viewShop: 'Ver loja →',
    streak: 'Sequência',
    days: 'dias',
    ranking: 'Ranking',
    ofMembers: 'de',
    achievements: 'Conquistas',
    viewAll: 'Ver todas →',
    checklistTitle: 'Complete seu perfil',
    chkAvatar: 'Adicione uma foto de perfil',
    chkBio: 'Escreva uma bio (5+ caracteres)',
    chkHandle: 'Informe nick do Roblox ou Discord',
    chkContent: 'Publique seu primeiro post ou tier list',
    claimChecklist: 'Resgatar +25 XP / +40 Coins',
    claimed: 'Resgatado ✓',
    weeklyTitle: 'Missões da Semana',
    easy: 'FÁCIL',
    medium: 'MÉDIA',
    hard: 'DIFÍCIL',
    qComments: 'Ajude membros com 3 comentários',
    qPost: 'Publique 1 post no Feed',
    qTierOrCheckin: '1 tier list OU 5 check-ins',
    claim: 'Resgatar',
    almostTitle: 'Quase lá'
  },
  es: {
    coins: 'Soul Coins',
    viewShop: 'Ver tienda →',
    streak: 'Racha',
    days: 'días',
    ranking: 'Ranking',
    ofMembers: 'de',
    achievements: 'Logros',
    viewAll: 'Ver todos →',
    checklistTitle: 'Completa tu perfil',
    chkAvatar: 'Añade una foto de perfil',
    chkBio: 'Escribe una bio (5+ caracteres)',
    chkHandle: 'Añade usuario de Roblox o Discord',
    chkContent: 'Publica tu primer post o tier list',
    claimChecklist: 'Reclamar +25 XP / +40 Coins',
    claimed: 'Reclamado ✓',
    weeklyTitle: 'Misiones Semanales',
    easy: 'FÁCIL',
    medium: 'MEDIA',
    hard: 'DIFÍCIL',
    qComments: 'Ayuda con 3 comentarios',
    qPost: 'Publica 1 post en el Feed',
    qTierOrCheckin: '1 tier list O 5 check-ins',
    claim: 'Reclamar',
    almostTitle: 'Casi listo'
  }
};

export function ProfileDashboardWidgets({ userId, isOwnProfile }: { userId: string; isOwnProfile: boolean }) {
  const { refreshProfile } = useAuth();
  const { lang } = useLang();
  const t = TXT[lang];

  const [prog, setProg] = useState<UserProgress | null>(null);
  const [achievements, setAchievements] = useState<AchRow[]>([]);
  const [claimedSet, setClaimedSet] = useState<Set<string>>(new Set());
  const [questClaimed, setQuestClaimed] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function loadAll() {
    if (!supabase) return;
    const [pRes, aRes, cRes] = await Promise.all([
      supabase.rpc('get_user_progress', { p_user_id: userId }),
      supabase.from('achievements').select('*').order('sort_order', { ascending: true }),
      supabase.from('user_achievement_claims').select('achievement_id, tier').eq('user_id', userId)
    ]);
    const pData = (pRes.data ?? null) as UserProgress | null;
    setProg(pData);
    setAchievements((aRes.data ?? []) as AchRow[]);
    setClaimedSet(new Set(((cRes.data ?? []) as { achievement_id: string; tier: string }[]).map((x) => `${x.achievement_id}:${x.tier}`)));

    if (isOwnProfile && pData?.week_key) {
      const { data: qData } = await supabase
        .from('weekly_quest_claims')
        .select('quest_id')
        .eq('user_id', userId)
        .eq('week_key', pData.week_key);
      setQuestClaimed(new Set(((qData ?? []) as { quest_id: string }[]).map((x) => x.quest_id)));
    }
  }

  useEffect(() => {
    void loadAll();
  }, [userId, isOwnProfile]);

  if (!prog) return null;

  const rank = computeRank(prog.xp);
  const totalTiers = achievements.reduce((acc, a) => acc + a.tiers.length, 0);
  const claimedCount = claimedSet.size;

  const checklistItems = [
    { done: prog.has_avatar, label: t.chkAvatar },
    { done: prog.has_bio, label: t.chkBio },
    { done: prog.has_handle, label: t.chkHandle },
    { done: prog.has_content, label: t.chkContent }
  ];
  const chkDone = checklistItems.filter((x) => x.done).length;

  const quests = [
    { id: 'q_comments', diff: t.easy, diffColor: '#34d399', label: t.qComments, val: prog.week_comments, target: 3, xp: 35, coins: 40 },
    { id: 'q_post', diff: t.medium, diffColor: '#38bdf8', label: t.qPost, val: prog.week_posts, target: 1, xp: 50, coins: 65 },
    { id: 'q_tier_or_checkin', diff: t.hard, diffColor: '#f5c451', label: t.qTierOrCheckin, val: Math.max(prog.week_tier_lists * 5, prog.week_checkins), target: 5, xp: 80, coins: 110 }
  ];

  // Top 3 almost-there achievements
  const almostList = achievements
    .filter((a) => !a.is_secret)
    .map((a) => {
      const val = Number(prog[a.metric] ?? 0);
      const nextTier = a.tiers.find((tr) => !claimedSet.has(`${a.id}:${tr.tier}`));
      if (!nextTier) return null;
      const pct = Math.min(100, Math.round((val / nextTier.target) * 100));
      return { ach: a, nextTier, val, pct };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  async function handleClaimChecklist() {
    if (!supabase) return;
    setBusy('checklist');
    const { data, error } = await supabase.rpc('claim_profile_checklist');
    setBusy(null);
    if (!error && data) {
      setToast('+25 XP · +40 Soul Coins!');
      await refreshProfile();
      await loadAll();
    }
  }

  async function handleClaimQuest(qId: string, xp: number, coins: number) {
    if (!supabase) return;
    setBusy(qId);
    const { error } = await supabase.rpc('claim_weekly_quest', { p_quest_id: qId });
    setBusy(null);
    if (!error) {
      setToast(`+${xp} XP · +${coins} Soul Coins!`);
      await refreshProfile();
      await loadAll();
    }
  }

  return (
    <div style={{ display: 'grid', gap: 14, marginBottom: 18 }}>
      {toast && (
        <div className="hub-banner-notice" style={{ margin: 0, borderColor: '#34d399', color: '#a7f3d0', background: 'rgba(52,211,153,0.12)' }}>
          ✓ {toast}
        </div>
      )}

      {/* XP Progress Bar */}
      <div className="hub-card" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, marginBottom: 6 }}>
          <span>
            <strong style={{ color: rank.color }}>Lv. {rank.level}</strong> · {prog.xp} XP
          </span>
          <span style={{ color: 'rgba(255,255,255,0.65)' }}>
            {rank.xpToNext > 0 ? `${prog.xp} / ${rank.nextXp} XP` : 'MAX'}
          </span>
        </div>
        <div style={{ height: 8, background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${rank.progressPct}%`, background: `linear-gradient(90deg, #009eec, ${rank.color})`, transition: 'width 0.3s ease' }} />
        </div>
      </div>

      {/* 4 Stat Tiles (EgoTV style) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <Link to="/loja" className="hub-card" style={{ padding: 14, textDecoration: 'none', color: 'inherit' }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Coins size={13} color="#f5c451" /> {t.coins}
          </div>
          <strong style={{ fontSize: 24, color: '#f5c451', display: 'block', marginTop: 2 }}>{prog.coins}</strong>
          <span style={{ fontSize: 11.5, color: '#009eec' }}>{t.viewShop}</span>
        </Link>

        <Link to="/ranking" className="hub-card" style={{ padding: 14, textDecoration: 'none', color: 'inherit' }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Flame size={13} color="#fb923c" /> {t.streak}
          </div>
          <strong style={{ fontSize: 24, color: '#fb923c', display: 'block', marginTop: 2 }}>{prog.streak_days}</strong>
          <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)' }}>{t.days}</span>
        </Link>

        <Link to="/ranking" className="hub-card" style={{ padding: 14, textDecoration: 'none', color: 'inherit' }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Trophy size={13} color="#38bdf8" /> {t.ranking}
          </div>
          <strong style={{ fontSize: 24, display: 'block', marginTop: 2 }}>#{prog.rank_position}</strong>
          <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)' }}>{t.ofMembers} {prog.total_members}</span>
        </Link>

        <Link to="/conquistas" className="hub-card" style={{ padding: 14, textDecoration: 'none', color: 'inherit' }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Award size={13} color="#c084fc" /> {t.achievements}
          </div>
          <strong style={{ fontSize: 24, color: '#c084fc', display: 'block', marginTop: 2 }}>{claimedCount}/{totalTiers}</strong>
          <span style={{ fontSize: 11.5, color: '#009eec' }}>{t.viewAll}</span>
        </Link>
      </div>

      {/* Owner Checklist */}
      {isOwnProfile && !prog.profile_checklist_claimed && (
        <div className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: 14.5 }}>{t.checklistTitle}</strong>
            <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.6)' }}>{chkDone}/4</span>
          </div>
          <div style={{ height: 5, background: '#1c1d21', marginBottom: 10, borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(chkDone / 4) * 100}%`, background: '#009eec' }} />
          </div>
          <div style={{ display: 'grid', gap: 6, marginBottom: chkDone === 4 ? 12 : 0 }}>
            {checklistItems.map((ci) => (
              <div key={ci.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: ci.done ? '#34d399' : 'rgba(255,255,255,0.68)' }}>
                {ci.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                <span>{ci.label}</span>
              </div>
            ))}
          </div>
          {chkDone === 4 && (
            <button type="button" className="hub-btn hub-btn-primary" disabled={busy === 'checklist'} onClick={() => void handleClaimChecklist()}>
              {t.claimChecklist}
            </button>
          )}
        </div>
      )}

      {/* Weekly Quests + Almost There */}
      {isOwnProfile && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          <div className="hub-card">
            <h3 style={{ margin: '0 0 12px', fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Target size={16} color="#009eec" /> {t.weeklyTitle}
            </h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {quests.map((q) => {
                const done = q.val >= q.target;
                const isClaimed = questClaimed.has(q.id);
                const pct = Math.min(100, Math.round((q.val / q.target) * 100));
                return (
                  <div key={q.id} style={{ background: '#1c1d21', border: '1px solid #33343a', padding: 10, borderRadius: 2 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>
                        {q.label}{' '}
                        <span style={{ fontSize: 10, color: q.diffColor, border: `1px solid ${q.diffColor}66`, padding: '1px 5px', borderRadius: 2, marginLeft: 4 }}>
                          {q.diff}
                        </span>
                      </span>
                      <span style={{ fontSize: 11.5, color: '#f5c451', whiteSpace: 'nowrap' }}>+{q.xp} XP · +{q.coins} 🪙</span>
                    </div>
                    <div style={{ height: 5, background: '#23242a', borderRadius: 2, overflow: 'hidden', marginBottom: 6 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: done ? '#34d399' : '#009eec' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                      <span style={{ color: 'rgba(255,255,255,0.6)' }}>{Math.min(q.val, q.target)}/{q.target}</span>
                      {isClaimed ? (
                        <span style={{ color: '#34d399', fontWeight: 700 }}>{t.claimed}</span>
                      ) : (
                        <button
                          type="button"
                          className={`hub-btn${done ? ' hub-btn-primary' : ''}`}
                          style={{ padding: '3px 9px', fontSize: 11.5 }}
                          disabled={!done || busy === q.id}
                          onClick={() => void handleClaimQuest(q.id, q.xp, q.coins)}
                        >
                          {t.claim}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hub-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Award size={16} color="#f5c451" /> {t.almostTitle}
              </h3>
              <Link to="/conquistas" style={{ fontSize: 12, color: '#009eec', textDecoration: 'none', fontWeight: 700 }}>{t.viewAll}</Link>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {almostList.map(({ ach, nextTier, val, pct }) => (
                <div key={ach.id} style={{ background: '#1c1d21', border: '1px solid #33343a', padding: 10, borderRadius: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Lock size={12} color="#94a3b8" />
                      {lang === 'pt' ? ach.name_pt : lang === 'es' ? ach.name_es : ach.name_en}
                    </strong>
                    <span style={{ fontSize: 11.5, color: '#f5c451' }}>+{nextTier.coins} 🪙</span>
                  </div>
                  <div style={{ height: 5, background: '#23242a', borderRadius: 2, overflow: 'hidden', marginBottom: 4 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: '#f5c451' }} />
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)' }}>
                    {Math.min(val, nextTier.target)}/{nextTier.target} ({nextTier.tier.toUpperCase()})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
