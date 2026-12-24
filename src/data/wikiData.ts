import type {
  CosmeticOption,
  Hero,
  HeroSkill,
  HeroStats,
  LevelMilestone,
  PostMode,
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

export const CURRENT_PATCH = '179 Heroes (Xmas)';
export const UPLOAD_MIN_XP = 40; // Level 4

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

export const CATEGORY_LABEL_KEYS: Record<TierCategory, string> = {
  general: 'catGeneral',
  pve: 'catPve',
  raid: 'catRaid',
  pvp: 'catPvp',
  beginner: 'catBeginner'
};

export const POST_MODE_KEYS: Record<PostMode, string> = {
  general: 'modeGeneral',
  world_boss: 'modeWorldBoss',
  guild_boss: 'modeGuildBoss',
  tower: 'modeTower',
  story: 'modeStory',
  pvp: 'modePvp',
  infinite: 'modeInfinite'
};

export const POST_TYPE_STYLES: Record<PostType, { labelKey: string; color: string; bg: string }> = {
  team: { labelKey: 'typeTeam', color: '#009eec', bg: 'rgba(0,158,236,0.18)' },
  tip: { labelKey: 'typeTip', color: '#fde68a', bg: 'rgba(245,196,81,0.18)' },
  question: { labelKey: 'typeQuestion', color: '#fca5a5', bg: 'rgba(248,113,113,0.18)' },
  showcase: { labelKey: 'typeShowcase', color: '#d8b4fe', bg: 'rgba(192,132,252,0.18)' }
};

export const LEVEL_MILESTONES: LevelMilestone[] = [
  { level: 1, minXp: 0, titleKey: 'lvl1', color: '#8fa3bf' },
  { level: 2, minXp: 40, titleKey: 'lvl2', color: '#60a5fa' },
  { level: 3, minXp: 100, titleKey: 'lvl3', color: '#009eec' },
  { level: 4, minXp: 180, titleKey: 'lvl4', color: '#34d399' },
  { level: 5, minXp: 290, titleKey: 'lvl5', color: '#a855f7' },
  { level: 6, minXp: 430, titleKey: 'lvl6', color: '#f59e0b' },
  { level: 7, minXp: 610, titleKey: 'lvl7', color: '#fb7185' },
  { level: 8, minXp: 840, titleKey: 'lvl8', color: '#f5c451' },
  { level: 9, minXp: 1120, titleKey: 'lvl9', color: '#fb923c' },
  { level: 10, minXp: 1460, titleKey: 'lvl6', color: '#38bdf8' },
  { level: 11, minXp: 1870, titleKey: 'lvl7', color: '#818cf8' },
  { level: 12, minXp: 2360, titleKey: 'lvl8', color: '#c084fc' },
  { level: 13, minXp: 2940, titleKey: 'lvl8', color: '#f472b6' },
  { level: 14, minXp: 3620, titleKey: 'lvl9', color: '#fbbf24' },
  { level: 15, minXp: 4400, titleKey: 'lvl9', color: '#ff4d8d' }
];

export const PROFILE_BANNERS: CosmeticOption[] = [
  { id: 'default', labelKey: 'bannerDefault', previewStyle: 'linear-gradient(135deg, rgba(28,29,33,0.55) 0%, rgba(0,158,236,0.28) 100%), url(/assets/banners/hero_town.jpg) center/cover no-repeat', minXp: 0 },
  { id: 'camp', labelKey: 'bannerCamp', previewStyle: 'linear-gradient(135deg, rgba(28,29,33,0.45) 0%, rgba(245,158,11,0.25) 100%), url(/assets/banners/hero_camp.jpg) center/cover no-repeat', minXp: 0 },
  { id: 'plaza', labelKey: 'bannerPlaza', previewStyle: 'linear-gradient(135deg, rgba(28,29,33,0.45) 0%, rgba(168,85,247,0.25) 100%), url(/assets/banners/hero_plaza.jpg) center/cover no-repeat', minXp: 20 },
  { id: 'summon', labelKey: 'bannerSummon', previewStyle: 'linear-gradient(135deg, rgba(28,29,33,0.4) 0%, rgba(236,72,153,0.25) 100%), url(/assets/banners/hero_summon.jpg) center/cover no-repeat', minXp: 80 },
  { id: 'group', labelKey: 'bannerGroup', previewStyle: 'linear-gradient(135deg, rgba(28,29,33,0.4) 0%, rgba(0,158,236,0.3) 100%), url(/assets/banners/hero_group.jpg) center/cover no-repeat', minXp: 160 },
  { id: 'eclipse', labelKey: 'bannerEclipse', previewStyle: 'linear-gradient(135deg, #2d1846 0%, #c88a2e 100%)', minXp: 20 },
  { id: 'magma', labelKey: 'bannerMagma', previewStyle: 'linear-gradient(135deg, #3b0d11 0%, #e85d04 100%)', minXp: 80 },
  { id: 'monarch', labelKey: 'bannerMonarch', previewStyle: 'linear-gradient(135deg, #1d1135 0%, #ff4d8d 55%, #f5c451 100%)', minXp: 640 }
];

export const PROFILE_FRAMES: CosmeticOption[] = [
  { id: 'none', labelKey: 'frameNone', previewStyle: '2px solid rgba(255,255,255,0.22)', minXp: 0 },
  { id: 'gold', labelKey: 'frameGold', previewStyle: '3px solid #f5c451', minXp: 20 },
  { id: 'secret', labelKey: 'frameSecret', previewStyle: '3px solid #ff4d6d', minXp: 80 },
  { id: 'eclipse', labelKey: 'frameEclipse', previewStyle: '3px solid #c77dff', minXp: 160 },
  { id: 'monarch', labelKey: 'frameMonarch', previewStyle: '3px solid #009eec', minXp: 640 }
];

export const PROFILE_TITLES: TitleOption[] = [
  { id: 'novato', labelKey: 'titleNovato', color: '#94a3b8', minXp: 0 },
  { id: 'estrategista', labelKey: 'titleEstrategista', color: '#009eec', minXp: 20 },
  { id: 'veterano', labelKey: 'titleVeterano', color: '#c084fc', minXp: 80 },
  { id: 'cacador_boss', labelKey: 'titleBossHunter', color: '#fb923c', minXp: 160 },
  { id: 'mestre_torre', labelKey: 'titleTowerMaster', color: '#f5c451', minXp: 320 },
  { id: 'monarch_wiki', labelKey: 'titleMonarchWiki', color: '#ff4d8d', minXp: 640 },
  { id: 'goat', labelKey: 'titleGoat', color: '#fde047', minXp: 1280 },
  { id: 'staff', labelKey: 'titleStaff', color: '#009eec', minXp: 0, staffOnly: true },
  // Soul Shop titles (distinct labels)
  { id: 'title_strategist', labelKey: 'titleMasterStrat', color: '#38bdf8', minXp: 0 },
  { id: 'title_tower_climber', labelKey: 'titleSpireRunner', color: '#fb923c', minXp: 0 },
  { id: 'title_theorycrafter', labelKey: 'titleTheory', color: '#c084fc', minXp: 0 },
  { id: 'title_boss_slayer', labelKey: 'titleNightmareSlayer', color: '#f5c451', minXp: 0 },
  { id: 'title_wiki_monarch', labelKey: 'titleWikiMonarchShop', color: '#fde047', minXp: 0 },
  { id: 'title_collector', labelKey: 'titleCollector', color: '#60a5fa', minXp: 0 },
  { id: 'title_explorer', labelKey: 'titleExplorer', color: '#34d399', minXp: 0 },
  { id: 'title_summoner', labelKey: 'titleSummoner', color: '#f472b6', minXp: 0 },
  { id: 'title_abyss_walker', labelKey: 'titleAbyssWalker', color: '#818cf8', minXp: 0 },
  { id: 'title_night_owl', labelKey: 'titleNightOwl', color: '#94a3b8', minXp: 0 },
  { id: 'title_carry', labelKey: 'titleMainCarry', color: '#fb7185', minXp: 0 },
  { id: 'title_whale', labelKey: 'titleMythicHunter', color: '#c084fc', minXp: 0 },
  { id: 'title_speedrunner', labelKey: 'titleHourglass', color: '#38bdf8', minXp: 0 },
  { id: 'title_masked', labelKey: 'titleMaskedSov', color: '#f97316', minXp: 0 },
  { id: 'title_aurora_saint', labelKey: 'titleAuroraSaint', color: '#2dd4bf', minXp: 0 },
  { id: 'title_immortal', labelKey: 'titleImmortal', color: '#f5c451', minXp: 0 },
  { id: 'title_godslayer', labelKey: 'titleGodslayer', color: '#fde047', minXp: 0 }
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
      titleKey: cur.titleKey,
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
    titleKey: cur.titleKey,
    nextXp: next.minXp,
    xpToNext: Math.max(0, next.minXp - safeXp),
    progressPct,
    color: cur.color
  };
}
