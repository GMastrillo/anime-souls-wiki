import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import type { ReportTargetType } from '../types/wiki';

interface ReportModalProps {
  open: boolean;
  targetId: string;
  targetType: ReportTargetType;
  onClose: () => void;
}

export function ReportModal({ open, targetId, targetType, onClose }: ReportModalProps) {
  const { user, openAuthModal } = useAuth();
  const { lang } = useLang();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    const clean = reason.trim();
    if (clean.length < 3) return;
    setSubmitting(true);
    setFeedback(null);
    const { error } = await supabase.from('reports').insert({
      reporter_id: user.id,
      target_id: targetId,
      target_type: targetType,
      reason: clean
    });
    setSubmitting(false);
    if (error) {
      setFeedback(error.message);
      return;
    }
    setReason('');
    setFeedback(hubT(lang, 'reportSent'));
    setTimeout(() => {
      setFeedback(null);
      onClose();
    }, 900);
  }

  return (
    <div className="hub-modal-backdrop" role="dialog" aria-modal="true" aria-label={hubT(lang, 'reportTitle')} onClick={onClose}>
      <div className="hub-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flag size={18} color="#f87171" /> {hubT(lang, 'reportTitle')}
          </h3>
          <button type="button" className="hub-btn" style={{ padding: 6 }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <textarea
            className="hub-textarea"
            rows={4}
            maxLength={500}
            placeholder={hubT(lang, 'reportPh')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {feedback && <p style={{ margin: 0, fontSize: 13, color: '#fde68a' }}>{feedback}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="hub-btn" onClick={onClose}>{hubT(lang, 'reportCancel')}</button>
            <button type="submit" className="hub-btn hub-btn-danger" disabled={submitting}>
              {submitting ? hubT(lang, 'reportSending') : hubT(lang, 'reportSend')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
