import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  Flag,
  Gamepad2,
  Image as ImageIcon,
  MessageSquare,
  Search,
  Shield,
  Sparkles,
  ThumbsUp,
  Upload
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AvatarWithFrame } from '../components/AvatarWithFrame';
import { ProfileDashboardWidgets } from '../components/ProfileDashboardWidgets';
import { StyledName } from '../components/StyledName';
import { NickStylePicker } from '../components/NickStylePicker';
import { ImageCropModal } from '../components/ImageCropModal';
import { ReportModal } from '../components/ReportModal';
import {
  detectImageFile,
  readImageDimensions,
  validateUploadedImage
} from '../lib/imageUpload';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import {
  CATEGORY_LABEL_KEYS,
  computeRank,
  getTitleOption,
  HEROES,
  PROFILE_BANNERS,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  UPLOAD_MIN_XP
} from '../data/wikiData';
import type { CommunityPostRow, Profile, ShopItemRow, TierListRow } from '../types/wiki';

type ProfileTab = 'overview' | 'tiers' | 'posts' | 'customize';

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user, profile: myProfile, isStaff, refreshProfile, openAuthModal } = useAuth();
  const { lang } = useLang();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [tierLists, setTierLists] = useState<TierListRow[]>([]);
  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ProfileTab>('overview');

  const [editUsername, setEditUsername] = useState('');
  const [bio, setBio] = useState('');
  const [robloxUsername, setRobloxUsername] = useState('');
  const [discordHandle, setDiscordHandle] = useState('');
  const [bannerId, setBannerId] = useState('default');
  const [customBannerUrl, setCustomBannerUrl] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [frameId, setFrameId] = useState('none');
  const [liveNickColor, setLiveNickColor] = useState<string | null>(null);
  const [profileBgUrl, setProfileBgUrl] = useState('');
  const [profileBgOpacity, setProfileBgOpacity] = useState(88);
  const [uploadingBg, setUploadingBg] = useState(false);

  async function handleBgFileUpload(file: File | undefined) {
    if (!file || !supabase || !user || !profile) return;
    if (!canUploadMedia) {
      setFeedback({ msg: hubT(lang, 'uploadLocked'), error: true });
      return;
    }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
    if (!allowed.includes(file.type)) {
      setFeedback({ msg: 'Use PNG, JPG, WebP, GIF, MP4 or WebM.', error: true });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFeedback({ msg: 'Max background file size is 15 MB.', error: true });
      return;
    }
    setUploadingBg(true);
    setFeedback(null);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? (file.type === 'video/webm' ? 'webm' : file.type === 'video/mp4' ? 'mp4' : 'png');
    const path = `${user.id}/bg-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('profile-media').upload(path, file, {
      upsert: true,
      contentType: file.type
    });
    setUploadingBg(false);
    if (error) {
      setFeedback({ msg: error.message, error: true });
      return;
    }
    const { data } = supabase.storage.from('profile-media').getPublicUrl(path);
    setProfileBgUrl(data.publicUrl);
    setFeedback({ msg: 'Background uploaded! Click Save Changes to apply.' });
  }
  const [cropState, setCropState] = useState<{ file: File; kind: 'avatar' | 'banner' } | null>(null);
  const [titleId, setTitleId] = useState('novato');
  const [shopFrames, setShopFrames] = useState<ShopItemRow[]>([]);
  const [ownedFrameIds, setOwnedFrameIds] = useState<Set<string>>(new Set());
  const [frameQuery, setFrameQuery] = useState('');
  const [heroAvatarQuery, setHeroAvatarQuery] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'banner' | null>(null);
  const [reportBannerOpen, setReportBannerOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; error?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isOwnProfile = Boolean(user && profile && user.id === profile.id);
  const canUploadMedia = Boolean(profile && (profile.xp >= UPLOAD_MIN_XP || profile.role !== 'user'));

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!supabase) {
        setLoading(false);
        return;
      }

      const targetName = username === 'me' && myProfile ? myProfile.username : (username ?? '');
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .ilike('username', targetName)
        .maybeSingle();

      if (!active) return;
      if (!prof) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const typed = prof as Profile;
      setProfile(typed);
      setEditUsername(typed.username ?? '');
      setBio(typed.bio ?? '');
      setRobloxUsername(typed.roblox_username ?? '');
      setDiscordHandle(typed.discord_handle ?? '');
      setBannerId(typed.banner_id ?? 'default');
      setCustomBannerUrl(typed.custom_banner_url ?? null);
      setAvatarUrl(typed.avatar_url ?? null);
      setFrameId(typed.frame_id ?? 'none');
      setTitleId(typed.title_id ?? 'novato');
      setProfileBgUrl(typed.profile_bg_url ?? '');
      setProfileBgOpacity(typed.profile_bg_opacity ?? 88);

      const invPromise = user && typed.id === user.id
        ? supabase.from('user_inventory').select('item_id').eq('user_id', typed.id)
        : Promise.resolve({ data: [] as { item_id: string }[] });

      const [tlRes, postRes, frameRes, invRes] = await Promise.all([
        supabase.from('tier_lists').select('*').eq('user_id', typed.id).order('created_at', { ascending: false }),
        supabase.from('community_posts').select('*').eq('user_id', typed.id).order('created_at', { ascending: false }),
        supabase.from('shop_items').select('*').eq('category', 'frame').eq('is_active', true).order('sort_order', { ascending: true }),
        invPromise
      ]);

      if (!active) return;
      setTierLists((tlRes.data ?? []) as TierListRow[]);
      setPosts((postRes.data ?? []) as CommunityPostRow[]);
      setShopFrames((frameRes.data ?? []) as ShopItemRow[]);
      setOwnedFrameIds(new Set(((invRes.data ?? []) as { item_id: string }[]).map((x) => x.item_id)));
      setLoading(false);
    }

    void load();
    return () => { active = false; };
  }, [username, myProfile, user]);

  const avatarHeroMatches = useMemo(() => {
    const q = heroAvatarQuery.trim().toLowerCase();
    if (!q) return HEROES.slice(0, 14);
    return HEROES.filter((h) => h.name.toLowerCase().includes(q)).slice(0, 14);
  }, [heroAvatarQuery]);

  const shopFrameMap = useMemo(
    () => new Map(shopFrames.map((f) => [f.id, f])),
    [shopFrames]
  );

  useEffect(() => {
    if (tab === 'customize') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  async function handleCopy(key: string, val: string) {
    await navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  async function handleFileUpload(kind: 'avatar' | 'banner', file: File | undefined) {
    if (!file || !supabase || !profile || !isOwnProfile) return;
    setFeedback(null);
    if (!canUploadMedia) {
      setFeedback({ msg: hubT(lang, 'uploadLocked'), error: true });
      return;
    }

    const info = await detectImageFile(file);
    if (!info) {
      setFeedback({ msg: hubT(lang, 'uploadErrType'), error: true });
      return;
    }

    const dims = await readImageDimensions(file);
    if (!dims) {
      setFeedback({ msg: hubT(lang, 'uploadErrType'), error: true });
      return;
    }

    const check = validateUploadedImage(kind, info, file.size, dims);
    if (check === 'type') {
      setFeedback({ msg: hubT(lang, 'uploadErrType'), error: true });
      return;
    }
    if (check === 'size') {
      setFeedback({ msg: hubT(lang, kind === 'banner' ? 'uploadErrBannerSize' : 'uploadErrSize'), error: true });
      return;
    }
    if (check === 'dimensions') {
      setFeedback({ msg: hubT(lang, 'uploadErrDims'), error: true });
      return;
    }

    const path = `${profile.id}/${kind}-${Date.now()}.${info.ext}`;
    setUploadingKind(kind);
    const { error } = await supabase.storage
      .from('profile-media')
      .upload(path, file, { upsert: true, contentType: info.mime });
    setUploadingKind(null);
    if (error) {
      setFeedback({ msg: error.message, error: true });
      return;
    }
    const { data } = supabase.storage.from('profile-media').getPublicUrl(path);
    if (kind === 'avatar') setAvatarUrl(data.publicUrl);
    else setCustomBannerUrl(data.publicUrl);
  }

  async function saveCustomization() {
    if (!supabase || !profile || !isOwnProfile) return;
    setFeedback(null);

    const cleanUsername = editUsername.trim().replace(/\s+/g, '_');
    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(cleanUsername)) {
      setFeedback({ msg: hubT(lang, 'usernameErrLen'), error: true });
      return;
    }

    const cleanBg = profileBgUrl.trim();
    if (cleanBg && !cleanBg.startsWith('https://') && !cleanBg.startsWith('/')) {
      setFeedback({ msg: 'Profile background URL must start with https:// or /', error: true });
      return;
    }

    setSaving(true);
    const payload: Record<string, string | number | null> = {
      username: cleanUsername,
      bio: bio.trim(),
      banner_id: bannerId,
      custom_banner_url: customBannerUrl,
      avatar_url: avatarUrl,
      frame_id: frameId,
      title_id: titleId,
      roblox_username: robloxUsername.trim(),
      discord_handle: discordHandle.trim(),
      profile_bg_url: cleanBg || null,
      profile_bg_opacity: Math.max(30, Math.min(100, profileBgOpacity))
    };
    let { error } = await supabase.from('profiles').update(payload).eq('id', profile.id);
    if (error && (error.message.includes('roblox_username') || error.message.includes('discord_handle'))) {
      delete payload.roblox_username;
      delete payload.discord_handle;
      const retry = await supabase.from('profiles').update(payload).eq('id', profile.id);
      error = retry.error;
    }
    setSaving(false);
    if (error) {
      const isDup = error.code === '23505' || error.message.toLowerCase().includes('duplicate');
      setFeedback({ msg: isDup ? hubT(lang, 'usernameTaken') : error.message, error: true });
      return;
    }
    const usernameChanged = cleanUsername.toLowerCase() !== profile.username.toLowerCase();
    setProfile({
      ...profile,
      username: cleanUsername,
      bio: bio.trim(),
      banner_id: bannerId,
      custom_banner_url: customBannerUrl,
      avatar_url: avatarUrl,
      frame_id: frameId,
      title_id: titleId,
      roblox_username: robloxUsername.trim(),
      discord_handle: discordHandle.trim(),
      profile_bg_url: cleanBg || null,
      profile_bg_opacity: Math.max(30, Math.min(100, profileBgOpacity))
    });
    setFeedback({ msg: hubT(lang, 'savedSuccess') });
    await refreshProfile();
    if (usernameChanged) {
      navigate(`/perfil/${encodeURIComponent(cleanUsername)}`, { replace: true });
    }
  }

  if (loading) return <div className="hub-content"><p>{hubT(lang, 'loading')}</p></div>;

  if (!profile) {
    return (
      <div className="hub-content">
        <div className="hub-card">
          <h2>{hubT(lang, 'profileNotFound')}</h2>
          <p style={{ color: 'rgba(255,255,255,0.68)' }}>{username}</p>
          <Link to="/membros" className="hub-btn">{hubT(lang, 'allMembers')}</Link>
        </div>
      </div>
    );
  }

  const isEditing = tab === 'customize' && isOwnProfile;
  const activeAvatar = (isEditing ? avatarUrl : profile.avatar_url) ?? '/portraits/001.jpg';
  const activeBannerId = isEditing ? bannerId : profile.banner_id;
  const activeCustomBanner = isEditing ? customBannerUrl : profile.custom_banner_url;
  const activeFrameId = isEditing ? frameId : profile.frame_id;
  const activeTitleId = isEditing ? titleId : profile.title_id;

  const rank = computeRank(profile.xp);
  const bannerPreset = PROFILE_BANNERS.find((b) => b.id === activeBannerId) ?? PROFILE_BANNERS[0];
  const framePreset = PROFILE_FRAMES.find((f) => f.id === activeFrameId) ?? PROFILE_FRAMES[0];
  const activeShopFrame = activeFrameId ? shopFrameMap.get(activeFrameId) : undefined;
  const equippedTitle = getTitleOption(activeTitleId);
  const isBannerHidden = !activeCustomBanner && activeBannerId === 'none';

  const bannerBg = activeCustomBanner
    ? `url("${activeCustomBanner}") center/cover no-repeat`
    : bannerPreset.previewStyle;

  const badges: string[] = [];
  if (profile.role === 'admin') badges.push(hubT(lang, 'badgeAdmin'));
  if (profile.role === 'mod') badges.push(hubT(lang, 'badgeMod'));
  if (tierLists.length >= 1) badges.push(hubT(lang, 'badgeTierCreator'));
  if (posts.length >= 3) badges.push(hubT(lang, 'badgeMentor'));
  if (profile.reputation >= 25) badges.push(hubT(lang, 'badgeHighlight'));

  function frameName(item: ShopItemRow): string {
    return lang === 'pt' ? item.name_pt : lang === 'es' ? item.name_es : item.name_en;
  }

  const locale = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US';

  if (isEditing) {
    const q = frameQuery.trim().toLowerCase();
    const availableShopFrames = shopFrames.filter((f) => isStaff || ownedFrameIds.has(f.id) || frameId === f.id);
    const matchedShopFrames = availableShopFrames.filter((f) =>
      !q || [f.name_en, f.name_pt, f.name_es, f.id].some((v) => (v ?? '').toLowerCase().includes(q))
    );
    const matchedLegacyFrames = PROFILE_FRAMES.filter((f) =>
      !q || f.id.toLowerCase().includes(q) || hubT(lang, f.labelKey).toLowerCase().includes(q)
    );
    const totalAvailableFrames = availableShopFrames.length + PROFILE_FRAMES.length;
    const previewAvatar = avatarUrl ?? '/portraits/001.jpg';

    return (
      <div className="hub-content">
        <div
          className="hub-card"
          style={{
            padding: '14px 18px',
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            borderTop: '3px solid #009eec'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={20} color="#009eec" />
            <div>
              <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{hubT(lang, 'customizeProfile')}</h1>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'rgba(255,255,255,0.6)' }}>{hubT(lang, 'customizeSub')}</p>
            </div>
          </div>
          <button type="button" className="hub-btn" onClick={() => setTab('overview')}>
            <ArrowLeft size={15} /> {hubT(lang, 'closeEditor')}
          </button>
        </div>

        <div className="hub-card" style={{ display: 'grid', gap: 18 }}>
          {feedback && (
            <div
              className="hub-banner-notice"
              style={{
                margin: 0,
                borderColor: feedback.error ? '#ef4444' : '#34d399',
                color: feedback.error ? '#fecaca' : '#a7f3d0',
                background: feedback.error ? 'rgba(239,68,68,0.14)' : 'rgba(52,211,153,0.14)'
              }}
            >
              {feedback.msg}
            </div>
          )}

          {/* Live Profile Preview (full-area banner, sticky while editing) */}
          <div
            style={{
              position: 'sticky',
              top: 66,
              zIndex: 15,
              border: '1px solid #33343a',
              borderRadius: 2,
              overflow: 'hidden',
              background: isBannerHidden ? 'rgba(28,29,33,0.9)' : bannerBg,
              boxShadow: '0 10px 28px rgba(0,0,0,0.55)'
            }}
          >
            {!isBannerHidden && (
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,16,0.18) 0%, rgba(14,16,22,0.55) 55%, rgba(18,20,26,0.92) 100%)', pointerEvents: 'none' }} />
            )}
            <div style={{ position: 'relative', zIndex: 2, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', minHeight: 116 }}>
              <span style={{ position: 'absolute', top: 8, left: 10, fontSize: 10, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', background: 'rgba(0,0,0,0.65)', color: '#009eec', padding: '2px 7px', borderRadius: 2 }}>
                Live Preview
              </span>
              <div style={{ position: 'relative', flexShrink: 0, marginTop: 14 }}>
                <AvatarWithFrame
                  src={previewAvatar}
                  alt={editUsername || profile.username}
                  size={74}
                  frameId={frameId}
                  previewValue={activeShopFrame ? activeShopFrame.preview_value : framePreset.previewStyle}
                />
                <span style={{ position: 'absolute', bottom: 0, right: 0, zIndex: 4, width: 24, height: 24, borderRadius: '50%', background: rank.color, color: '#111318', fontWeight: 900, fontSize: 11, display: 'grid', placeItems: 'center', border: '2px solid #1c1d21' }}>
                  {rank.level}
                </span>
              </div>
              <div style={{ paddingTop: 18, minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 19 }}>
                    <StyledName name={editUsername.trim() || profile.username} nickColor={liveNickColor ?? profile.nick_color} />
                  </strong>
                  <span style={{ background: rank.color, color: '#111318', fontWeight: 900, fontSize: 10.5, padding: '1px 7px', borderRadius: 2 }}>
                    {hubT(lang, 'levelShort')} {rank.level} · {hubT(lang, rank.titleKey)}
                  </span>
                  <span style={{ background: 'rgba(255,255,255,0.12)', color: equippedTitle.color, fontWeight: 800, fontSize: 10.5, padding: '1px 7px', borderRadius: 2 }}>
                    {hubT(lang, equippedTitle.labelKey)}
                  </span>
                  {profile.role !== 'user' && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: 'rgba(0,158,236,0.22)', color: '#009eec', padding: '1px 6px', borderRadius: 2, fontSize: 10.5, fontWeight: 800 }}>
                      <Shield size={11} /> {profile.role.toUpperCase()}
                    </span>
                  )}
                </div>
                {(bio || profile.bio) && (
                  <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {bio || profile.bio}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, marginBottom: 5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'usernameLabel')}</label>
            <input className="hub-input" maxLength={24} value={editUsername} onChange={(e) => setEditUsername(e.target.value)} placeholder={hubT(lang, 'usernamePh')} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, marginBottom: 5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'robloxLabel')}</label>
              <input className="hub-input" maxLength={40} value={robloxUsername} onChange={(e) => setRobloxUsername(e.target.value)} placeholder={hubT(lang, 'robloxPh')} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, marginBottom: 5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'discordLabel')}</label>
              <input className="hub-input" maxLength={40} value={discordHandle} onChange={(e) => setDiscordHandle(e.target.value)} placeholder={hubT(lang, 'discordPh')} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, marginBottom: 5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'bioLabel')}</label>
            <input className="hub-input" maxLength={240} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={hubT(lang, 'bioPh')} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, marginBottom: 6, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'titleLabel')}</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {PROFILE_TITLES.map((t) => {
                const locked = (t.staffOnly && profile.role === 'user') || (profile.xp < t.minXp && profile.role === 'user');
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setTitleId(t.id)}
                    className="hub-btn"
                    style={{ borderColor: titleId === t.id ? '#009eec' : undefined, color: t.color, opacity: locked ? 0.45 : 1, padding: '6px 10px', fontSize: 12.5 }}
                  >
                    {hubT(lang, t.labelKey)} {locked ? (t.staffOnly ? '(Staff)' : `(${t.minXp} XP)`) : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
              <label style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'avatarLabel')}</label>
              <label className="hub-btn" style={{ opacity: canUploadMedia ? 1 : 0.45, cursor: canUploadMedia ? 'pointer' : 'not-allowed', padding: '6px 10px', fontSize: 12.5 }}>
                <Upload size={14} /> {uploadingKind === 'avatar' ? hubT(lang, 'postImageUploading') : canUploadMedia ? hubT(lang, 'uploadAvatarBtn') : hubT(lang, 'uploadLocked')}
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={!canUploadMedia || uploadingKind !== null} style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCropState({ file: f, kind: 'avatar' }); }} />
              </label>
            </div>
            <input className="hub-input" placeholder={hubT(lang, 'avatarSearchPh')} value={heroAvatarQuery} onChange={(e) => setHeroAvatarQuery(e.target.value)} style={{ marginBottom: 8 }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {avatarHeroMatches.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setAvatarUrl(h.portrait)}
                  style={{ padding: 2, borderRadius: 2, border: avatarUrl === h.portrait ? '2px solid #009eec' : '1px solid #33343a', background: 'transparent', cursor: 'pointer' }}
                  title={h.name}
                >
                  <img src={h.portrait} alt={h.name} style={{ width: 42, height: 42, objectFit: 'cover', display: 'block' }} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
              <label style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'bannerLabel')}</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`hub-btn${!customBannerUrl && bannerId === 'none' ? ' hub-btn-primary' : ''}`}
                  style={{ padding: '6px 10px', fontSize: 12.5 }}
                  onClick={() => { setBannerId('none'); setCustomBannerUrl(null); }}
                >
                  Hide Banner
                </button>
                <label className="hub-btn" style={{ opacity: canUploadMedia ? 1 : 0.45, cursor: canUploadMedia ? 'pointer' : 'not-allowed', padding: '6px 10px', fontSize: 12.5 }}>
                  <ImageIcon size={14} /> {uploadingKind === 'banner' ? hubT(lang, 'postImageUploading') : canUploadMedia ? hubT(lang, 'uploadBannerBtn') : hubT(lang, 'uploadLocked')}
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={!canUploadMedia || uploadingKind !== null} style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.type === 'image/gif') { void handleFileUpload('banner', f); } else { setCropState({ file: f, kind: 'banner' }); } }} />
                </label>
              </div>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: 11.5, color: 'rgba(255,255,255,0.5)' }}>{hubT(lang, 'bannerUploadHint')}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10 }}>
              {PROFILE_BANNERS.map((b) => {
                const locked = profile.xp < b.minXp && profile.role === 'user';
                const selected = !customBannerUrl && bannerId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={locked}
                    onClick={() => { setBannerId(b.id); setCustomBannerUrl(null); }}
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      border: selected ? '2px solid #009eec' : '1px solid #33343a',
                      background: '#1c1d21',
                      color: '#fff',
                      cursor: locked ? 'not-allowed' : 'pointer',
                      opacity: locked ? 0.45 : 1,
                      borderRadius: 2,
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ height: 48, background: b.previewStyle }} />
                    <div style={{ padding: '6px 8px', fontSize: 12, fontWeight: 700 }}>
                      {hubT(lang, b.labelKey)} {locked ? `(${b.minXp} XP)` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
              <label style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)' }}>{hubT(lang, 'frameLabel')}</label>
              <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.5)' }}>
                {hubT(lang, 'framesAvailable')}: {totalAvailableFrames}
              </span>
            </div>
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.45)' }} />
              <input
                className="hub-input"
                style={{ paddingLeft: 31 }}
                placeholder={hubT(lang, 'frameSearchPh')}
                value={frameQuery}
                onChange={(e) => setFrameQuery(e.target.value)}
              />
            </div>
            <div className="hub-frame-scroll">
              {matchedLegacyFrames.length + matchedShopFrames.length === 0 ? (
                <p style={{ margin: 0, padding: 12, fontSize: 12.5, color: 'rgba(255,255,255,0.55)' }}>{hubT(lang, 'noFramesFound')}</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 8 }}>
                  {matchedLegacyFrames.map((f) => {
                    const locked = profile.xp < f.minXp && profile.role === 'user';
                    const selected = frameId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={locked}
                        onClick={() => setFrameId(f.id)}
                        title={hubT(lang, f.labelKey)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 8px',
                          borderRadius: 2,
                          background: selected ? 'rgba(0,158,236,0.14)' : '#23242a',
                          border: `1px solid ${selected ? '#009eec' : '#33343a'}`,
                          color: '#fff',
                          cursor: locked ? 'not-allowed' : 'pointer',
                          opacity: locked ? 0.45 : 1,
                          textAlign: 'left',
                          minWidth: 0
                        }}
                      >
                        <AvatarWithFrame src={previewAvatar} alt="" size={34} frameId={f.id} previewValue={f.previewStyle} />
                        <span style={{ minWidth: 0, flex: 1, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {hubT(lang, f.labelKey)}{locked ? ` (${f.minXp} XP)` : ''}
                        </span>
                        {selected && <Check size={13} color="#009eec" style={{ flexShrink: 0 }} />}
                      </button>
                    );
                  })}

                  {matchedShopFrames.map((item) => {
                    const selected = frameId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFrameId(item.id)}
                        title={frameName(item)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 8px',
                          borderRadius: 2,
                          background: selected ? 'rgba(0,158,236,0.14)' : '#23242a',
                          border: `1px solid ${selected ? '#009eec' : '#33343a'}`,
                          color: '#fff',
                          cursor: 'pointer',
                          textAlign: 'left',
                          minWidth: 0
                        }}
                      >
                        <AvatarWithFrame src={previewAvatar} alt="" size={34} previewValue={item.preview_value} />
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span style={{ display: 'block', fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {frameName(item)}
                          </span>
                          <span style={{ display: 'block', fontSize: 9.5, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)' }}>
                            {item.rarity}
                          </span>
                        </span>
                        {selected && <Check size={13} color="#009eec" style={{ flexShrink: 0 }} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 11.5, color: 'rgba(255,255,255,0.45)' }}>{hubT(lang, 'framesScrollHint')}</p>
          </div>

          <NickStylePicker
            username={editUsername.trim() || profile.username}
            currentColor={liveNickColor ?? profile.nick_color}
            onPreviewChange={(val) => setLiveNickColor(val)}
            onChanged={async () => {
              const { data } = await supabase!.from('profiles').select('*').eq('id', profile.id).maybeSingle();
              if (data) {
                setProfile(data as Profile);
                setLiveNickColor(null);
              }
            }}
          />

          {/* Steam-style Full-Page Profile Background */}
          <div style={{ background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, padding: 14, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong style={{ fontSize: 13.5 }}>Full-Page Background (Steam-style)</strong>
                <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>
                  Paste a direct URL (.jpg, .png, .webp, .gif, .mp4, .webm) or choose a Wiki preset.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <label className="hub-btn" style={{ opacity: canUploadMedia ? 1 : 0.45, cursor: canUploadMedia ? 'pointer' : 'not-allowed', padding: '5px 10px', fontSize: 12 }}>
                  <Upload size={13} /> {uploadingBg ? 'Uploading...' : 'Upload Video / Image (15MB)'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                    disabled={!canUploadMedia || uploadingBg}
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      void handleBgFileUpload(f);
                    }}
                  />
                </label>
                {profileBgUrl && (
                  <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setProfileBgUrl('')}>
                    Remove
                  </button>
                )}
              </div>
            </div>

            <input
              className="hub-input"
              placeholder="https://... (image, GIF or looping .mp4/.webm)"
              value={profileBgUrl}
              onChange={(e) => setProfileBgUrl(e.target.value)}
            />

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { label: 'Dawn Village', url: '/assets/banners/hero_town.jpg' },
                { label: 'Night Camp', url: '/assets/banners/hero_camp.jpg' },
                { label: 'Star Plaza', url: '/assets/banners/hero_plaza.jpg' },
                { label: 'Summon Hall', url: '/assets/banners/hero_summon.jpg' },
                { label: 'Heroes United', url: '/assets/banners/hero_group.jpg' }
              ].map((pre) => (
                <button
                  key={pre.url}
                  type="button"
                  className={`hub-btn${profileBgUrl === pre.url ? ' hub-btn-primary' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                  onClick={() => setProfileBgUrl(pre.url)}
                >
                  {pre.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap' }}>
                Card opacity: <strong>{profileBgOpacity}%</strong>
              </label>
              <input
                type="range"
                min={35}
                max={100}
                step={1}
                value={profileBgOpacity}
                onChange={(e) => setProfileBgOpacity(Number(e.target.value))}
                style={{ flex: 1, accentColor: '#009eec' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="hub-btn" onClick={() => setTab('overview')}>
              <ArrowLeft size={15} /> {hubT(lang, 'closeEditor')}
            </button>
            <button type="button" className="hub-btn hub-btn-primary" disabled={saving} onClick={() => void saveCustomization()}>
              <Check size={16} /> {saving ? hubT(lang, 'saving') : hubT(lang, 'saveProfile')}
            </button>
          </div>
        </div>
        <ImageCropModal
          file={cropState?.file ?? null}
          shape={cropState?.kind === 'avatar' ? 'circle' : 'banner'}
          onCancel={() => setCropState(null)}
          onApply={(cropped) => {
            const kind = cropState?.kind;
            setCropState(null);
            if (kind) void handleFileUpload(kind, cropped);
          }}
        />
      </div>
    );
  }

  const activeBgUrl = profile.profile_bg_url?.trim() || '';
  const isBgVideo = /\.(mp4|webm)(\?.*|#.*)?$/i.test(activeBgUrl);
  const cardAlpha = Math.max(0.3, Math.min(1, (profile.profile_bg_opacity ?? 88) / 100));

  return (
    <div
      className={`hub-profile-steam-root${activeBgUrl ? ' has-bg' : ''}`}
      style={{ ['--steam-card-alpha' as string]: String(cardAlpha) }}
    >
      {activeBgUrl && (
        <div className="hub-profile-steam-bg" aria-hidden="true">
          {isBgVideo ? (
            <video src={activeBgUrl} autoPlay loop muted playsInline />
          ) : (
            <img src={activeBgUrl} alt="" />
          )}
        </div>
      )}
    <div className="hub-content">
      {/* Header card with full-area banner behind avatar, name, bio, XP & handles */}
      <div className="hub-card" style={{ padding: 0, overflow: 'hidden', marginBottom: 18 }}>
        <div style={{ background: isBannerHidden ? 'transparent' : bannerBg, position: 'relative' }}>
          {!isBannerHidden && (
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,16,0.02) 0%, rgba(14,16,22,0.22) 58%, rgba(18,20,26,0.88) 100%)', pointerEvents: 'none' }} />
          )}
          {isOwnProfile && (
            <button
              type="button"
              className="hub-btn"
              style={{ position: 'absolute', top: 14, right: 14, zIndex: 3, background: 'rgba(18,19,22,0.72)', backdropFilter: 'blur(8px)' }}
              onClick={() => setTab(tab === 'customize' ? 'overview' : 'customize')}
            >
              <Sparkles size={15} /> {tab === 'customize' ? hubT(lang, 'closeEditor') : hubT(lang, 'customizeProfile')}
            </button>
          )}
          {!isOwnProfile && activeCustomBanner && (
            <button
              type="button"
              className="hub-btn"
              style={{ position: 'absolute', top: 14, right: 14, zIndex: 3, padding: '5px 9px', fontSize: 11.5, background: 'rgba(18,19,22,0.68)', backdropFilter: 'blur(8px)' }}
              onClick={() => {
                if (!user) {
                  openAuthModal();
                  return;
                }
                setReportBannerOpen(true);
              }}
            >
              <Flag size={12} /> {hubT(lang, 'reportBannerBtn')}
            </button>
          )}

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              padding: isBannerHidden ? '54px 24px 22px' : '150px 24px 22px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 18,
              alignItems: 'flex-end',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{ filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.5))' }}>
                <AvatarWithFrame
                  src={activeAvatar}
                  alt={profile.username}
                  size={104}
                  frameId={activeFrameId}
                  previewValue={activeShopFrame ? activeShopFrame.preview_value : framePreset.previewStyle}
                />
              </div>
              <span
                style={{
                  position: 'absolute',
                  bottom: 2,
                  right: 2,
                  zIndex: 4,
                  minWidth: 28,
                  height: 28,
                  padding: '0 6px',
                  borderRadius: '50%',
                  background: rank.color,
                  color: '#111318',
                  fontWeight: 900,
                  fontSize: 12.5,
                  display: 'grid',
                  placeItems: 'center',
                  border: '2px solid #2c2d33'
                }}
              >
                {rank.level}
              </span>
            </div>

            <div style={{ paddingTop: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 25 }}>
                  <StyledName name={profile.username} nickColor={profile.nick_color} />
                </h1>
                <span style={{ background: rank.color, color: '#111318', fontWeight: 900, fontSize: 11.5, padding: '2px 9px', borderRadius: 2 }}>
                  {hubT(lang, 'levelShort')} {rank.level} · {hubT(lang, rank.titleKey)}
                </span>
                <span style={{ background: 'rgba(255,255,255,0.08)', color: equippedTitle.color, fontWeight: 800, fontSize: 11.5, padding: '2px 9px', borderRadius: 2 }}>
                  {hubT(lang, equippedTitle.labelKey)}
                </span>
                {profile.role !== 'user' && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(0,158,236,0.18)', color: '#009eec', padding: '2px 8px', borderRadius: 2, fontSize: 11.5, fontWeight: 800 }}>
                    <Shield size={12} /> {profile.role.toUpperCase()}
                  </span>
                )}
              </div>

              {(isEditing ? bio : profile.bio) && (
                <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.82)', fontSize: 13.5, maxWidth: 580 }}>
                  {isEditing ? bio : profile.bio}
                </p>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
                {profile.roblox_username && (
                  <button
                    type="button"
                    className="hub-btn"
                    style={{ padding: '3px 9px', fontSize: 12 }}
                    onClick={() => void handleCopy('roblox', profile.roblox_username ?? '')}
                  >
                    <Gamepad2 size={13} color="#34d399" /> Roblox: <strong>{profile.roblox_username}</strong>
                    {copiedKey === 'roblox' ? <Check size={12} color="#34d399" /> : <Copy size={11} />}
                  </button>
                )}
                {profile.discord_handle && (
                  <button
                    type="button"
                    className="hub-btn"
                    style={{ padding: '3px 9px', fontSize: 12 }}
                    onClick={() => void handleCopy('discord', profile.discord_handle ?? '')}
                  >
                    Discord: <strong>{profile.discord_handle}</strong>
                    {copiedKey === 'discord' ? <Check size={12} color="#009eec" /> : <Copy size={11} />}
                  </button>
                )}
                {badges.map((b) => (
                  <span key={b} style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 2, background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.82)' }}>
                    ★ {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ minWidth: 230 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'rgba(255,255,255,0.68)', marginBottom: 5 }}>
              <span>XP: <strong style={{ color: '#fff' }}>{profile.xp}</strong> / {rank.nextXp}</span>
              <span>{hubT(lang, 'statLikes')}: <strong style={{ color: '#f5c451' }}>{profile.reputation}</strong></span>
            </div>
            <div style={{ height: 8, background: 'rgba(255,255,255,0.1)', overflow: 'hidden', borderRadius: 2 }}>
              <div style={{ width: `${rank.progressPct}%`, height: '100%', background: rank.color }} />
            </div>
            <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.65)', marginTop: 4, textAlign: 'right' }}>
              {hubT(lang, 'memberSince')} {new Date(profile.created_at).toLocaleDateString(locale)}
            </div>
          </div>
          </div>
        </div>

        {/* Profile Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: '0 18px', borderTop: '1px solid #33343a', background: '#1c1d21', flexWrap: 'wrap' }}>
          {([
            { id: 'overview', label: hubT(lang, 'profileTabOverview') },
            { id: 'tiers', label: `${hubT(lang, 'profileTabTiers')} (${tierLists.length})` },
            { id: 'posts', label: `${hubT(lang, 'profileTabPosts')} (${posts.length})` },
            ...(isOwnProfile ? [{ id: 'customize', label: hubT(lang, 'profileTabCustomize') }] : [])
          ] as { id: ProfileTab; label: string }[]).map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              style={{
                padding: '12px 16px',
                background: 'transparent',
                border: 0,
                borderBottom: tab === tb.id ? '2px solid #009eec' : '2px solid transparent',
                color: tab === tb.id ? '#fff' : 'rgba(255,255,255,0.62)',
                fontWeight: 700,
                fontSize: 13.5,
                cursor: 'pointer'
              }}
            >
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lote 2 & 3 Dashboard: XP Bar, 4 Stat Tiles, Checklist, Weekly Quests, Almost There */}
      <ProfileDashboardWidgets userId={profile.id} isOwnProfile={isOwnProfile} />

      {/* Mini Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div className="hub-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>XP</div>
          <strong style={{ fontSize: 22, color: rank.color }}>{profile.xp}</strong>
        </div>
        <div className="hub-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>{hubT(lang, 'statLikes')}</div>
          <strong style={{ fontSize: 22, color: '#f5c451' }}>{profile.reputation}</strong>
        </div>
        <div className="hub-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>{hubT(lang, 'statTierLists')}</div>
          <strong style={{ fontSize: 22 }}>{tierLists.length}</strong>
        </div>
        <div className="hub-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>{hubT(lang, 'statPosts')}</div>
          <strong style={{ fontSize: 22 }}>{posts.length}</strong>
        </div>
      </div>

      {(tab === 'overview' || tab === 'tiers') && (
        <section className="hub-card" style={{ marginBottom: 18 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={17} color="#f5c451" /> {hubT(lang, 'profileTabTiers')} ({tierLists.length})
          </h2>
          {tierLists.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.58)', fontSize: 13.5, margin: 0 }}>{hubT(lang, 'noTierListsYet')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {tierLists.map((tl) => (
                <Link key={tl.id} to={`/tier-lists/${tl.id}`} style={{ padding: 12, borderRadius: 2, background: '#1c1d21', border: '1px solid #33343a', textDecoration: 'none', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{tl.title}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{hubT(lang, CATEGORY_LABEL_KEYS[tl.category])} · {tl.patch}</div>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: '#f5c451' }}>
                    <ThumbsUp size={14} /> {tl.upvotes_count}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {(tab === 'overview' || tab === 'posts') && (
        <section className="hub-card">
          <h2 style={{ margin: '0 0 12px', fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={17} color="#009eec" /> {hubT(lang, 'profileTabPosts')} ({posts.length})
          </h2>
          {posts.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.58)', fontSize: 13.5, margin: 0 }}>{hubT(lang, 'noPostsYetProfile')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {posts.map((p) => (
                <div key={p.id} style={{ padding: 12, borderRadius: 2, background: '#1c1d21', border: '1px solid #33343a' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong>{p.title}</strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#f5c451' }}>
                      <ThumbsUp size={13} /> {p.upvotes_count}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
                    {p.content.slice(0, 160)}{p.content.length > 160 ? '...' : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ReportModal
        open={reportBannerOpen}
        targetId={profile.id}
        targetType="profile_banner"
        onClose={() => setReportBannerOpen(false)}
      />
    </div>
    </div>
  );
}
