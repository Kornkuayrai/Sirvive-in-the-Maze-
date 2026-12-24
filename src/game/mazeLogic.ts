import { ALL_THEMES, OUTFIT_ITEMS, WEAPON_SKIN_ITEMS } from './catalog';
import { PlayerProfile, StageConfig, ThemeId } from './types';

export interface GridPoint {
  col: number;
  row: number;
}

export interface GeneratedMaze {
  cols: number;
  rows: number;
  grid: number[][]; // 1 = wall, 0 = floor/path
  spawn: GridPoint;
  exit: GridPoint;
  keys: GridPoint[];
  heals: GridPoint[];
  shields: GridPoint[];
  coins: GridPoint[];
  traps: GridPoint[];
  monsterSpawns: GridPoint[];
  bossSpawn: GridPoint | null;
  lanterns: GridPoint[];
}

export function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getThemeForStage(stage: number, forcedTheme?: ThemeId): ThemeId {
  if (forcedTheme) return forcedTheme;
  const clamped = Math.max(1, Math.min(50, Math.floor(stage)));
  // First 8 stages introduce all 4 weather biomes + all 4 country stages cleanly
  const introOrder: ThemeId[] = [
    'forest',
    'lava',
    'rain',
    'snow',
    'china',
    'japan',
    'india',
    'usa',
  ];
  if (clamped <= introOrder.length) {
    return introOrder[clamped - 1];
  }
  return ALL_THEMES[(clamped - 1) % ALL_THEMES.length];
}

export function buildStageConfig(stage: number, forcedTheme?: ThemeId): StageConfig {
  const s = Math.max(1, Math.min(50, Math.floor(stage)));
  const theme = getThemeForStage(s, forcedTheme);
  const isBossStage = s % 5 === 0 || s === 50;

  // Gradually widen the maze from 17x13 up to 27x21 (odd dimensions)
  const tier = Math.floor((s - 1) / 8);
  const cols = Math.min(27, 17 + tier * 2);
  const rows = Math.min(21, 13 + tier * 2);

  // Generous early timer that tightens realistically with stage progression
  const timeLimitSec = Math.round(115 + cols * 2.2 - (s - 1) * 0.7 + (isBossStage ? 28 : 0));
  const threeStarSec = Math.round(timeLimitSec * 0.52);
  const twoStarSec = Math.round(timeLimitSec * 0.78);

  const monsterCount = Math.min(24, 5 + Math.floor(s * 0.42));
  const trapCount = Math.min(28, 4 + Math.floor(s * 0.52));
  const healCount = Math.max(3, 6 - Math.floor(s / 18));
  const shieldCount = Math.max(2, 4 - Math.floor(s / 24));
  const coinCount = Math.min(18, 7 + Math.floor(s * 0.25));

  const enemyHpMult = +(1 + (s - 1) * 0.085).toFixed(2);
  const enemyDmgMult = +(1 + (s - 1) * 0.055).toFixed(2);
  const enemySpeedMult = +(1 + Math.min(0.45, (s - 1) * 0.01)).toFixed(2);
  const rewardBase = 70 + s * 18 + (isBossStage ? 90 : 0);

  const questTextTh = isBossStage
    ? 'ตามหากุญแจ 3 ดอก โค่นบอสประจำด่าน และหนีออกทางประตู'
    : 'ตามหากุญแจ 3 ดอก เอาชีวิตรอดจากสัตว์ร้ายและกับดัก';

  return {
    stage: s,
    theme,
    isBossStage,
    cols,
    rows,
    timeLimitSec,
    threeStarSec,
    twoStarSec,
    monsterCount,
    trapCount,
    healCount,
    shieldCount,
    coinCount,
    enemyHpMult,
    enemyDmgMult,
    enemySpeedMult,
    rewardBase,
    questTextTh,
  };
}

export function bfsDistances(grid: number[][], start: GridPoint): Map<string, number> {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = new Map<string, number>();
  const key = (c: number, r: number) => `${c},${r}`;
  if (start.row < 0 || start.row >= rows || start.col < 0 || start.col >= cols) return dist;
  if (grid[start.row][start.col] === 1) return dist;

  const queue: GridPoint[] = [start];
  dist.set(key(start.col, start.row), 0);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const curD = dist.get(key(cur.col, cur.row))!;
    for (const [dc, dr] of dirs) {
      const nc = cur.col + dc;
      const nr = cur.row + dr;
      if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && grid[nr][nc] === 0) {
        const nk = key(nc, nr);
        if (!dist.has(nk)) {
          dist.set(nk, curD + 1);
          queue.push({ col: nc, row: nr });
        }
      }
    }
  }
  return dist;
}

