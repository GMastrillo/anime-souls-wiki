import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent
} from '@dnd-kit/core';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Download,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { hubT } from '../lib/hubI18n';
import {
  ALL_ELEMENTS,
  ALL_RARITIES,
  CATEGORY_LABEL_KEYS,
  CURRENT_PATCH,
  HEROES,
  HEROES_BY_ID
} from '../data/wikiData';
import type { Hero, TierCategory } from '../types/wiki';

export interface CustomTierRow {
  id: string;
  label: string;
  desc: string;
  color: string;
}

const DEFAULT_ROWS: CustomTierRow[] = [
  { id: 'SSS', label: 'SSS', desc: 'Meta-defining carries', color: '#ff6b6b' },
  { id: 'SS', label: 'SS', desc: 'High-impact endgame picks', color: '#ffa45b' },
  { id: 'S', label: 'S', desc: 'Strong core choices', color: '#f2d15b' },
  { id: 'A', label: 'A', desc: 'Solid situational options', color: '#6ee08e' },
  { id: 'B', label: 'B', desc: 'Decent early / niche', color: '#68b8ff' },
  { id: 'C', label: 'C', desc: 'Outclassed late game', color: '#73dce8' },
  { id: 'F', label: 'F', desc: 'Not recommended', color: '#b492ff' }
];

