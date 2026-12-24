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
import { HEROES, PROFILE_FRAMES } from '../data/wikiData';
import { AuthModal } from './AuthModal';

export function Layout({ children }: { children: ReactNode }) {
  const { user, profile, openAuthModal, signOut, isStaff } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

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
          <button type="button" className="hub-btn hub-mobile-toggle" style={{ padding: 6 }} onClick={closeSidebar} aria-label="Fechar menu">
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

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="hub-nav-group">Hub de Comunidade</div>
          <NavLink to="/" end className="hub-nav-link" onClick={closeSidebar}><Home size={16} /> Início</NavLink>
          <NavLink to="/personagens" className="hub-nav-link" onClick={closeSidebar}><Users size={16} /> Personagens (179)</NavLink>
          <NavLink to="/tier-lists" className="hub-nav-link" onClick={closeSidebar}><Award size={16} /> Tier Lists</NavLink>
          <NavLink to="/comunidade" className="hub-nav-link" onClick={closeSidebar}><MessageSquare size={16} /> Feed &amp; Chat</NavLink>
          <NavLink to="/membros" className="hub-nav-link" onClick={closeSidebar}><UserCheck size={16} /> Membros</NavLink>
          <NavLink to="/ranking" className="hub-nav-link" onClick={closeSidebar}><Trophy size={16} /> Ranking XP</NavLink>
          {isStaff && (
            <NavLink to="/admin" className="hub-nav-link" style={{ color: '#7dd3fc' }} onClick={closeSidebar}>
              <Shield size={16} /> Painel ADM
            </NavLink>
          )}

          <div className="hub-nav-group">Wiki &amp; Guias</div>
          <NavLink to="/wiki/patches" className="hub-nav-link" onClick={closeSidebar}><FileText size={16} /> Patch Notes</NavLink>
          <NavLink to="/wiki/events" className="hub-nav-link" onClick={closeSidebar}><Calendar size={16} /> Códigos &amp; Eventos</NavLink>
          <NavLink to="/wiki/prism" className="hub-nav-link" onClick={closeSidebar}><Layers size={16} /> Prism Chest</NavLink>
          <NavLink to="/wiki/guide" className="hub-nav-link" onClick={closeSidebar}><Gem size={16} /> Runas &amp; Pets</NavLink>
          <NavLink to="/wiki/modes" className="hub-nav-link" onClick={closeSidebar}><Gamepad2 size={16} /> Modos de Jogo</NavLink>
          <NavLink to="/wiki/beginner" className="hub-nav-link" onClick={closeSidebar}><BookOpen size={16} /> Guia de Iniciantes</NavLink>

          <div className="hub-nav-group">Ferramentas</div>
          <NavLink to="/wiki/builder" className="hub-nav-link" onClick={closeSidebar}><Compass size={16} /> Team Builder</NavLink>
          <NavLink to="/wiki/compare" className="hub-nav-link" onClick={closeSidebar}><Scale size={16} /> Comparar Heróis</NavLink>
          <NavLink to="/wiki/boss" className="hub-nav-link" onClick={closeSidebar}><Sparkles size={16} /> Nightmare Boss</NavLink>
          <NavLink to="/wiki/math" className="hub-nav-link" onClick={closeSidebar}><Calculator size={16} /> Combat Math</NavLink>
        </nav>
      </aside>

      <div className="hub-main">
        <header className="hub-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, maxWidth: 460, position: 'relative' }}>
            <button type="button" className="hub-btn hub-mobile-toggle" style={{ padding: 8 }} onClick={() => setSidebarOpen(true)} aria-label="Abrir menu">
              <Menu size={18} />
            </button>
            <input
              type="search"
              className="hub-input"
              placeholder="Buscar herói (ex: Aeonar, Varek, Solvane)..."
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
                  background: '#141a26',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: 10,
                  padding: 6,
                  zIndex: 60,
                  boxShadow: '0 16px 36px rgba(0,0,0,0.6)'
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
                      color: '#eef2f8',
                      cursor: 'pointer',
                      borderRadius: 6,
                      textAlign: 'left'
                    }}
                  >
                    <img src={h.portrait} alt={h.name} style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover' }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{h.name}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{h.displayRarity} · {h.element} · {h.role}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
            <a className="pw-top-btn pw-btn-discord" href="https://discord.com/invite/dznpyrXAVv" target="_blank" rel="noopener noreferrer" title="Discord Oficial">
              <span>Discord</span>
            </a>
            <a className="pw-top-btn pw-btn-play" href="https://www.roblox.com/games/128754285377283/Anime-Souls" target="_blank" rel="noopener noreferrer">
              <span>Play</span>
            </a>
            {!user ? (
              <button type="button" className="hub-btn hub-btn-primary" onClick={openAuthModal}>
                <LogIn size={15} /> Entrar
              </button>
            ) : (
              <div>
                <button
                  type="button"
                  className="hub-btn"
                  style={{ padding: '5px 10px' }}
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  <img
                    src={profile?.avatar_url ?? '/portraits/001.jpg'}
                    alt={profile?.username ?? 'Perfil'}
                    className="hub-avatar"
                    style={{ width: 28, height: 28, border: frameStyle }}
                  />
                  <span>{profile?.username ?? 'Jogador'}</span>
                  {isStaff && <Shield size={14} color="#38bdf8" />}
                </button>
                {menuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '115%',
                      background: '#141a26',
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderRadius: 10,
                      minWidth: 200,
                      padding: 6,
                      zIndex: 60,
                      boxShadow: '0 18px 40px rgba(0,0,0,0.6)'
                    }}
                  >
                    <Link
                      to={`/perfil/${encodeURIComponent(profile?.username ?? 'me')}`}
                      className="hub-nav-link"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserIcon size={15} /> Meu Perfil
                    </Link>
                    <Link
                      to="/tier-lists/criar"
                      className="hub-nav-link"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Award size={15} /> Criar Tier List
                    </Link>
                    {isStaff && (
                      <Link
                        to="/admin"
                        className="hub-nav-link"
                        style={{ color: '#7dd3fc' }}
                        onClick={() => setMenuOpen(false)}
                      >
                        <Shield size={15} /> Painel ADM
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
                      <LogOut size={15} /> Sair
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
