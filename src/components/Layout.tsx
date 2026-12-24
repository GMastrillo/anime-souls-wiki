import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calculator,
  Calendar,
  Compass,
  FileText,
  Gamepad2,
  Gem,
  Home,
  Layers,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Scale,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  User as UserIcon,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang, type WikiLang } from '../context/LangContext';
import { HEROES } from '../data/wikiData';
import { AuthModal } from './AuthModal';
import { AvatarWithFrame } from './AvatarWithFrame';
import { StyledName } from './StyledName';

const NAV_LABELS: Record<WikiLang, Record<string, string>> = {
  en: {
    grpGeneral: 'General',
    grpHub: 'Community Hub',
    grpDatabase: 'Database',
    grpTiers: 'Tier Lists',
    grpTools: 'Tools & Guides',
    home: 'Home',
    patches: 'Patch Notes',
    events: 'Codes & Events',
    feed: 'Feed & Chat',
    communityTiers: 'Community Tiers',
    members: 'Members',
    ranking: 'XP Ranking',
    shop: 'Soul Shop',
    achievements: 'Achievements',
    admin: 'Admin Panel',
    codex: 'Hero Codex',
    collection: 'My Collection',
    prism: 'Prism Chest',
    guide: 'Runes & Pets',
    officialTiers: 'Official Tier List',
    compare: 'Hero Compare',
    builder: 'Team Builder',
    beginner: 'Beginner Guide',
    modes: 'Game Modes',
    boss: 'Nightmare Boss',
    math: 'Combat Math',
    searchPh: 'Search heroes, guides, posts, tier lists, members...',
    login: 'Sign in',
    myProfile: 'My Profile',
    createTier: 'Create Tier List',
    logout: 'Sign out'
  },
  pt: {
    grpGeneral: 'Geral',
    grpHub: 'Hub de Comunidade',
    grpDatabase: 'Banco de Dados',
    grpTiers: 'Tier Lists',
    grpTools: 'Ferramentas e Guias',
    home: 'Início',
    patches: 'Notas de Patch',
    events: 'Códigos e Eventos',
    feed: 'Feed & Chat',
    communityTiers: 'Tier Lists da Comunidade',
    members: 'Membros',
    ranking: 'Ranking XP',
    shop: 'Soul Shop',
    achievements: 'Conquistas',
    admin: 'Painel ADM',
    codex: 'Codex de Heróis',
    collection: 'Minha Coleção',
    prism: 'Baú Prisma',
    guide: 'Runas e Pets',
    officialTiers: 'Tier List Oficial',
    compare: 'Comparar Heróis',
    builder: 'Montador de Time',
    beginner: 'Guia de Iniciantes',
    modes: 'Modos de Jogo',
    boss: 'Nightmare Boss',
    math: 'Matemática de Combate',
    searchPh: 'Buscar heróis, guias, posts, tier lists, membros...',
    login: 'Entrar',
    myProfile: 'Meu Perfil',
    createTier: 'Criar Tier List',
    logout: 'Sair'
  },
  es: {
    grpGeneral: 'General',
    grpHub: 'Hub de Comunidad',
    grpDatabase: 'Base de Datos',
    grpTiers: 'Tier Lists',
    grpTools: 'Herramientas y Guías',
    home: 'Inicio',
    patches: 'Notas de Parche',
    events: 'Códigos y Eventos',
    feed: 'Feed y Chat',
    communityTiers: 'Tier Lists Comunidad',
    members: 'Miembros',
    ranking: 'Ranking XP',
    shop: 'Soul Shop',
    achievements: 'Logros',
    admin: 'Panel ADM',
    codex: 'Códice de Héroes',
    collection: 'Mi Colección',
    prism: 'Cofre Prisma',
    guide: 'Runas y Mascotas',
    officialTiers: 'Tier List Oficial',
    compare: 'Comparar Héroes',
    builder: 'Constructor de Equipo',
    beginner: 'Guía para Principiantes',
    modes: 'Modos de Juego',
    boss: 'Nightmare Boss',
    math: 'Fórmulas de Combate',
    searchPh: 'Buscar héroes, guías, posts, tier lists, miembros...',
    login: 'Entrar',
    myProfile: 'Mi Perfil',
    createTier: 'Crear Tier List',
    logout: 'Salir'
  }
};

