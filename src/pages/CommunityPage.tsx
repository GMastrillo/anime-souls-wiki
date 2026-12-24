import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Flame,
  Flag,
  Image as ImageIcon,
  MessageCircle,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Shield,
  ThumbsUp,
  Trash2,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import {
  getTitleOption,
  HEROES,
  HEROES_BY_ID,
  POST_MODE_KEYS,
  POST_TYPE_STYLES
} from '../data/wikiData';
import { AvatarWithFrame } from '../components/AvatarWithFrame';
import { StyledName } from '../components/StyledName';
import { RealtimeChat } from '../components/RealtimeChat';
import { ReportModal } from '../components/ReportModal';
import type { CommunityPostRow, Hero, PostCommentRow, PostMode, PostType } from '../types/wiki';

type FeedFilter = 'all' | 'hot' | PostType;

export function CommunityPage() {
  const { user, profile: myProfile, isStaff, openAuthModal } = useAuth();
  const { lang } = useLang();
  const [searchParams] = useSearchParams();
  const initialHero = searchParams.get('hero') ?? '';

  const [section, setSection] = useState<'feed' | 'chat'>('feed');
  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [votedPostIds, setVotedPostIds] = useState<Set<string>>(new Set());
  const [votedCommentIds, setVotedCommentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [modeFilter, setModeFilter] = useState<'all' | PostMode>('all');
  const [heroFilter, setHeroFilter] = useState<string>(initialHero);

  const [composerOpen, setComposerOpen] = useState(Boolean(initialHero));
  const [postType, setPostType] = useState<PostType>('team');
  const [postMode, setPostMode] = useState<PostMode>('general');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [formation, setFormation] = useState('');
  const [selectedHeroIds, setSelectedHeroIds] = useState<string[]>(initialHero ? [initialHero] : []);
  const [heroPickerQuery, setHeroPickerQuery] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);

  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostCommentRow[]>>({});
  const [commentDraft, setCommentDraft] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const locale = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US';

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!supabase) {
        setLoading(false);
        return;
      }

      let query = supabase
        .from('community_posts')
        .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(80);

      if (heroFilter) query = query.contains('character_ids', [heroFilter]);

      const { data } = await query;
      if (!active) return;
      setPosts((data ?? []) as CommunityPostRow[]);

      if (user) {
        const { data: votes } = await supabase
          .from('votes')
          .select('target_id, target_type')
          .eq('user_id', user.id)
          .in('target_type', ['post', 'comment']);
        if (active) {
          const pSet = new Set<string>();
          const cSet = new Set<string>();
          for (const v of (votes ?? []) as { target_id: string; target_type: string }[]) {
            if (v.target_type === 'post') pSet.add(v.target_id);
            if (v.target_type === 'comment') cSet.add(v.target_id);
          }
          setVotedPostIds(pSet);
          setVotedCommentIds(cSet);
        }
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [heroFilter, user]);

  const hotScore = (p: CommunityPostRow): number => p.upvotes_count * 2 + (p.comments_count ?? 0) * 3;

  const displayedPosts = useMemo(() => {
    let list = [...posts];
    if (modeFilter !== 'all') {
      list = list.filter((p) => (p.metadata?.mode ?? 'general') === modeFilter);
    }
    if (feedFilter === 'hot') {
      return list.sort((a, b) => hotScore(b) - hotScore(a) || b.created_at.localeCompare(a.created_at));
    }
    if (feedFilter === 'all') return list;
    return list.filter((p) => p.type === feedFilter);
  }, [posts, feedFilter, modeFilter]);

  const pinnedPosts = useMemo(() => posts.filter((p) => p.is_pinned).slice(0, 5), [posts]);
  const hotTopics = useMemo(
    () => [...posts].sort((a, b) => hotScore(b) - hotScore(a)).slice(0, 5),
    [posts]
  );

  const pickerMatches = useMemo(() => {
    const q = heroPickerQuery.trim().toLowerCase();
    if (!q) return HEROES.slice(0, 14);
    return HEROES.filter((h) => h.name.toLowerCase().includes(q)).slice(0, 14);
  }, [heroPickerQuery]);

  function toggleHeroSelection(hid: string) {
    setSelectedHeroIds((prev) => {
      if (prev.includes(hid)) return prev.filter((x) => x !== hid);
      const limit = postType === 'team' ? 5 : 10;
      if (prev.length >= limit) return prev;
      return [...prev, hid];
    });
  }

  async function handleImageUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !supabase) return;
    if (!user) {
      openAuthModal();
      return;
    }
    setFormError(null);
    const remaining = 10 - imageUrls.length;
    if (remaining <= 0) {
      setFormError('Maximum 10 images per post.');
      return;
    }
    const files = Array.from(fileList).slice(0, remaining);
    setUploadingImg(true);
    const uploaded: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 4 * 1024 * 1024) {
        setFormError(hubT(lang, 'errImgSize'));
        continue;
      }
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
      const path = `${user.id}/post-${Date.now()}-${i}.${ext}`;
      let { error } = await supabase.storage.from('community-media').upload(path, file, { upsert: true });
      let bucketUsed = 'community-media';
      if (error && error.message.toLowerCase().includes('bucket')) {
        const retry = await supabase.storage.from('profile-media').upload(path, file, { upsert: true });
        error = retry.error;
        bucketUsed = 'profile-media';
      }
      if (error) {
        setFormError(error.message);
        continue;
      }
      const { data } = supabase.storage.from(bucketUsed).getPublicUrl(path);
      uploaded.push(data.publicUrl);
    }
    setUploadingImg(false);
    if (uploaded.length > 0) {
      setImageUrls((prev) => [...prev, ...uploaded].slice(0, 10));
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    if (title.trim().length < 3) {
      setFormError(hubT(lang, 'errTitleLen'));
      return;
    }
    if (content.trim().length < 10) {
      setFormError(hubT(lang, 'errContentLen'));
      return;
    }
    if (postType === 'team' && selectedHeroIds.length === 0) {
      setFormError(hubT(lang, 'errTeamHero'));
      return;
    }

    const primaryImg = imageUrls[0] ?? null;
    const meta: Record<string, unknown> = {};
    if (formation.trim()) meta.formation = formation.trim();
    if (postMode !== 'general') meta.mode = postMode;
    if (primaryImg) meta.image_url = primaryImg;
    if (imageUrls.length > 0) meta.image_urls = imageUrls;

    setSubmitting(true);
    let { data, error } = await supabase
      .from('community_posts')
      .insert({
        user_id: user.id,
        type: postType,
        title: title.trim(),
        content: content.trim(),
        character_ids: selectedHeroIds,
        metadata: meta,
        image_url: primaryImg
      })
      .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
      .single();

    if (error && error.message.includes('image_url')) {
      const retry = await supabase
        .from('community_posts')
        .insert({
          user_id: user.id,
          type: postType,
          title: title.trim(),
          content: content.trim(),
          character_ids: selectedHeroIds,
          metadata: meta
        })
        .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
        .single();
      data = retry.data;
      error = retry.error;
    }

    setSubmitting(false);
    if (error || !data) {
      setFormError(error?.message ?? 'Error publishing post.');
      return;
    }
    setPosts((prev) => [data as CommunityPostRow, ...prev]);
    setTitle('');
    setContent('');
    setFormation('');
    setPostMode('general');
    setSelectedHeroIds([]);
    setImageUrls([]);
    setComposerOpen(false);
  }

  async function togglePostVote(post: CommunityPostRow) {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    const already = votedPostIds.has(post.id);
    if (already) {
      const { error } = await supabase.from('votes').delete().eq('user_id', user.id).eq('target_id', post.id).eq('target_type', 'post');
      if (!error) {
        setVotedPostIds((prev) => { const n = new Set(prev); n.delete(post.id); return n; });
        setPosts((prev) => prev.map((p) => p.id === post.id ? { ...p, upvotes_count: Math.max(0, p.upvotes_count - 1) } : p));
      }
    } else {
      const { error } = await supabase.from('votes').insert({ user_id: user.id, target_id: post.id, target_type: 'post' });
      if (!error) {
        setVotedPostIds((prev) => new Set(prev).add(post.id));
        setPosts((prev) => prev.map((p) => p.id === post.id ? { ...p, upvotes_count: p.upvotes_count + 1 } : p));
      }
    }
  }

  async function togglePin(post: CommunityPostRow) {
    if (!supabase || !isStaff) return;
    const nextPinned = !post.is_pinned;
    const { error } = await supabase.from('community_posts').update({ is_pinned: nextPinned }).eq('id', post.id);
    if (!error) {
      setPosts((prev) => prev.map((p) => p.id === post.id ? { ...p, is_pinned: nextPinned } : p));
    }
  }

  async function handleDeletePost(postId: string) {
    if (!supabase || !window.confirm(hubT(lang, 'confirmDelete'))) return;
    const { error } = await supabase.from('community_posts').delete().eq('id', postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  async function toggleComments(postId: string) {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    if (!supabase) return;
    const { data } = await supabase
      .from('post_comments')
      .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });
    setCommentsByPost((prev) => ({ ...prev, [postId]: (data ?? []) as PostCommentRow[] }));
  }

  async function handleSendComment(postId: string, e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    const clean = commentDraft.trim();
    if (clean.length < 2) return;
    setSendingComment(true);
    const { data, error } = await supabase
      .from('post_comments')
      .insert({ post_id: postId, user_id: user.id, content: clean })
      .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
      .single();
    setSendingComment(false);
    if (!error && data) {
      setCommentsByPost((prev) => ({ ...prev, [postId]: [...(prev[postId] ?? []), data as PostCommentRow] }));
      setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, comments_count: (p.comments_count ?? 0) + 1 } : p));
      setCommentDraft('');
    }
  }

  async function toggleCommentVote(postId: string, comment: PostCommentRow) {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    const already = votedCommentIds.has(comment.id);
    if (already) {
      const { error } = await supabase.from('votes').delete().eq('user_id', user.id).eq('target_id', comment.id).eq('target_type', 'comment');
      if (!error) {
        setVotedCommentIds((prev) => { const n = new Set(prev); n.delete(comment.id); return n; });
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: (prev[postId] ?? []).map((c) => c.id === comment.id ? { ...c, upvotes_count: Math.max(0, c.upvotes_count - 1) } : c)
        }));
      }
    } else {
      const { error } = await supabase.from('votes').insert({ user_id: user.id, target_id: comment.id, target_type: 'comment' });
      if (!error) {
        setVotedCommentIds((prev) => new Set(prev).add(comment.id));
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: (prev[postId] ?? []).map((c) => c.id === comment.id ? { ...c, upvotes_count: c.upvotes_count + 1 } : c)
        }));
      }
    }
  }

  async function handleDeleteComment(postId: string, commentId: string) {
    if (!supabase) return;
    const { error } = await supabase.from('post_comments').delete().eq('id', commentId);
    if (!error) {
      setCommentsByPost((prev) => ({ ...prev, [postId]: (prev[postId] ?? []).filter((c) => c.id !== commentId) }));
      setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count ?? 1) - 1) } : p));
    }
  }

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'feedTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'feedSub')}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`hub-btn${section === 'feed' ? ' hub-btn-primary' : ''}`} onClick={() => setSection('feed')}>
            <Flame size={15} /> {hubT(lang, 'tabFeed')}
          </button>
          <button type="button" className={`hub-btn${section === 'chat' ? ' hub-btn-primary' : ''}`} onClick={() => setSection('chat')}>
            <MessageSquare size={15} /> {hubT(lang, 'tabChat')}
          </button>
        </div>
      </div>

      {section === 'chat' ? (
        <RealtimeChat />
      ) : (
        <div className="hub-feed-layout">
          <div>
            {/* Trigger bar for Create Post Modal */}
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="hub-card"
              style={{
                width: '100%',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                cursor: 'pointer',
                textAlign: 'left',
                color: 'rgba(255,255,255,0.68)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={myProfile?.avatar_url ?? '/portraits/001.jpg'} alt="" className="hub-avatar" />
                <span>{hubT(lang, 'createPostBar')}</span>
              </div>
              <span className="hub-btn hub-btn-primary" style={{ padding: '6px 10px' }}><Plus size={15} /></span>
            </button>

            {/* Filter Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {([
                  { id: 'all', label: hubT(lang, 'filterAll') },
                  { id: 'hot', label: `🔥 ${hubT(lang, 'filterHot')}` },
                  { id: 'team', label: hubT(lang, 'filterTeam') },
                  { id: 'tip', label: hubT(lang, 'filterTip') },
                  { id: 'question', label: hubT(lang, 'filterQuestion') },
                  { id: 'showcase', label: hubT(lang, 'filterShowcase') }
                ] as { id: FeedFilter; label: string }[]).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`hub-btn${feedFilter === f.id ? ' hub-btn-primary' : ''}`}
                    style={{ padding: '6px 11px', fontSize: 12.5 }}
                    onClick={() => setFeedFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <select className="hub-select" style={{ width: 'auto', maxWidth: 195 }} value={modeFilter} onChange={(e) => setModeFilter(e.target.value as 'all' | PostMode)}>
                  <option value="all">{hubT(lang, 'postModeLabel')}: {hubT(lang, 'filterAll')}</option>
                  {(Object.keys(POST_MODE_KEYS) as PostMode[]).map((mk) => (
                    <option key={mk} value={mk}>{hubT(lang, POST_MODE_KEYS[mk])}</option>
                  ))}
                </select>
                {heroFilter && (
                  <button type="button" className="hub-btn" style={{ padding: '5px 9px', fontSize: 12 }} onClick={() => setHeroFilter('')}>
                    {HEROES_BY_ID.get(heroFilter)?.name ?? heroFilter} <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <p style={{ color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'loading')}</p>
            ) : displayedPosts.length === 0 ? (
              <div className="hub-card" style={{ textAlign: 'center', padding: 36 }}>
                <p style={{ margin: 0, color: 'rgba(255,255,255,0.65)' }}>{hubT(lang, 'noPosts')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {displayedPosts.map((p) => {
                  const style = POST_TYPE_STYLES[p.type] ?? POST_TYPE_STYLES.tip;
                  const authorTitle = getTitleOption(p.profiles?.title_id);
                  const postHeroes = p.character_ids.map((cid) => HEROES_BY_ID.get(cid)).filter((h): h is Hero => Boolean(h));
                  const voted = votedPostIds.has(p.id);
                  const canDelete = Boolean(user && (user.id === p.user_id || isStaff));
                  const commentsOpen = openCommentsPostId === p.id;
                  const comments = commentsByPost[p.id] ?? [];
                  const postImgs: string[] = Array.isArray(p.metadata?.image_urls) && p.metadata.image_urls.length > 0
                    ? p.metadata.image_urls.filter((u): u is string => typeof u === 'string')
                    : (p.image_url || p.metadata?.image_url ? [String(p.image_url || p.metadata?.image_url)] : []);
                  const modeKey = p.metadata?.mode as PostMode | undefined;

                  return (
                    <article key={p.id} className="hub-card" style={{ borderColor: p.is_pinned ? 'rgba(245,196,81,0.45)' : undefined }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <AvatarWithFrame
                            src={p.profiles?.avatar_url ?? '/portraits/001.jpg'}
                            alt={p.profiles?.username ?? ''}
                            size={38}
                            frameId={p.profiles?.frame_id}
                          />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <Link to={`/perfil/${encodeURIComponent(p.profiles?.username ?? '')}`} style={{ fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                                <StyledName name={p.profiles?.username ?? hubT(lang, 'playerFallback')} nickColor={p.profiles?.nick_color} />
                              </Link>
                              <span style={{ fontSize: 11, fontWeight: 700, color: authorTitle.color, background: 'rgba(255,255,255,0.06)', padding: '1px 7px', borderRadius: 2 }}>
                                {hubT(lang, authorTitle.labelKey)}
                              </span>
                              {p.profiles?.role && p.profiles.role !== 'user' && <Shield size={13} color="#009eec" />}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.52)' }}>
                              {new Date(p.created_at).toLocaleDateString(locale)}
                              {modeKey && POST_MODE_KEYS[modeKey] ? ` · ${hubT(lang, POST_MODE_KEYS[modeKey])}` : ''}
                              {p.metadata?.formation ? ` · ${p.metadata.formation}` : ''}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                          {p.is_pinned && <span title={hubT(lang, 'pinBtn')} style={{ color: '#f5c451' }}><Pin size={14} /></span>}
                          <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 2, background: style.bg, color: style.color }}>
                            {hubT(lang, style.labelKey)}
                          </span>
                          {isStaff && (
                            <button type="button" className="hub-btn" style={{ padding: 5 }} title={hubT(lang, 'pinBtn')} onClick={() => void togglePin(p)}>
                              <Pin size={13} />
                            </button>
                          )}
                          <button type="button" className="hub-btn" style={{ padding: 5 }} title={hubT(lang, 'reportBtn')} onClick={() => setReportTargetId(p.id)}>
                            <Flag size={13} />
                          </button>
                          {canDelete && (
                            <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 5 }} title={hubT(lang, 'delete')} onClick={() => void handleDeletePost(p.id)}>
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 style={{ margin: '12px 0 6px', fontSize: 18 }}>{p.title}</h3>
                      <p style={{ margin: '0 0 12px', color: 'rgba(255,255,255,0.86)', fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-line' }}>
                        {p.content}
                      </p>

                      {postImgs.length > 0 && (
                        <div
                          style={{
                            marginBottom: 12,
                            display: 'grid',
                            gridTemplateColumns: postImgs.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(180px, 1fr))',
                            gap: 8
                          }}
                        >
                          {postImgs.map((src, idx) => (
                            <img
                              key={`${p.id}-img-${idx}`}
                              src={src}
                              alt={`${p.title} (${idx + 1})`}
                              onClick={() => setLightboxUrl(src)}
                              style={{
                                width: '100%',
                                maxHeight: postImgs.length === 1 ? 420 : 240,
                                objectFit: postImgs.length === 1 ? 'contain' : 'cover',
                                background: '#15161a',
                                borderRadius: 2,
                                border: '1px solid #33343a',
                                display: 'block',
                                cursor: 'zoom-in'
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {postHeroes.length > 0 && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                          {postHeroes.map((h) => (
                            <Link
                              key={h.id}
                              to={`/personagens/${h.slug}`}
                              className="hub-hero-chip"
                              style={{ width: 66, height: 74, textDecoration: 'none' }}
                              title={h.name}
                            >
                              <img src={h.portrait} alt={h.name} loading="lazy" />
                              <span>{h.name}</span>
                            </Link>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid #33343a' }}>
                        <button type="button" className={`hub-btn${voted ? ' hub-btn-primary' : ''}`} style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => void togglePostVote(p)}>
                          <ThumbsUp size={14} /> {voted ? hubT(lang, 'likedBtn') : hubT(lang, 'likeBtn')} ({p.upvotes_count})
                        </button>
                        <button type="button" className="hub-btn" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => void toggleComments(p.id)}>
                          <MessageCircle size={14} /> {hubT(lang, 'commentsBtn')} ({p.comments_count ?? 0})
                        </button>
                      </div>

                      {commentsOpen && (
                        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #33343a', display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {comments.length === 0 ? (
                            <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.55)' }}>{hubT(lang, 'noComments')}</p>
                          ) : (
                            comments.map((c) => {
                              const cVoted = votedCommentIds.has(c.id);
                              const canDelC = Boolean(user && (user.id === c.user_id || isStaff));
                              const cTitle = getTitleOption(c.profiles?.title_id);
                              return (
                                <div key={c.id} style={{ background: '#1c1d21', border: '1px solid #33343a', padding: 10, borderRadius: 2, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                                  <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                      <Link to={`/perfil/${encodeURIComponent(c.profiles?.username ?? '')}`} style={{ fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
                                        <StyledName name={c.profiles?.username ?? hubT(lang, 'playerFallback')} nickColor={c.profiles?.nick_color} />
                                      </Link>
                                      <span style={{ fontSize: 10.5, color: cTitle.color }}>{hubT(lang, cTitle.labelKey)}</span>
                                    </div>
                                    <p style={{ margin: 0, fontSize: 13.5, color: 'rgba(255,255,255,0.82)', whiteSpace: 'pre-line' }}>{c.content}</p>
                                  </div>
                                  <div style={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
                                    <button type="button" className={`hub-btn${cVoted ? ' hub-btn-primary' : ''}`} style={{ padding: '4px 8px', fontSize: 11.5 }} onClick={() => void toggleCommentVote(p.id, c)}>
                                      <ThumbsUp size={12} /> {c.upvotes_count}
                                    </button>
                                    {canDelC && (
                                      <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 5 }} onClick={() => void handleDeleteComment(p.id, c.id)}>
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}

                          <form onSubmit={(e) => void handleSendComment(p.id, e)} style={{ display: 'flex', gap: 8 }}>
                            <input
                              className="hub-input"
                              maxLength={1200}
                              placeholder={user ? hubT(lang, 'commentPh') : hubT(lang, 'commentLoginPh')}
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                            />
                            <button type="submit" className="hub-btn hub-btn-primary" disabled={sendingComment}>
                              <Send size={14} />
                            </button>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="hub-card">
              <h3 style={{ margin: '0 0 10px', fontSize: 14.5, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Pin size={15} color="#f5c451" /> {hubT(lang, 'pinnedTitle')}
              </h3>
              {pinnedPosts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.55)' }}>{hubT(lang, 'noPinned')}</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {pinnedPosts.map((pp) => (
                    <button key={pp.id} type="button" onClick={() => void toggleComments(pp.id)} style={{ textAlign: 'left', background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, padding: 10, color: '#fff', cursor: 'pointer' }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{pp.title}</div>
                      <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)', marginTop: 2 }}>{pp.profiles?.username ?? 'Staff'}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hub-card">
              <h3 style={{ margin: '0 0 10px', fontSize: 14.5, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Flame size={15} color="#fb7185" /> {hubT(lang, 'hotTopicsTitle')}
              </h3>
              {hotTopics.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.55)' }}>{hubT(lang, 'noHot')}</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {hotTopics.map((ht, i) => (
                    <button key={ht.id} type="button" onClick={() => setFeedFilter('hot')} style={{ textAlign: 'left', background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, padding: 10, color: '#fff', cursor: 'pointer' }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>#{i + 1} {ht.title}</div>
                      <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)', marginTop: 2 }}>
                        👍 {ht.upvotes_count} · 💬 {ht.comments_count ?? 0} · {ht.profiles?.username ?? hubT(lang, 'playerFallback')}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Modal Composer 2.0 */}
          {composerOpen && (
            <div className="hub-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setComposerOpen(false)}>
              <div className="hub-modal" style={{ maxWidth: 680, maxHeight: '92vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h2 style={{ margin: 0, fontSize: 19 }}>{hubT(lang, 'createPostTitle')}</h2>
                  <button type="button" className="hub-btn" style={{ padding: 6 }} onClick={() => setComposerOpen(false)}>
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={(e) => void handlePublish(e)} style={{ display: 'grid', gap: 12 }}>
                  <div className="hub-composer-tabs" style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {(['team', 'tip', 'question', 'showcase'] as PostType[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        className={`hub-btn${postType === pt ? ' hub-btn-primary' : ''}`}
                        style={{ padding: '6px 12px', fontSize: 12.5 }}
                        onClick={() => setPostType(pt)}
                      >
                        {hubT(lang, POST_TYPE_STYLES[pt].labelKey)}
                      </button>
                    ))}
                  </div>

                  <div className="hub-post-title-row">
                    <input className="hub-input" maxLength={120} placeholder={hubT(lang, 'postTitlePh')} value={title} onChange={(e) => setTitle(e.target.value)} />
                    <select className="hub-select" value={postMode} onChange={(e) => setPostMode(e.target.value as PostMode)}>
                      {(Object.keys(POST_MODE_KEYS) as PostMode[]).map((mk) => (
                        <option key={mk} value={mk}>{hubT(lang, POST_MODE_KEYS[mk])}</option>
                      ))}
                    </select>
                  </div>

                  {postType === 'team' && (
                    <>
                      <input className="hub-input" maxLength={120} placeholder={hubT(lang, 'postFormationPh')} value={formation} onChange={(e) => setFormation(e.target.value)} />
                      {/* 5-Slot Visual Team Preview */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
                        {[0, 1, 2, 3, 4].map((slotIdx) => {
                          const hid = selectedHeroIds[slotIdx];
                          const hero = hid ? HEROES_BY_ID.get(hid) : undefined;
                          return (
                            <button
                              key={slotIdx}
                              type="button"
                              onClick={() => hid && toggleHeroSelection(hid)}
                              style={{
                                height: 84,
                                background: '#23242a',
                                border: hero ? '1px solid #009eec' : '1px dashed #475569',
                                borderRadius: 2,
                                padding: 0,
                                overflow: 'hidden',
                                position: 'relative',
                                color: 'rgba(255,255,255,0.4)',
                                cursor: hero ? 'pointer' : 'default'
                              }}
                            >
                              {hero ? (
                                <>
                                  <img src={hero.portrait} alt={hero.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.82)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '2px' }}>
                                    {hero.name}
                                  </span>
                                </>
                              ) : (
                                <span style={{ fontSize: 11, fontWeight: 700 }}>Slot {slotIdx + 1}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.68)', marginBottom: 6 }}>
                      {hubT(lang, 'postHeroesLabel')} ({selectedHeroIds.length}/{postType === 'team' ? 5 : 10})
                    </label>
                    <input className="hub-input" placeholder={hubT(lang, 'postHeroesSearchPh')} value={heroPickerQuery} onChange={(e) => setHeroPickerQuery(e.target.value)} />
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                      {pickerMatches.map((h) => {
                        const active = selectedHeroIds.includes(String(h.id));
                        return (
                          <button key={h.id} type="button" className={`hub-btn${active ? ' hub-btn-primary' : ''}`} style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => toggleHeroSelection(String(h.id))}>
                            <img src={h.portrait} alt={h.name} style={{ width: 20, height: 20, objectFit: 'cover' }} />
                            {h.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <textarea className="hub-textarea" rows={4} maxLength={3000} placeholder={hubT(lang, 'postContentPh')} value={content} onChange={(e) => setContent(e.target.value)} />

                  {/* Post Image Upload (up to 10 images) */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.68)' }}>
                        {hubT(lang, 'postImageLabel')} · {imageUrls.length}/10
                      </label>
                      <label className="hub-btn" style={{ padding: '5px 10px', fontSize: 12, cursor: imageUrls.length >= 10 ? 'not-allowed' : 'pointer', opacity: imageUrls.length >= 10 ? 0.5 : 1 }}>
                        <ImageIcon size={14} /> {uploadingImg ? hubT(lang, 'postImageUploading') : hubT(lang, 'postImageBtn')}
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          style={{ display: 'none' }}
                          disabled={uploadingImg || imageUrls.length >= 10}
                          onChange={(e) => {
                            void handleImageUpload(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    {imageUrls.length > 0 && (
                      <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
                        {imageUrls.map((url, idx) => (
                          <div key={`upload-${idx}`} style={{ position: 'relative', borderRadius: 2, border: '1px solid #33343a', overflow: 'hidden', background: '#15161a' }}>
                            <img src={url} alt={`Preview ${idx + 1}`} style={{ width: '100%', height: 96, objectFit: 'cover', display: 'block' }} />
                            <button
                              type="button"
                              className="hub-btn hub-btn-danger"
                              style={{ position: 'absolute', top: 4, right: 4, padding: 3 }}
                              onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                              title={hubT(lang, 'postImageRemove')}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {formError && <p style={{ margin: 0, color: '#fca5a5', fontSize: 13 }}>{formError}</p>}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="hub-btn" onClick={() => setComposerOpen(false)}>{hubT(lang, 'cancel')}</button>
                    <button type="submit" className="hub-btn hub-btn-primary" disabled={submitting || uploadingImg}>
                      {submitting ? hubT(lang, 'publishing') : hubT(lang, 'publishBtn')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <ReportModal open={reportTargetId !== null} targetId={reportTargetId ?? ''} targetType="post" onClose={() => setReportTargetId(null)} />
          {lightboxUrl && (
            <div className="hub-modal-backdrop" onClick={() => setLightboxUrl(null)} style={{ zIndex: 120, cursor: 'zoom-out' }}>
              <button
                type="button"
                className="hub-btn"
                onClick={() => setLightboxUrl(null)}
                style={{ position: 'fixed', top: 16, right: 16, zIndex: 125, padding: 8 }}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <img
                src={lightboxUrl}
                alt="Full preview"
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: '94vw', maxHeight: '90vh', objectFit: 'contain', border: '1px solid #33343a', borderRadius: 2, cursor: 'default' }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
