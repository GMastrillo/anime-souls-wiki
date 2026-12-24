import { useEffect, useState } from 'react';
import { Check, Coins, Lock, Palette, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { getNickStyleKind, getNickSwatchBackground, StyledName, type NickStyleKind } from './StyledName';
import type { ShopItemRow } from '../types/wiki';

const LABELS = {
  en: {
    heading: 'Name Style',
    sub: 'Unlock Solid, Gradient & Holographic styles with Soul Coins (Staff have all unlocked).',
    solid: 'Solid',
    gradient: 'Gradient',
    holographic: 'Holographic',
    defaultName: 'Default White',
    equipped: 'Equipped',
    equip: 'Equip',
    buy: 'Unlock',
    empty: 'No styles in this tier yet.'
  },
  pt: {
    heading: 'Estilo do Nome',
    sub: 'Desbloqueie estilos Sólido, Gradiente e Holográfico com Soul Coins (Staff tem tudo liberado).',
    solid: 'Sólido',
    gradient: 'Gradiente',
    holographic: 'Holográfico',
    defaultName: 'Branco Padrão',
    equipped: 'Equipado',
    equip: 'Equipar',
    buy: 'Desbloquear',
    empty: 'Nenhum estilo neste nível.'
  },
  es: {
    heading: 'Estilo del Nombre',
    sub: 'Desbloquea estilos Sólido, Gradiente y Holográfico con Soul Coins (Staff tiene todo libre).',
    solid: 'Sólido',
    gradient: 'Gradiente',
    holographic: 'Holográfico',
    defaultName: 'Blanco Predeterminado',
    equipped: 'Equipado',
    equip: 'Equipar',
    buy: 'Desbloquear',
    empty: 'No hay estilos en este nivel.'
  }
};

export function NickStylePicker({
  username,
  currentColor,
  onChanged
}: {
  username: string;
  currentColor?: string | null;
  onChanged: () => Promise<void> | void;
}) {
  const { user, profile, isStaff, refreshProfile } = useAuth();
  const { lang } = useLang();
  const t = LABELS[lang];

  const [tab, setTab] = useState<NickStyleKind>(() => getNickStyleKind(currentColor));
  const [items, setItems] = useState<ShopItemRow[]>([]);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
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

  function itemName(item: ShopItemRow): string {
    return lang === 'pt' ? item.name_pt : lang === 'es' ? item.name_es : item.name_en;
  }

  const tabItems = items.filter((i) => getNickStyleKind(i.preview_value) === tab);

  async function handleSelect(item: ShopItemRow) {
    if (!supabase || !user) return;
    const owned = isStaff || ownedIds.has(item.id);
    setBusyId(item.id);
    setFeedback(null);
    setErrorMsg(null);

    if (!owned) {
      const { error: buyErr } = await supabase.rpc('purchase_shop_item', { p_item_id: item.id });
      if (buyErr) {
        setBusyId(null);
        setErrorMsg(buyErr.message);
        return;
      }
      setOwnedIds((prev) => new Set(prev).add(item.id));
    }

    const { error: eqErr } = await supabase.rpc('equip_shop_item', { p_item_id: item.id });
    setBusyId(null);
    if (eqErr) {
      setErrorMsg(eqErr.message);
      return;
    }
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

      {/* Discord-inspired 3 Style Cards: Solid / Gradient / Holographic */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 12 }}>
        {([
          { id: 'solid', label: t.solid, sample: '#38bdf8' },
          { id: 'gradient', label: t.gradient, sample: 'grad:#38bdf8:#c084fc' },
          { id: 'holographic', label: t.holographic, sample: 'holo:#38bdf8:#f472b6:#fde047' }
        ] as { id: NickStyleKind; label: string; sample: string }[]).map((st) => {
          const active = tab === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setTab(st.id)}
              style={{
                padding: '10px 6px',
                borderRadius: 2,
                background: active ? 'rgba(0,158,236,0.12)' : '#23242a',
                border: active ? '2px solid #009eec' : '1px solid #33343a',
                cursor: 'pointer',
                textAlign: 'center',
                color: '#fff'
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 4 }}>
                <StyledName name={username.slice(0, 10) || 'Hero'} nickColor={st.sample} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: active ? '#009eec' : 'rgba(255,255,255,0.65)' }}>
                {st.id === 'holographic' && <Sparkles size={10} style={{ verticalAlign: '-1px', marginRight: 3 }} />}
                {st.label}
              </div>
            </button>
          );
        })}
      </div>

      {feedback && <div style={{ fontSize: 12, color: '#34d399', marginBottom: 8 }}>{feedback}</div>}
      {errorMsg && <div style={{ fontSize: 12, color: '#fca5a5', marginBottom: 8 }}>{errorMsg}</div>}

      {/* Swatch Palette */}
      {tabItems.length === 0 ? (
        <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{t.empty}</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
          {tabItems.map((item) => {
            const owned = isStaff || ownedIds.has(item.id);
            const equipped = currentColor === item.preview_value;
            const canAfford = coins >= item.price;

            return (
              <button
                key={item.id}
                type="button"
                disabled={busyId === item.id || (!owned && !canAfford)}
                onClick={() => void handleSelect(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 9px',
                  borderRadius: 2,
                  background: equipped ? 'rgba(52,211,153,0.12)' : '#23242a',
                  border: equipped ? '1px solid #34d399' : '1px solid #33343a',
                  color: '#fff',
                  cursor: busyId === item.id || (!owned && !canAfford) ? 'not-allowed' : 'pointer',
                  opacity: !owned && !canAfford ? 0.52 : 1,
                  textAlign: 'left',
                  minWidth: 0
                }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: getNickSwatchBackground(item.preview_value),
                    border: '1px solid rgba(255,255,255,0.28)',
                    flexShrink: 0
                  }}
                />
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {itemName(item)}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, color: equipped ? '#34d399' : owned ? '#38bdf8' : '#f5c451' }}>
                    {equipped ? (
                      <><Check size={10} /> {t.equipped}</>
                    ) : owned ? (
                      t.equip
                    ) : (
                      <><Lock size={9} /> {item.price} 🪙</>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
