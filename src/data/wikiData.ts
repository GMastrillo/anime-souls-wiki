import type {
  CosmeticOption,
  Hero,
  HeroSkill,
  HeroStats,
  LevelMilestone,
  PostType,
  RankInfo,
  TierCategory,
  TierKey,
  TitleOption
} from '../types/wiki';

interface RawHero {
  id: number;
  name: string;
  portrait?: string;
  art?: string;
  cleanArt?: string;
  baseRarity?: string;
  role?: string;
  element?: string;
  firstElement?: string;
  power?: number;
  level?: number;
  stats?: HeroStats;
  skills?: HeroSkill[];
  loreTitle?: string;
  lore?: string;
  tags?: string[];
  communityTier?: string;
}

interface RawMeta151 {
  version?: string;
  tiersByHero?: Record<string, string>;
}

declare global {
  interface Window {
    WIKI_HEROES?: RawHero[];
    WIKI_META_151?: RawMeta151;
  }
}

export function slugifyHeroName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DEFAULT_STATS: HeroStats = {
  health: { base: 0, bonus: 0 },
  attack: { base: 0, bonus: 0 },
  defense: { base: 0, bonus: 0 },
  speed: { base: 0, bonus: 0 },
  critRate: { base: 0, bonus: 0 },
  critDamage: { base: 0, bonus: 0 }
};

function normalizePath(p: string | undefined, fallback: string): string {
  if (!p) return fallback;
  return p.startsWith('/') || p.startsWith('http') ? p : `/${p}`;
}

export const CURRENT_PATCH = '179 Heróis (Natal)';
export const UPLOAD_MIN_XP = 40; // Nível 3

const tiersByHero = window.WIKI_META_151?.tiersByHero ?? {};

export const HEROES: Hero[] = (window.WIKI_HEROES ?? []).map((raw) => {
  const baseRarity = raw.baseRarity ?? 'Rare';
  return {
    id: raw.id,
    slug: slugifyHeroName(raw.name),
    name: raw.name,
    portrait: normalizePath(raw.portrait, '/portraits/001.jpg'),
    art: normalizePath(raw.cleanArt ?? raw.art ?? raw.portrait, '/art/001.jpg'),
    baseRarity,
    displayRarity: baseRarity === 'Unusual' ? 'Monarch' : baseRarity,
    role: raw.role ?? 'Melee DPS',
    element: raw.element ?? 'Ember',
    firstElement: raw.firstElement,
    power: raw.power ?? 0,
    level: raw.level ?? 1,
    stats: raw.stats ?? DEFAULT_STATS,
    skills: raw.skills ?? [],
    loreTitle: raw.loreTitle ?? '',
    lore: raw.lore ?? '',
    tags: raw.tags ?? [],
    communityTier: tiersByHero[raw.name] ?? raw.communityTier ?? 'B'
  };
});

export const HEROES_BY_ID: Map<string, Hero> = new Map(
  HEROES.map((h) => [String(h.id), h])
);

export const HEROES_BY_SLUG: Map<string, Hero> = new Map(
  HEROES.map((h) => [h.slug, h])
);

export function findHeroByParam(param: string): Hero | undefined {
  return HEROES_BY_SLUG.get(param.toLowerCase()) ?? HEROES_BY_ID.get(param);
}

export const ALL_ELEMENTS: string[] = Array.from(new Set(HEROES.map((h) => h.element))).sort();

export const RARITY_ORDER = ['Monarch', 'Secret', 'Limited', 'Divine', 'Mythic', 'Legendary', 'Epic', 'Rare'];

export const ALL_RARITIES: string[] = RARITY_ORDER.filter((r) =>
  HEROES.some((h) => h.displayRarity === r)
);

export const TIER_KEYS: TierKey[] = ['S', 'A', 'B', 'C', 'D'];

export const TIER_WEIGHTS: Record<TierKey, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1
};

export const TIER_COLORS: Record<TierKey, string> = {
  S: '#ff5d73',
  A: '#ff9f43',
  B: '#f5c451',
  C: '#4ea8de',
  D: '#7f8ea3'
};

export const CATEGORY_LABELS: Record<TierCategory, string> = {
  pve: 'PvE / História',
  raid: 'Raid / Boss',
  pvp: 'PvP / Arena',
  beginner: 'Iniciantes'
};

export const POST_TYPE_LABELS: Record<PostType, { label: string; color: string; bg: string }> = {
  team: { label: 'TIME', color: '#7dd3fc', bg: 'rgba(56,189,248,0.18)' },
  tip: { label: 'DICA', color: '#fde68a', bg: 'rgba(245,196,81,0.18)' },
  question: { label: 'DÚVIDA', color: '#fca5a5', bg: 'rgba(248,113,113,0.18)' },
  showcase: { label: 'SHOWCASE', color: '#d8b4fe', bg: 'rgba(192,132,252,0.18)' }
};

