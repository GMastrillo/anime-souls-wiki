import { useEffect, useState } from 'react';
import { Check, Coins, Lock, Palette, Pipette, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { getNickStyleKind, getNickSwatchBackground, StyledName, type NickStyleKind } from './StyledName';
import type { ShopItemRow } from '../types/wiki';

const SOLID_SWATCHES = [
  '#ef4444', '#f97316', '#f5c451', '#34d399', '#38bdf8', '#a855f7',
  '#f472b6', '#fca5a5', '#fdba74', '#a7f3d0', '#bae6fd', '#e9d5ff'
];

const GRADIENT_SWATCHES: [string, string][] = [
  ['#ef4444', '#f97316'], ['#fb923c', '#fde047'], ['#34d399', '#38bdf8'], ['#38bdf8', '#6366f1'], ['#a855f7', '#ec4899'], ['#f472b6', '#fde047'],
  ['#fca5a5', '#fed7aa'], ['#fef08a', '#bbf7d0'], ['#a7f3d0', '#bae6fd'], ['#bae6fd', '#ddd6fe'], ['#ddd6fe', '#fbcfe8'], ['#fbcfe8', '#ffffff']
];

const LABELS = {
  en: {
    heading: 'Name Style',
    sub: 'Solid is free with any color. Unlock Gradient (250 Coins) for custom 2-color gradients. Holographic styles shine brightest in the Soul Shop.',
    solid: 'Solid',
    gradient: 'Gradient',
    holographic: 'Holographic',
    applySolid: 'Apply Solid Color',
    applyGrad: 'Apply Gradient',
    unlockGrad: 'Unlock Custom Gradient (250 Coins)',
    equipped: 'Equipped',
    equip: 'Equip',
    hex: 'Hex',
    pickHint: 'Click eyedroppers or pick a preset swatch'
  },
  pt: {
    heading: 'Estilo do Nome',
    sub: 'Sólido é grátis com qualquer cor. Desbloqueie Gradiente (250 Coins) para misturar 2 cores. Holográficos têm brilho intenso na loja.',
    solid: 'Sólido',
    gradient: 'Gradiente',
    holographic: 'Holográfico',
    applySolid: 'Aplicar Cor Sólida',
    applyGrad: 'Aplicar Gradiente',
    unlockGrad: 'Desbloquear Gradiente Custom (250 Coins)',
    equipped: 'Equipado',
    equip: 'Equipar',
    hex: 'Hex',
    pickHint: 'Clique nos conta-gotas ou escolha uma paleta'
  },
  es: {
    heading: 'Estilo del Nombre',
    sub: 'Sólido es gratis con cualquier color. Desbloquea Degradado (250 Coins) para 2 colores. Los Holográficos brillan en la tienda.',
    solid: 'Sólido',
    gradient: 'Degradado',
    holographic: 'Holográfico',
    applySolid: 'Aplicar Color Sólido',
    applyGrad: 'Aplicar Degradado',
    unlockGrad: 'Desbloquear Degradado (250 Coins)',
    equipped: 'Equipado',
    equip: 'Equipar',
    hex: 'Hex',
    pickHint: 'Usa el cuentagotas o elige una paleta'
  }
};

function parseInitialColors(current?: string | null): [string, string] {
  if (!current) return ['#38bdf8', '#c084fc'];
  if (current.startsWith('grad:')) {
    const parts = current.slice(5).split(':');
    return [parts[0] || '#38bdf8', parts[1] || '#c084fc'];
  }
  if (current.startsWith('holo:')) {
    const parts = current.slice(5).split(':');
    return [parts[0] || '#38bdf8', parts[1] || '#f472b6'];
  }
  if (/^#[0-9a-fA-F]{6}$/.test(current)) return [current, '#c084fc'];
  return ['#38bdf8', '#c084fc'];
}

export function NickStylePicker({
  username,
  currentColor,
  onPreviewChange,
  onChanged
}: {
  username: string;
  currentColor?: string | null;
  onPreviewChange?: (previewColor: string) => void;
  onChanged: () => Promise<void> | void;
}) {
  const { user, profile, isStaff, refreshProfile } = useAuth();
  const { lang } = useLang();
  const t = LABELS[lang];

  const [tab, setTab] = useState<NickStyleKind>(() => getNickStyleKind(currentColor));
  const [c1, setC1] = useState<string>(() => parseInitialColors(currentColor)[0]);
  const [c2, setC2] = useState<string>(() => parseInitialColors(currentColor)[1]);
  const [items, setItems] = useState<ShopItemRow[]>([]);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) return;
      const { data: colors } = await supabase
        .from('shop_items')
        .select('*')
        .eq('category', 'nick_color')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (!active) return;
      setItems((colors ?? []) as ShopItemRow[]);

      if (user) {
        const { data: inv } = await supabase
          .from('user_inventory')
          .select('item_id')
          .eq('user_id', user.id);
        if (active) setOwnedIds(new Set(((inv ?? []) as { item_id: string }[]).map((x) => x.item_id)));
      }
    }
    void load();
    return () => { active = false; };
  }, [user]);

  const coins = profile?.coins ?? 0;
  const gradUnlocked = isStaff || ownedIds.has('style_gradient_unlock') || Array.from(ownedIds).some((id) => id.startsWith('grad_'));
  const holoItems = items.filter((i) => getNickStyleKind(i.preview_value) === 'holographic');

  function itemName(item: ShopItemRow): string {
    return lang === 'pt' ? item.name_pt : lang === 'es' ? item.name_es : item.name_en;
  }

  function updateSolid(next: string) {
    setC1(next);
    onPreviewChange?.(next);
  }

  function updateGrad(next1: string, next2: string) {
    setC1(next1);
    setC2(next2);
    onPreviewChange?.(`grad:${next1}:${next2}`);
  }

  async function applyCustom(style: 'solid' | 'gradient') {
    if (!supabase || !user) return;
    setBusy(true);
    setFeedback(null);
    setErrorMsg(null);
    const { error } = await supabase.rpc('set_custom_nick_color', {
      p_style: style,
      p_color1: c1,
      p_color2: style === 'gradient' ? c2 : null
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setFeedback(style === 'solid' ? `✓ ${c1}` : `✓ ${c1} → ${c2}`);
    await refreshProfile();
    await onChanged();
  }

  async function unlockGradientPicker() {
    if (!supabase || !user) return;
    setBusy(true);
    setFeedback(null);
    setErrorMsg(null);
    const { error } = await supabase.rpc('purchase_shop_item', { p_item_id: 'style_gradient_unlock' });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setOwnedIds((prev) => new Set(prev).add('style_gradient_unlock'));
    setFeedback('✓ Gradient unlocked!');
    await refreshProfile();
  }

  async function handleSelectHolo(item: ShopItemRow) {
    if (!supabase || !user) return;
    const owned = isStaff || ownedIds.has(item.id);
    setBusy(true);
    setFeedback(null);
    setErrorMsg(null);

    if (!owned) {
      const { error: buyErr } = await supabase.rpc('purchase_shop_item', { p_item_id: item.id });
      if (buyErr) {
        setBusy(false);
        setErrorMsg(buyErr.message);
        return;
      }
      setOwnedIds((prev) => new Set(prev).add(item.id));
    }

    const { error: eqErr } = await supabase.rpc('equip_shop_item', { p_item_id: item.id });
    setBusy(false);
    if (eqErr) {
      setErrorMsg(eqErr.message);
      return;
    }
    onPreviewChange?.(item.preview_value);
    setFeedback(`✓ ${itemName(item)}`);
    await refreshProfile();
    await onChanged();
  }

  return (
    <div style={{ background: '#1c1d21', border: '1px solid #33343a', borderRadius: 2, padding: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Palette size={15} color="#009eec" /> {t.heading}
          </strong>
          <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'rgba(255,255,255,0.58)' }}>{t.sub}</p>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 800, color: '#f5c451' }}>
          <Coins size={13} /> {coins}
        </span>
      </div>

      {/* 3 Discord-style Mode Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 14 }}>
        {([
          { id: 'solid', label: t.solid, sample: c1 },
          { id: 'gradient', label: t.gradient, sample: `grad:${c1}:${c2}` },
          { id: 'holographic', label: t.holographic, sample: 'holo:#38bdf8:#f472b6:#fde047' }
        ] as { id: NickStyleKind; label: string; sample: string }[]).map((st) => {
          const active = tab === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setTab(st.id);
                if (st.id === 'solid') onPreviewChange?.(c1);
                if (st.id === 'gradient') onPreviewChange?.(`grad:${c1}:${c2}`);
              }}
              style={{
                padding: '11px 6px',
                borderRadius: 4,
                background: active ? 'rgba(0,158,236,0.12)' : '#23242a',
                border: active ? '2px solid #009eec' : '1px solid #33343a',
                cursor: 'pointer',
                textAlign: 'center',
                color: '#fff'
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>
                <StyledName name={username.slice(0, 12) || 'Hero'} nickColor={st.sample} />
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: active ? '#009eec' : 'rgba(255,255,255,0.65)' }}>
                {st.id === 'gradient' && !gradUnlocked && <Lock size={10} style={{ verticalAlign: '-1px', marginRight: 3 }} />}
                {st.id === 'holographic' && <Sparkles size={10} style={{ verticalAlign: '-1px', marginRight: 3 }} />}
                {st.label}
              </div>
            </button>
          );
        })}
      </div>

      {feedback && <div style={{ fontSize: 12, color: '#34d399', marginBottom: 10 }}>{feedback}</div>}
      {errorMsg && <div style={{ fontSize: 12, color: '#fca5a5', marginBottom: 10 }}>{errorMsg}</div>}

      {/* SOLID — Free custom color eyedropper + 12 swatches */}
      {tab === 'solid' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label
              style={{
                width: 96,
                height: 54,
                borderRadius: 4,
                background: c1,
                border: '2px solid rgba(255,255,255,0.35)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                position: 'relative',
                flexShrink: 0
              }}
              title={t.pickHint}
            >
              <Pipette size={18} color="#111318" style={{ background: 'rgba(255,255,255,0.88)', padding: 4, borderRadius: '50%', boxSizing: 'content-box' }} />
              <input type="color" value={c1} onChange={(e) => updateSolid(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, flex: 1, minWidth: 210 }}>
              {SOLID_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateSolid(hex)}
                  title={hex}
                  style={{
                    height: 24,
                    borderRadius: 4,
                    background: hex,
                    border: c1.toLowerCase() === hex ? '2px solid #fff' : '1px solid rgba(255,255,255,0.18)',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>{t.hex}: {c1.toUpperCase()}</span>
            <button type="button" className="hub-btn hub-btn-primary" disabled={busy} onClick={() => void applyCustom('solid')}>
              <Check size={14} /> {t.applySolid}
            </button>
          </div>
        </div>
      )}

      {/* GRADIENT — Discord dual eyedropper pill + 12 2-color swatches */}
      {tab === 'gradient' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 146,
                height: 54,
                borderRadius: 4,
                background: `linear-gradient(90deg, ${c1} 0%, ${c2} 100%)`,
                border: '2px solid rgba(255,255,255,0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 12px',
                flexShrink: 0
              }}
            >
              <label style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', position: 'relative' }} title="Color 1">
                <Pipette size={14} color="#111318" />
                <input type="color" value={c1} onChange={(e) => updateGrad(e.target.value, c2)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
              </label>
              <label style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', position: 'relative' }} title="Color 2">
                <Pipette size={14} color="#111318" />
                <input type="color" value={c2} onChange={(e) => updateGrad(c1, e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, flex: 1, minWidth: 210 }}>
              {GRADIENT_SWATCHES.map(([a, b], idx) => (
                <button
                  key={`grad-sw-${idx}`}
                  type="button"
                  onClick={() => updateGrad(a, b)}
                  title={`${a} → ${b}`}
                  style={{
                    height: 24,
                    borderRadius: 4,
                    background: `linear-gradient(90deg, ${a} 0%, ${b} 100%)`,
                    border: c1.toLowerCase() === a && c2.toLowerCase() === b ? '2px solid #fff' : '1px solid rgba(255,255,255,0.18)',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>
              {c1.toUpperCase()} → {c2.toUpperCase()}
            </span>
            {gradUnlocked ? (
              <button type="button" className="hub-btn hub-btn-primary" disabled={busy} onClick={() => void applyCustom('gradient')}>
                <Check size={14} /> {t.applyGrad}
              </button>
            ) : (
              <button type="button" className="hub-btn hub-btn-primary" disabled={busy || coins < 250} onClick={() => void unlockGradientPicker()}>
                <Lock size={13} /> {t.unlockGrad}
              </button>
            )}
          </div>
        </div>
      )}

      {/* HOLOGRAPHIC — Premium animated prism shop styles */}
      {tab === 'holographic' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 8 }}>
          {holoItems.map((item) => {
            const owned = isStaff || ownedIds.has(item.id);
            const equipped = currentColor === item.preview_value;
            const canAfford = coins >= item.price;

            return (
              <button
                key={item.id}
                type="button"
                disabled={busy || (!owned && !canAfford)}
                onClick={() => void handleSelectHolo(item)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 8px',
                  borderRadius: 4,
                  background: equipped ? 'rgba(52,211,153,0.12)' : '#23242a',
                  border: equipped ? '1px solid #34d399' : '1px solid #33343a',
                  color: '#fff',
                  cursor: busy || (!owned && !canAfford) ? 'not-allowed' : 'pointer',
                  opacity: !owned && !canAfford ? 0.52 : 1
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 900 }}>
                  <StyledName name={username.slice(0, 11) || 'Hero'} nickColor={item.preview_value} />
                </div>
                <span style={{ width: '100%', height: 6, borderRadius: 99, background: getNickSwatchBackground(item.preview_value) }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: equipped ? '#34d399' : owned ? '#38bdf8' : '#f5c451' }}>
                  {equipped ? <><Check size={10} /> {t.equipped}</> : owned ? t.equip : <><Lock size={9} /> {item.price} 🪙</>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
