import { useParams } from 'react-router-dom';
import { useLang } from '../context/LangContext';

const ALLOWED_VIEWS = new Set([
  'home', 'patches', 'events', 'codex', 'prism', 'guide',
  'tiers', 'compare', 'builder', 'beginner', 'modes', 'boss', 'math'
]);

export function LegacyWikiPage({ forcedView }: { forcedView?: string }) {
  const { view } = useParams<{ view: string }>();
  const { lang } = useLang();
  const target = forcedView ?? view ?? 'home';
  const safeView = ALLOWED_VIEWS.has(target) ? target : 'home';

  return (
    <iframe
      key={`${safeView}-${lang}`}
      title={`Anime Souls Wiki - ${safeView}`}
      src={`/wiki-legacy.html?embed=1&lang=${lang}#v=${safeView}`}
      className="hub-legacy-frame"
    />
  );
}
