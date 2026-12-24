import { useState, type ReactNode } from 'react';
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
  Sparkles,
  Trophy,
  User as UserIcon,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang, type WikiLang } from '../context/LangContext';
import { HEROES, PROFILE_FRAMES } from '../data/wikiData';
import { AuthModal } from './AuthModal';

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
    admin: 'Admin Panel',
    codex: 'Hero Codex',
    prism: 'Prism Chest',
    guide: 'Runes & Pets',
    officialTiers: 'Official Tier List',
    compare: 'Hero Compare',
    builder: 'Team Builder',
    beginner: 'Beginner Guide',
    modes: 'Game Modes',
    boss: 'Nightmare Boss',
    math: 'Combat Math',
    searchPh: 'Search heroes...',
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
    admin: 'Painel ADM',
    codex: 'Codex de Heróis',
    prism: 'Baú Prisma',
    guide: 'Runas e Pets',
    officialTiers: 'Tier List Oficial',
    compare: 'Comparar Heróis',
    builder: 'Montador de Time',
    beginner: 'Guia de Iniciantes',
    modes: 'Modos de Jogo',
    boss: 'Nightmare Boss',
    math: 'Matemática de Combate',
    searchPh: 'Buscar heróis...',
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
    admin: 'Panel ADM',
    codex: 'Códice de Héroes',
    prism: 'Cofre Prisma',
    guide: 'Runas y Mascotas',
    officialTiers: 'Tier List Oficial',
    compare: 'Comparar Héroes',
    builder: 'Constructor de Equipo',
    beginner: 'Guía para Principiantes',
    modes: 'Modos de Juego',
    boss: 'Nightmare Boss',
    math: 'Fórmulas de Combate',
    searchPh: 'Buscar héroes...',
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
  const navigate = useNavigate();

  const t = NAV_LABELS[lang];

  const matches = quickQuery.trim().length >= 2
    ? HEROES.filter((h) => h.name.toLowerCase().includes(quickQuery.trim().toLowerCase())).slice(0, 6)
    : [];

  const frameStyle = PROFILE_FRAMES.find((f) => f.id === (profile?.frame_id ?? 'none'))?.previewStyle ?? '2px solid rgba(255,255,255,0.2)';

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="hub-shell">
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
          {isStaff && (
            <NavLink to="/admin" className="hub-nav-link" style={{ color: '#009eec' }} onClick={closeSidebar}>
              <Shield size={16} /> {t.admin}
            </NavLink>
          )}

          <div className="hub-nav-group">{t.grpDatabase}</div>
          <NavLink to="/personagens" className="hub-nav-link" onClick={closeSidebar}><Users size={16} /> {t.codex}</NavLink>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, maxWidth: 420, position: 'relative' }}>
            <button type="button" className="hub-btn hub-mobile-toggle" style={{ padding: 7 }} onClick={() => setSidebarOpen(true)} aria-label="Menu">
              <Menu size={18} />
            </button>
            <input
              type="search"
              className="hub-input"
              placeholder={t.searchPh}
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
            />
            {matches.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '108%',
                  left: 0,
                  right: 0,
                  background: '#1c1d21',
                  border: '1px solid #33343a',
                  padding: 6,
                  zIndex: 60,
                  boxShadow: '0 16px 36px rgba(0,0,0,0.65)'
                }}
              >
                {matches.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setQuickQuery('');
                      navigate(`/personagens/${h.slug}`);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      padding: '6px 8px',
                      background: 'transparent',
                      border: 0,
                      color: '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <img src={h.portrait} alt={h.name} style={{ width: 32, height: 32, objectFit: 'cover' }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{h.name}</div>
                      <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)' }}>{h.displayRarity} · {h.element} · {h.role}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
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
            <a className="pw-top-btn pw-btn-discord" href="https://discord.com/invite/dznpyrXAVv" target="_blank" rel="noopener noreferrer" title="Discord">
              <span>Discord</span>
            </a>
            <a className="pw-top-btn pw-btn-play" href="https://www.roblox.com/games/128754285377283/Anime-Souls" target="_blank" rel="noopener noreferrer">
              <span>Play</span>
            </a>
            {!user ? (
              <button type="button" className="hub-btn hub-btn-primary" onClick={openAuthModal}>
                <LogIn size={15} /> {t.login}
              </button>
            ) : (
              <div>
                <button
                  type="button"
                  className="hub-btn"
                  style={{ padding: '4px 10px' }}
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  <img
                    src={profile?.avatar_url ?? '/portraits/001.jpg'}
                    alt={profile?.username ?? 'Profile'}
                    className="hub-avatar"
                    style={{ width: 26, height: 26, border: frameStyle }}
                  />
                  <span>{profile?.username ?? 'Player'}</span>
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

        <main style={{ flex: 1 }}>{children}</main>
      </div>

      <AuthModal />
    </div>
  );
}
