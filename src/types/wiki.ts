export type UserRole = 'user' | 'mod' | 'admin';

export type TierKey = 'S' | 'A' | 'B' | 'C' | 'D';

export type TierCategory = 'general' | 'pve' | 'raid' | 'pvp' | 'beginner';

export type PostType = 'tip' | 'team' | 'question' | 'showcase';

export type PostMode = 'general' | 'world_boss' | 'guild_boss' | 'tower' | 'story' | 'pvp' | 'infinite';

export type ChatRoom = 'geral' | 'montar-time' | 'duvidas';

export type VoteTargetType = 'tier_list' | 'post' | 'comment';

export type ReportTargetType = 'tier_list' | 'post' | 'chat_message' | 'profile_banner';

export interface HeroSkill {
  name: string;
  kind: string;
  meta: string;
  desc: string;
}

export interface HeroStatPair {
  base: number;
  bonus: number;
}

export interface HeroStats {
  health: HeroStatPair;
  attack: HeroStatPair;
  defense: HeroStatPair;
  speed: HeroStatPair;
  critRate: HeroStatPair;
  critDamage: HeroStatPair;
}

export interface Hero {
  id: number;
  slug: string;
  name: string;
  portrait: string;
  art: string;
  baseRarity: string;
  displayRarity: string;
  role: string;
  element: string;
  firstElement?: string;
  power: number;
  level: number;
  stats: HeroStats;
  skills: HeroSkill[];
  loreTitle: string;
  lore: string;
  tags: string[];
  communityTier: string;
}

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  role: UserRole;
  reputation: number;
  xp: number;
  banner_id: string;
  custom_banner_url: string | null;
  frame_id: string;
  title_id: string;
  bio: string;
  roblox_username?: string;
  discord_handle?: string;
  coins?: number;
  streak_days?: number;
  last_checkin_at?: string | null;
  nick_color?: string | null;
  nick_style?: 'solid' | 'gradient' | 'holographic' | null;
  profile_bg_url?: string | null;
  profile_bg_opacity?: number | null;
  owned_hero_ids?: number[] | null;
  banned_until?: string | null;
  ban_reason?: string;
  created_at: string;
}

export type ShopCategory = 'frame' | 'banner' | 'title' | 'nick_color';
export type ShopRarity = 'rare' | 'epic' | 'mythic' | 'divine' | 'monarch';

export interface ShopItemRow {
  id: string;
  category: ShopCategory;
  name_en: string;
  name_pt: string;
  name_es: string;
  rarity: ShopRarity;
  price: number;
  preview_value: string;
  is_active: boolean;
  sort_order: number;
}

export interface SiteAnnouncementRow {
  id: string;
  message: string;
  kind: 'info' | 'event' | 'warning';
  link_url: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
  profiles?: Pick<Profile, 'username'> | null;
}

export type ProfilePreview = Pick<Profile, 'username' | 'avatar_url' | 'role' | 'frame_id' | 'title_id' | 'nick_color'>;

export interface TierListRow {
  id: string;
  user_id: string;
  title: string;
  category: TierCategory;
  patch: string;
  tiers: Record<TierKey, string[]>;
  upvotes_count: number;
  created_at: string;
  profiles?: ProfilePreview | null;
}

export interface CommunityPostRow {
  id: string;
  user_id: string;
  type: PostType;
  title: string;
  content: string;
  character_ids: string[];
  metadata: {
    formation?: string;
    mode?: string;
    image_url?: string;
    image_urls?: string[];
    [key: string]: unknown;
  };
  image_url?: string | null;
  upvotes_count: number;
  comments_count: number;
  is_pinned: boolean;
  created_at: string;
  profiles?: ProfilePreview | null;
}

export interface PostCommentRow {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  upvotes_count: number;
  created_at: string;
  profiles?: ProfilePreview | null;
}

export interface XpLeaderboardRow {
  id: string;
  username: string;
  avatar_url: string | null;
  role: UserRole;
  frame_id: string;
  title_id: string;
  nick_color?: string | null;
  nick_style?: 'solid' | 'gradient' | 'holographic' | null;
  profile_bg_url?: string | null;
  profile_bg_opacity?: number | null;
  owned_hero_ids?: number[] | null;
  coins?: number;
  streak_days?: number;
  total_xp: number;
  period_xp: number;
  reputation: number;
}

export interface ChatMessageRow {
  id: string;
  user_id: string;
  room: ChatRoom;
  content: string;
  created_at: string;
  profiles?: ProfilePreview | null;
}

export interface ReportRow {
  id: string;
  reporter_id: string;
  target_id: string;
  target_type: ReportTargetType;
  reason: string;
  status: 'open' | 'reviewed' | 'dismissed';
  created_at: string;
}

export interface LevelMilestone {
  level: number;
  minXp: number;
  titleKey: string;
  color: string;
}

export interface RankInfo {
  level: number;
  titleKey: string;
  nextXp: number;
  xpToNext: number;
  progressPct: number;
  color: string;
}

export interface CosmeticOption {
  id: string;
  labelKey: string;
  previewStyle: string;
  minXp: number;
}

export interface TitleOption {
  id: string;
  labelKey: string;
  color: string;
  minXp: number;
  staffOnly?: boolean;
}
