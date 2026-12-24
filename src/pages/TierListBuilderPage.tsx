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
import { RotateCcw, Save } from 'lucide-react';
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
  HEROES_BY_ID,
  TIER_COLORS,
  TIER_KEYS
} from '../data/wikiData';
import type { Hero, TierCategory, TierKey } from '../types/wiki';

type ContainerId = TierKey | 'pool';

function DraggableHeroChip({ hero, onQuickClick }: { hero: Hero; onQuickClick?: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: String(hero.id) });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onQuickClick}
      className="hub-hero-chip"
      style={{ opacity: isDragging ? 0.35 : 1 }}
      title={`${hero.name} (${hero.displayRarity} · ${hero.element}) — Arraste ou clique`}
    >
      <img src={hero.portrait} alt={hero.name} loading="lazy" />
      <span>{hero.name}</span>
    </div>
  );
}

function TierDropZone({
  id,
  label,
  color,
  heroIds,
  onRemoveHero
}: {
  id: TierKey;
  label: string;
  color: string;
  heroIds: string[];
  onRemoveHero: (hid: string) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });
  return (
    <div className="hub-tier-row">
      <div className="hub-tier-label" style={{ background: color }}>{label}</div>
      <div ref={setNodeRef} className={`hub-tier-dropzone${isOver ? ' is-over' : ''}`}>
        {heroIds.length === 0 && (
          <span style={{ color: '#475569', fontSize: 12.5, alignSelf: 'center', paddingLeft: 6 }}>
            Arraste heróis para o Tier {label}
          </span>
        )}
        {heroIds.map((hid) => {
          const hero = HEROES_BY_ID.get(hid);
          if (!hero) return null;
          return <DraggableHeroChip key={hid} hero={hero} onQuickClick={() => onRemoveHero(hid)} />;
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
  const [tiers, setTiers] = useState<Record<TierKey, string[]>>({ S: [], A: [], B: [], C: [], D: [] });
  const [activeHeroId, setActiveHeroId] = useState<string | null>(null);
  const [quickTargetTier, setQuickTargetTier] = useState<TierKey>('S');

  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState('ALL');
  const [elementFilter, setElementFilter] = useState('ALL');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 140, tolerance: 6 } })
  );

  const placedSet = useMemo(() => {
    const s = new Set<string>();
    for (const tk of TIER_KEYS) {
      for (const id of tiers[tk]) s.add(id);
    }
    return s;
  }, [tiers]);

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

  function moveHero(heroId: string, destination: ContainerId) {
    setTiers((prev) => {
      const next: Record<TierKey, string[]> = {
        S: prev.S.filter((id) => id !== heroId),
        A: prev.A.filter((id) => id !== heroId),
        B: prev.B.filter((id) => id !== heroId),
        C: prev.C.filter((id) => id !== heroId),
        D: prev.D.filter((id) => id !== heroId)
      };
      if (destination !== 'pool') {
        next[destination] = [...next[destination], heroId];
      }
      return next;
    });
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveHeroId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const heroId = String(event.active.id);
    const overId = event.over?.id ? String(event.over.id) : null;
    setActiveHeroId(null);
    if (!overId) return;
    if (overId === 'pool' || TIER_KEYS.includes(overId as TierKey)) {
      moveHero(heroId, overId as ContainerId);
    }
  }

  const { setNodeRef: setPoolRef, isOver: isPoolOver } = useDroppable({ id: 'pool' });

  async function handlePublish() {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) {
      setErrorMsg('Supabase ainda não configurado no .env.');
      return;
    }
    if (title.trim().length < 3) {
      setErrorMsg('Informe um título com pelo menos 3 caracteres.');
      return;
    }
    if (placedSet.size === 0) {
      setErrorMsg('Adicione pelo menos 1 herói à Tier List antes de publicar.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('tier_lists')
      .insert({
        user_id: user.id,
        title: title.trim(),
        category,
        patch: patch.trim() || CURRENT_PATCH,
        tiers
      })
      .select('id')
      .single();

    setSubmitting(false);
    if (error || !data) {
      setErrorMsg(error?.message ?? 'Erro ao publicar Tier List.');
      return;
    }
    navigate(`/tier-lists/${(data as { id: string }).id}`);
  }

  const activeHero = activeHeroId ? HEROES_BY_ID.get(activeHeroId) : null;

  return (
    <div className="hub-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 className="hub-sec-title">{hubT(lang, 'builderTitle')}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>
            {hubT(lang, 'builderSub')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="hub-btn"
            onClick={() => setTiers({ S: [], A: [], B: [], C: [], D: [] })}
          >
            <RotateCcw size={15} /> {hubT(lang, 'builderClear')}
          </button>
          <button type="button" className="hub-btn hub-btn-primary" disabled={submitting} onClick={() => void handlePublish()}>
            <Save size={15} /> {submitting ? hubT(lang, 'publishing') : hubT(lang, 'builderPublish')}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="hub-banner-notice" style={{ borderColor: '#ef4444', color: '#fecaca', background: 'rgba(239,68,68,0.14)' }}>
          {errorMsg}
        </div>
      )}

      <div className="hub-card" style={{ marginBottom: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12.5, color: '#94a3b8', marginBottom: 4 }}>{hubT(lang, 'builderTitleLbl')}</label>
          <input className="hub-input" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={hubT(lang, 'builderTitlePh')} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12.5, color: '#94a3b8', marginBottom: 4 }}>{hubT(lang, 'builderCatLbl')}</label>
          <select className="hub-select" value={category} onChange={(e) => setCategory(e.target.value as TierCategory)}>
            {(Object.keys(CATEGORY_LABEL_KEYS) as TierCategory[]).map((cat) => (
              <option key={cat} value={cat}>{hubT(lang, CATEGORY_LABEL_KEYS[cat])}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12.5, color: '#94a3b8', marginBottom: 4 }}>{hubT(lang, 'builderPatchLbl')}</label>
          <input className="hub-input" value={patch} onChange={(e) => setPatch(e.target.value)} />
        </div>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div style={{ marginBottom: 20 }}>
          {TIER_KEYS.map((tk) => (
            <TierDropZone
              key={tk}
              id={tk}
              label={tk}
              color={TIER_COLORS[tk]}
              heroIds={tiers[tk]}
              onRemoveHero={(hid) => moveHero(hid, 'pool')}
            />
          ))}
        </div>

        <div className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <strong style={{ fontSize: 15 }}>{hubT(lang, 'builderPoolTitle')} ({poolHeroes.length} {hubT(lang, 'builderPoolAvailable')})</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#94a3b8' }}>
              <span>{hubT(lang, 'builderQuickSend')}</span>
              {TIER_KEYS.map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setQuickTargetTier(tk)}
                  style={{
                    border: quickTargetTier === tk ? '2px solid #fff' : '1px solid rgba(255,255,255,0.15)',
                    background: TIER_COLORS[tk],
                    color: '#090c12',
                    fontWeight: 900,
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    cursor: 'pointer'
                  }}
                >
                  {tk}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 12 }}>
            <input className="hub-input" placeholder="Buscar herói..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
            style={{ maxHeight: 340, overflowY: 'auto', background: '#1c1d21', borderRadius: 2 }}
          >
            {poolHeroes.map((h) => (
              <DraggableHeroChip
                key={h.id}
                hero={h}
                onQuickClick={() => moveHero(String(h.id), quickTargetTier)}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeHero ? (
            <div className="hub-hero-chip" style={{ boxShadow: '0 10px 28px rgba(0,0,0,0.7)', transform: 'scale(1.06)' }}>
              <img src={activeHero.portrait} alt={activeHero.name} />
              <span>{activeHero.name}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