async function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function DraggableHeroChip({
  hero,
  showReorder,
  canLeft,
  canRight,
  onMoveLeft,
  onMoveRight,
  onQuickClick,
  onRemove
}: {
  hero: Hero;
  showReorder?: boolean;
  canLeft?: boolean;
  canRight?: boolean;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onQuickClick?: () => void;
  onRemove?: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: String(hero.id) });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onQuickClick}
      className="hub-hero-chip"
      style={{ opacity: isDragging ? 0.35 : 1, width: 68, height: 74 }}
      title={`${hero.name} (${hero.displayRarity} · ${hero.element})`}
    >
      <img src={hero.portrait} alt={hero.name} loading="lazy" />
      <span>{hero.name}</span>
      {showReorder && (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: 2,
            left: 2,
            right: 2,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 2
          }}
        >
          {canLeft ? (
            <button
              type="button"
              onClick={onMoveLeft}
              style={{ width: 17, height: 17, padding: 0, border: 0, background: 'rgba(0,0,0,0.8)', color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
              title="Move left"
            >
              <ArrowLeft size={11} />
            </button>
          ) : <span />}
          <div style={{ display: 'flex', gap: 2 }}>
            {canRight && (
              <button
                type="button"
                onClick={onMoveRight}
                style={{ width: 17, height: 17, padding: 0, border: 0, background: 'rgba(0,0,0,0.8)', color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                title="Move right"
              >
                <ArrowRight size={11} />
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                style={{ width: 17, height: 17, padding: 0, border: 0, background: 'rgba(220,38,38,0.88)', color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                title="Remove"
              >
                <X size={11} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TierDropZone({
  row,
  rowIndex,
  totalRows,
  heroIds,
  reorderMode,
  isSelectedTarget,
  dropHint,
  onSelectTarget,
  onUpdateRow,
  onDeleteRow,
  onMoveRow,
  onRemoveHero,
  onReorderHero
}: {
  row: CustomTierRow;
  rowIndex: number;
  totalRows: number;
  heroIds: string[];
  reorderMode: boolean;
  isSelectedTarget: boolean;
  dropHint: string;
  onSelectTarget: () => void;
  onUpdateRow: (patch: Partial<CustomTierRow>) => void;
  onDeleteRow: () => void;
  onMoveRow: (dir: -1 | 1) => void;
  onRemoveHero: (hid: string) => void;
  onReorderHero: (hid: string, dir: -1 | 1) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: row.id });
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '185px minmax(0, 1fr)',
        border: isSelectedTarget ? `1px solid ${row.color}` : '1px solid #33343a',
        background: '#1c1d21',
        marginBottom: 10
      }}
    >
      {/* Left customizable tier header (Prydwen style) */}
      <div
        onClick={onSelectTarget}
        style={{
          background: `linear-gradient(135deg, ${row.color}28 0%, #23242a 100%)`,
          borderRight: `3px solid ${row.color}`,
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer'
        }}
      >
        <input
          value={row.label}
          onChange={(e) => onUpdateRow({ label: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          maxLength={12}
          style={{
            width: '100%',
            textAlign: 'center',
            background: row.color,
            color: '#111318',
            fontWeight: 900,
            fontSize: 18,
            border: 0,
            padding: '3px 6px',
            borderRadius: 2
          }}
        />
        <input
          value={row.desc}
          onChange={(e) => onUpdateRow({ desc: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          maxLength={60}
          placeholder="Description..."
          style={{
            width: '100%',
            textAlign: 'center',
            background: 'rgba(0,0,0,0.35)',
            color: 'rgba(255,255,255,0.85)',
            fontSize: 11,
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '3px 5px',
            borderRadius: 2
          }}
        />
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ display: 'flex', alignItems: 'center', gap: 4, width: '100%', justifyContent: 'center' }}
        >
          <input
            type="color"
            value={row.color}
            onChange={(e) => onUpdateRow({ color: e.target.value })}
            style={{ width: 22, height: 22, padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}
            title="Tier color"
          />
          <span style={{ fontSize: 11, fontWeight: 700, background: 'rgba(0,0,0,0.45)', padding: '1px 6px', color: '#fff' }}>
            {heroIds.length}
          </span>
          <button
            type="button"
            disabled={rowIndex === 0}
            onClick={() => onMoveRow(-1)}
            style={{ width: 20, height: 20, padding: 0, background: '#2c2d33', border: '1px solid #3f4149', color: '#fff', cursor: 'pointer', opacity: rowIndex === 0 ? 0.35 : 1, display: 'grid', placeItems: 'center' }}
            title="Move tier up"
          >
            <ArrowUp size={11} />
          </button>
          <button
            type="button"
            disabled={rowIndex === totalRows - 1}
            onClick={() => onMoveRow(1)}
            style={{ width: 20, height: 20, padding: 0, background: '#2c2d33', border: '1px solid #3f4149', color: '#fff', cursor: 'pointer', opacity: rowIndex === totalRows - 1 ? 0.35 : 1, display: 'grid', placeItems: 'center' }}
            title="Move tier down"
          >
            <ArrowDown size={11} />
          </button>
          <button
            type="button"
            disabled={totalRows <= 1}
            onClick={onDeleteRow}
            style={{ width: 20, height: 20, padding: 0, background: 'rgba(220,38,38,0.2)', border: '1px solid rgba(220,38,38,0.45)', color: '#fca5a5', cursor: 'pointer', opacity: totalRows <= 1 ? 0.35 : 1, display: 'grid', placeItems: 'center' }}
            title="Delete tier"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {/* Right hero dropzone */}
      <div
        ref={setNodeRef}
        className={`hub-tier-dropzone${isOver ? ' is-over' : ''}`}
        style={{ minHeight: 96, padding: 10 }}
      >
        {heroIds.length === 0 && (
          <span style={{ color: 'rgba(255,255,255,0.38)', fontSize: 12.5, alignSelf: 'center', fontStyle: 'italic', paddingLeft: 6 }}>
            {dropHint} {row.label}
          </span>
        )}
        {heroIds.map((hid, idx) => {
          const hero = HEROES_BY_ID.get(hid);
          if (!hero) return null;
          return (
            <DraggableHeroChip
              key={hid}
              hero={hero}
              showReorder={reorderMode}
              canLeft={idx > 0}
              canRight={idx < heroIds.length - 1}
              onMoveLeft={() => onReorderHero(hid, -1)}
              onMoveRight={() => onReorderHero(hid, 1)}
              onRemove={() => onRemoveHero(hid)}
              onQuickClick={() => {
                if (!reorderMode) onRemoveHero(hid);
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function TierListBuilderPage() {
  const { user, openAuthModal } = useAuth();
  const { lang } = useLang();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TierCategory>('pve');
  const [patch, setPatch] = useState(CURRENT_PATCH);
  const [rows, setRows] = useState<CustomTierRow[]>(() => DEFAULT_ROWS.map((r) => ({ ...r })));
  const [tiers, setTiers] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(DEFAULT_ROWS.map((r) => [r.id, []]))
  );
  const [activeHeroId, setActiveHeroId] = useState<string | null>(null);
  const [quickTargetId, setQuickTargetId] = useState<string>('SSS');
  const [reorderMode, setReorderMode] = useState(false);

  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState('ALL');
  const [elementFilter, setElementFilter] = useState('ALL');
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 140, tolerance: 6 } })
  );

  const placedSet = useMemo(() => {
    const s = new Set<string>();
    for (const r of rows) {
      for (const id of tiers[r.id] ?? []) s.add(id);
    }
    return s;
  }, [rows, tiers]);

  const poolHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HEROES.filter((h) => {
      if (placedSet.has(String(h.id))) return false;
      if (q && !h.name.toLowerCase().includes(q)) return false;
      if (rarityFilter !== 'ALL' && h.displayRarity !== rarityFilter) return false;
      if (elementFilter !== 'ALL' && h.element !== elementFilter) return false;
      return true;
    });
  }, [placedSet, search, rarityFilter, elementFilter]);

  function moveHero(heroId: string, destinationId: string) {
    setTiers((prev) => {
      const next: Record<string, string[]> = {};
      for (const r of rows) {
        next[r.id] = (prev[r.id] ?? []).filter((id) => id !== heroId);
      }
      if (destinationId !== 'pool') {
        next[destinationId] = [...(next[destinationId] ?? []), heroId];
      }
      return next;
    });
  }

  function reorderHero(rowId: string, heroId: string, dir: -1 | 1) {
    setTiers((prev) => {
      const list = [...(prev[rowId] ?? [])];
      const idx = list.indexOf(heroId);
      const target = idx + dir;
      if (idx === -1 || target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, [rowId]: list };
    });
  }

  function updateRow(rowId: string, patchData: Partial<CustomTierRow>) {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, ...patchData } : r)));
  }

  function addRow() {
    const newId = `tier_${Date.now().toString(36)}`;
    const newRow: CustomTierRow = { id: newId, label: 'NEW', desc: 'Custom tier', color: '#009eec' };
    setRows((prev) => [...prev, newRow]);
    setTiers((prev) => ({ ...prev, [newId]: [] }));
    setQuickTargetId(newId);
  }

  function deleteRow(rowId: string) {
    if (rows.length <= 1) return;
    const remaining = rows.filter((r) => r.id !== rowId);
    setRows(remaining);
    setTiers((prev) => {
      const next = { ...prev };
      delete next[rowId];
      return next;
    });
    if (quickTargetId === rowId) setQuickTargetId(remaining[0].id);
  }

  function moveRow(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= rows.length) return;
    setRows((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function loadMeta() {
    const metaRows = DEFAULT_ROWS.map((r) => ({ ...r }));
    const nextTiers: Record<string, string[]> = Object.fromEntries(metaRows.map((r) => [r.id, []]));
    for (const h of HEROES) {
      const raw = (h.communityTier || 'B').toUpperCase();
      const bucket = nextTiers[raw] ? raw : raw === 'D' ? 'C' : 'B';
      nextTiers[bucket].push(String(h.id));
    }
    setRows(metaRows);
    setTiers(nextTiers);
    setQuickTargetId('SSS');
  }

  function clearAll() {
    setTiers(Object.fromEntries(rows.map((r) => [r.id, []])));
  }

  async function copyJson() {
    const payload = {
      title: title || 'Custom Tier List',
      category,
      patch,
      _meta: rows,
      tiers
    };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1600);
  }

  async function exportImage(format: 'png' | 'jpeg') {
    setExporting(true);
    const width = 1200;
    const cell = 72;
    const gap = 8;
    const pad = 12;
    const leftW = 190;
    const cols = Math.floor((width - leftW - 56) / (cell + gap));

    const heights = rows.map((r) => {
      const count = Math.max(1, (tiers[r.id] ?? []).length);
      return Math.ceil(count / cols) * (cell + gap) + pad * 2;
    });
    const headerH = 86;
    const totalH = headerH + heights.reduce((a, b) => a + b + 8, 28);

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
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(title.trim() || 'Anime Souls Tier List', 24, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${hubT(lang, CATEGORY_LABEL_KEYS[category])} · ${patch} · anime-souls-wiki.vercel.app`, 24, 65);

    let y = headerH;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const h = heights[i];
      ctx.fillStyle = '#1c1d21';
      ctx.fillRect(20, y, width - 40, h);
      ctx.fillStyle = r.color;
      ctx.fillRect(20, y, leftW, h);

      ctx.fillStyle = '#111318';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.label.slice(0, 12), 20 + leftW / 2, y + h / 2 + (r.desc ? -2 : 8));
      if (r.desc) {
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText(r.desc.slice(0, 26), 20 + leftW / 2, y + h / 2 + 16);
      }
      ctx.textAlign = 'left';

      const ids = tiers[r.id] ?? [];
      for (let j = 0; j < ids.length; j++) {
        const hero = HEROES_BY_ID.get(ids[j]);
        if (!hero) continue;
        const cx = 20 + leftW + 14 + (j % cols) * (cell + gap);
        const cy = y + pad + Math.floor(j / cols) * (cell + gap);
        const img = await loadImg(hero.portrait);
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
    link.download = `tier-list.${format === 'jpeg' ? 'jpg' : 'png'}`;
    link.href = canvas.toDataURL(`image/${format}`, 0.92);
    link.click();
    setExporting(false);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveHeroId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const heroId = String(event.active.id);
    const overId = event.over?.id ? String(event.over.id) : null;
    setActiveHeroId(null);
    if (!overId) return;
    if (overId === 'pool' || rows.some((r) => r.id === overId)) {
      moveHero(heroId, overId);
    }
  }

  const { setNodeRef: setPoolRef, isOver: isPoolOver } = useDroppable({ id: 'pool' });

  async function handlePublish() {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    if (title.trim().length < 3) {
      setErrorMsg(hubT(lang, 'errTitleLen'));
      return;
    }
    if (placedSet.size === 0) {
      setErrorMsg('Add at least 1 hero to a tier before publishing.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const tiersPayload: Record<string, unknown> = {
      ...tiers,
      _meta: rows
    };

    const { data, error } = await supabase
      .from('tier_lists')
      .insert({
        user_id: user.id,
        title: title.trim(),
        category,
        patch: patch.trim() || CURRENT_PATCH,
        tiers: tiersPayload
      })
      .select('id')
      .single();

    setSubmitting(false);
    if (error || !data) {
      setErrorMsg(error?.message ?? 'Error publishing tier list.');
      return;
    }
    navigate(`/tier-lists/${(data as { id: string }).id}`);
  }

  const activeHero = activeHeroId ? HEROES_BY_ID.get(activeHeroId) : null;

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'builderTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'builderSub')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="hub-btn" onClick={loadMeta}>
            <Sparkles size={14} /> Load Meta
          </button>
          <button type="button" className="hub-btn" onClick={addRow}>
            <Plus size={14} /> Add Row
          </button>
          <button type="button" className="hub-btn" onClick={clearAll}>
            <RotateCcw size={14} /> {hubT(lang, 'builderClear')}
          </button>
          <button type="button" className="hub-btn hub-btn-primary" disabled={submitting} onClick={() => void handlePublish()}>
            <Save size={14} /> {submitting ? hubT(lang, 'publishing') : hubT(lang, 'builderPublish')}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="hub-banner-notice" style={{ borderColor: '#ef4444', color: '#fecaca', background: 'rgba(239,68,68,0.14)' }}>
          {errorMsg}
        </div>
      )}

      <div className="hub-card" style={{ marginBottom: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 4 }}>{hubT(lang, 'builderTitleLbl')}</label>
          <input className="hub-input" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={hubT(lang, 'builderTitlePh')} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 4 }}>{hubT(lang, 'builderCatLbl')}</label>
          <select className="hub-select" value={category} onChange={(e) => setCategory(e.target.value as TierCategory)}>
            {(Object.keys(CATEGORY_LABEL_KEYS) as TierCategory[]).map((cat) => (
              <option key={cat} value={cat}>{hubT(lang, CATEGORY_LABEL_KEYS[cat])}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 4 }}>{hubT(lang, 'builderPatchLbl')}</label>
          <input className="hub-input" value={patch} onChange={(e) => setPatch(e.target.value)} />
        </div>
      </div>

      {/* Export + Mode toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`hub-btn${reorderMode ? ' hub-btn-primary' : ''}`} style={{ padding: '6px 11px', fontSize: 12.5 }} onClick={() => setReorderMode((v) => !v)}>
            ⇄ Reorder {reorderMode ? 'ON' : 'OFF'}
          </button>
          <button type="button" className="hub-btn" style={{ padding: '6px 11px', fontSize: 12.5 }} disabled={exporting} onClick={() => void exportImage('png')}>
            <Download size={13} /> PNG
          </button>
          <button type="button" className="hub-btn" style={{ padding: '6px 11px', fontSize: 12.5 }} disabled={exporting} onClick={() => void exportImage('jpeg')}>
            <Download size={13} /> JPG
          </button>
          <button type="button" className="hub-btn" style={{ padding: '6px 11px', fontSize: 12.5 }} onClick={() => void copyJson()}>
            <Copy size={13} /> {copiedJson ? hubT(lang, 'copied') : 'Copy JSON'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>
          <span>{hubT(lang, 'builderQuickSend')}</span>
          {rows.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setQuickTargetId(r.id)}
              style={{
                border: quickTargetId === r.id ? '2px solid #fff' : '1px solid rgba(255,255,255,0.15)',
                background: r.color,
                color: '#111318',
                fontWeight: 900,
                padding: '3px 8px',
                fontSize: 11.5,
                cursor: 'pointer',
                borderRadius: 2
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div style={{ marginBottom: 20 }}>
          {rows.map((r, idx) => (
            <TierDropZone
              key={r.id}
              row={r}
              rowIndex={idx}
              totalRows={rows.length}
              heroIds={tiers[r.id] ?? []}
              reorderMode={reorderMode}
              isSelectedTarget={quickTargetId === r.id}
              dropHint={hubT(lang, 'builderDropHint')}
              onSelectTarget={() => setQuickTargetId(r.id)}
              onUpdateRow={(p) => updateRow(r.id, p)}
              onDeleteRow={() => deleteRow(r.id)}
              onMoveRow={(dir) => moveRow(idx, dir)}
              onRemoveHero={(hid) => moveHero(hid, 'pool')}
              onReorderHero={(hid, dir) => reorderHero(r.id, hid, dir)}
            />
          ))}
        </div>

        <div className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <strong style={{ fontSize: 15 }}>
              {hubT(lang, 'builderPoolTitle')} ({poolHeroes.length} {hubT(lang, 'builderPoolAvailable')})
            </strong>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 12 }}>
            <input className="hub-input" placeholder={hubT(lang, 'postHeroesSearchPh')} value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="hub-select" value={rarityFilter} onChange={(e) => setRarityFilter(e.target.value)}>
              <option value="ALL">{hubT(lang, 'builderAllRarities')}</option>
              {ALL_RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <select className="hub-select" value={elementFilter} onChange={(e) => setElementFilter(e.target.value)}>
              <option value="ALL">{hubT(lang, 'builderAllElements')}</option>
              {ALL_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
            </select>
          </div>

          <div
            ref={setPoolRef}
            className={`hub-tier-dropzone${isPoolOver ? ' is-over' : ''}`}
            style={{ maxHeight: 360, overflowY: 'auto', background: '#1c1d21', borderRadius: 2 }}
          >
            {poolHeroes.map((h) => (
              <DraggableHeroChip
                key={h.id}
                hero={h}
                onQuickClick={() => moveHero(String(h.id), quickTargetId)}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeHero ? (
            <div className="hub-hero-chip" style={{ boxShadow: '0 10px 28px rgba(0,0,0,0.75)', transform: 'scale(1.06)', width: 68, height: 74 }}>
              <img src={activeHero.portrait} alt={activeHero.name} />
              <span>{activeHero.name}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
