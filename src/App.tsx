import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CharactersPage } from './pages/CharactersPage';
import { CharacterDetailPage } from './pages/CharacterDetailPage';
import { TierListsPage } from './pages/TierListsPage';
import { TierListBuilderPage } from './pages/TierListBuilderPage';
import { TierListDetailPage } from './pages/TierListDetailPage';
import { CommunityPage } from './pages/CommunityPage';
import { MembersPage } from './pages/MembersPage';
import { RankingPage } from './pages/RankingPage';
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
    } else if (view === 'tiers') {
      navigate('/tier-lists', { replace: true });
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
      <AuthProvider>
        <LegacyHashRedirect />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/personagens" element={<CharactersPage />} />
            <Route path="/personagens/:slug" element={<CharacterDetailPage />} />
            <Route path="/tier-lists" element={<TierListsPage />} />
            <Route path="/tier-lists/criar" element={<TierListBuilderPage />} />
            <Route path="/tier-lists/:id" element={<TierListDetailPage />} />
            <Route path="/comunidade" element={<CommunityPage />} />
            <Route path="/membros" element={<MembersPage />} />
            <Route path="/ranking" element={<RankingPage />} />
            <Route path="/perfil/:username" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/wiki/:view" element={<LegacyWikiPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
