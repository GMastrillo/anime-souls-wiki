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
import type { CustomTierRow } from './TierListBuilderPage';

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getTierRows(tl: TierListRow): CustomTierRow[] {
  const raw = tl.tiers as unknown as Record<string, unknown>;
  if (Array.isArray(raw?._meta) && raw._meta.length > 0) {
    return raw._meta as CustomTierRow[];
  }
  return TIER_KEYS.map((tk) => ({ id: tk, label: tk, desc: '', color: TIER_COLORS[tk] }));
}

function getRowHeroIds(tl: TierListRow, rowId: string): string[] {
  const raw = tl.tiers as unknown as Record<string, unknown>;
  const val = raw?.[rowId];
  return Array.isArray(val) ? (val as string[]) : [];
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
        .select('*, profiles(username, avatar_url, role, frame_id, title_id)')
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
      const { error } = await supabase.from('votes').delete().eq('user_id', user.id).eq('target_id', tierList.id).eq('target_type', 'tier_list');
      if (!error) {
        setHasVoted(false);
        setTierList({ ...tierList, upvotes_count: Math.max(0, tierList.upvotes_count - 1) });
      }
    } else {
      const { error } = await supabase.from('votes').insert({ user_id: user.id, target_id: tierList.id, target_type: 'tier_list' });
      if (!error) {
        setHasVoted(true);
        setTierList({ ...tierList, upvotes_count: tierList.upvotes_count + 1 });
      }
    }
  }

  async function handleDelete() {
    if (!supabase || !tierList || !window.confirm(hubT(lang, 'confirmDelete'))) return;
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
    const metaRows = getTierRows(tierList);
    const width = 1200;
    const pad = 12;
    const cell = 72;
    const gap = 8;
    const leftW = 190;
    const cols = Math.floor((width - leftW - 56) / (cell + gap));

    const rowHeights = metaRows.map((r) => {
      const count = Math.max(1, getRowHeroIds(tierList, r.id).length);
      return Math.ceil(count / cols) * (cell + gap) + pad * 2;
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

    ctx.fillStyle = '#23242a';
    ctx.fillRect(0, 0, width, totalH);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(tierList.title, 24, 42);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(
      `${hubT(lang, CATEGORY_LABEL_KEYS[tierList.category])} · ${tierList.patch} · ${hubT(lang, 'byWord')} ${tierList.profiles?.username ?? hubT(lang, 'playerFallback')} · anime-souls-wiki`,
      24,
      68
    );

    let y = headerH;
    for (let i = 0; i < metaRows.length; i++) {
      const r = metaRows[i];
      const h = rowHeights[i];
      ctx.fillStyle = '#1c1d21';
      ctx.fillRect(20, y, width - 40, h);
      ctx.fillStyle = r.color;
      ctx.fillRect(20, y, leftW, h);
      ctx.fillStyle = '#111318';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.label.slice(0, 12), 20 + leftW / 2, y + h / 2 + (r.desc ? -2 : 9));
      if (r.desc) {
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText(r.desc.slice(0, 26), 20 + leftW / 2, y + h / 2 + 16);
      }
      ctx.textAlign = 'left';

      const ids = getRowHeroIds(tierList, r.id);
      for (let j = 0; j < ids.length; j++) {
        const hero = HEROES_BY_ID.get(ids[j]);
        if (!hero) continue;
        const cx = 20 + leftW + 14 + (j % cols) * (cell + gap);
        const cy = y + pad + Math.floor(j / cols) * (cell + gap);
        const img = await loadImage(hero.portrait);
        if (img) ctx.drawImage(img, cx, cy, cell, cell);
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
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

  if (loading) return <div className="hub-content"><p>{hubT(lang, 'loading')}</p></div>;
  if (!tierList) {
    return (
      <div className="hub-content">
        <div className="hub-card">
          <h2>Tier List not found</h2>
          <Link to="/tier-lists" className="hub-btn">{hubT(lang, 'tabGallery')}</Link>
        </div>
      </div>
    );
  }

  const metaRows = getTierRows(tierList);
  const canDelete = Boolean(user && (user.id === tierList.user_id || isStaff));

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{tierList.title}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, CATEGORY_LABEL_KEYS[tierList.category])} · {tierList.patch} · {hubT(lang, 'byWord')}{' '}
            <Link to={`/perfil/${encodeURIComponent(tierList.profiles?.username ?? '')}`} style={{ color: '#009eec', textDecoration: 'none', fontWeight: 700 }}>
              {tierList.profiles?.username ?? hubT(lang, 'playerFallback')}
            </Link>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className={`hub-btn${hasVoted ? ' hub-btn-primary' : ''}`} onClick={() => void toggleVote()}>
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

      {metaRows.map((r) => {
        const ids = getRowHeroIds(tierList, r.id);
        return (
          <div
            key={r.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '175px minmax(0, 1fr)',
              border: '1px solid #33343a',
              background: '#1c1d21',
              marginBottom: 10
            }}
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${r.color}28 0%, #23242a 100%)`,
                borderRight: `3px solid ${r.color}`,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: 4
              }}
            >
              <span style={{ background: r.color, color: '#111318', fontWeight: 900, fontSize: 18, padding: '2px 10px', borderRadius: 2 }}>
                {r.label}
              </span>
              {r.desc && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>{r.desc}</span>}
              <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.55)' }}>{ids.length}</span>
            </div>
            <div className="hub-tier-dropzone" style={{ minHeight: 88 }}>
              {ids.map((hid) => {
                const hero = HEROES_BY_ID.get(hid);
                if (!hero) return null;
                return (
                  <Link key={hid} to={`/personagens/${hero.slug}`} className="hub-hero-chip" style={{ width: 68, height: 74 }} title={hero.name}>
                    <img src={hero.portrait} alt={hero.name} loading="lazy" />
                    <span>{hero.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}

      <ReportModal open={reportOpen} targetId={tierList.id} targetType="tier_list" onClose={() => setReportOpen(false)} />
    </div>
  );
}
