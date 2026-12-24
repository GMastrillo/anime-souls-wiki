import { Link } from 'react-router-dom';
import { Award, BookOpen, Calculator, Gamepad2, MessageSquare, Users } from 'lucide-react';
import { CURRENT_PATCH, HEROES } from '../data/wikiData';

export function HomePage() {
  const newestMonarchs = HEROES.filter((h) => h.id >= 152 && h.displayRarity === 'Monarch');

  return (
    <div className="hub-content">
      <section
        className="hub-card"
        style={{
          background: 'linear-gradient(135deg, rgba(37,99,235,0.22), rgba(168,85,247,0.16) 55%, rgba(20,26,38,0.96))',
          marginBottom: 20,
          padding: 26
        }}
      >
        <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.08em', color: '#7dd3fc' }}>
          ANIME SOULS WIKI · HUB DE COMUNIDADE · {CURRENT_PATCH}
        </span>
        <h1 style={{ margin: '8px 0 10px', fontSize: 30 }}>
          Todos os {HEROES.length} Heróis, Tier Lists, Times e Chat ao Vivo
        </h1>
        <p style={{ margin: '0 0 18px', color: '#cbd5e1', maxWidth: 700, fontSize: 14.5 }}>
          Explore fichas completas, crie e vote em Tier Lists da comunidade, publique composições integradas a cada herói e suba seu rank no perfil.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/personagens" className="hub-btn hub-btn-primary"><Users size={16} /> Ver os {HEROES.length} Heróis</Link>
          <Link to="/tier-lists" className="hub-btn"><Award size={16} /> Tier Lists da Comunidade</Link>
          <Link to="/comunidade" className="hub-btn"><MessageSquare size={16} /> Dicas, Times &amp; Chat</Link>
        </div>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 22 }}>
        <Link to="/wiki/modes" className="hub-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Gamepad2 size={22} color="#38bdf8" />
          <h3 style={{ margin: '10px 0 4px', fontSize: 16 }}>Modos de Jogo</h3>
          <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>Capítulos 61–65, Torre 3001–4000, Infinite Dungeon e Bosses.</p>
        </Link>
        <Link to="/wiki/beginner" className="hub-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <BookOpen size={22} color="#f5c451" />
          <h3 style={{ margin: '10px 0 4px', fontSize: 16 }}>Guia de Iniciantes</h3>
          <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>Progressão 1-1 até 20-50, Bênçãos da Torre e prioridade de heróis.</p>
        </Link>
        <Link to="/wiki/math" className="hub-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Calculator size={22} color="#c084fc" />
          <h3 style={{ margin: '10px 0 4px', fontSize: 16 }}>Combat Math &amp; Builder</h3>
          <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>Fórmulas oficiais, Team Synergy e comparador 1v1.</p>
        </Link>
      </section>

      {newestMonarchs.length > 0 && (
        <section className="hub-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Novos Monarchs — The Big Christmas Update</h2>
            <Link to="/personagens" style={{ color: '#7dd3fc', fontSize: 13, textDecoration: 'none' }}>Ver todos →</Link>
          </div>
          <div className="hub-grid-heroes">
            {newestMonarchs.map((h) => (
              <Link key={h.id} to={`/personagens/${h.slug}`} className="hub-hero-card">
                <img src={h.portrait} alt={h.name} loading="lazy" />
                <div style={{ padding: '8px 9px' }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{h.name}</div>
                  <div style={{ fontSize: 11.5, color: '#f5c451' }}>{h.element} · Tier {h.communityTier}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
