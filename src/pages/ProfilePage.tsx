import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Check, Image as ImageIcon, MessageSquare, Shield, Sparkles, ThumbsUp, Upload } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import {
  CATEGORY_LABELS,
  computeRank,
  getTitleOption,
  HEROES,
  PROFILE_BANNERS,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  UPLOAD_MIN_XP
} from '../data/wikiData';
import type { CommunityPostRow, Profile, TierListRow } from '../types/wiki';

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user, profile: myProfile, refreshProfile } = useAuth();
  const { lang } = useLang();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tierLists, setTierLists] = useState<TierListRow[]>([]);
  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [bannerId, setBannerId] = useState('default');
  const [customBannerUrl, setCustomBannerUrl] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [frameId, setFrameId] = useState('none');
  const [titleId, setTitleId] = useState('novato');
  const [heroAvatarQuery, setHeroAvatarQuery] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'banner' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      setBio(typed.bio ?? '');
      setBannerId(typed.banner_id ?? 'default');
      setCustomBannerUrl(typed.custom_banner_url ?? null);
      setAvatarUrl(typed.avatar_url ?? null);
      setFrameId(typed.frame_id ?? 'none');
      setTitleId(typed.title_id ?? 'novato');

      const [tlRes, postRes] = await Promise.all([
        supabase.from('tier_lists').select('*').eq('user_id', typed.id).order('created_at', { ascending: false }),
        supabase.from('community_posts').select('*').eq('user_id', typed.id).order('created_at', { ascending: false })
      ]);

      if (!active) return;
      setTierLists((tlRes.data ?? []) as TierListRow[]);
      setPosts((postRes.data ?? []) as CommunityPostRow[]);
      setLoading(false);
    }

    void load();
    return () => { active = false; };
  }, [username, myProfile]);

  const avatarHeroMatches = useMemo(() => {
    const q = heroAvatarQuery.trim().toLowerCase();
    if (!q) return HEROES.slice(0, 12);
    return HEROES.filter((h) => h.name.toLowerCase().includes(q)).slice(0, 12);
  }, [heroAvatarQuery]);

  async function handleFileUpload(kind: 'avatar' | 'banner', file: File | undefined) {
    if (!file || !supabase || !profile || !isOwnProfile) return;
    setUploadError(null);
    if (!canUploadMedia) {
      setUploadError(`Upload próprio libera com ${UPLOAD_MIN_XP} XP (Nível 4).`);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Imagem muito grande. Limite máximo: 2 MB.');
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
    const path = `${profile.id}/${kind}-${Date.now()}.${ext}`;
    setUploadingKind(kind);
    const { error } = await supabase.storage.from('profile-media').upload(path, file, { upsert: true });
    setUploadingKind(null);
    if (error) {
      setUploadError(`Erro no upload: ${error.message}`);
      return;
    }
    const { data } = supabase.storage.from('profile-media').getPublicUrl(path);
    if (kind === 'avatar') {
      setAvatarUrl(data.publicUrl);
    } else {
      setCustomBannerUrl(data.publicUrl);
    }
  }

  async function saveCustomization() {
    if (!supabase || !profile || !isOwnProfile) return;
    setSaving(true);
    const payload = {
      bio: bio.trim(),
      banner_id: bannerId,
      custom_banner_url: customBannerUrl,
      avatar_url: avatarUrl,
      frame_id: frameId,
      title_id: titleId
    };
    const { error } = await supabase.from('profiles').update(payload).eq('id', profile.id);
    setSaving(false);
    if (!error) {
      setProfile({ ...profile, ...payload });
      setEditing(false);
      await refreshProfile();
    }
  }

  if (loading) return <div className="hub-content"><p>Carregando perfil...</p></div>;

  if (!profile) {
    return (
      <div className="hub-content">
        <div className="hub-card">
          <h2>Perfil não encontrado</h2>
          <p style={{ color: '#94a3b8' }}>Nenhum jogador encontrado com o nome <strong>{username}</strong>.</p>
          <Link to="/membros" className="hub-btn">Ver todos os membros</Link>
        </div>
      </div>
    );
  }

  const rank = computeRank(profile.xp);
  const banner = PROFILE_BANNERS.find((b) => b.id === profile.banner_id) ?? PROFILE_BANNERS[0];
  const frame = PROFILE_FRAMES.find((f) => f.id === profile.frame_id) ?? PROFILE_FRAMES[0];
  const equippedTitle = getTitleOption(profile.title_id);
  const bannerStyle = (editing ? customBannerUrl : profile.custom_banner_url)
    ? `url(${editing ? customBannerUrl : profile.custom_banner_url}) center/cover no-repeat`
    : (PROFILE_BANNERS.find((b) => b.id === (editing ? bannerId : profile.banner_id)) ?? banner).previewStyle;

  const badges: string[] = [];
  if (profile.role === 'admin') badges.push('Admin');
  if (profile.role === 'mod') badges.push('Moderador');
  if (tierLists.length >= 1) badges.push('Criador de Tier List');
  if (posts.length >= 3) badges.push('Mentor da Comunidade');
  if (profile.reputation >= 25) badges.push('Destaque da Wiki');

  return (
    <div className="hub-content">
      <div className="hub-card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ height: 155, background: bannerStyle, position: 'relative' }}>
          {isOwnProfile && (
            <button
              type="button"
              className="hub-btn"
              style={{ position: 'absolute', top: 14, right: 14 }}
              onClick={() => setEditing((v) => !v)}
            >
              <Sparkles size={15} /> {editing ? hubT(lang, 'closeEditor') : hubT(lang, 'customizeProfile')}
            </button>
          )}
        </div>

        <div style={{ padding: '0 22px 22px', marginTop: -46, display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
            <img
              src={(editing ? avatarUrl : profile.avatar_url) ?? '/portraits/001.jpg'}
              alt={profile.username}
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                objectFit: 'cover',
                border: (PROFILE_FRAMES.find((f) => f.id === (editing ? frameId : profile.frame_id)) ?? frame).previewStyle,
                background: '#1c1d21'
              }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 24 }}>{profile.username}</h1>
                <span style={{ background: rank.color, color: '#090c12', fontWeight: 900, fontSize: 11.5, padding: '3px 9px', borderRadius: 999 }}>
                  Nível {rank.level}
                </span>
                <span style={{ background: 'rgba(255,255,255,0.08)', color: equippedTitle.color, fontWeight: 800, fontSize: 11.5, padding: '3px 9px', borderRadius: 999 }}>
                  {equippedTitle.label}
                </span>
                {profile.role !== 'user' && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(0,158,236,0.18)', color: '#009eec', padding: '3px 8px', borderRadius: 999, fontSize: 11.5, fontWeight: 700 }}>
                    <Shield size={12} /> {profile.role.toUpperCase()}
                  </span>
                )}
              </div>
              {profile.bio && <p style={{ margin: '6px 0 0', color: '#cbd5e1', fontSize: 13.5 }}>{profile.bio}</p>}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                {badges.map((b) => (
                  <span key={b} style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.07)', color: '#e2e8f0' }}>
                    ★ {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ minWidth: 230 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#94a3b8', marginBottom: 4 }}>
              <span>XP: <strong style={{ color: '#fff' }}>{profile.xp}</strong> / {rank.nextXp}</span>
              <span>Likes: <strong style={{ color: '#f5c451' }}>{profile.reputation}</strong></span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.09)', overflow: 'hidden' }}>
              <div style={{ width: `${rank.progressPct}%`, height: '100%', background: rank.color }} />
            </div>
          </div>
        </div>

        {editing && isOwnProfile && (
          <div style={{ padding: '18px 22px 22px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'grid', gap: 16 }}>
            {uploadError && (
              <div className="hub-banner-notice" style={{ margin: 0, borderColor: '#ef4444', color: '#fecaca', background: 'rgba(239,68,68,0.14)' }}>
                {uploadError}
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#cbd5e1' }}>Bio (máx. 240 caracteres)</label>
              <input className="hub-input" maxLength={240} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Ex: Main Aeonar & Varek · Top 10 Torre" />
            </div>

            {/* Títulos Equipáveis */}
            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#cbd5e1' }}>Título Equipável</label>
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
                      style={{
                        borderColor: titleId === t.id ? '#009eec' : undefined,
                        color: t.color,
                        opacity: locked ? 0.45 : 1,
                        padding: '6px 10px',
                        fontSize: 12.5
                      }}
                    >
                      {t.label} {locked ? (t.staffOnly ? '(Staff)' : `(${t.minXp} XP)`) : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Foto de Perfil: 179 Heróis + Upload Lv 4+ */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                <label style={{ fontSize: 13, color: '#cbd5e1' }}>Foto de Perfil (Heróis grátis ou Upload próprio com {UPLOAD_MIN_XP}+ XP)</label>
                <label className="hub-btn" style={{ opacity: canUploadMedia ? 1 : 0.45, cursor: canUploadMedia ? 'pointer' : 'not-allowed', padding: '6px 10px', fontSize: 12.5 }}>
                  <Upload size={14} /> {uploadingKind === 'avatar' ? 'Enviando...' : canUploadMedia ? 'Subir foto (2MB)' : `Upload (${UPLOAD_MIN_XP} XP)`}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!canUploadMedia || uploadingKind !== null}
                    style={{ display: 'none' }}
                    onChange={(e) => void handleFileUpload('avatar', e.target.files?.[0])}
                  />
                </label>
              </div>
              <input
                className="hub-input"
                placeholder="Escolher retrato de um herói (ex: Solvane, Aeonar, Varek)..."
                value={heroAvatarQuery}
                onChange={(e) => setHeroAvatarQuery(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {avatarHeroMatches.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setAvatarUrl(h.portrait)}
                    style={{
                      padding: 2,
                      borderRadius: 2,
                      border: avatarUrl === h.portrait ? '2px solid #009eec' : '1px solid rgba(255,255,255,0.12)',
                      background: 'transparent',
                      cursor: 'pointer'
                    }}
                    title={h.name}
                  >
                    <img src={h.portrait} alt={h.name} style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover', display: 'block' }} />
                  </button>
                ))}
              </div>
            </div>

            {/* Banner: Presets + Upload Lv 4+ */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                <label style={{ fontSize: 13, color: '#cbd5e1' }}>Banner de Perfil</label>
                <label className="hub-btn" style={{ opacity: canUploadMedia ? 1 : 0.45, cursor: canUploadMedia ? 'pointer' : 'not-allowed', padding: '6px 10px', fontSize: 12.5 }}>
                  <ImageIcon size={14} /> {uploadingKind === 'banner' ? 'Enviando...' : canUploadMedia ? 'Subir banner (2MB)' : `Upload (${UPLOAD_MIN_XP} XP)`}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!canUploadMedia || uploadingKind !== null}
                    style={{ display: 'none' }}
                    onChange={(e) => void handleFileUpload('banner', e.target.files?.[0])}
                  />
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {PROFILE_BANNERS.map((b) => {
                  const locked = profile.xp < b.minXp && profile.role === 'user';
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setBannerId(b.id);
                        setCustomBannerUrl(null);
                      }}
                      className="hub-btn"
                      style={{
                        borderColor: !customBannerUrl && bannerId === b.id ? '#009eec' : undefined,
                        opacity: locked ? 0.45 : 1,
                        padding: '6px 10px',
                        fontSize: 12.5
                      }}
                    >
                      <span style={{ width: 28, height: 16, borderRadius: 4, background: b.previewStyle, display: 'inline-block' }} />
                      {b.label} {locked ? `(${b.minXp} XP)` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Molduras */}
            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#cbd5e1' }}>Moldura do Avatar</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {PROFILE_FRAMES.map((f) => {
                  const locked = profile.xp < f.minXp && profile.role === 'user';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      disabled={locked}
                      onClick={() => setFrameId(f.id)}
                      className="hub-btn"
                      style={{
                        borderColor: frameId === f.id ? '#009eec' : undefined,
                        opacity: locked ? 0.45 : 1,
                        padding: '6px 10px',
                        fontSize: 12.5
                      }}
                    >
                      <span style={{ width: 16, height: 16, borderRadius: '50%', border: f.previewStyle, display: 'inline-block' }} />
                      {f.label} {locked ? `(${f.minXp} XP)` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="hub-btn hub-btn-primary" disabled={saving} onClick={() => void saveCustomization()}>
                <Check size={16} /> {saving ? hubT(lang, 'saving') : hubT(lang, 'saveProfile')}
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <section className="hub-card">
          <h2 style={{ margin: '0 0 12px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} color="#f5c451" /> Tier Lists ({tierLists.length})
          </h2>
          {tierLists.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: 13.5 }}>Nenhuma Tier List publicada ainda.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {tierLists.map((tl) => (
                <Link key={tl.id} to={`/tier-lists/${tl.id}`} style={{ padding: 12, borderRadius: 2, background: '#1c1d21', textDecoration: 'none', color: '#eef2f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{tl.title}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>{CATEGORY_LABELS[tl.category]} · {tl.patch}</div>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: '#f5c451' }}>
                    <ThumbsUp size={14} /> {tl.upvotes_count}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="hub-card">
          <h2 style={{ margin: '0 0 12px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={18} color="#009eec" /> Publicações no Feed ({posts.length})
          </h2>
          {posts.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: 13.5 }}>Nenhuma dica ou composição publicada ainda.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {posts.map((p) => (
                <div key={p.id} style={{ padding: 12, borderRadius: 2, background: '#1c1d21' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong>{p.title}</strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#f5c451' }}>
                      <ThumbsUp size={13} /> {p.upvotes_count}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: '#cbd5e1' }}>
                    {p.content.slice(0, 140)}{p.content.length > 140 ? '...' : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
