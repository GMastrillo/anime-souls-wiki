import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_ELEMENTS, ALL_RARITIES, HEROES } from '../data/wikiData';

export function CharactersPage() {
  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState('ALL');
  const [element, setElement] = useState('ALL');
  const [role, setRole] = useState('ALL');

  const roles = useMemo(() => Array.from(new Set(HEROES.map((h) => h.role))).sort(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HEROES.filter((h) => {
      if (q && !h.name.toLowerCase().includes(q) && !h.loreTitle.toLowerCase().includes(q)) return false;
      if (rarity !== 'ALL' && h.displayRarity !== rarity) return false;
      if (element !== 'ALL' && h.element !== element) return false;
      if (role !== 'ALL' && h.role !== role) return false;
      return true;
    });
  }, [search, rarity, element, role]);

  return (
    <div className="hub-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26 }}>Personagens ({filtered.length} / {HEROES.length})</h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 13.5 }}>
            Clique em qualquer personagem para ver atributos, habilidades e dicas/times da comunidade.
          </p>
        </div>
      </div>

      <div className="hub-card" style={{ marginBottom: 18, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
        <input className="hub-input" placeholder="Buscar por nome ou título..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="hub-select" value={rarity} onChange={(e) => setRarity(e.target.value)}>
          <option value="ALL">Todas as raridades</option>
          {ALL_RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="hub-select" value={element} onChange={(e) => setElement(e.target.value)}>
          <option value="ALL">Todos os elementos</option>
          {ALL_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
        </select>
        <select className="hub-select" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="ALL">Todas as classes</option>
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      <div className="hub-grid-heroes">
        {filtered.map((h) => (
          <Link key={h.id} to={`/personagens/${h.slug}`} className="hub-hero-card">
            <img src={h.portrait} alt={h.name} loading="lazy" />
            <div style={{ padding: '8px 9px' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                {h.displayRarity} · {h.element}
              </div>
              <div style={{ fontSize: 11, color: '#7dd3fc', marginTop: 2 }}>
                Tier {h.communityTier} · {h.role}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
