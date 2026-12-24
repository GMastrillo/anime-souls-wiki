import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const { authModalOpen, closeAuthModal, signInWithProvider, isConfigured } = useAuth();
  const [busy, setBusy] = useState<'discord' | 'google' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  async function handleLogin(provider: 'discord' | 'google') {
    setBusy(provider);
    setErrorMsg(null);
    const err = await signInWithProvider(provider);
    if (err) {
      setErrorMsg(err);
      setBusy(null);
    }
  }

  return (
    <div className="hub-modal-backdrop" role="dialog" aria-modal="true" aria-label="Entrar na Anime Souls Wiki" onClick={closeAuthModal}>
      <div className="hub-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>Entrar no Hub</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
              Publique Tier Lists, Dicas, Times, ganhe XP e participe do Chat ao vivo.
            </p>
          </div>
          <button type="button" className="hub-btn" style={{ padding: 6 }} onClick={closeAuthModal} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {!isConfigured && (
          <div className="hub-banner-notice">
            Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env</code> para ativar o login social.
          </div>
        )}

        {errorMsg && (
          <div className="hub-banner-notice" style={{ borderColor: '#ef4444', color: '#fecaca', background: 'rgba(239,68,68,0.14)' }}>
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <button
            type="button"
            className="hub-btn hub-btn-discord"
            disabled={busy !== null}
            onClick={() => void handleLogin('discord')}
          >
            {busy === 'discord' ? 'Conectando ao Discord...' : 'Entrar com Discord (Recomendado)'}
          </button>

          <button
            type="button"
            className="hub-btn hub-btn-google"
            disabled={busy !== null}
            onClick={() => void handleLogin('google')}
          >
            {busy === 'google' ? 'Conectando ao Google...' : 'Entrar com Google'}
          </button>
        </div>

        <p style={{ margin: '14px 0 0', fontSize: 12, color: '#64748b', textAlign: 'center' }}>
          Seu perfil, avatar e reputação são sincronizados automaticamente.
        </p>
      </div>
    </div>
  );
}
