import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Ban,
  CheckCircle2,
  Flag,
  History,
  Megaphone,
  MessageSquare,
  Pin,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  XCircle
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { computeRank, PROFILE_TITLES } from '../data/wikiData';
import type {
  AuditLogRow,
  ChatMessageRow,
  CommunityPostRow,
  Profile,
  ReportRow,
  SiteAnnouncementRow,
  TierListRow,
  UserRole
} from '../types/wiki';

type AdminTab = 'users' | 'announcements' | 'chat' | 'reports' | 'content' | 'logs';

export function AdminPage() {
  const { user, isAdmin, isStaff, loading: authLoading } = useAuth();
  const { lang } = useLang();

  const [tab, setTab] = useState<AdminTab>('users');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [tierLists, setTierLists] = useState<TierListRow[]>([]);
  const [chatMsgs, setChatMsgs] = useState<ChatMessageRow[]>([]);
  const [announcements, setAnnouncements] = useState<SiteAnnouncementRow[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);

  const [search, setSearch] = useState('');
  const [chatRoomFilter, setChatRoomFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Announcement composer
  const [annMessage, setAnnMessage] = useState('');
  const [annKind, setAnnKind] = useState<'info' | 'event' | 'warning'>('event');
  const [annLink, setAnnLink] = useState('');

  useEffect(() => {
    if (!isStaff || !supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    async function loadAll() {
      if (!supabase) return;
      setLoading(true);
      const [pRes, rRes, postRes, tlRes, cRes, aRes, lRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('community_posts').select('*, profiles(username, avatar_url, role, frame_id, title_id)').order('created_at', { ascending: false }).limit(50),
        supabase.from('tier_lists').select('*, profiles(username, avatar_url, role, frame_id, title_id)').order('created_at', { ascending: false }).limit(50),
        supabase.from('chat_messages').select('*, profiles(username, avatar_url, role, frame_id, title_id)').order('created_at', { ascending: false }).limit(60),
        supabase.from('site_announcements').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('admin_audit_logs').select('*, profiles(username)').order('created_at', { ascending: false }).limit(80)
      ]);
      if (!active) return;
      setProfiles((pRes.data ?? []) as Profile[]);
      setReports((rRes.data ?? []) as ReportRow[]);
      setPosts((postRes.data ?? []) as CommunityPostRow[]);
      setTierLists((tlRes.data ?? []) as TierListRow[]);
      setChatMsgs((cRes.data ?? []) as ChatMessageRow[]);
      setAnnouncements((aRes.data ?? []) as SiteAnnouncementRow[]);
      setLogs((lRes.data ?? []) as AuditLogRow[]);
      setLoading(false);
    }
    void loadAll();
    return () => { active = false; };
  }, [isStaff]);

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) => p.username.toLowerCase().includes(q) || p.role.includes(q));
  }, [profiles, search]);

  const filteredChat = useMemo(() => {
    if (chatRoomFilter === 'all') return chatMsgs;
    return chatMsgs.filter((m) => m.room === chatRoomFilter);
  }, [chatMsgs, chatRoomFilter]);

  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  async function refreshLogs() {
    if (!supabase) return;
    const { data } = await supabase.from('admin_audit_logs').select('*, profiles(username)').order('created_at', { ascending: false }).limit(80);
    setLogs((data ?? []) as AuditLogRow[]);
  }

  async function handleRoleChange(target: Profile, nextRole: UserRole) {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase.rpc('admin_set_user_role', { target_user_id: target.id, new_role: nextRole });
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === target.id ? { ...p, role: nextRole } : p)));
    setStatusMsg(`${target.username} → ${nextRole.toUpperCase()}`);
    void refreshLogs();
  }

  async function handleAddCoins(target: Profile, delta: number) {
    if (!supabase || !isAdmin) return;
    const { data, error } = await supabase.rpc('admin_add_coins', { target_user_id: target.id, amount: delta });
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    const nextCoins = Number(data ?? Math.max(0, (target.coins ?? 0) + delta));
    setProfiles((prev) => prev.map((p) => (p.id === target.id ? { ...p, coins: nextCoins } : p)));
    setStatusMsg(`${target.username}: ${delta > 0 ? '+' : ''}${delta} Coins (saldo: ${nextCoins})`);
    void refreshLogs();
  }

  async function handleCustomCoins(target: Profile) {
    const raw = window.prompt(`Amount of Soul Coins for ${target.username} (use negative to remove):`, '100');
    if (raw === null) return;
    const amount = Number.parseInt(raw.trim(), 10);
    if (!Number.isFinite(amount) || amount === 0) {
      setStatusMsg('Invalid coin amount.');
      return;
    }
    await handleAddCoins(target, amount);
  }

  async function handleTitleChange(target: Profile, nextTitle: string) {
    if (!supabase || !isStaff) return;
    const { error } = await supabase.rpc('admin_set_title', { target_user_id: target.id, new_title: nextTitle });
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === target.id ? { ...p, title_id: nextTitle } : p)));
    setStatusMsg(`${target.username}: title → ${nextTitle}`);
    void refreshLogs();
  }

  async function handleBan(target: Profile, hours: number) {
    if (!supabase || !isStaff) return;
    const reason = hours === 0 ? '' : (window.prompt(`Reason for ${target.username}:`) ?? 'Moderation action');
    const { data, error } = await supabase.rpc('admin_set_ban', {
      target_user_id: target.id,
      duration_hours: hours,
      reason
    });
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === target.id ? { ...p, banned_until: (data as string | null) ?? null, ban_reason: reason } : p)));
    setStatusMsg(hours === 0 ? `${target.username} unbanned.` : `${target.username} muted/banned.`);
    void refreshLogs();
  }

  async function removeBannerFile(url: string | null) {
    if (!supabase || !url) return;
    const marker = '/storage/v1/object/public/profile-media/';
    const idx = url.indexOf(marker);
    if (idx === -1) return;
    const path = decodeURIComponent(url.slice(idx + marker.length).split(/[?#]/)[0]);
    if (!path) return;
    await supabase.storage.from('profile-media').remove([path]);
  }

  async function clearCustomBanner(targetId: string, currentUrl: string | null, username?: string): Promise<boolean> {
    if (!supabase || !isStaff) return false;
    const { data: oldUrl, error } = await supabase.rpc('admin_clear_custom_banner', { target_user_id: targetId });
    if (error) {
      setStatusMsg(error.message);
      return false;
    }
    await removeBannerFile((oldUrl as string | null) ?? currentUrl);
    setProfiles((prev) => prev.map((p) => (p.id === targetId ? { ...p, custom_banner_url: null } : p)));
    setStatusMsg(username ? `Removed custom banner from ${username}.` : 'Custom banner removed.');
    void refreshLogs();
    return true;
  }

  async function handleClearCustomBanner(target: Profile) {
    if (!isStaff) return;
    if (!window.confirm(`Remove custom banner from ${target.username}?`)) return;
    await clearCustomBanner(target.id, target.custom_banner_url, target.username);
  }

  async function handleCreateAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || annMessage.trim().length < 3) return;
    const { data, error } = await supabase
      .from('site_announcements')
      .insert({
        message: annMessage.trim(),
        kind: annKind,
        link_url: annLink.trim() || null,
        is_active: true,
        created_by: user.id
      })
      .select('*')
      .single();
    if (error || !data) {
      setStatusMsg(error?.message ?? 'Error creating announcement.');
      return;
    }
    setAnnouncements((prev) => [data as SiteAnnouncementRow, ...prev]);
    setAnnMessage('');
    setAnnLink('');
    setStatusMsg('Global announcement published!');
  }

  async function toggleAnnouncement(a: SiteAnnouncementRow) {
    if (!supabase) return;
    const { error } = await supabase.from('site_announcements').update({ is_active: !a.is_active }).eq('id', a.id);
    if (!error) setAnnouncements((prev) => prev.map((x) => (x.id === a.id ? { ...x, is_active: !a.is_active } : x)));
  }

  async function deleteAnnouncement(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('site_announcements').delete().eq('id', id);
    if (!error) setAnnouncements((prev) => prev.filter((x) => x.id !== id));
  }

  async function deleteChatMessage(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('chat_messages').delete().eq('id', id);
    if (!error) setChatMsgs((prev) => prev.filter((m) => m.id !== id));
  }

  async function purgeUserChat(userId: string, uname: string) {
    if (!supabase || !window.confirm(`Delete ALL chat messages from ${uname}?`)) return;
    const { data, error } = await supabase.rpc('admin_purge_user_chat', { target_user_id: userId });
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    setChatMsgs((prev) => prev.filter((m) => m.user_id !== userId));
    setStatusMsg(`Purged ${data ?? 0} messages from ${uname}.`);
    void refreshLogs();
  }

  async function handleReportStatus(reportId: string, status: 'reviewed' | 'dismissed') {
    if (!supabase) return;
    const { error } = await supabase.from('reports').update({ status }).eq('id', reportId);
    if (!error) setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
  }

  async function handleDeleteReportedTarget(rep: ReportRow) {
    if (!supabase || !window.confirm(hubT(lang, 'confirmDelete'))) return;
    if (rep.target_type === 'profile_banner') {
      const target = profiles.find((p) => p.id === rep.target_id);
      const ok = await clearCustomBanner(rep.target_id, target?.custom_banner_url ?? null, target?.username);
      if (ok) await handleReportStatus(rep.id, 'reviewed');
      return;
    }
    const table = rep.target_type === 'tier_list' ? 'tier_lists' : rep.target_type === 'post' ? 'community_posts' : 'chat_messages';
    const { error } = await supabase.from(table).delete().eq('id', rep.target_id);
    if (!error) {
      await handleReportStatus(rep.id, 'reviewed');
      if (rep.target_type === 'post') setPosts((prev) => prev.filter((p) => p.id !== rep.target_id));
      if (rep.target_type === 'tier_list') setTierLists((prev) => prev.filter((t) => t.id !== rep.target_id));
      if (rep.target_type === 'chat_message') setChatMsgs((prev) => prev.filter((m) => m.id !== rep.target_id));
    }
  }

  async function togglePinPost(p: CommunityPostRow) {
    if (!supabase) return;
    const next = !p.is_pinned;
    const { error } = await supabase.from('community_posts').update({ is_pinned: next }).eq('id', p.id);
    if (!error) setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_pinned: next } : x)));
  }

  async function deletePost(id: string) {
    if (!supabase || !window.confirm(hubT(lang, 'confirmDelete'))) return;
    const { error } = await supabase.from('community_posts').delete().eq('id', id);
    if (!error) setPosts((prev) => prev.filter((x) => x.id !== id));
  }

  async function deleteTierList(id: string) {
    if (!supabase || !window.confirm(hubT(lang, 'confirmDelete'))) return;
    const { error } = await supabase.from('tier_lists').delete().eq('id', id);
    if (!error) setTierLists((prev) => prev.filter((x) => x.id !== id));
  }

  if (authLoading) return <div className="hub-content"><p>{hubT(lang, 'loading')}</p></div>;

  if (!user || !isStaff) {
    return (
      <div className="hub-content">
        <div className="hub-card" style={{ textAlign: 'center', padding: 40 }}>
          <ShieldAlert size={36} color="#f87171" style={{ marginBottom: 10 }} />
          <h2 style={{ margin: '0 0 6px' }}>{hubT(lang, 'restrictedTitle')}</h2>
          <p style={{ margin: '0 0 16px', color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'restrictedSub')}</p>
          <Link to="/" className="hub-btn hub-btn-primary">{hubT(lang, 'backHome')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'adminTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>{hubT(lang, 'adminSub')}</p>
        </div>
        <span style={{ background: 'rgba(0,158,236,0.16)', color: '#009eec', padding: '5px 12px', borderRadius: 2, fontWeight: 800, fontSize: 12.5, border: '1px solid rgba(0,158,236,0.35)' }}>
          {hubT(lang, 'adminRoleBadge')} {isAdmin ? 'ADMIN' : 'MOD'}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{hubT(lang, 'adminMembersStat')}</div>
          <strong style={{ fontSize: 24 }}>{profiles.length}</strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{hubT(lang, 'adminStaffStat')}</div>
          <strong style={{ fontSize: 24, color: '#009eec' }}>{profiles.filter((p) => p.role !== 'user').length}</strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{hubT(lang, 'adminReportsStat')}</div>
          <strong style={{ fontSize: 24, color: openReportsCount > 0 ? '#f87171' : '#34d399' }}>{openReportsCount}</strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{hubT(lang, 'adminContentStat')}</div>
          <strong style={{ fontSize: 24 }}>{posts.length} / {tierLists.length}</strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Chat Msgs (latest)</div>
          <strong style={{ fontSize: 24, color: '#f5c451' }}>{chatMsgs.length}</strong>
        </div>
      </div>

      {statusMsg && <div className="hub-banner-notice">{statusMsg}</div>}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        <button type="button" className={`hub-btn${tab === 'users' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('users')}>
          <Users size={14} /> {hubT(lang, 'adminTabUsers')} ({profiles.length})
        </button>
        <button type="button" className={`hub-btn${tab === 'announcements' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('announcements')}>
          <Megaphone size={14} /> Announcements ({announcements.filter((a) => a.is_active).length})
        </button>
        <button type="button" className={`hub-btn${tab === 'chat' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('chat')}>
          <MessageSquare size={14} /> Live Chat Mod
        </button>
        <button type="button" className={`hub-btn${tab === 'reports' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('reports')}>
          <Flag size={14} /> {hubT(lang, 'adminTabReports')} ({openReportsCount})
        </button>
        <button type="button" className={`hub-btn${tab === 'content' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('content')}>
          <Award size={14} /> {hubT(lang, 'adminTabContent')}
        </button>
        <button type="button" className={`hub-btn${tab === 'logs' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('logs')}>
          <History size={14} /> Audit Log ({logs.length})
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'loading')}</p>
      ) : tab === 'users' ? (
        <div className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <strong style={{ fontSize: 15 }}>{hubT(lang, 'adminUsersTitle')}</strong>
            <input className="hub-input" style={{ maxWidth: 260 }} placeholder={hubT(lang, 'adminSearchPh')} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredProfiles.map((p) => {
              const rank = computeRank(p.xp);
              const isBanned = Boolean(p.banned_until && new Date(p.banned_until).getTime() > Date.now());
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '12px', borderRadius: 2, background: '#1c1d21', border: isBanned ? '1px solid #ef4444' : '1px solid #33343a' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={p.avatar_url ?? '/portraits/001.jpg'} alt={p.username} className="hub-avatar" />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Link to={`/perfil/${encodeURIComponent(p.username)}`} style={{ fontWeight: 700, color: '#fff', textDecoration: 'none' }}>{p.username}</Link>
                        {isBanned && (
                          <span style={{ fontSize: 10.5, fontWeight: 800, background: 'rgba(239,68,68,0.2)', color: '#fca5a5', padding: '1px 6px', borderRadius: 2 }}>
                            BANNED / MUTED
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                        {hubT(lang, 'levelShort')} {rank.level} · {p.xp} XP · <strong style={{ color: '#f5c451' }}>{p.coins ?? 0} Coins</strong> · {p.reputation} {hubT(lang, 'likesLabel')}
                      </div>
                      {p.custom_banner_url && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' }}>Custom banner</span>
                          <img src={p.custom_banner_url} alt="" style={{ width: 86, height: 26, objectFit: 'cover', borderRadius: 2, border: '1px solid #33343a' }} />
                          <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '3px 7px', fontSize: 11 }} onClick={() => void handleClearCustomBanner(p)}>
                            <Trash2 size={11} /> Remove banner
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {isAdmin && (
                      <>
                        <button type="button" className="hub-btn" style={{ padding: '5px 8px', fontSize: 12 }} onClick={() => void handleAddCoins(p, -100)}>-100</button>
                        <button type="button" className="hub-btn" style={{ padding: '5px 8px', fontSize: 12, color: '#f5c451' }} onClick={() => void handleAddCoins(p, 100)}>
                          <Sparkles size={12} /> +100 Coins
                        </button>
                        <button type="button" className="hub-btn" style={{ padding: '5px 8px', fontSize: 12, color: '#f5c451' }} onClick={() => void handleCustomCoins(p)}>
                          + Coins
                        </button>
                      </>
                    )}

                    <select
                      className="hub-select"
                      style={{ width: 135, padding: '5px 8px', fontSize: 12 }}
                      value={p.title_id}
                      onChange={(e) => void handleTitleChange(p, e.target.value)}
                    >
                      {PROFILE_TITLES.map((t) => (
                        <option key={t.id} value={t.id}>{hubT(lang, t.labelKey)}</option>
                      ))}
                    </select>

                    <select
                      className="hub-select"
                      style={{ width: 118, padding: '5px 8px', fontSize: 12 }}
                      disabled={!isAdmin || p.id === user.id}
                      value={p.role}
                      onChange={(e) => void handleRoleChange(p, e.target.value as UserRole)}
                    >
                      <option value="user">{hubT(lang, 'roleUser')}</option>
                      <option value="mod">{hubT(lang, 'roleMod')}</option>
                      <option value="admin">{hubT(lang, 'roleAdmin')}</option>
                    </select>

                    {p.id !== user.id && (
                      isBanned ? (
                        <button type="button" className="hub-btn" style={{ padding: '5px 8px', fontSize: 12, borderColor: '#34d399', color: '#6ee7b7' }} onClick={() => void handleBan(p, 0)}>
                          Unban
                        </button>
                      ) : (
                        <select
                          className="hub-select"
                          style={{ width: 112, padding: '5px 8px', fontSize: 12, borderColor: 'rgba(239,68,68,0.4)', color: '#fca5a5' }}
                          defaultValue=""
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (e.target.value !== '') void handleBan(p, val);
                            e.target.value = '';
                          }}
                        >
                          <option value="">Mute / Ban</option>
                          <option value="1">Mute 1h</option>
                          <option value="24">Mute 24h</option>
                          <option value="168">Ban 7d</option>
                          <option value="-1">Perm Ban</option>
                        </select>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'announcements' ? (
        <div className="hub-card" style={{ display: 'grid', gap: 16 }}>
          <form onSubmit={(e) => void handleCreateAnnouncement(e)} style={{ display: 'grid', gap: 10 }}>
            <strong style={{ fontSize: 15 }}>Publish Global Site Banner (no deploy needed)</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 140px', gap: 10 }}>
              <input className="hub-input" maxLength={280} placeholder="e.g., 🎄 x5 Summon Odds Event ends Friday 21:00 BRT!" value={annMessage} onChange={(e) => setAnnMessage(e.target.value)} />
              <select className="hub-select" value={annKind} onChange={(e) => setAnnKind(e.target.value as 'info' | 'event' | 'warning')}>
                <option value="event">Event</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input className="hub-input" style={{ flex: 1 }} placeholder="Optional link (e.g., /wiki/events or https://...)" value={annLink} onChange={(e) => setAnnLink(e.target.value)} />
              <button type="submit" className="hub-btn hub-btn-primary">
                <Megaphone size={14} /> Publish Banner
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {announcements.length === 0 ? (
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.6)' }}>No announcements yet.</p>
            ) : announcements.map((a) => (
              <div key={a.id} style={{ padding: 12, background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <span style={{ fontSize: 10.5, fontWeight: 800, marginRight: 8, color: a.is_active ? '#34d399' : '#94a3b8' }}>
                    {a.is_active ? 'ACTIVE' : 'OFF'} · {a.kind.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 13.5 }}>{a.message}</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="hub-btn" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => void toggleAnnouncement(a)}>
                    {a.is_active ? 'Disable' : 'Enable'}
                  </button>
                  <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '5px 8px' }} onClick={() => void deleteAnnouncement(a.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'chat' ? (
        <div className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <strong style={{ fontSize: 15 }}>Live Chat Moderation ({filteredChat.length})</strong>
            <select className="hub-select" style={{ width: 'auto' }} value={chatRoomFilter} onChange={(e) => setChatRoomFilter(e.target.value)}>
              <option value="all">All rooms</option>
              <option value="geral">#general</option>
              <option value="montar-time">#team-help</option>
              <option value="duvidas">#questions</option>
            </select>
          </div>
          {filteredChat.length === 0 ? (
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.6)' }}>No messages found.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredChat.map((m) => (
                <div key={m.id} style={{ padding: 10, background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                      <strong style={{ color: '#009eec' }}>#{m.room}</strong> · <strong style={{ color: '#fff' }}>{m.profiles?.username ?? 'Player'}</strong> · {new Date(m.created_at).toLocaleString()}
                    </div>
                    <div style={{ fontSize: 13.5, marginTop: 3 }}>{m.content}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '5px 8px', fontSize: 12 }} onClick={() => void purgeUserChat(m.user_id, m.profiles?.username ?? 'user')}>
                      <Ban size={12} /> Purge user
                    </button>
                    <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '5px 8px' }} onClick={() => void deleteChatMessage(m.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'reports' ? (
        <div className="hub-card">
          {reports.length === 0 ? (
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'noReports')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {reports.map((r) => {
                const reportedProfile = r.target_type === 'profile_banner' ? profiles.find((p) => p.id === r.target_id) : null;
                return (
                <div key={r.id} style={{ padding: 12, borderRadius: 2, background: '#1c1d21', border: '1px solid #33343a', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 2, background: r.status === 'open' ? 'rgba(248,113,113,0.2)' : 'rgba(52,211,153,0.18)', color: r.status === 'open' ? '#fca5a5' : '#6ee7b7' }}>
                        {r.status.toUpperCase()}
                      </span>
                      <strong>{r.target_type}</strong>
                      {reportedProfile && (
                        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>@{reportedProfile.username}</span>
                      )}
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'rgba(255,255,255,0.85)' }}>{r.reason}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => void handleDeleteReportedTarget(r)}>
                      <Trash2 size={13} /> {hubT(lang, 'deleteTarget')}
                    </button>
                    {r.status === 'open' && (
                      <>
                        <button type="button" className="hub-btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => void handleReportStatus(r.id, 'reviewed')}>
                          <CheckCircle2 size={13} /> {hubT(lang, 'markReviewed')}
                        </button>
                        <button type="button" className="hub-btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => void handleReportStatus(r.id, 'dismissed')}>
                          <XCircle size={13} /> {hubT(lang, 'markDismissed')}
                        </button>
                      </>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'content' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          <section className="hub-card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>{hubT(lang, 'recentPosts')} ({posts.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {posts.map((p) => (
                <div key={p.id} style={{ padding: 10, borderRadius: 2, background: '#1c1d21', border: '1px solid #33343a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title}</div>
                    <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)' }}>{p.profiles?.username ?? hubT(lang, 'playerFallback')} · 👍 {p.upvotes_count}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className={`hub-btn${p.is_pinned ? ' hub-btn-primary' : ''}`} style={{ padding: 6 }} title={hubT(lang, 'pinBtn')} onClick={() => void togglePinPost(p)}>
                      <Pin size={13} />
                    </button>
                    <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 6 }} title={hubT(lang, 'delete')} onClick={() => void deletePost(p.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="hub-card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>{hubT(lang, 'recentTiers')} ({tierLists.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tierLists.map((tl) => (
                <div key={tl.id} style={{ padding: 10, borderRadius: 2, background: '#1c1d21', border: '1px solid #33343a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Link to={`/tier-lists/${tl.id}`} style={{ minWidth: 0, textDecoration: 'none', color: '#fff' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tl.title}</div>
                    <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)' }}>{tl.profiles?.username ?? hubT(lang, 'playerFallback')} · 👍 {tl.upvotes_count}</div>
                  </Link>
                  <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 6 }} title={hubT(lang, 'delete')} onClick={() => void deleteTierList(tl.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="hub-card">
          <strong style={{ display: 'block', marginBottom: 12, fontSize: 15 }}>Staff Audit Log (latest {logs.length})</strong>
          {logs.length === 0 ? (
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.6)' }}>No staff actions logged yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {logs.map((lg) => (
                <div key={lg.id} style={{ padding: '8px 12px', background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, fontSize: 12.5, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span>
                    <strong style={{ color: '#009eec' }}>{lg.profiles?.username ?? 'Staff'}</strong> · <strong>{lg.action}</strong> ({lg.target_type}: <code>{lg.target_id.slice(0, 8)}</code>) {lg.details && `— ${lg.details}`}
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>{new Date(lg.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