export function generateMaze(config: StageConfig, seed: number): GeneratedMaze {
  const rng = createRng(seed);
  const cols = config.cols % 2 === 0 ? config.cols + 1 : config.cols;
  const rows = config.rows % 2 === 0 ? config.rows + 1 : config.rows;

  const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(1));

  // Recursive backtracker on odd cells
  const stack: GridPoint[] = [{ col: 1, row: 1 }];
  grid[1][1] = 0;

  const carveDirs = [
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
  ];

  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const neighbors: { c: number; r: number; mc: number; mr: number }[] = [];
    for (const [dc, dr] of carveDirs) {
      const nc = top.col + dc;
      const nr = top.row + dr;
      if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc] === 1) {
        neighbors.push({ c: nc, r: nr, mc: top.col + dc / 2, mr: top.row + dr / 2 });
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      grid[pick.mr][pick.mc] = 0;
      grid[pick.r][pick.c] = 0;
      stack.push({ col: pick.c, row: pick.r });
    }
  }

  // Open extra loops so combat/kiting/escaping feels like an action RPG maze rather than dead-end corridors
  const loopOpenChance = 0.24;
  for (let r = 2; r < rows - 2; r++) {
    for (let c = 2; c < cols - 2; c++) {
      if (grid[r][c] === 1) {
        const horizOpen = grid[r][c - 1] === 0 && grid[r][c + 1] === 0;
        const vertOpen = grid[r - 1][c] === 0 && grid[r + 1][c] === 0;
        if ((horizOpen || vertOpen) && rng() < loopOpenChance) {
          grid[r][c] = 0;
        }
      }
    }
  }

  // Carve a roomy 3x3 starting clearing at (1..3, 1..3) so player never spawns cramped
  for (let r = 1; r <= Math.min(3, rows - 2); r++) {
    for (let c = 1; c <= Math.min(3, cols - 2); c++) {
      grid[r][c] = 0;
    }
  }
  const spawn: GridPoint = { col: 2, row: 2 };

  // Carve a central boss/arena courtyard (3x3) for dramatic RPG feel
  const midC = Math.floor(cols / 2);
  const midR = Math.floor(rows / 2);
  for (let r = midR - 1; r <= midR + 1; r++) {
    for (let c = midC - 1; c <= midC + 1; c++) {
      if (r > 0 && r < rows - 1 && c > 0 && c < cols - 1) {
        grid[r][c] = 0;
      }
    }
  }

  // Open exit chamber at bottom-right area
  const exit: GridPoint = { col: cols - 2, row: rows - 2 };
  grid[exit.row][exit.col] = 0;
  grid[exit.row - 1][exit.col] = 0;
  grid[exit.row][exit.col - 1] = 0;

  const dists = bfsDistances(grid, spawn);
  const floorCells: GridPoint[] = [];
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (grid[r][c] === 0 && dists.has(`${c},${r}`)) {
        floorCells.push({ col: c, row: r });
      }
    }
  }

  const used = new Set<string>();
  const mark = (p: GridPoint) => used.add(`${p.col},${p.row}`);
  const isUsed = (p: GridPoint) => used.has(`${p.col},${p.row}`);
  const distFromSpawn = (p: GridPoint) => dists.get(`${p.col},${p.row}`) ?? 0;

  mark(spawn);
  mark(exit);

  // Place 3 keys spread cleanly across distinct quadrants (far enough to explore)
  const keys: GridPoint[] = [];
  const targetQuadrants: Array<(p: GridPoint) => boolean> = [
    (p) => p.col >= midC && p.row <= midR, // top-right
    (p) => p.col <= midC && p.row >= midR, // bottom-left
    (p) => p.col >= midC - 2 && p.row >= midR - 2, // center/east
  ];

  for (const pred of targetQuadrants) {
    const candidates = floorCells
      .filter((p) => !isUsed(p) && distFromSpawn(p) >= 5 && pred(p))
      .sort((a, b) => distFromSpawn(b) - distFromSpawn(a));
    let pick: GridPoint | undefined;
    if (candidates.length > 0) {
      const topPool = candidates.slice(0, Math.max(1, Math.floor(candidates.length * 0.45)));
      pick = topPool[Math.floor(rng() * topPool.length)];
    } else {
      const fallback = floorCells.filter((p) => !isUsed(p) && distFromSpawn(p) >= 3);
      pick = fallback[Math.floor(rng() * fallback.length)] ?? floorCells[floorCells.length - 1];
    }
    if (pick) {
      keys.push(pick);
      mark(pick);
    }
  }

  // Boss spawn in the center courtyard on boss stages
  let bossSpawn: GridPoint | null = null;
  if (config.isBossStage) {
    bossSpawn = { col: midC, row: midR };
    mark(bossSpawn);
  }

  // Shuffle helper
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const takeCells = (count: number, minSpawnDist: number): GridPoint[] => {
    const pool = shuffle(
      floorCells.filter((p) => !isUsed(p) && distFromSpawn(p) >= minSpawnDist)
    );
    const chosen = pool.slice(0, count);
    chosen.forEach(mark);
    return chosen;
  };

  // Monsters never spawn right on top of player (survive first few seconds safely!)
  const monsterSpawns = takeCells(config.monsterCount, 5);
  const traps = takeCells(config.trapCount, 4);
  const heals = takeCells(config.healCount, 3);
  const shields = takeCells(config.shieldCount, 3);
  const coins = takeCells(config.coinCount, 2);

  // Decorative RPG lanterns along wall corners / wide paths
  const lanterns: GridPoint[] = [];
  for (let r = 1; r < rows - 1; r += 3) {
    for (let c = 1; c < cols - 1; c += 4) {
      if (grid[r][c] === 0 && !isUsed({ col: c, row: r }) && rng() < 0.45) {
        lanterns.push({ col: c, row: r });
      }
    }
  }

  return {
    cols,
    rows,
    grid,
    spawn,
    exit,
    keys,
    heals,
    shields,
    coins,
    traps,
    monsterSpawns,
    bossSpawn,
    lanterns,
  };
}

