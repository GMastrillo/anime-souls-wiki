import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Copy, Download, Flag, ThumbsUp, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import { CATEGORY_LABEL_KEYS, HEROES_BY_ID, TIER_COLORS, TIER_KEYS } from '../data/wikiData';
import { ReportModal } from '../components/ReportModal';
import type { TierListRow } from '../types/wiki';

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function TierListDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isStaff, openAuthModal } = useAuth();
  const { lang } = useLang();
  const navigate = useNavigate();

  const [tierList, setTierList] = useState<TierListRow | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!supabase || !id) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from('tier_lists')
        .select('*, profiles(username, avatar_url, role, frame_id)')
        .eq('id', id)
        .maybeSingle();

      if (!active) return;
      setTierList((data as TierListRow | null) ?? null);

      if (user && data) {
        const { data: voteData } = await supabase
          .from('votes')
          .select('target_id')
          .eq('user_id', user.id)
          .eq('target_id', id)
          .eq('target_type', 'tier_list')
          .maybeSingle();
        if (active) setHasVoted(Boolean(voteData));
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [id, user]);

  async function toggleVote() {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase || !tierList) return;

    if (hasVoted) {
      const { error } = await supabase
        .from('votes')
        .delete()
        .eq('user_id', user.id)
        .eq('target_id', tierList.id)
        .eq('target_type', 'tier_list');
      if (!error) {
        setHasVoted(false);
        setTierList({ ...tierList, upvotes_count: Math.max(0, tierList.upvotes_count - 1) });
      }
    } else {
      const { error } = await supabase.from('votes').insert({
        user_id: user.id,
        target_id: tierList.id,
        target_type: 'tier_list'
      });
      if (!error) {
        setHasVoted(true);
        setTierList({ ...tierList, upvotes_count: tierList.upvotes_count + 1 });
      }
    }
  }

  async function handleDelete() {
    if (!supabase || !tierList) return;
    if (!window.confirm('Tem certeza que deseja apagar esta Tier List?')) return;
    const { error } = await supabase.from('tier_lists').delete().eq('id', tierList.id);
    if (!error) navigate('/tier-lists');
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleExportPng() {
    if (!tierList) return;
    setExporting(true);
    const width = 1120;
    const rowPadding = 12;
    const cell = 72;
    const gap = 8;
    const cols = Math.floor((width - 130) / (cell + gap));

    const rowHeights = TIER_KEYS.map((tk) => {
      const count = Math.max(1, (tierList.tiers[tk] ?? []).length);
      const lines = Math.ceil(count / cols);
      return lines * (cell + gap) + rowPadding * 2;
    });
    const headerH = 92;
    const totalH = headerH + rowHeights.reduce((a, b) => a + b + 8, 24);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setExporting(false);
      return;
    }

    ctx.fillStyle = '#1c1d21';
    ctx.fillRect(0, 0, width, totalH);

    ctx.fillStyle = '#eef2f8';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(tierList.title, 24, 42);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(
      `${hubT(lang, CATEGORY_LABEL_KEYS[tierList.category])} · ${tierList.patch} · ${hubT(lang, 'byWord')} ${tierList.profiles?.username ?? hubT(lang, 'playerFallback')} · anime-souls-wiki`,
      24,
      68
    );

    let y = headerH;
    for (let i = 0; i < TIER_KEYS.length; i++) {
      const tk = TIER_KEYS[i];
      const h = rowHeights[i];
      ctx.fillStyle = '#2c2d33';
      ctx.fillRect(20, y, width - 40, h);

      ctx.fillStyle = TIER_COLORS[tk];
      ctx.fillRect(20, y, 76, h);
      ctx.fillStyle = '#090c12';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tk, 58, y + h / 2 + 11);
      ctx.textAlign = 'left';

      const ids = tierList.tiers[tk] ?? [];
      for (let j = 0; j < ids.length; j++) {
        const hero = HEROES_BY_ID.get(ids[j]);
        if (!hero) continue;
        const col = j % cols;
        const row = Math.floor(j / cols);
        const cx = 108 + col * (cell + gap);
        const cy = y + rowPadding + row * (cell + gap);
        const img = await loadImage(hero.portrait);
        if (img) {
          ctx.drawImage(img, cx, cy, cell, cell);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(cx, cy, cell, cell);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(cx, cy + cell - 18, cell, 18);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.fillText(hero.name.slice(0, 10), cx + 4, cy + cell - 5);
      }

      y += h + 8;
    }

    const link = document.createElement('a');
    link.download = `tier-list-${tierList.id.slice(0, 8)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setExporting(false);
  }

  if (loading) return <div className="hub-content"><p>Carregando Tier List...</p></div>;
  if (!tierList) {
    return (
      <div className="hub-content">
        <div className="hub-card">
          <h2>Tier List não encontrada</h2>
          <Link to="/tier-lists" className="hub-btn">Voltar à galeria</Link>
        </div>
      </div>
    );
  }

  const canDelete = Boolean(user && (user.id === tierList.user_id || isStaff));

  return (
    <div className="hub-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26 }}>{tierList.title}</h1>
          <p style={{ margin: '6px 0 0', color: '#94a3b8', fontSize: 13.5 }}>
            {hubT(lang, CATEGORY_LABEL_KEYS[tierList.category])} · {tierList.patch} · {hubT(lang, 'byWord')}{' '}
            <Link to={`/perfil/${encodeURIComponent(tierList.profiles?.username ?? '')}`} style={{ color: '#009eec', textDecoration: 'none', fontWeight: 700 }}>
              {tierList.profiles?.username ?? hubT(lang, 'playerFallback')}
            </Link>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`hub-btn${hasVoted ? ' hub-btn-primary' : ''}`}
            onClick={() => void toggleVote()}
          >
            <ThumbsUp size={15} /> {hasVoted ? hubT(lang, 'voted') : hubT(lang, 'upvote')} ({tierList.upvotes_count})
          </button>
          <button type="button" className="hub-btn" onClick={() => void handleCopyLink()}>
            {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? hubT(lang, 'copied') : hubT(lang, 'copyLink')}
          </button>
          <button type="button" className="hub-btn" disabled={exporting} onClick={() => void handleExportPng()}>
            <Download size={15} /> {exporting ? hubT(lang, 'exporting') : hubT(lang, 'exportPng')}
          </button>
          <button type="button" className="hub-btn" onClick={() => setReportOpen(true)}>
            <Flag size={15} /> {hubT(lang, 'reportBtn')}
          </button>
          {canDelete && (
            <button type="button" className="hub-btn hub-btn-danger" onClick={() => void handleDelete()}>
              <Trash2 size={15} /> {hubT(lang, 'delete')}
            </button>
          )}
        </div>
      </div>

      {TIER_KEYS.map((tk) => (
        <div key={tk} className="hub-tier-row">
          <div className="hub-tier-label" style={{ background: TIER_COLORS[tk] }}>{tk}</div>
          <div className="hub-tier-dropzone">
            {(tierList.tiers[tk] ?? []).map((hid) => {
              const hero = HEROES_BY_ID.get(hid);
              if (!hero) return null;
              return (
                <Link key={hid} to={`/personagens/${hero.slug}`} className="hub-hero-chip" title={hero.name}>
                  <img src={hero.portrait} alt={hero.name} loading="lazy" />
                  <span>{hero.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      <ReportModal
        open={reportOpen}
        targetId={tierList.id}
        targetType="tier_list"
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
