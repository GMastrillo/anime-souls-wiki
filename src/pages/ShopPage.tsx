import { useEffect, useState } from 'react';
import { Check, Coins, ShoppingBag, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import type { ShopCategory, ShopItemRow, ShopRarity } from '../types/wiki';

const RARITY_COLOR: Record<ShopRarity, string> = {
  rare: '#38bdf8',
  epic: '#c084fc',
  mythic: '#fb7185',
  divine: '#f5c451',
  monarch: '#fde047'
};

const LABELS = {
  en: {
    title: 'WIKI SOUL SHOP',
    sub: 'Spend Soul Coins earned from posts, tier lists, likes & daily check-ins on exclusive Wiki cosmetics.',
    balance: 'Your balance',
    all: 'All',
    frame: 'Frames',
    banner: 'Banners',
    titleTab: 'Titles',
    nick_color: 'Nick Colors',
    buy: 'Buy',
    equip: 'Equip',
    equipped: 'Equipped',
    loginToBuy: 'Sign in to buy',
    empty: 'No items in this category yet.'
  },
  pt: {
    title: 'LOJINHA DA WIKI (SOUL SHOP)',
    sub: 'Gaste Soul Coins ganhas com posts, tier lists, likes e check-in diário em cosméticos exclusivos da Wiki.',
    balance: 'Seu saldo',
    all: 'Todos',
    frame: 'Molduras',
    banner: 'Banners',
    titleTab: 'Títulos',
    nick_color: 'Cor do Nick',
    buy: 'Comprar',
    equip: 'Equipar',
    equipped: 'Equipado',
    loginToBuy: 'Entre para comprar',
    empty: 'Nenhum item nesta categoria.'
  },
  es: {
    title: 'TIENDA DE LA WIKI (SOUL SHOP)',
    sub: 'Gasta Soul Coins ganadas con posts, tier lists, likes y check-in diario en cosméticos exclusivos de la Wiki.',
    balance: 'Tu saldo',
    all: 'Todos',
    frame: 'Marcos',
    banner: 'Banners',
    titleTab: 'Títulos',
    nick_color: 'Color del Nick',
    buy: 'Comprar',
    equip: 'Equipar',
    equipped: 'Equipado',
    loginToBuy: 'Entra para comprar',
    empty: 'No hay artículos en esta categoría.'
  }
};

export function ShopPage() {
  const { user, profile, refreshProfile, openAuthModal } = useAuth();
  const { lang } = useLang();
  const t = LABELS[lang];

  const [items, setItems] = useState<ShopItemRow[]>([]);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<'all' | ShopCategory>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) return;
      const { data: shopData } = await supabase
        .from('shop_items')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (!active) return;
      setItems((shopData ?? []) as ShopItemRow[]);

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

  function isEquipped(item: ShopItemRow): boolean {
    if (!profile) return false;
    if (item.category === 'frame') return profile.frame_id === item.id;
    if (item.category === 'title') return profile.title_id === item.id;
    if (item.category === 'nick_color') return profile.nick_color === item.preview_value;
    if (item.category === 'banner') return profile.custom_banner_url === item.preview_value;
    return false;
  }

  async function handleBuy(item: ShopItemRow) {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase) return;
    setBusyId(item.id);
    setMsg(null);
    setErr(null);
    const { error } = await supabase.rpc('purchase_shop_item', { p_item_id: item.id });
    setBusyId(null);
    if (error) {
      setErr(error.message);
      return;
    }
    setOwnedIds((prev) => new Set(prev).add(item.id));
    setMsg(`✓ ${itemName(item)}!`);
    await refreshProfile();
  }

  async function handleEquip(item: ShopItemRow) {
    if (!user || !supabase) return;
    setBusyId(item.id);
    setMsg(null);
    setErr(null);
    const { error } = await supabase.rpc('equip_shop_item', { p_item_id: item.id });
    setBusyId(null);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg(`★ ${itemName(item)} equipped!`);
    await refreshProfile();
  }

  const visible = tab === 'all' ? items : items.filter((i) => i.category === tab);

  return (
    <div className="hub-content">
      <div className="hub-sec-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="hub-sec-title">{t.title}</h1>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.68)', fontSize: 13.5 }}>{t.sub}</p>
        </div>
        <div
          className="hub-card"
          style={{
            padding: '8px 14px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            borderColor: 'rgba(245,196,81,0.5)',
            background: 'rgba(245,196,81,0.08)'
          }}
        >
          <Coins size={18} color="#f5c451" />
          <div>
            <div style={{ fontSize: 10.5, textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)' }}>{t.balance}</div>
            <strong style={{ fontSize: 16, color: '#f5c451' }}>{coins} Soul Coins</strong>
          </div>
        </div>
      </div>

      {msg && (
        <div className="hub-banner-notice" style={{ borderColor: '#34d399', color: '#a7f3d0', background: 'rgba(52,211,153,0.12)' }}>
          {msg}
        </div>
      )}
      {err && (
        <div className="hub-banner-notice" style={{ borderColor: '#ef4444', color: '#fecaca', background: 'rgba(239,68,68,0.14)' }}>
          {err}
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {([
          { id: 'all', label: t.all },
          { id: 'frame', label: t.frame },
          { id: 'nick_color', label: t.nick_color },
          { id: 'title', label: t.titleTab },
          { id: 'banner', label: t.banner }
        ] as { id: 'all' | ShopCategory; label: string }[]).map((c) => (
          <button
            key={c.id}
            type="button"
            className={`hub-btn${tab === c.id ? ' hub-btn-primary' : ''}`}
            onClick={() => setTab(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="hub-card" style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.6)' }}>
          {t.empty}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 14 }}>
          {visible.map((item) => {
            const owned = ownedIds.has(item.id);
            const equipped = isEquipped(item);
            const rColor = RARITY_COLOR[item.rarity];
            const canAfford = coins >= item.price;

            return (
              <div
                key={item.id}
                className="hub-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  borderTop: `3px solid ${rColor}`,
                  background: '#1c1d21'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', color: rColor, letterSpacing: '0.06em' }}>
                    {item.rarity}
                  </span>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' }}>
                    {item.category.replace('_', ' ')}
                  </span>
                </div>

                {/* Live Preview Box */}
                <div style={{ height: 82, display: 'grid', placeItems: 'center', background: '#23242a', border: '1px solid #33343a', overflow: 'hidden', borderRadius: 2 }}>
                  {item.category === 'frame' && (
                    <img
                      src={profile?.avatar_url ?? '/portraits/001.jpg'}
                      alt={itemName(item)}
                      style={{ width: 54, height: 54, borderRadius: '50%', objectFit: 'cover', border: item.preview_value.split(';')[0] }}
                    />
                  )}
                  {item.category === 'nick_color' && (
                    <strong style={{ fontSize: 18, color: item.preview_value }}>
                      {profile?.username ?? 'GMastrillo'}
                    </strong>
                  )}
                  {item.category === 'title' && (
                    <span style={{ padding: '4px 10px', fontSize: 13, fontWeight: 800, color: item.preview_value, background: 'rgba(255,255,255,0.06)', border: `1px solid ${item.preview_value}55`, borderRadius: 2 }}>
                      <Sparkles size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                      {itemName(item)}
                    </span>
                  )}
                  {item.category === 'banner' && (
                    <img src={item.preview_value} alt={itemName(item)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                </div>

                <div style={{ fontWeight: 700, fontSize: 15 }}>{itemName(item)}</div>

                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, color: '#f5c451', fontSize: 13.5 }}>
                    <Coins size={14} /> {item.price}
                  </span>

                  {equipped ? (
                    <span className="hub-btn" style={{ padding: '5px 10px', fontSize: 12, color: '#34d399', borderColor: '#34d399' }}>
                      <Check size={13} /> {t.equipped}
                    </span>
                  ) : owned ? (
                    <button type="button" className="hub-btn hub-btn-primary" style={{ padding: '5px 10px', fontSize: 12 }} disabled={busyId === item.id} onClick={() => void handleEquip(item)}>
                      {t.equip}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`hub-btn${user && canAfford ? ' hub-btn-primary' : ''}`}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      disabled={busyId === item.id || (Boolean(user) && !canAfford)}
                      onClick={() => void handleBuy(item)}
                    >
                      <ShoppingBag size={13} /> {user ? t.buy : t.loginToBuy}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
