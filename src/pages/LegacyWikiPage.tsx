import { useParams } from 'react-router-dom';

const ALLOWED_VIEWS = new Set([
  'home', 'patches', 'events', 'codex', 'prism', 'guide',
  'tiers', 'compare', 'builder', 'beginner', 'modes', 'boss', 'math'
]);

export function LegacyWikiPage() {
  const { view } = useParams<{ view: string }>();
  const safeView = view && ALLOWED_VIEWS.has(view) ? view : 'home';

  return (
    <iframe
      key={safeView}
      title={`Anime Souls Wiki - ${safeView}`}
      src={`/wiki-legacy.html?embed=1#v=${safeView}`}
      className="hub-legacy-frame"
    />
  );
}
