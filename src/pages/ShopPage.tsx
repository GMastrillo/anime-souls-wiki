import { useEffect, useState } from 'react';
import { Check, Coins, Search, ShoppingBag, Sparkles, Ticket } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { AvatarWithFrame } from '../components/AvatarWithFrame';
import { getNickStyleKind, getNickSwatchBackground, StyledName } from '../components/StyledName';
import type { ShopCategory, ShopItemRow, ShopRarity } from '../types/wiki';

const RARITY_COLOR: Record<ShopRarity, string> = {
  rare: '#38bdf8',
  epic: '#c084fc',
  mythic: '#fb7185',
  divine: '#f5c451',
  monarch: '#fde047'
};

const PAGE_SIZE = 48;

const LABELS = {
  en: {
    title: 'WIKI SOUL SHOP',
    sub: 'Spend Soul Coins earned from posts, tier lists, likes & check-ins on 330 exclusive animated avatar frames, titles & nick colors.',
    balance: 'Your balance',
    searchPh: 'Search shop...',
    codePh: 'Promo code...',
    redeem: 'Redeem',
    all: 'All',
    frame: 'Frames',
    titleTab: 'Titles',
    nick_color: 'Nick Colors',
    buy: 'Buy',
    equip: 'Equip',
    equipped: 'Equipped',
    loginToBuy: 'Sign in to buy',
    empty: 'No items match your filter.',
    loadMore: 'Load more',
    showingLabel: 'Showing',
    ofLabel: 'of'
  },
  pt: {
    title: 'LOJINHA DA WIKI (SOUL SHOP)',
    sub: 'Gaste Soul Coins ganhos em posts, tier lists, likes e check-ins em 330 molduras animadas de avatar, títulos e cores de nick exclusivas.',
    balance: 'Seu saldo',
    searchPh: 'Buscar na loja...',
    codePh: 'Cupom / código...',
    redeem: 'Resgatar',
    all: 'Todos',
    frame: 'Molduras',
    titleTab: 'Títulos',
    nick_color: 'Cor do Nick',
    buy: 'Comprar',
    equip: 'Equipar',
    equipped: 'Equipado',
    loginToBuy: 'Entre para comprar',
    empty: 'Nenhum item encontrado.',
    loadMore: 'Carregar mais',
    showingLabel: 'Exibindo',
    ofLabel: 'de'
  },
  es: {
    title: 'TIENDA DE LA WIKI (SOUL SHOP)',
    sub: 'Gasta Soul Coins ganados con posts, tier lists, likes y check-ins en 330 marcos animados de avatar, títulos y colores de nick exclusivos.',
    balance: 'Tu saldo',
    searchPh: 'Buscar en la tienda...',
    codePh: 'Código / cupón...',
    redeem: 'Canjear',
    all: 'Todos',
    frame: 'Marcos',
    titleTab: 'Títulos',
    nick_color: 'Color del Nick',
    buy: 'Comprar',
    equip: 'Equipar',
    equipped: 'Equipado',
    loginToBuy: 'Entra para comprar',
    empty: 'No se encontraron artículos.',
    loadMore: 'Cargar más',
    showingLabel: 'Mostrando',
    ofLabel: 'de'
  }
};

