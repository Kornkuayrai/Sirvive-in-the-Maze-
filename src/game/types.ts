export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type BiomeId = 'forest' | 'lava' | 'rain' | 'snow';

export type CountryId = 'china' | 'usa' | 'japan' | 'india';

export type ThemeId = BiomeId | CountryId;

export type Gender = 'male' | 'female';

export type ClassId = 'swordsman' | 'archer' | 'mage' | 'assassin';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type MonsterSpecies = 'wolf' | 'tiger' | 'bear' | 'monkey' | 'wildcat';

export type MonsterAIPolicy = 'chaser' | 'charger' | 'bruiser' | 'kiter' | 'flanker';

export type TrapKind = 'flame' | 'electric' | 'ice' | 'beartrap' | 'spikes' | 'bramble';

export type PickupKind = 'key' | 'heal' | 'shield' | 'coin';

export type OutfitEffect =
  | 'none'
  | 'sparkle_gold'
  | 'flame_aura'
  | 'frost_crystal'
  | 'sakura_petals'
  | 'dragon_lantern'
  | 'thunder_arc'
  | 'lotus_royal'
  | 'starlight_cosmic';

export type WeaponSkinEffect =
  | 'none'
  | 'ember'
  | 'glacier'
  | 'golden'
  | 'thunder'
  | 'sakura'
  | 'void';

export interface SkillDef {
  id: string;
  keyLabel: string;
  nameTh: string;
  descTh: string;
  cooldown: number;
  spCost: number;
  accentColor: string;
  iconType: 'slash' | 'spin' | 'shield' | 'pierce' | 'shower' | 'wind' | 'fireball' | 'frost' | 'heal' | 'fang' | 'poison' | 'cloak';
}

export interface ClassDef {
  id: ClassId;
  nameTh: string;
  weaponNameTh: string;
  roleTh: string;
  maxHp: number;
  maxSp: number;
  moveSpeed: number;
  attackDamage: number;
  attackRange: number;
  attackCooldown: number;
  weaponType: 'sword' | 'bow' | 'staff' | 'dagger';
  accentColor: string;
  primaryColor: string;
  secondaryColor: string;
  skills: [SkillDef, SkillDef, SkillDef];
}

export interface OutfitItem {
  id: string;
  category: 'outfit' | 'limited';
  nameTh: string;
  descTh: string;
  price: number;
  country?: CountryId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  capeColor: string;
  hairAccent?: string;
  headgear: 'none' | 'crown' | 'halo' | 'china_hat' | 'usa_cowboy' | 'japan_fox' | 'india_turban' | 'hood' | 'horns' | 'laurel' | 'wings';
  effect: OutfitEffect;
  rarity: 'standard' | 'rare' | 'epic' | 'limited';
}

export interface WeaponSkinItem {
  id: string;
  nameTh: string;
  descTh: string;
  price: number;
  bladeColor: string;
  hiltColor: string;
  glowColor: string;
  effect: WeaponSkinEffect;
  bonusDamagePct: number;
  rarity: 'standard' | 'rare' | 'epic';
}

export interface ThemePalette {
  id: ThemeId;
  labelTh: string;
  subLabelTh: string;
  isCountry: boolean;
  grassBase: string;
  grassAlt: string;
  grassShade: string;
  pathBase: string;
  pathEdge: string;
  pathSpeck: string;
  wallTrunk: string;
  wallLeafDark: string;
  wallLeafMid: string;
  wallLeafLight: string;
  wallHighlight: string;
  outline: string;
  lanternGlow: string;
  ambientTint: string;
  fogColor: string;
  particleColor: string;
  trapPrimary: TrapKind;
  trapSecondary: TrapKind;
  bossNameTh: string;
  bossSpecies: MonsterSpecies;
  accent: string;
}

export interface StageConfig {
  stage: number;
  theme: ThemeId;
  isBossStage: boolean;
  cols: number; // odd integer
  rows: number; // odd integer
  timeLimitSec: number;
  threeStarSec: number;
  twoStarSec: number;
  monsterCount: number;
  trapCount: number;
  healCount: number;
  shieldCount: number;
  coinCount: number;
  enemyHpMult: number;
  enemyDmgMult: number;
  enemySpeedMult: number;
  rewardBase: number;
  questTextTh: string;
}

export interface PlayerProfile {
  name: string;
  gender: Gender;
  skinColor: string;
  hairColor: string;
  classId: ClassId;
  coins: number;
  ownedOutfits: string[];
  equippedOutfit: string;
  ownedWeaponSkins: string[];
  equippedWeaponSkin: string;
  highestUnlockedStage: number;
  stageStars: Record<number, number>;
  stageBestTime: Record<number, number>;
  muted: boolean;
  totalKeysCollected: number;
  totalBossesDefeated: number;
  totalRunsCleared: number;
  defeatedBossThemes: ThemeId[];
  clearedThemes: ThemeId[];
  unlockedAchievements: string[];
  claimedAchievements: string[];
}

export interface HudSnapshot {
  screen: GameScreen;
  stage: number;
  theme: ThemeId;
  themeLabelTh: string;
  isBossStage: boolean;
  hp: number;
  maxHp: number;
  hpGhost: number;
  sp: number;
  maxSp: number;
  shield: number;
  maxShield: number;
  keysFound: number;
  keysTotal: number;
  timeRemaining: number;
  timeLimit: number;
  coinsInRun: number;
  totalCoins: number;
  kills: number;
  damageTaken: number;
  bossNameTh: string | null;
  bossHp: number;
  bossMaxHp: number;
  playerName: string;
  classId: ClassId;
  attackCooldownPct: number;
  dashCooldownPct: number;
  skillCooldowns: [number, number, number];
  skillCooldownSecs: [number, number, number];
  shieldBuffActive: boolean;
  cloakActive: boolean;
  portalOpen: boolean;
  lastEarnedStars: number;
  lastEarnedCoins: number;
  lastClearTime: number;
  bestTime: number | null;
}

export interface RunSummary {
  victory: boolean;
  stage: number;
  theme: ThemeId;
  clearTime: number;
  stars: number;
  coinsEarned: number;
  kills: number;
  keysFound: number;
  damageTaken: number;
  bossDefeated: boolean;
  bossHpRemainingPct: number;
  bestTime: number | null;
  timeoutDefeat: boolean;
}