export function Layout({ children }: { children: ReactNode }) {
  const { user, profile, openAuthModal, signOut, isStaff } = useAuth();
  const { lang, setLang } = useLang();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [remotePosts, setRemotePosts] = useState<{ id: string; title: string; type: string }[]>([]);
  const [remoteTiers, setRemoteTiers] = useState<{ id: string; title: string; category: string }[]>([]);
  const [remoteMembers, setRemoteMembers] = useState<{ id: string; username: string; avatar_url: string | null }[]>([]);
  const [announcement, setAnnouncement] = useState<{ id: string; message: string; kind: string; link_url: string | null } | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onMsg(e: MessageEvent) {
      if (e.data && typeof e.data === 'object' && (e.data as { type?: string }).type === 'wiki:open-drawer') {
        setSidebarOpen(true);
      }
    }
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    void supabase
      .from('site_announcements')
      .select('id, message, kind, link_url')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setAnnouncement(data as { id: string; message: string; kind: string; link_url: string | null });
      });
  }, []);

  const t = NAV_LABELS[lang];
  const qClean = quickQuery.trim().toLowerCase();

  const heroMatches = qClean.length >= 2
    ? HEROES.filter(
        (h) =>
          h.name.toLowerCase().includes(qClean) ||
          h.element.toLowerCase().includes(qClean) ||
          h.role.toLowerCase().includes(qClean) ||
          h.displayRarity.toLowerCase().includes(qClean)
      ).slice(0, 5)
    : [];

  const pageEntries = [
    { label: t.home, to: '/', keywords: 'home inicio dashboard' },
    { label: t.patches, to: '/wiki/patches', keywords: 'patch notes update christmas' },
    { label: t.events, to: '/wiki/events', keywords: 'codes events codigos eventos x5' },
    { label: t.feed, to: '/comunidade', keywords: 'feed chat hot topics community comunidade dicas times' },
    { label: t.communityTiers, to: '/tier-lists', keywords: 'tier list community maker' },
    { label: t.members, to: '/membros', keywords: 'members membros players' },
    { label: t.ranking, to: '/ranking', keywords: 'ranking xp leaderboard level' },
    { label: t.codex, to: '/personagens', keywords: 'hero codex characters personagens' },
    { label: t.prism, to: '/wiki/prism', keywords: 'prism chest monarch weapons bau prisma' },
    { label: t.guide, to: '/wiki/guide', keywords: 'runes pets runas synergy elementos' },
    { label: t.officialTiers, to: '/wiki/tiers', keywords: 'official tier list oficial' },
    { label: t.compare, to: '/wiki/compare', keywords: 'compare comparar 1v1' },
    { label: t.builder, to: '/wiki/builder', keywords: 'team builder montador time' },
    { label: t.beginner, to: '/wiki/beginner', keywords: 'beginner iniciante guide guia' },
    { label: t.modes, to: '/wiki/modes', keywords: 'game modes modos dungeon tower abyss masked court' },
    { label: t.boss, to: '/wiki/boss', keywords: 'nightmare boss guard coop' },
    { label: t.math, to: '/wiki/math', keywords: 'combat math formulas damage calculo' }
  ];

  const pageMatches = qClean.length >= 2
    ? pageEntries.filter(
        (p) => p.label.toLowerCase().includes(qClean) || p.keywords.includes(qClean)
      ).slice(0, 4)
    : [];

  useEffect(() => {
    if (qClean.length < 2 || !supabase) {
      setRemotePosts([]);
      setRemoteTiers([]);
      setRemoteMembers([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!supabase) return;
      const pattern = `%${qClean}%`;
      const [pRes, tRes, mRes] = await Promise.all([
        supabase.from('community_posts').select('id, title, type').or(`title.ilike.${pattern},content.ilike.${pattern}`).limit(4),
        supabase.from('tier_lists').select('id, title, category').ilike('title', pattern).limit(4),
        supabase.from('profiles').select('id, username, avatar_url').or(`username.ilike.${pattern},roblox_username.ilike.${pattern}`).limit(4)
      ]);
      if (!active) return;
      setRemotePosts((pRes.data ?? []) as { id: string; title: string; type: string }[]);
      setRemoteTiers((tRes.data ?? []) as { id: string; title: string; category: string }[]);
      setRemoteMembers((mRes.data ?? []) as { id: string; username: string; avatar_url: string | null }[]);
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [qClean]);

  const hasAnyResults =
    heroMatches.length > 0 ||
    pageMatches.length > 0 ||
    remotePosts.length > 0 ||
    remoteTiers.length > 0 ||
    remoteMembers.length > 0;


  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="hub-shell">
      {sidebarOpen && (
        <div
          className="hub-sidebar-backdrop"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}
      <aside className={`hub-sidebar${sidebarOpen ? ' is-open' : ''}`} aria-label="Navegação principal">
        <div className="pw-brand-bar">
          <Link to="/" onClick={closeSidebar} className="pw-brand-btn" style={{ textDecoration: 'none' }}>
            <span className="pw-brand-mark">AS</span>
            <span className="pw-brand-text">
              <strong className="brand-title">ANIME SOULS</strong>
              <small className="pw-brand-tag">WIKI &amp; DB</small>
            </span>
          </Link>
          <button type="button" className="hub-btn hub-mobile-toggle" style={{ padding: 6 }} onClick={closeSidebar} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <Link to="/personagens" onClick={closeSidebar} className="pw-game-switcher" style={{ textDecoration: 'none' }}>
          <img src="/assets/banners/hero_group.jpg" alt="" aria-hidden="true" />
          <div className="pw-game-switcher-overlay">
            <strong>Anime Souls</strong>
            <span className="brand-sub">Community Wiki · 179 Heroes</span>
          </div>
        </Link>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <div className="hub-nav-group">{t.grpGeneral}</div>
          <NavLink to="/" end className="hub-nav-link" onClick={closeSidebar}><Home size={16} /> {t.home}</NavLink>
          <NavLink to="/wiki/patches" className="hub-nav-link" onClick={closeSidebar}><FileText size={16} /> {t.patches}</NavLink>
          <NavLink to="/wiki/events" className="hub-nav-link" onClick={closeSidebar}><Calendar size={16} /> {t.events}</NavLink>

          <div className="hub-nav-group">{t.grpHub}</div>
          <NavLink to="/comunidade" className="hub-nav-link" onClick={closeSidebar}><MessageSquare size={16} /> {t.feed}</NavLink>
          <NavLink to="/tier-lists" className="hub-nav-link" onClick={closeSidebar}><Award size={16} /> {t.communityTiers}</NavLink>
          <NavLink to="/membros" className="hub-nav-link" onClick={closeSidebar}><UserCheck size={16} /> {t.members}</NavLink>
          <NavLink to="/ranking" className="hub-nav-link" onClick={closeSidebar}><Trophy size={16} /> {t.ranking}</NavLink>
          <NavLink to="/loja" className="hub-nav-link" onClick={closeSidebar}><ShoppingBag size={16} /> {t.shop}</NavLink>
          <NavLink to="/conquistas" className="hub-nav-link" onClick={closeSidebar}><Award size={16} /> {t.achievements}</NavLink>
          {isStaff && (
            <NavLink to="/admin" className="hub-nav-link" style={{ color: '#009eec' }} onClick={closeSidebar}>
              <Shield size={16} /> {t.admin}
            </NavLink>
          )}

          <div className="hub-nav-group">{t.grpDatabase}</div>
          <NavLink to="/personagens" className="hub-nav-link" onClick={closeSidebar}><Users size={16} /> {t.codex}</NavLink>
          <NavLink to="/colecao" className="hub-nav-link" onClick={closeSidebar}><Sparkles size={16} /> {t.collection}</NavLink>
          <NavLink to="/wiki/prism" className="hub-nav-link" onClick={closeSidebar}><Layers size={16} /> {t.prism}</NavLink>
          <NavLink to="/wiki/guide" className="hub-nav-link" onClick={closeSidebar}><Gem size={16} /> {t.guide}</NavLink>

          <div className="hub-nav-group">{t.grpTiers}</div>
          <NavLink to="/wiki/tiers" className="hub-nav-link" onClick={closeSidebar}><Award size={16} /> {t.officialTiers}</NavLink>
          <NavLink to="/wiki/compare" className="hub-nav-link" onClick={closeSidebar}><Scale size={16} /> {t.compare}</NavLink>

          <div className="hub-nav-group">{t.grpTools}</div>
          <NavLink to="/wiki/builder" className="hub-nav-link" onClick={closeSidebar}><Compass size={16} /> {t.builder}</NavLink>
          <NavLink to="/wiki/beginner" className="hub-nav-link" onClick={closeSidebar}><BookOpen size={16} /> {t.beginner}</NavLink>
          <NavLink to="/wiki/modes" className="hub-nav-link" onClick={closeSidebar}><Gamepad2 size={16} /> {t.modes}</NavLink>
          <NavLink to="/wiki/boss" className="hub-nav-link" onClick={closeSidebar}><Sparkles size={16} /> {t.boss}</NavLink>
          <NavLink to="/wiki/math" className="hub-nav-link" onClick={closeSidebar}><Calculator size={16} /> {t.math}</NavLink>
        </nav>
      </aside>

      <div className="hub-main">
        <header className="hub-topbar">
          <div className="hub-topbar-search">
            <input
              type="search"
              className="hub-input"
              placeholder={t.searchPh}
              value={quickQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setQuickQuery(e.target.value)}
            />
            {searchFocused && hasAnyResults && (
              <div className="hub-search-dropdown">
                {heroMatches.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#009eec', textTransform: 'uppercase', padding: '2px 8px 4px' }}>Heroes</div>
                    {heroMatches.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onMouseDown={() => { setQuickQuery(''); navigate(`/personagens/${h.slug}`); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '6px 8px', background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', textAlign: 'left' }}
                      >
                        <img src={h.portrait} alt={h.name} style={{ width: 30, height: 30, objectFit: 'cover' }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{h.name}</div>
                          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{h.displayRarity} · {h.element} · {h.role}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {pageMatches.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#f5c451', textTransform: 'uppercase', padding: '2px 8px 4px' }}>Guides &amp; Pages</div>
                    {pageMatches.map((pg) => (
                      <button
                        key={pg.to}
                        type="button"
                        onMouseDown={() => { setQuickQuery(''); navigate(pg.to); }}
                        style={{ display: 'block', width: '100%', padding: '6px 8px', background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 13, fontWeight: 600 }}
                      >
                        → {pg.label}
                      </button>
                    ))}
                  </div>
                )}

                {remotePosts.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fb7185', textTransform: 'uppercase', padding: '2px 8px 4px' }}>Feed Posts</div>
                    {remotePosts.map((rp) => (
                      <button
                        key={rp.id}
                        type="button"
                        onMouseDown={() => { setQuickQuery(''); navigate('/comunidade'); }}
                        style={{ display: 'block', width: '100%', padding: '6px 8px', background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
                      >
                        <strong style={{ color: '#009eec', fontSize: 10.5, marginRight: 6 }}>{rp.type.toUpperCase()}</strong>
                        {rp.title}
                      </button>
                    ))}
                  </div>
                )}

                {remoteTiers.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#c084fc', textTransform: 'uppercase', padding: '2px 8px 4px' }}>Tier Lists</div>
                    {remoteTiers.map((rt) => (
                      <button
                        key={rt.id}
                        type="button"
                        onMouseDown={() => { setQuickQuery(''); navigate(`/tier-lists/${rt.id}`); }}
                        style={{ display: 'block', width: '100%', padding: '6px 8px', background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
                      >
                        {rt.title} <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>({rt.category})</span>
                      </button>
                    ))}
                  </div>
                )}

                {remoteMembers.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#34d399', textTransform: 'uppercase', padding: '2px 8px 4px' }}>Members</div>
                    {remoteMembers.map((rm) => (
                      <button
                        key={rm.id}
                        type="button"
                        onMouseDown={() => { setQuickQuery(''); navigate(`/perfil/${encodeURIComponent(rm.username)}`); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '6px 8px', background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
                      >
                        <img src={rm.avatar_url ?? '/portraits/001.jpg'} alt="" style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
                        {rm.username}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="hub-topbar-actions">
            <button type="button" className="hub-btn hub-mobile-toggle" style={{ padding: 7, flexShrink: 0 }} onClick={() => setSidebarOpen(true)} aria-label="Menu">
              <Menu size={18} />
            </button>
            <div className="lang-switch" role="group" aria-label="Language selector">
              {(['en', 'pt', 'es'] as WikiLang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`lang-btn${lang === code ? ' is-active' : ''}`}
                  onClick={() => setLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <a className="pw-top-btn pw-btn-discord hub-hide-mobile" href="https://discord.com/invite/dznpyrXAVv" target="_blank" rel="noopener noreferrer" title="Discord">
              <span>Discord</span>
            </a>
            <a className="pw-top-btn pw-btn-play hub-hide-mobile" href="https://www.roblox.com/games/128754285377283/Anime-Souls" target="_blank" rel="noopener noreferrer">
              <span>Play</span>
            </a>
            {!user ? (
              <button type="button" className="hub-btn hub-btn-primary hub-login-btn" onClick={openAuthModal}>
                <LogIn size={15} /> <span>{t.login}</span>
              </button>
            ) : (
              <div>
                <button
                  type="button"
                  className="hub-btn hub-profile-btn"
                  style={{ padding: '4px 10px' }}
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  <AvatarWithFrame
                    src={profile?.avatar_url ?? '/portraits/001.jpg'}
                    alt={profile?.username ?? 'Profile'}
                    size={26}
                    frameId={profile?.frame_id}
                  />
                  <StyledName
                    name={profile?.username ?? 'Player'}
                    nickColor={profile?.nick_color}
                    className="hub-profile-name"
                  />
                  {isStaff && <Shield size={14} color="#009eec" />}
                </button>
                {menuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '115%',
                      background: '#1c1d21',
                      border: '1px solid #33343a',
                      minWidth: 200,
                      padding: 6,
                      zIndex: 60,
                      boxShadow: '0 18px 40px rgba(0,0,0,0.65)'
                    }}
                  >
                    <Link
                      to={`/perfil/${encodeURIComponent(profile?.username ?? 'me')}`}
                      className="hub-nav-link"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserIcon size={15} /> {t.myProfile}
                    </Link>
                    <Link
                      to="/tier-lists/criar"
                      className="hub-nav-link"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Award size={15} /> {t.createTier}
                    </Link>
                    {isStaff && (
                      <Link
                        to="/admin"
                        className="hub-nav-link"
                        style={{ color: '#009eec' }}
                        onClick={() => setMenuOpen(false)}
                      >
                        <Shield size={15} /> {t.admin}
                      </Link>
                    )}
                    <button
                      type="button"
                      className="hub-nav-link"
                      style={{ width: '100%', background: 'transparent', border: 0, cursor: 'pointer', color: '#fca5a5' }}
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                    >
                      <LogOut size={15} /> {t.logout}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {announcement && (
          <div
            style={{
              padding: '8px 18px',
              background: announcement.kind === 'warning' ? 'rgba(237,52,62,0.22)' : announcement.kind === 'event' ? 'rgba(245,196,81,0.16)' : 'rgba(0,158,236,0.16)',
              borderBottom: '1px solid #33343a',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              flexWrap: 'wrap'
            }}
          >
            <span>{announcement.message}</span>
            {announcement.link_url && (
              announcement.link_url.startsWith('/') ? (
                <Link to={announcement.link_url} style={{ color: '#009eec', fontWeight: 700, textDecoration: 'underline' }}>View →</Link>
              ) : (
                <a href={announcement.link_url} target="_blank" rel="noopener noreferrer" style={{ color: '#009eec', fontWeight: 700, textDecoration: 'underline' }}>View →</a>
              )
            )}
          </div>
        )}

        <main style={{ flex: 1 }}>{children}</main>
      </div>

      <AuthModal />
    </div>
  );
}
