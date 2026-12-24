import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_THEMES, DEFAULT_PROFILE } from './catalog';
import {
  applyDamageWithShield,
  bfsDistances,
  buildStageConfig,
  calculateRunReward,
  calculateStarRating,
  generateMaze,
  purchaseOutfit,
  purchaseWeaponSkin,
} from './mazeLogic';

test('maze guarantees spawn, all 3 keys, and exit are connected across all 8 themes', () => {
  for (let i = 0; i < ALL_THEMES.length; i++) {
    const theme = ALL_THEMES[i];
    const cfg = buildStageConfig(i + 1, theme);
    const maze = generateMaze(cfg, 1000 + i * 77);
    assert.equal(maze.keys.length, 3, `theme ${theme} must have 3 keys`);

    const dist = bfsDistances(maze.grid, maze.spawn);
    assert.ok(dist.has(`${maze.exit.col},${maze.exit.row}`), `exit unreachable in ${theme}`);
    for (const k of maze.keys) {
      assert.ok(dist.has(`${k.col},${k.row}`), `key unreachable in ${theme}`);
    }
    if (maze.bossSpawn) {
      assert.ok(dist.has(`${maze.bossSpawn.col},${maze.bossSpawn.row}`), `boss unreachable in ${theme}`);
    }
  }
});

test('difficulty ramps monotonically from stage 1 to 50 with boss every 5th stage', () => {
  const s1 = buildStageConfig(1);
  const s25 = buildStageConfig(25);
  const s50 = buildStageConfig(50);

  assert.equal(s1.isBossStage, false);
  assert.equal(s25.isBossStage, true);
  assert.equal(s50.isBossStage, true);

  assert.ok(s50.monsterCount >= s25.monsterCount && s25.monsterCount >= s1.monsterCount);
  assert.ok(s50.trapCount >= s25.trapCount && s25.trapCount >= s1.trapCount);
  assert.ok(s50.enemyHpMult > s25.enemyHpMult && s25.enemyHpMult > s1.enemyHpMult);
  assert.ok(s50.rewardBase > s25.rewardBase && s25.rewardBase > s1.rewardBase);
});

test('star rating awards 3, 2, 1 stars based on clear time and 0 on timeout', () => {
  const cfg = buildStageConfig(1);
  assert.equal(calculateStarRating(cfg.threeStarSec - 1, cfg), 3);
  assert.equal(calculateStarRating(cfg.twoStarSec - 1, cfg), 2);
  assert.equal(calculateStarRating(cfg.timeLimitSec - 1, cfg), 1);
  assert.equal(calculateStarRating(cfg.timeLimitSec + 5, cfg), 0);
});

test('reward scales with stars, kills, and boss defeat', () => {
  const cfg = buildStageConfig(5);
  const r1 = calculateRunReward({ config: cfg, stars: 1, kills: 2, coinsInRun: 20, bossDefeated: false });
  const r3 = calculateRunReward({ config: cfg, stars: 3, kills: 5, coinsInRun: 40, bossDefeated: true });
  assert.ok(r3 > r1);
});

test('shield absorbs damage before HP and lethal damage reaches 0 HP', () => {
  const blocked = applyDamageWithShield({ hp: 100, shield: 30, incomingDamage: 20, shieldBuffActive: false });
  assert.equal(blocked.hpAfter, 100);
  assert.equal(blocked.shieldAfter, 10);
  assert.equal(blocked.dead, false);

  const buffReduced = applyDamageWithShield({ hp: 100, shield: 0, incomingDamage: 100, shieldBuffActive: true });
  assert.equal(buffReduced.hpAfter, 45);
  assert.equal(buffReduced.dead, false);

  const lethal = applyDamageWithShield({ hp: 20, shield: 10, incomingDamage: 50, shieldBuffActive: false });
  assert.equal(lethal.hpAfter, 0);
  assert.equal(lethal.dead, true);
});

test('shop purchases deduct coins, unlock items, and reject insufficient funds', () => {
  const rich = { ...DEFAULT_PROFILE, coins: 1000 };
  const buyOutfit = purchaseOutfit(rich, 'limited_japan');
  assert.equal(buyOutfit.ok, true);
  assert.equal(buyOutfit.profile.coins, 450);
  assert.ok(buyOutfit.profile.ownedOutfits.includes('limited_japan'));
  assert.equal(buyOutfit.profile.equippedOutfit, 'limited_japan');

  const buyDup = purchaseOutfit(buyOutfit.profile, 'limited_japan');
  assert.equal(buyDup.ok, false);
  assert.equal(buyDup.reason, 'already_owned');

  const poor = { ...DEFAULT_PROFILE, coins: 10 };
  const failWeapon = purchaseWeaponSkin(poor, 'wp_golden');
  assert.equal(failWeapon.ok, false);
  assert.equal(failWeapon.reason, 'insufficient_coins');
});
