import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Hash, Send, Shield, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AvatarWithFrame } from './AvatarWithFrame';
import { StyledName } from './StyledName';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { ReportModal } from './ReportModal';
import type { ChatMessageRow, ChatRoom } from '../types/wiki';

const ROOMS: { id: ChatRoom; label: string; descKey: string }[] = [
  { id: 'geral', label: 'general', descKey: 'roomGeralDesc' },
  { id: 'montar-time', label: 'team-help', descKey: 'roomTeamDesc' },
  { id: 'duvidas', label: 'questions', descKey: 'roomHelpDesc' }
];

const URL_REGEX = /(https?:\/\/|www\.|discord\.gg\/|bit\.ly\/|t\.me\/)/i;
const SLOW_MODE_SECONDS = 5;

export function RealtimeChat() {
  const { user, isStaff, openAuthModal } = useAuth();
  const { lang } = useLang();
  const [room, setRoom] = useState<ChatRoom>('geral');
  const [messages, setMessages] = useState<ChatMessageRow[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    async function loadRoom() {
      if (!supabase) return;
      const { data } = await supabase
        .from('chat_messages')
        .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
        .eq('room', room)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!active) return;
      const ordered = ((data ?? []) as ChatMessageRow[]).reverse();
      setMessages(ordered);
    }

    void loadRoom();

    const channel = supabase
      .channel(`chat-room-${room}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room=eq.${room}` },
        async (payload) => {
          if (!supabase) return;
          const inserted = payload.new as { id: string };
          const { data } = await supabase
            .from('chat_messages')
            .select('*, profiles(username, avatar_url, role, frame_id, title_id, nick_color)')
            .eq('id', inserted.id)
            .maybeSingle();
          if (data && active) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === (data as ChatMessageRow).id)) return prev;
              return [...prev, data as ChatMessageRow].slice(-50);
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const oldRow = payload.old as { id?: string };
          if (oldRow.id && active) {
            setMessages((prev) => prev.filter((m) => m.id !== oldRow.id));
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase?.removeChannel(channel);
    };
  }, [room]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) {
      setErrorMsg('Supabase ainda não configurado.');
      return;
    }
    const clean = draft.trim();
    if (!clean) return;
    if (clean.length > 400) {
      setErrorMsg('Limite máximo de 400 caracteres.');
      return;
    }
    if (URL_REGEX.test(clean)) {
      setErrorMsg('Links externos são bloqueados no chat para evitar golpes.');
      return;
    }
    if (cooldown > 0 && !isStaff) {
      setErrorMsg(`Slow mode ativo: aguarde ${cooldown}s.`);
      return;
    }

    setSending(true);
    const { error } = await supabase.from('chat_messages').insert({
      user_id: user.id,
      room,
      content: clean
    });
    setSending(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setDraft('');
    if (!isStaff) setCooldown(SLOW_MODE_SECONDS);
  }

  async function handleDelete(msgId: string) {
    if (!supabase) return;
    await supabase.from('chat_messages').delete().eq('id', msgId);
  }

  const currentRoom = ROOMS.find((r) => r.id === room) ?? ROOMS[0];

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {ROOMS.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`hub-btn${room === r.id ? ' hub-btn-primary' : ''}`}
            onClick={() => setRoom(r.id)}
          >
            <Hash size={15} /> {r.label}
          </button>
        ))}
      </div>

      <div className="hub-chat-box">
        <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong>#{currentRoom.label}</strong>
            <span style={{ marginLeft: 8, fontSize: 12.5, color: 'rgba(255,255,255,0.62)' }}>{hubT(lang, currentRoom.descKey)}</span>
          </div>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>{hubT(lang, 'chatSlowInfo')}</span>
        </div>

        <div className="hub-chat-messages">
          {!supabase && (
            <div className="hub-banner-notice" style={{ margin: 0 }}>
              Conecte o Supabase (<code>.env</code>) para ativar o Chat em Tempo Real.
            </div>
          )}
          {supabase && messages.length === 0 && (
            <p style={{ color: 'rgba(255,255,255,0.52)', textAlign: 'center', marginTop: 40 }}>
              {hubT(lang, 'chatEmpty')}
            </p>
          )}
          {messages.map((m) => {
            const canDelete = Boolean(user && (user.id === m.user_id || isStaff));
            const role = m.profiles?.role ?? 'user';
            return (
              <div key={m.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '6px 8px', borderRadius: 2, background: 'rgba(255,255,255,0.02)' }}>
                <AvatarWithFrame
                  src={m.profiles?.avatar_url ?? '/portraits/001.jpg'}
                  alt={m.profiles?.username ?? 'Usuário'}
                  size={34}
                  frameId={m.profiles?.frame_id}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Link
                      to={`/perfil/${encodeURIComponent(m.profiles?.username ?? '')}`}
                      style={{ fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}
                    >
                      <StyledName
                        name={m.profiles?.username ?? 'Jogador'}
                        nickColor={m.profiles?.nick_color}
                        fallbackColor={role !== 'user' ? '#009eec' : '#eef2f8'}
                      />
                    </Link>
                    {role !== 'user' && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 800, color: '#009eec' }}>
                        <Shield size={11} /> {role.toUpperCase()}
                      </span>
                    )}
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      {new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: 13.5, color: '#dbe4f3', wordBreak: 'break-word' }}>{m.content}</p>
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="hub-btn"
                    style={{ padding: 5 }}
                    title="Denunciar mensagem"
                    onClick={() => setReportTargetId(m.id)}
                  >
                    <Flag size={13} />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      className="hub-btn hub-btn-danger"
                      style={{ padding: 5 }}
                      title="Apagar mensagem"
                      onClick={() => void handleDelete(m.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={(e) => void handleSend(e)} style={{ padding: 12, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {errorMsg && <span style={{ fontSize: 12.5, color: '#fca5a5' }}>{errorMsg}</span>}
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="hub-input"
              maxLength={400}
              placeholder={user ? `#${currentRoom.label}...` : hubT(lang, 'chatLoginPh')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="hub-btn hub-btn-primary" disabled={sending || (cooldown > 0 && !isStaff)}>
              <Send size={15} /> {cooldown > 0 && !isStaff ? `${cooldown}s` : hubT(lang, 'chatSend')}
            </button>
          </div>
        </form>
      </div>

      <ReportModal
        open={reportTargetId !== null}
        targetId={reportTargetId ?? ''}
        targetType="chat_message"
        onClose={() => setReportTargetId(null)}
      />
    </div>
  );
}
