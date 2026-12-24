import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LangProvider } from './context/LangContext';
import { Layout } from './components/Layout';
import { CharacterDetailPage } from './pages/CharacterDetailPage';
import { TierListsPage } from './pages/TierListsPage';
import { TierListBuilderPage } from './pages/TierListBuilderPage';
import { TierListDetailPage } from './pages/TierListDetailPage';
import { CommunityPage } from './pages/CommunityPage';
import { MembersPage } from './pages/MembersPage';
import { RankingPage } from './pages/RankingPage';
import { ShopPage } from './pages/ShopPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { CollectionPage } from './pages/CollectionPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { LegacyWikiPage } from './pages/LegacyWikiPage';

function LegacyHashRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes('v=')) return;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const view = params.get('v');
    if (!view) return;
    if (view === 'codex') {
      navigate('/personagens', { replace: true });
    } else if (view === 'home') {
      navigate('/', { replace: true });
    } else {
      navigate(`/wiki/${view}`, { replace: true });
    }
  }, [navigate]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <LegacyHashRedirect />
          <Layout>
            <Routes>
              {/* Home e Codex 100% idênticos ao layout Prydwen original */}
              <Route path="/" element={<LegacyWikiPage forcedView="home" />} />
              <Route path="/personagens" element={<LegacyWikiPage forcedView="codex" />} />
              <Route path="/colecao" element={<CollectionPage />} />
              <Route path="/personagens/:slug" element={<CharacterDetailPage />} />

              {/* Novas rotas nativas do Hub de Comunidade */}
              <Route path="/tier-lists" element={<TierListsPage />} />
              <Route path="/tier-lists/criar" element={<TierListBuilderPage />} />
              <Route path="/tier-lists/:id" element={<TierListDetailPage />} />
              <Route path="/comunidade" element={<CommunityPage />} />
              <Route path="/membros" element={<MembersPage />} />
              <Route path="/ranking" element={<RankingPage />} />
              <Route path="/loja" element={<ShopPage />} />
              <Route path="/conquistas" element={<AchievementsPage />} />
              <Route path="/perfil/:username" element={<ProfilePage />} />
              <Route path="/admin" element={<AdminPage />} />

              {/* Todas as abas originais da wiki preservadas */}
              <Route path="/wiki/:view" element={<LegacyWikiPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  );
}
