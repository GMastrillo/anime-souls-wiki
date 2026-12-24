import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';

export function AuthModal() {
  const { authModalOpen, closeAuthModal, signInWithProvider } = useAuth();
  const { lang } = useLang();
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
    <div className="hub-modal-backdrop" role="dialog" aria-modal="true" aria-label={hubT(lang, 'authTitle')} onClick={closeAuthModal}>
      <div className="hub-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>{hubT(lang, 'authTitle')}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.68)' }}>
              {hubT(lang, 'authSub')}
            </p>
          </div>
          <button type="button" className="hub-btn" style={{ padding: 6 }} onClick={closeAuthModal} aria-label="Close">
            <X size={18} />
          </button>
        </div>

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
            {busy === 'discord' ? hubT(lang, 'authDiscordBusy') : hubT(lang, 'authDiscord')}
          </button>

          <button
            type="button"
            className="hub-btn hub-btn-google"
            disabled={busy !== null}
            onClick={() => void handleLogin('google')}
          >
            {busy === 'google' ? hubT(lang, 'authGoogleBusy') : hubT(lang, 'authGoogle')}
          </button>
        </div>

        <p style={{ margin: '14px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
          {hubT(lang, 'authFoot')}
        </p>
      </div>
    </div>
  );
}
