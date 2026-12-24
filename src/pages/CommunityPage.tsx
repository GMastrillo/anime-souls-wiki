import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Flame,
  Flag,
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
import { getTitleOption, HEROES, HEROES_BY_ID, POST_TYPE_LABELS } from '../data/wikiData';
import { RealtimeChat } from '../components/RealtimeChat';
import { ReportModal } from '../components/ReportModal';
import type { CommunityPostRow, Hero, PostCommentRow, PostType } from '../types/wiki';

type FeedFilter = 'all' | 'hot' | PostType;

export function CommunityPage() {
  const { user, profile: myProfile, isStaff, openAuthModal } = useAuth();
  const [searchParams] = useSearchParams();
  const initialHero = searchParams.get('hero') ?? '';

  const [section, setSection] = useState<'feed' | 'chat'>('feed');
  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [votedPostIds, setVotedPostIds] = useState<Set<string>>(new Set());
  const [votedCommentIds, setVotedCommentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [heroFilter, setHeroFilter] = useState<string>(initialHero);

  const [composerOpen, setComposerOpen] = useState(Boolean(initialHero));
  const [postType, setPostType] = useState<PostType>('team');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [formation, setFormation] = useState('');
  const [selectedHeroIds, setSelectedHeroIds] = useState<string[]>(initialHero ? [initialHero] : []);
  const [heroPickerQuery, setHeroPickerQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);

  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostCommentRow[]>>({});
  const [commentDraft, setCommentDraft] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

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
        .select('*, profiles(username, avatar_url, role, frame_id, title_id)')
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
    const list = [...posts];
    if (feedFilter === 'hot') {
      return list.sort((a, b) => hotScore(b) - hotScore(a) || b.created_at.localeCompare(a.created_at));
    }
    if (feedFilter === 'all') return list;
    return list.filter((p) => p.type === feedFilter);
  }, [posts, feedFilter]);

  const pinnedPosts = useMemo(() => posts.filter((p) => p.is_pinned).slice(0, 5), [posts]);
  const hotTopics = useMemo(
    () => [...posts].sort((a, b) => hotScore(b) - hotScore(a)).slice(0, 5),
    [posts]
  );

  const pickerMatches = useMemo(() => {
    const q = heroPickerQuery.trim().toLowerCase();
    if (!q) return HEROES.slice(0, 12);
    return HEROES.filter((h) => h.name.toLowerCase().includes(q)).slice(0, 12);
  }, [heroPickerQuery]);

  function toggleHeroSelection(hid: string) {
    setSelectedHeroIds((prev) =>
      prev.includes(hid) ? prev.filter((x) => x !== hid) : [...prev, hid].slice(0, 10)
    );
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
      setFormError('Título precisa ter pelo menos 3 caracteres.');
      return;
    }
    if (content.trim().length < 10) {
      setFormError('Escreva pelo menos 10 caracteres.');
      return;
    }
    if (postType === 'team' && selectedHeroIds.length === 0) {
      setFormError('Selecione pelo menos 1 herói para o Time.');
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase
      .from('community_posts')
      .insert({
        user_id: user.id,
        type: postType,
        title: title.trim(),
        content: content.trim(),
        character_ids: selectedHeroIds,
        metadata: formation.trim() ? { formation: formation.trim() } : {}
      })
      .select('*, profiles(username, avatar_url, role, frame_id, title_id)')
      .single();

    setSubmitting(false);
    if (error || !data) {
      setFormError(error?.message ?? 'Erro ao publicar.');
      return;
    }
    setPosts((prev) => [data as CommunityPostRow, ...prev]);
    setTitle('');
    setContent('');
    setFormation('');
    setSelectedHeroIds([]);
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
    if (!supabase) return;
    if (!window.confirm('Apagar esta publicação?')) return;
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
      .select('*, profiles(username, avatar_url, role, frame_id, title_id)')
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
      .select('*, profiles(username, avatar_url, role, frame_id, title_id)')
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
      {/* Banner Header do Feed Geral */}
      <div
        className="hub-card"
        style={{
          background: 'linear-gradient(135deg, rgba(37,99,235,0.28), rgba(236,72,153,0.18) 55%, rgba(16,21,33,0.96))',
          marginBottom: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14
        }}
      >
        <div>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.07em' }}>COMUNIDADE ANIME SOULS</span>
          <h1 style={{ margin: '4px 0 4px', fontSize: 26 }}>Feed Geral, Hot Topics &amp; Chat</h1>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: 13.5 }}>
            Publique dicas, times, dúvidas, ajude membros nos comentários e ganhe XP no Ranking.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`hub-btn${section === 'feed' ? ' hub-btn-primary' : ''}`} onClick={() => setSection('feed')}>
            <Flame size={15} /> Feed Geral
          </button>
          <button type="button" className={`hub-btn${section === 'chat' ? ' hub-btn-primary' : ''}`} onClick={() => setSection('chat')}>
            <MessageSquare size={15} /> Chat ao Vivo
          </button>
        </div>
      </div>

      {section === 'chat' ? (
        <RealtimeChat />
      ) : (
        <div className="hub-feed-layout">
          {/* Coluna Principal do Feed */}
          <div>
            {/* Barra rápida "Criar uma publicação +" */}
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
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
                color: '#94a3b8'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={myProfile?.avatar_url ?? '/portraits/001.jpg'} alt="" className="hub-avatar" />
                <span>Criar uma publicação (dica, time, dúvida ou showcase)...</span>
              </div>
              <span className="hub-btn hub-btn-primary" style={{ padding: '6px 10px' }}><Plus size={15} /></span>
            </button>

            {composerOpen && (
              <form onSubmit={(e) => void handlePublish(e)} className="hub-card" style={{ marginBottom: 16, display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(['team', 'tip', 'question', 'showcase'] as PostType[]).map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      className={`hub-btn${postType === pt ? ' hub-btn-primary' : ''}`}
                      style={{ padding: '6px 11px', fontSize: 12.5 }}
                      onClick={() => setPostType(pt)}
                    >
                      {POST_TYPE_LABELS[pt].label}
                    </button>
                  ))}
                </div>

                <input className="hub-input" maxLength={120} placeholder="Título da publicação..." value={title} onChange={(e) => setTitle(e.target.value)} />

                {postType === 'team' && (
                  <input className="hub-input" maxLength={120} placeholder="Formação / Runas (opcional, ex: 2-3 · Fúria/Vigor)" value={formation} onChange={(e) => setFormation(e.target.value)} />
                )}

                <div>
                  <label style={{ display: 'block', fontSize: 12.5, color: '#94a3b8', marginBottom: 6 }}>
                    Personagens citados ({selectedHeroIds.length}/10) — vincula automaticamente à página do herói:
                  </label>
                  {selectedHeroIds.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                      {selectedHeroIds.map((hid) => {
                        const h = HEROES_BY_ID.get(hid);
                        if (!h) return null;
                        return (
                          <button key={hid} type="button" className="hub-btn" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => toggleHeroSelection(hid)}>
                            <img src={h.portrait} alt={h.name} style={{ width: 20, height: 20, borderRadius: 4, objectFit: 'cover' }} />
                            {h.name} <X size={12} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <input className="hub-input" placeholder="Buscar herói para marcar..." value={heroPickerQuery} onChange={(e) => setHeroPickerQuery(e.target.value)} />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {pickerMatches.map((h) => {
                      const active = selectedHeroIds.includes(String(h.id));
                      return (
                        <button key={h.id} type="button" className={`hub-btn${active ? ' hub-btn-primary' : ''}`} style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => toggleHeroSelection(String(h.id))}>
                          <img src={h.portrait} alt={h.name} style={{ width: 20, height: 20, borderRadius: 4, objectFit: 'cover' }} />
                          {h.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <textarea className="hub-textarea" rows={4} maxLength={3000} placeholder="Escreva sua dica, composição ou dúvida..." value={content} onChange={(e) => setContent(e.target.value)} />
                {formError && <p style={{ margin: 0, color: '#fca5a5', fontSize: 13 }}>{formError}</p>}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="hub-btn" onClick={() => setComposerOpen(false)}>Cancelar</button>
                  <button type="submit" className="hub-btn hub-btn-primary" disabled={submitting}>
                    {submitting ? 'Publicando...' : 'Publicar (+15 XP)'}
                  </button>
                </div>
              </form>
            )}

            {/* Chips de Categoria + Filtro por Herói */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {([
                  { id: 'all', label: 'Todos' },
                  { id: 'hot', label: '🔥 Hot Topics' },
                  { id: 'team', label: 'Times' },
                  { id: 'tip', label: 'Dicas' },
                  { id: 'question', label: 'Dúvidas' },
                  { id: 'showcase', label: 'Showcase' }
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

              <select className="hub-select" style={{ width: 'auto', maxWidth: 200 }} value={heroFilter} onChange={(e) => setHeroFilter(e.target.value)}>
                <option value="">Herói: Todos</option>
                {HEROES.map((h) => <option key={h.id} value={String(h.id)}>{h.name}</option>)}
              </select>
            </div>

            {loading ? (
              <p style={{ color: '#94a3b8' }}>Carregando feed...</p>
            ) : displayedPosts.length === 0 ? (
              <div className="hub-card" style={{ textAlign: 'center', padding: 36 }}>
                <p style={{ margin: 0, color: '#94a3b8' }}>Nenhuma publicação ainda. Seja o primeiro a movimentar o Feed!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {displayedPosts.map((p) => {
                  const badge = POST_TYPE_LABELS[p.type] ?? POST_TYPE_LABELS.tip;
                  const authorTitle = getTitleOption(p.profiles?.title_id);
                  const postHeroes = p.character_ids.map((cid) => HEROES_BY_ID.get(cid)).filter((h): h is Hero => Boolean(h));
                  const voted = votedPostIds.has(p.id);
                  const canDelete = Boolean(user && (user.id === p.user_id || isStaff));
                  const commentsOpen = openCommentsPostId === p.id;
                  const comments = commentsByPost[p.id] ?? [];

                  return (
                    <article key={p.id} className="hub-card" style={{ borderColor: p.is_pinned ? 'rgba(245,196,81,0.4)' : undefined }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <img src={p.profiles?.avatar_url ?? '/portraits/001.jpg'} alt="" className="hub-avatar" />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <Link to={`/perfil/${encodeURIComponent(p.profiles?.username ?? '')}`} style={{ fontWeight: 700, color: '#eef2f8', textDecoration: 'none', fontSize: 14 }}>
                                {p.profiles?.username ?? 'Jogador'}
                              </Link>
                              <span style={{ fontSize: 11, fontWeight: 700, color: authorTitle.color, background: 'rgba(255,255,255,0.06)', padding: '1px 7px', borderRadius: 999 }}>
                                {authorTitle.label}
                              </span>
                              {p.profiles?.role && p.profiles.role !== 'user' && <Shield size={13} color="#38bdf8" />}
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748b' }}>
                              {new Date(p.created_at).toLocaleDateString('pt-BR')}
                              {p.metadata?.formation ? ` · ${p.metadata.formation}` : ''}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                          {p.is_pinned && <span title="Fixado" style={{ color: '#f5c451' }}><Pin size={14} /></span>}
                          <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                          {isStaff && (
                            <button type="button" className="hub-btn" style={{ padding: 5 }} title="Fixar/Desfixar" onClick={() => void togglePin(p)}>
                              <Pin size={13} />
                            </button>
                          )}
                          <button type="button" className="hub-btn" style={{ padding: 5 }} title="Denunciar" onClick={() => setReportTargetId(p.id)}>
                            <Flag size={13} />
                          </button>
                          {canDelete && (
                            <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 5 }} title="Apagar" onClick={() => void handleDeletePost(p.id)}>
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 style={{ margin: '12px 0 6px', fontSize: 18 }}>{p.title}</h3>
                      <p style={{ margin: '0 0 12px', color: '#dbe4f3', fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-line' }}>
                        {p.content}
                      </p>

                      {postHeroes.length > 0 && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                          {postHeroes.map((h) => (
                            <Link key={h.id} to={`/personagens/${h.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#0e1320', padding: '4px 8px', borderRadius: 7, textDecoration: 'none', color: '#e2e8f0', fontSize: 12.5, border: '1px solid rgba(255,255,255,0.08)' }}>
                              <img src={h.portrait} alt={h.name} style={{ width: 22, height: 22, borderRadius: 4, objectFit: 'cover' }} />
                              {h.name}
                            </Link>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                        <button type="button" className={`hub-btn${voted ? ' hub-btn-primary' : ''}`} style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => void togglePostVote(p)}>
                          <ThumbsUp size={14} /> Curtir ({p.upvotes_count})
                        </button>
                        <button type="button" className="hub-btn" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => void toggleComments(p.id)}>
                          <MessageCircle size={14} /> Comentários ({p.comments_count ?? 0})
                        </button>
                      </div>

                      {commentsOpen && (
                        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {comments.length === 0 ? (
                            <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Nenhum comentário ainda. Ajude este membro (+5 XP)!</p>
                          ) : (
                            comments.map((c) => {
                              const cVoted = votedCommentIds.has(c.id);
                              const canDelC = Boolean(user && (user.id === c.user_id || isStaff));
                              const cTitle = getTitleOption(c.profiles?.title_id);
                              return (
                                <div key={c.id} style={{ background: '#0e1320', padding: 10, borderRadius: 8, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                                  <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                      <Link to={`/perfil/${encodeURIComponent(c.profiles?.username ?? '')}`} style={{ fontWeight: 700, fontSize: 13, color: '#eef2f8', textDecoration: 'none' }}>
                                        {c.profiles?.username ?? 'Jogador'}
                                      </Link>
                                      <span style={{ fontSize: 10.5, color: cTitle.color }}>{cTitle.label}</span>
                                    </div>
                                    <p style={{ margin: 0, fontSize: 13.5, color: '#cbd5e1', whiteSpace: 'pre-line' }}>{c.content}</p>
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
                              placeholder={user ? 'Escreva uma resposta para ajudar (+5 XP)...' : 'Entre para comentar'}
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

          {/* Sidebar Direita: Fixados + Hot Topics */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="hub-card">
              <h3 style={{ margin: '0 0 10px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Pin size={15} color="#f5c451" /> Publicações Fixadas
              </h3>
              {pinnedPosts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Nenhum aviso fixado pela staff no momento.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {pinnedPosts.map((pp) => (
                    <button key={pp.id} type="button" onClick={() => void toggleComments(pp.id)} style={{ textAlign: 'left', background: '#0e1320', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: 10, color: '#eef2f8', cursor: 'pointer' }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{pp.title}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{pp.profiles?.username ?? 'Staff'}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hub-card">
              <h3 style={{ margin: '0 0 10px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Flame size={15} color="#fb7185" /> Hot Topics
              </h3>
              {hotTopics.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Publique e curta tópicos para eles aparecerem aqui!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {hotTopics.map((ht, i) => (
                    <button key={ht.id} type="button" onClick={() => setFeedFilter('hot')} style={{ textAlign: 'left', background: '#0e1320', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: 10, color: '#eef2f8', cursor: 'pointer' }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>#{i + 1} {ht.title}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                        👍 {ht.upvotes_count} · 💬 {ht.comments_count ?? 0} · {ht.profiles?.username ?? 'Jogador'}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>

          <ReportModal
            open={reportTargetId !== null}
            targetId={reportTargetId ?? ''}
            targetType="post"
            onClose={() => setReportTargetId(null)}
          />
        </div>
      )}
    </div>
  );
}
