import { PlayerProfile, RunSummary, ThemeId } from './types';

export type AchievementCategory = 'stars' | 'boss' | 'keys' | 'mastery';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'mythic';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  tier: AchievementTier;
  nameTh: string;
  descTh: string;
  rewardCoins: number;
  target: number;
  icon: 'star' | 'crown' | 'key' | 'flame' | 'snow' | 'rain' | 'forest' | 'globe' | 'trophy' | 'shield';
  getProgress: (p: PlayerProfile) => number;
}

function countThreeStarStages(p: PlayerProfile): number {
  return Object.values(p.stageStars).filter((s) => s >= 3).length;
}

function hasDefeatedBoss(p: PlayerProfile, theme: ThemeId): number {
  return p.defeatedBossThemes.includes(theme) ? 1 : 0;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  // Stars
  {
    id: 'first_victory',
    category: 'mastery',
    tier: 'bronze',
    nameTh: 'ผู้รอดชีวิตคนแรก',
    descTh: 'ผ่านด่านเขาวงกตสำเร็จครั้งแรก',
    rewardCoins: 80,
    target: 1,
    icon: 'trophy',
    getProgress: (p) => Math.min(1, p.totalRunsCleared),
  },
  {
    id: 'first_3star',
    category: 'stars',
    tier: 'bronze',
    nameTh: 'ฝีเท้าสายฟ้า',
    descTh: 'พิชิตด่านใดก็ได้ด้วย 3 ดาว',
    rewardCoins: 100,
    target: 1,
    icon: 'star',
    getProgress: (p) => Math.min(1, countThreeStarStages(p)),
  },
  {
    id: 'five_3star',
    category: 'stars',
    tier: 'silver',
    nameTh: 'นักล่าเวลา 3 ดาว',
    descTh: 'ทำ 3 ดาวให้ครบ 5 ด่าน',
    rewardCoins: 220,
    target: 5,
    icon: 'star',
    getProgress: (p) => Math.min(5, countThreeStarStages(p)),
  },
  {
    id: 'fifteen_3star',
    category: 'stars',
    tier: 'gold',
    nameTh: 'ตำนานความเร็ว 15 ด่าน',
    descTh: 'ทำ 3 ดาวให้ครบ 15 ด่าน',
    rewardCoins: 450,
    target: 15,
    icon: 'star',
    getProgress: (p) => Math.min(15, countThreeStarStages(p)),
  },
  // Keys & Exploration
  {
    id: 'key_hunter_3',
    category: 'keys',
    tier: 'bronze',
    nameTh: 'ผู้ไขประตูมิติ',
    descTh: 'เก็บกุญแจสะสมครบ 3 ดอก',
    rewardCoins: 90,
    target: 3,
    icon: 'key',
    getProgress: (p) => Math.min(3, p.totalKeysCollected),
  },
  {
    id: 'key_master_15',
    category: 'keys',
    tier: 'silver',
    nameTh: 'นักสะสมกุญแจทองคำ',
    descTh: 'เก็บกุญแจสะสมครบ 15 ดอก',
    rewardCoins: 200,
    target: 15,
    icon: 'key',
    getProgress: (p) => Math.min(15, p.totalKeysCollected),
  },
  {
    id: 'key_legend_45',
    category: 'keys',
    tier: 'gold',
    nameTh: 'จ้าวแห่งกุญแจเขาวงกต',
    descTh: 'เก็บกุญแจสะสมครบ 45 ดอก',
    rewardCoins: 420,
    target: 45,
    icon: 'key',
    getProgress: (p) => Math.min(45, p.totalKeysCollected),
  },
  {
    id: 'weather_survivor',
    category: 'keys',
    tier: 'silver',
    nameTh: 'พิชิต 4 สภาพอากาศ',
    descTh: 'ผ่านแมพ ป่า · ภูเขาไฟ · ฝน · หิมะ ครบทั้ง 4',
    rewardCoins: 260,
    target: 4,
    icon: 'forest',
    getProgress: (p) =>
      (['forest', 'lava', 'rain', 'snow'] as ThemeId[]).filter((t) =>
        p.clearedThemes.includes(t)
      ).length,
  },
  {
    id: 'world_traveler',
    category: 'keys',
    tier: 'gold',
    nameTh: 'นักเดินทาง 4 ประเทศ',
    descTh: 'ผ่านด่าน จีน · อเมริกา · ญี่ปุ่น · อินเดีย ครบทั้งหมด',
    rewardCoins: 360,
    target: 4,
    icon: 'globe',
    getProgress: (p) =>
      (['china', 'usa', 'japan', 'india'] as ThemeId[]).filter((t) =>
        p.clearedThemes.includes(t)
      ).length,
  },
  // Specific Boss Trophies
  {
    id: 'boss_first',
    category: 'boss',
    tier: 'bronze',
    nameTh: 'นักปราบบอสฝึกหัด',
    descTh: 'โค่นบอสประจำด่านตัวแรกได้สำเร็จ',
    rewardCoins: 150,
    target: 1,
    icon: 'crown',
    getProgress: (p) => Math.min(1, p.totalBossesDefeated),
  },
  {
    id: 'boss_china',
    category: 'boss',
    tier: 'silver',
    nameTh: 'ผู้พิชิตพยัคฆ์มังกรหยก',
    descTh: 'โค่นบอสประจำด่านประเทศจีน',
    rewardCoins: 240,
    target: 1,
    icon: 'flame',
    getProgress: (p) => hasDefeatedBoss(p, 'china'),
  },
  {
    id: 'boss_japan',
    category: 'boss',
    tier: 'silver',
    nameTh: 'ผู้ปราบจิ้งจอกโชกุน',
    descTh: 'โค่นบอสประจำด่านประเทศญี่ปุ่น',
    rewardCoins: 240,
    target: 1,
    icon: 'crown',
    getProgress: (p) => hasDefeatedBoss(p, 'japan'),
  },
  {
    id: 'boss_lava',
    category: 'boss',
    tier: 'silver',
    nameTh: 'ผู้ดับเพลิงอัคนี',
    descTh: 'โค่นบอสพยัคฆ์เพลิงในแมพภูเขาไฟ',
    rewardCoins: 240,
    target: 1,
    icon: 'flame',
    getProgress: (p) => hasDefeatedBoss(p, 'lava'),
  },
  {
    id: 'boss_snow',
    category: 'boss',
    tier: 'silver',
    nameTh: 'ผู้พิชิตหมีธารน้ำแข็ง',
    descTh: 'โค่นบอสหมีคลั่งในแมพหิมะ',
    rewardCoins: 240,
    target: 1,
    icon: 'snow',
    getProgress: (p) => hasDefeatedBoss(p, 'snow'),
  },
  {
    id: 'boss_rain',
    category: 'boss',
    tier: 'silver',
    nameTh: 'ผู้สยบจ้าวหมาป่าวายุ',
    descTh: 'โค่นบอสหมาป่าในแมพฝนตกหนัก',
    rewardCoins: 240,
    target: 1,
    icon: 'rain',
    getProgress: (p) => hasDefeatedBoss(p, 'rain'),
  },
  {
    id: 'boss_slayer_5',
    category: 'boss',
    tier: 'gold',
    nameTh: 'เพชฌฆาตราชันย์สัตว์ร้าย',
    descTh: 'โค่นบอสสะสมครบ 5 ครั้ง',
    rewardCoins: 400,
    target: 5,
    icon: 'shield',
    getProgress: (p) => Math.min(5, p.totalBossesDefeated),
  },
  // Stage Milestones
  {
    id: 'stage_10',
    category: 'mastery',
    tier: 'silver',
    nameTh: 'นักสำรวจด่านที่ 10',
    descTh: 'ปลดล็อคและไปถึงด่านที่ 10',
    rewardCoins: 200,
    target: 10,
    icon: 'trophy',
    getProgress: (p) => Math.min(10, p.highestUnlockedStage),
  },
  {
    id: 'stage_50_legend',
    category: 'mastery',
    tier: 'mythic',
    nameTh: 'จ้าวแห่งเขาวงกตทั้ง 50 ด่าน',
    descTh: 'พิชิตด่านสุดท้าย ด่านที่ 50 สำเร็จ',
    rewardCoins: 1000,
    target: 50,
    icon: 'crown',
    getProgress: (p) => (p.stageStars[50] && p.stageStars[50] >= 1 ? 50 : Math.min(49, p.highestUnlockedStage - 1)),
  },
];