export const LEVEL_MILESTONES: LevelMilestone[] = [
  { level: 1, minXp: 0, title: 'Novato', color: '#8fa3bf' },
  { level: 2, minXp: 10, title: 'Explorador', color: '#60a5fa' },
  { level: 3, minXp: 20, title: 'Aventureiro', color: '#38bdf8' },
  { level: 4, minXp: 40, title: 'Estrategista', color: '#34d399' },
  { level: 5, minXp: 80, title: 'Veterano', color: '#a855f7' },
  { level: 6, minXp: 160, title: 'Mestre da Torre', color: '#f59e0b' },
  { level: 7, minXp: 320, title: 'Guardião Secreto', color: '#fb7185' },
  { level: 8, minXp: 640, title: 'Grão-Mestre', color: '#f5c451' },
  { level: 9, minXp: 1280, title: 'Monarch da Wiki', color: '#ff4d8d' }
];

export const PROFILE_BANNERS: CosmeticOption[] = [
  { id: 'default', label: 'Noite Estelar', previewStyle: 'linear-gradient(135deg, #1b2238 0%, #2c1e4a 100%)', minXp: 0 },
  { id: 'eclipse', label: 'Eclipse Dourado', previewStyle: 'linear-gradient(135deg, #2d1846 0%, #c88a2e 100%)', minXp: 20 },
  { id: 'magma', label: 'Forja de Magma', previewStyle: 'linear-gradient(135deg, #3b0d11 0%, #e85d04 100%)', minXp: 80 },
  { id: 'storm', label: 'Tempestade Prismática', previewStyle: 'linear-gradient(135deg, #0b2545 0%, #38e2ff 100%)', minXp: 160 },
  { id: 'monarch', label: 'Corte Mascarada', previewStyle: 'linear-gradient(135deg, #1d1135 0%, #ff4d8d 55%, #f5c451 100%)', minXp: 640 }
];

export const PROFILE_FRAMES: CosmeticOption[] = [
  { id: 'none', label: 'Sem Moldura', previewStyle: '2px solid rgba(255,255,255,0.18)', minXp: 0 },
  { id: 'gold', label: 'Moldura Dourada', previewStyle: '3px solid #f5c451', minXp: 20 },
  { id: 'secret', label: 'Moldura Secreta', previewStyle: '3px solid #ff4d6d', minXp: 80 },
  { id: 'eclipse', label: 'Moldura Eclipse', previewStyle: '3px solid #c77dff', minXp: 160 },
  { id: 'monarch', label: 'Moldura Monarch', previewStyle: '3px solid #38e2ff', minXp: 640 }
];

export const PROFILE_TITLES: TitleOption[] = [
  { id: 'novato', label: 'Novato', color: '#94a3b8', minXp: 0 },
  { id: 'estrategista', label: 'Estrategista', color: '#38bdf8', minXp: 20 },
  { id: 'veterano', label: 'Veterano', color: '#c084fc', minXp: 80 },
  { id: 'cacador_boss', label: 'Caçador de Boss', color: '#fb923c', minXp: 160 },
  { id: 'mestre_torre', label: 'Mestre da Torre', color: '#f5c451', minXp: 320 },
  { id: 'monarch_wiki', label: 'Monarch da Wiki', color: '#ff4d8d', minXp: 640 },
  { id: 'goat', label: 'Wiki GOAT', color: '#fde047', minXp: 1280 },
  { id: 'staff', label: 'Staff Oficial', color: '#38e2ff', minXp: 0, staffOnly: true }
];

export function getTitleOption(titleId: string | undefined): TitleOption {
  return PROFILE_TITLES.find((t) => t.id === titleId) ?? PROFILE_TITLES[0];
}

export function computeRank(xp: number): RankInfo {
  const safeXp = Math.max(0, xp);
  let idx = 0;
  for (let i = LEVEL_MILESTONES.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_MILESTONES[i].minXp) {
      idx = i;
      break;
    }
  }
  const cur = LEVEL_MILESTONES[idx];
  const next = LEVEL_MILESTONES[idx + 1];
  if (!next) {
    return {
      level: cur.level,
      title: cur.title,
      nextXp: cur.minXp,
      xpToNext: 0,
      progressPct: 100,
      color: cur.color
    };
  }
  const span = Math.max(1, next.minXp - cur.minXp);
  const progressPct = Math.min(100, Math.round(((safeXp - cur.minXp) / span) * 100));
  return {
    level: cur.level,
    title: cur.title,
    nextXp: next.minXp,
    xpToNext: Math.max(0, next.minXp - safeXp),
    progressPct,
    color: cur.color
  };
}
