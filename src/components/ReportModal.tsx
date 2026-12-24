import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { ReportTargetType } from '../types/wiki';

interface ReportModalProps {
  open: boolean;
  targetId: string;
  targetType: ReportTargetType;
  onClose: () => void;
}

export function ReportModal({ open, targetId, targetType, onClose }: ReportModalProps) {
  const { user, openAuthModal } = useAuth();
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
    if (!supabase) {
      setFeedback('Supabase ainda não configurado.');
      return;
    }
    const clean = reason.trim();
    if (clean.length < 3) {
      setFeedback('Descreva o motivo com pelo menos 3 caracteres.');
      return;
    }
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
      setFeedback(`Erro ao enviar denúncia: ${error.message}`);
      return;
    }
    setReason('');
    setFeedback('Denúncia enviada para a moderação. Obrigado!');
    setTimeout(() => {
      setFeedback(null);
      onClose();
    }, 900);
  }

  return (
    <div className="hub-modal-backdrop" role="dialog" aria-modal="true" aria-label="Denunciar conteúdo" onClick={onClose}>
      <div className="hub-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flag size={18} color="#f87171" /> Denunciar conteúdo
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
            placeholder="Explique o motivo da denúncia (spam, ofensa, golpe, informação falsa)..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {feedback && <p style={{ margin: 0, fontSize: 13, color: '#fde68a' }}>{feedback}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="hub-btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="hub-btn hub-btn-danger" disabled={submitting}>
              {submitting ? 'Enviando...' : 'Enviar denúncia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