export interface RunAchievementOutcome {
  profile: PlayerProfile;
  newlyUnlocked: AchievementDef[];
}

export function applyRunAndEvaluateAchievements(
  profile: PlayerProfile,
  summary: RunSummary
): RunAchievementOutcome {
  const nextClearedThemes = summary.victory && !profile.clearedThemes.includes(summary.theme)
    ? [...profile.clearedThemes, summary.theme]
    : profile.clearedThemes;

  const nextDefeatedBossThemes =
    summary.bossDefeated && !profile.defeatedBossThemes.includes(summary.theme)
      ? [...profile.defeatedBossThemes, summary.theme]
      : profile.defeatedBossThemes;

  const updated: PlayerProfile = {
    ...profile,
    coins: profile.coins + summary.coinsEarned,
    totalKeysCollected: profile.totalKeysCollected + summary.keysFound,
    totalBossesDefeated: profile.totalBossesDefeated + (summary.bossDefeated ? 1 : 0),
    totalRunsCleared: profile.totalRunsCleared + (summary.victory ? 1 : 0),
    clearedThemes: nextClearedThemes,
    defeatedBossThemes: nextDefeatedBossThemes,
    highestUnlockedStage: summary.victory
      ? Math.max(profile.highestUnlockedStage, Math.min(50, summary.stage + 1))
      : profile.highestUnlockedStage,
    stageStars: summary.victory
      ? {
          ...profile.stageStars,
          [summary.stage]: Math.max(profile.stageStars[summary.stage] ?? 0, summary.stars),
        }
      : profile.stageStars,
    stageBestTime:
      summary.victory && summary.bestTime !== null
        ? {
            ...profile.stageBestTime,
            [summary.stage]: summary.bestTime,
          }
        : profile.stageBestTime,
  };

  const newlyUnlocked: AchievementDef[] = [];
  const nextUnlockedIds = [...updated.unlockedAchievements];

  for (const def of ACHIEVEMENT_DEFS) {
    if (nextUnlockedIds.includes(def.id)) continue;
    if (def.getProgress(updated) >= def.target) {
      nextUnlockedIds.push(def.id);
      newlyUnlocked.push(def);
    }
  }

  updated.unlockedAchievements = nextUnlockedIds;
  return { profile: updated, newlyUnlocked };
}

export function claimAchievementReward(
  profile: PlayerProfile,
  achievementId: string
): { ok: boolean; profile: PlayerProfile; reward: number } {
  const def = ACHIEVEMENT_DEFS.find((a) => a.id === achievementId);
  if (!def) return { ok: false, profile, reward: 0 };
  if (!profile.unlockedAchievements.includes(achievementId)) return { ok: false, profile, reward: 0 };
  if (profile.claimedAchievements.includes(achievementId)) return { ok: false, profile, reward: 0 };

  return {
    ok: true,
    reward: def.rewardCoins,
    profile: {
      ...profile,
      coins: profile.coins + def.rewardCoins,
      claimedAchievements: [...profile.claimedAchievements, achievementId],
    },
  };
}