export function calculateStarRating(clearTimeSec: number, config: StageConfig): number {
  if (clearTimeSec <= 0 || clearTimeSec > config.timeLimitSec) return 0;
  if (clearTimeSec <= config.threeStarSec) return 3;
  if (clearTimeSec <= config.twoStarSec) return 2;
  return 1;
}

export function calculateRunReward(params: {
  config: StageConfig;
  stars: number;
  kills: number;
  coinsInRun: number;
  bossDefeated: boolean;
}): number {
  if (params.stars <= 0) return Math.floor(params.coinsInRun * 0.5);
  const starBonus = params.stars * 35;
  const killBonus = params.kills * 8;
  const bossBonus = params.bossDefeated ? 120 : 0;
  return params.config.rewardBase + starBonus + killBonus + bossBonus + params.coinsInRun;
}

export interface DamageResult {
  hpAfter: number;
  shieldAfter: number;
  hpDamage: number;
  shieldAbsorbed: number;
  dead: boolean;
}

export function applyDamageWithShield(params: {
  hp: number;
  shield: number;
  incomingDamage: number;
  shieldBuffActive: boolean;
}): DamageResult {
  const raw = Math.max(0, Math.round(params.incomingDamage));
  const reduced = params.shieldBuffActive ? Math.round(raw * 0.55) : raw;
  const shieldAbsorbed = Math.min(Math.max(0, params.shield), reduced);
  const shieldAfter = Math.max(0, params.shield - shieldAbsorbed);
  const hpDamage = Math.max(0, reduced - shieldAbsorbed);
  const hpAfter = Math.max(0, params.hp - hpDamage);
  return {
    hpAfter,
    shieldAfter,
    hpDamage,
    shieldAbsorbed,
    dead: hpAfter <= 0,
  };
}

export interface ShopActionResult {
  ok: boolean;
  profile: PlayerProfile;
  reason?: 'already_owned' | 'insufficient_coins' | 'not_found';
}

export function purchaseOutfit(profile: PlayerProfile, outfitId: string): ShopActionResult {
  const item = OUTFIT_ITEMS.find((o) => o.id === outfitId);
  if (!item) return { ok: false, profile, reason: 'not_found' };
  if (profile.ownedOutfits.includes(outfitId)) {
    return { ok: false, profile, reason: 'already_owned' };
  }
  if (profile.coins < item.price) {
    return { ok: false, profile, reason: 'insufficient_coins' };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      coins: profile.coins - item.price,
      ownedOutfits: [...profile.ownedOutfits, outfitId],
      equippedOutfit: outfitId,
    },
  };
}

export function purchaseWeaponSkin(profile: PlayerProfile, weaponId: string): ShopActionResult {
  const item = WEAPON_SKIN_ITEMS.find((w) => w.id === weaponId);
  if (!item) return { ok: false, profile, reason: 'not_found' };
  if (profile.ownedWeaponSkins.includes(weaponId)) {
    return { ok: false, profile, reason: 'already_owned' };
  }
  if (profile.coins < item.price) {
    return { ok: false, profile, reason: 'insufficient_coins' };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      coins: profile.coins - item.price,
      ownedWeaponSkins: [...profile.ownedWeaponSkins, weaponId],
      equippedWeaponSkin: weaponId,
    },
  };
}
