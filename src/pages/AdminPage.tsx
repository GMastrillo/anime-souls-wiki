import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Flag,
  Pin,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  XCircle
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { computeRank } from '../data/wikiData';
import type { CommunityPostRow, Profile, ReportRow, TierListRow, UserRole } from '../types/wiki';

type AdminTab = 'users' | 'reports' | 'content';

export function AdminPage() {
  const { user, isAdmin, isStaff, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('users');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [posts, setPosts] = useState<CommunityPostRow[]>([]);
  const [tierLists, setTierLists] = useState<TierListRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isStaff || !supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    async function loadAll() {
      if (!supabase) return;
      setLoading(true);
      const [pRes, rRes, postRes, tlRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('community_posts').select('*, profiles(username, avatar_url, role, frame_id, title_id)').order('created_at', { ascending: false }).limit(50),
        supabase.from('tier_lists').select('*, profiles(username, avatar_url, role, frame_id, title_id)').order('created_at', { ascending: false }).limit(50)
      ]);
      if (!active) return;
      setProfiles((pRes.data ?? []) as Profile[]);
      setReports((rRes.data ?? []) as ReportRow[]);
      setPosts((postRes.data ?? []) as CommunityPostRow[]);
      setTierLists((tlRes.data ?? []) as TierListRow[]);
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

  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  async function handleRoleChange(target: Profile, nextRole: UserRole) {
    if (!supabase || !isAdmin) return;
    setStatusMsg(null);
    const { error } = await supabase.rpc('admin_set_user_role', {
      target_user_id: target.id,
      new_role: nextRole
    });
    if (error) {
      setStatusMsg(`Erro ao alterar cargo: ${error.message}`);
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === target.id ? { ...p, role: nextRole } : p)));
    setStatusMsg(`Cargo de ${target.username} atualizado para ${nextRole.toUpperCase()}.`);
  }

  async function handleAddXp(target: Profile, delta: number) {
    if (!supabase || !isStaff) return;
    const nextXp = Math.max(0, target.xp + delta);
    const { error } = await supabase.from('profiles').update({ xp: nextXp }).eq('id', target.id);
    if (!error) {
      setProfiles((prev) => prev.map((p) => (p.id === target.id ? { ...p, xp: nextXp } : p)));
      setStatusMsg(`XP de ${target.username} atualizado para ${nextXp}.`);
    }
  }

  async function handleReportStatus(reportId: string, status: 'reviewed' | 'dismissed') {
    if (!supabase) return;
    const { error } = await supabase.from('reports').update({ status }).eq('id', reportId);
    if (!error) {
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
    }
  }

  async function handleDeleteReportedTarget(rep: ReportRow) {
    if (!supabase) return;
    if (!window.confirm(`Apagar o conteúdo denunciado (${rep.target_type})?`)) return;
    const table =
      rep.target_type === 'tier_list'
        ? 'tier_lists'
        : rep.target_type === 'post'
          ? 'community_posts'
          : 'chat_messages';
    const { error } = await supabase.from(table).delete().eq('id', rep.target_id);
    if (!error) {
      await handleReportStatus(rep.id, 'reviewed');
      if (rep.target_type === 'post') setPosts((prev) => prev.filter((p) => p.id !== rep.target_id));
      if (rep.target_type === 'tier_list') setTierLists((prev) => prev.filter((t) => t.id !== rep.target_id));
      setStatusMsg('Conteúdo apagado e denúncia marcada como revisada.');
    }
  }

  async function togglePinPost(p: CommunityPostRow) {
    if (!supabase) return;
    const next = !p.is_pinned;
    const { error } = await supabase.from('community_posts').update({ is_pinned: next }).eq('id', p.id);
    if (!error) setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_pinned: next } : x)));
  }

  async function deletePost(id: string) {
    if (!supabase || !window.confirm('Apagar publicação?')) return;
    const { error } = await supabase.from('community_posts').delete().eq('id', id);
    if (!error) setPosts((prev) => prev.filter((x) => x.id !== id));
  }

  async function deleteTierList(id: string) {
    if (!supabase || !window.confirm('Apagar Tier List?')) return;
    const { error } = await supabase.from('tier_lists').delete().eq('id', id);
    if (!error) setTierLists((prev) => prev.filter((x) => x.id !== id));
  }

  if (authLoading) return <div className="hub-content"><p>Verificando permissões...</p></div>;

  if (!user || !isStaff) {
    return (
      <div className="hub-content">
        <div className="hub-card" style={{ textAlign: 'center', padding: 40 }}>
          <ShieldAlert size={36} color="#f87171" style={{ marginBottom: 10 }} />
          <h2 style={{ margin: '0 0 6px' }}>Acesso Restrito</h2>
          <p style={{ margin: '0 0 16px', color: '#94a3b8' }}>
            Esta área é exclusiva para administradores e moderadores da Anime Souls Wiki.
          </p>
          <Link to="/" className="hub-btn hub-btn-primary">Voltar ao início</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="hub-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={24} color="#38bdf8" /> Painel de Administração
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 13.5 }}>
            Gerencie administradores, moderadores, XP, denúncias e publicações da comunidade.
          </p>
        </div>
        <span style={{ background: 'rgba(56,189,248,0.16)', color: '#7dd3fc', padding: '5px 12px', borderRadius: 999, fontWeight: 800, fontSize: 12.5 }}>
          Cargo atual: {isAdmin ? 'ADMIN (Total)' : 'MOD'}
        </span>
      </div>

      {/* Cards de Resumo */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: '#94a3b8' }}>Membros</div>
          <strong style={{ fontSize: 24 }}>{profiles.length}</strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: '#94a3b8' }}>Admins / Mods</div>
          <strong style={{ fontSize: 24, color: '#38bdf8' }}>
            {profiles.filter((p) => p.role !== 'user').length}
          </strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: '#94a3b8' }}>Denúncias Abertas</div>
          <strong style={{ fontSize: 24, color: openReportsCount > 0 ? '#f87171' : '#34d399' }}>
            {openReportsCount}
          </strong>
        </div>
        <div className="hub-card">
          <div style={{ fontSize: 12, color: '#94a3b8' }}>Posts / Tier Lists</div>
          <strong style={{ fontSize: 24 }}>{posts.length} / {tierLists.length}</strong>
        </div>
      </div>

      {statusMsg && (
        <div className="hub-banner-notice" style={{ borderColor: '#38bdf8', color: '#bae6fd', background: 'rgba(56,189,248,0.12)' }}>
          {statusMsg}
        </div>
      )}

      {/* Abas */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button type="button" className={`hub-btn${tab === 'users' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('users')}>
          <Users size={15} /> Usuários &amp; Cargos ({profiles.length})
        </button>
        <button type="button" className={`hub-btn${tab === 'reports' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('reports')}>
          <Flag size={15} /> Denúncias ({openReportsCount} abertas)
        </button>
        <button type="button" className={`hub-btn${tab === 'content' ? ' hub-btn-primary' : ''}`} onClick={() => setTab('content')}>
          <Award size={15} /> Moderar Conteúdo
        </button>
      </div>

      {loading ? (
        <p style={{ color: '#94a3b8' }}>Carregando dados...</p>
      ) : tab === 'users' ? (
        <div className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <strong style={{ fontSize: 15 }}>Adicionar / Remover Admins e Moderadores</strong>
            <input
              className="hub-input"
              style={{ maxWidth: 260 }}
              placeholder="Buscar por username ou cargo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredProfiles.map((p) => {
              const rank = computeRank(p.xp);
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '10px 12px', borderRadius: 10, background: '#0e1320' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={p.avatar_url ?? '/portraits/001.jpg'} alt={p.username} className="hub-avatar" />
                    <div>
                      <Link to={`/perfil/${encodeURIComponent(p.username)}`} style={{ fontWeight: 700, color: '#eef2f8', textDecoration: 'none' }}>
                        {p.username}
                      </Link>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>
                        Nível {rank.level} · {p.xp} XP · {p.reputation} likes
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="hub-btn" style={{ padding: '5px 9px', fontSize: 12 }} onClick={() => void handleAddXp(p, 50)}>
                      <Sparkles size={12} /> +50 XP
                    </button>
                    <select
                      className="hub-select"
                      style={{ width: 130, padding: '6px 10px', fontSize: 13 }}
                      disabled={!isAdmin || p.id === user.id}
                      value={p.role}
                      onChange={(e) => void handleRoleChange(p, e.target.value as UserRole)}
                    >
                      <option value="user">Membro</option>
                      <option value="mod">Moderador</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'reports' ? (
        <div className="hub-card">
          {reports.length === 0 ? (
            <p style={{ margin: 0, color: '#94a3b8' }}>Nenhuma denúncia registrada.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {reports.map((r) => (
                <div key={r.id} style={{ padding: 12, borderRadius: 10, background: '#0e1320', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: r.status === 'open' ? 'rgba(248,113,113,0.2)' : 'rgba(52,211,153,0.18)', color: r.status === 'open' ? '#fca5a5' : '#6ee7b7' }}>
                        {r.status.toUpperCase()}
                      </span>
                      <strong>{r.target_type}</strong>
                      <code style={{ fontSize: 11, color: '#94a3b8' }}>{r.target_id.slice(0, 8)}</code>
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#dbe4f3' }}>{r.reason}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button type="button" className="hub-btn hub-btn-danger" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => void handleDeleteReportedTarget(r)}>
                      <Trash2 size={13} /> Apagar alvo
                    </button>
                    {r.status === 'open' && (
                      <>
                        <button type="button" className="hub-btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => void handleReportStatus(r.id, 'reviewed')}>
                          <CheckCircle2 size={13} /> Revisada
                        </button>
                        <button type="button" className="hub-btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => void handleReportStatus(r.id, 'dismissed')}>
                          <XCircle size={13} /> Dispensar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          <section className="hub-card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Publicações Recentes ({posts.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {posts.map((p) => (
                <div key={p.id} style={{ padding: 10, borderRadius: 8, background: '#0e1320', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title}</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Por {p.profiles?.username ?? 'Jogador'} · 👍 {p.upvotes_count}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className={`hub-btn${p.is_pinned ? ' hub-btn-primary' : ''}`} style={{ padding: 6 }} title="Fixar" onClick={() => void togglePinPost(p)}>
                      <Pin size={13} />
                    </button>
                    <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 6 }} title="Apagar" onClick={() => void deletePost(p.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="hub-card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Tier Lists Recentes ({tierLists.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tierLists.map((tl) => (
                <div key={tl.id} style={{ padding: 10, borderRadius: 8, background: '#0e1320', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Link to={`/tier-lists/${tl.id}`} style={{ minWidth: 0, textDecoration: 'none', color: '#eef2f8' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tl.title}</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Por {tl.profiles?.username ?? 'Jogador'} · 👍 {tl.upvotes_count}</div>
                  </Link>
                  <button type="button" className="hub-btn hub-btn-danger" style={{ padding: 6 }} title="Apagar" onClick={() => void deleteTierList(tl.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