export function ShopPage() {
  const { user, profile, isStaff, refreshProfile, openAuthModal } = useAuth();
  const { lang } = useLang();
  const t = LABELS[lang];

  const [items, setItems] = useState<ShopItemRow[]>([]);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<'all' | ShopCategory>('all');
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [promoCode, setPromoCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function loadShop() {
    if (!supabase) return;
    const { data: shopData } = await supabase
      .from('shop_items')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    setItems((shopData ?? []) as ShopItemRow[]);

    if (user) {
      const { data: inv } = await supabase
        .from('user_inventory')
        .select('item_id')
        .eq('user_id', user.id);
      setOwnedIds(new Set(((inv ?? []) as { item_id: string }[]).map((x) => x.item_id)));
    }
  }

  useEffect(() => {
    void loadShop();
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
    setMsg(`★ ${itemName(item)}!`);
    await refreshProfile();
  }

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    if (!supabase || !promoCode.trim()) return;
    setRedeeming(true);
    setMsg(null);
    setErr(null);
    const { data, error } = await supabase.rpc('redeem_promo_code', { p_code: promoCode.trim() });
    setRedeeming(false);
    if (error) {
      setErr(error.message);
      return;
    }
    const res = data as { code: string; coins_gained: number; xp_gained: number } | null;
    setMsg(`✓ ${res?.code}: +${res?.coins_gained ?? 0} Soul Coins · +${res?.xp_gained ?? 0} XP!`);
    setPromoCode('');
    await refreshProfile();
    await loadShop();
  }

  const q = query.trim().toLowerCase();
  const visible = items.filter((i) => {
    if (tab !== 'all' && i.category !== tab) return false;
    if (q) {
      const hay = [i.name_en, i.name_pt, i.name_es, i.rarity, i.category.replace('_', ' '), i.id].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const shown = visible.slice(0, visibleLimit);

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

      {/* Search + Promo Code bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10, marginBottom: 14 }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.45)' }} />
          <input
            className="hub-input"
            style={{ paddingLeft: 32 }}
            placeholder={t.searchPh}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setVisibleLimit(PAGE_SIZE); }}
          />
        </div>
        <form onSubmit={(e) => void handleRedeem(e)} style={{ display: 'flex', gap: 6 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Ticket size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#f5c451' }} />
            <input
              className="hub-input"
              style={{ paddingLeft: 32 }}
              placeholder={t.codePh}
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
            />
          </div>
          <button type="submit" className="hub-btn hub-btn-primary" disabled={redeeming || !promoCode.trim()}>
            {t.redeem}
          </button>
        </form>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {([
          { id: 'all', label: t.all },
          { id: 'frame', label: t.frame },
          { id: 'nick_color', label: t.nick_color },
          { id: 'title', label: t.titleTab }
        ] as { id: 'all' | ShopCategory; label: string }[]).map((c) => (
          <button
            key={c.id}
            type="button"
            className={`hub-btn${tab === c.id ? ' hub-btn-primary' : ''}`}
            onClick={() => { setTab(c.id); setVisibleLimit(PAGE_SIZE); }}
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
        <>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 10 }}>
            {t.showingLabel} {shown.length} {t.ofLabel} {visible.length}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 14 }}>
            {shown.map((item) => {
            const owned = isStaff || ownedIds.has(item.id);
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
                <div style={{ height: 96, display: 'grid', placeItems: 'center', background: '#23242a', border: '1px solid #33343a', overflow: 'hidden', borderRadius: 2 }}>
                  {item.category === 'frame' && (
                    <AvatarWithFrame
                      src={profile?.avatar_url ?? '/portraits/001.jpg'}
                      alt={itemName(item)}
                      size={56}
                      frameId={item.id}
                      previewValue={item.preview_value}
                    />
                  )}
                  {item.category === 'nick_color' && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 19 }}>
                        <StyledName name={profile?.username ?? 'GMastrillo'} nickColor={item.preview_value} />
                      </strong>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 800, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>
                        <span style={{ width: 28, height: 10, borderRadius: 99, background: getNickSwatchBackground(item.preview_value), display: 'inline-block', border: '1px solid rgba(255,255,255,0.2)' }} />
                        {getNickStyleKind(item.preview_value)}
                      </span>
                    </div>
                  )}
                  {item.category === 'title' && (
                    <span style={{ padding: '4px 10px', fontSize: 13, fontWeight: 800, color: item.preview_value, background: 'rgba(255,255,255,0.06)', border: `1px solid ${item.preview_value}55`, borderRadius: 2 }}>
                      <Sparkles size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                      {itemName(item)}
                    </span>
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
          {visible.length > shown.length && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
              <button
                type="button"
                className="hub-btn hub-btn-primary"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
              >
                {t.loadMore} ({visible.length - shown.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
