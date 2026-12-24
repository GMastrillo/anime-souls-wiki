import { Link } from 'react-router-dom';
import { Award, BookOpen, Calculator, Gamepad2, MessageSquare, Trophy, UserCheck, Users } from 'lucide-react';
import { CURRENT_PATCH, HEROES } from '../data/wikiData';

export function HomePage() {
  const newestMonarchs = HEROES.filter((h) => h.id >= 152 && h.displayRarity === 'Monarch');

  return (
    <div className="hub-content">
      {/* Banner estilo Prydwen */}
      <section
        className="hub-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          marginBottom: 22,
          position: 'relative'
        }}
      >
        <div
          style={{
            background: 'linear-gradient(90deg, rgba(28,29,33,0.95) 0%, rgba(28,29,33,0.82) 55%, rgba(28,29,33,0.45) 100%), url(/assets/banners/hero_town.jpg) center/cover no-repeat',
            padding: '28px 26px'
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.08em', color: '#009eec' }}>
            ANIME SOULS WIKI &amp; HUB · {CURRENT_PATCH}
          </span>
          <h1 style={{ margin: '8px 0 8px', fontSize: 28, fontWeight: 900 }}>
            Wiki Oficial da Comunidade · {HEROES.length} Heróis
          </h1>
          <p style={{ margin: '0 0 18px', color: 'rgba(255,255,255,0.8)', maxWidth: 660, fontSize: 14 }}>
            Codex completo, Tier Lists da comunidade com Média dinâmica, Feed de Dicas e Times, Chat ao vivo, Membros, Ranking de XP e todas as calculadoras da wiki.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/personagens" className="hub-btn hub-btn-primary"><Users size={15} /> Personagens ({HEROES.length})</Link>
            <Link to="/tier-lists" className="hub-btn"><Award size={15} /> Tier Lists</Link>
            <Link to="/comunidade" className="hub-btn"><MessageSquare size={15} /> Feed &amp; Chat</Link>
            <Link to="/ranking" className="hub-btn"><Trophy size={15} /> Ranking XP</Link>
          </div>
        </div>
      </section>

      <div className="hub-sec-head">
        <h2 className="hub-sec-title">Acesso Rápido</h2>
      </div>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 26 }}>
        <Link to="/comunidade" className="hub-card" style={{ textDecoration: 'none', color: 'inherit', borderLeft: '3px solid #009eec' }}>
          <MessageSquare size={20} color="#009eec" />
          <h3 style={{ margin: '8px 0 4px', fontSize: 15 }}>Feed Geral &amp; Hot Topics</h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.65)' }}>Dicas, times, comentários com likes e chat em tempo real.</p>
        </Link>
        <Link to="/membros" className="hub-card" style={{ textDecoration: 'none', color: 'inherit', borderLeft: '3px solid #f5c451' }}>
          <UserCheck size={20} color="#f5c451" />
          <h3 style={{ margin: '8px 0 4px', fontSize: 15 }}>Membros &amp; Perfis</h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.65)' }}>Banners, molduras, títulos equipáveis e progresso Nível 1–9.</p>
        </Link>
        <Link to="/wiki/modes" className="hub-card" style={{ textDecoration: 'none', color: 'inherit', borderLeft: '3px solid #34d399' }}>
          <Gamepad2 size={20} color="#34d399" />
          <h3 style={{ margin: '8px 0 4px', fontSize: 15 }}>Modos de Jogo</h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.65)' }}>Capítulos 61–65, Torre 3001–4000, Infinite Dungeon e Bosses.</p>
        </Link>
        <Link to="/wiki/beginner" className="hub-card" style={{ textDecoration: 'none', color: 'inherit', borderLeft: '3px solid #c084fc' }}>
          <BookOpen size={20} color="#c084fc" />
          <h3 style={{ margin: '8px 0 4px', fontSize: 15 }}>Guia de Iniciantes</h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.65)' }}>Rota 1-1 até 20-50, Bênçãos da Torre e prioridade de heróis.</p>
        </Link>
        <Link to="/wiki/math" className="hub-card" style={{ textDecoration: 'none', color: 'inherit', borderLeft: '3px solid #fb7185' }}>
          <Calculator size={20} color="#fb7185" />
          <h3 style={{ margin: '8px 0 4px', fontSize: 15 }}>Combat Math &amp; Builder</h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.65)' }}>Fórmulas oficiais, Team Synergy e comparador 1v1.</p>
        </Link>
      </section>

      {newestMonarchs.length > 0 && (
        <section>
          <div className="hub-sec-head">
            <h2 className="hub-sec-title">Novos Monarchs — Big Christmas Update</h2>
            <Link to="/personagens" style={{ color: '#009eec', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>Ver todos (179) →</Link>
          </div>
          <div className="hub-grid-heroes">
            {newestMonarchs.map((h) => (
              <Link key={h.id} to={`/personagens/${h.slug}`} className="hub-hero-card">
                <img src={h.portrait} alt={h.name} loading="lazy" />
                <div style={{ padding: '8px 9px' }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{h.name}</div>
                  <div style={{ fontSize: 11.5, color: '#f4ce6a' }}>{h.element} · Tier {h.communityTier}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
