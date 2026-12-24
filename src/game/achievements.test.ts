import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from './catalog';
import { applyRunAndEvaluateAchievements, claimAchievementReward } from './achievements';
import { RunSummary } from './types';

test('completing stage 1 with 3 stars and 3 keys unlocks first victory, 3-star, and key trophies', () => {
  const summary: RunSummary = {
    victory: true,
    stage: 1,
    theme: 'forest',
    clearTime: 42,
    stars: 3,
    coinsEarned: 180,
    kills: 4,
    keysFound: 3,
    damageTaken: 10,
    bossDefeated: false,
    bossHpRemainingPct: 0,
    bestTime: 42,
    timeoutDefeat: false,
  };

  const res = applyRunAndEvaluateAchievements(DEFAULT_PROFILE, summary);
  const ids = res.newlyUnlocked.map((a) => a.id);

  assert.ok(ids.includes('first_victory'));
  assert.ok(ids.includes('first_3star'));
  assert.ok(ids.includes('key_hunter_3'));
  assert.equal(res.profile.highestUnlockedStage, 2);
  assert.equal(res.profile.stageStars[1], 3);
  assert.equal(res.profile.totalKeysCollected, 3);
});

test('defeating China boss unlocks specific boss trophy and claim grants coins once', () => {
  const summary: RunSummary = {
    victory: true,
    stage: 5,
    theme: 'china',
    clearTime: 65,
    stars: 2,
    coinsEarned: 320,
    kills: 8,
    keysFound: 3,
    damageTaken: 30,
    bossDefeated: true,
    bossHpRemainingPct: 0,
    bestTime: 65,
    timeoutDefeat: false,
  };

  const res = applyRunAndEvaluateAchievements(DEFAULT_PROFILE, summary);
  assert.ok(res.profile.unlockedAchievements.includes('boss_first'));
  assert.ok(res.profile.unlockedAchievements.includes('boss_china'));

  const beforeCoins = res.profile.coins;
  const claim = claimAchievementReward(res.profile, 'boss_china');
  assert.equal(claim.ok, true);
  assert.equal(claim.profile.coins, beforeCoins + claim.reward);

  const dup = claimAchievementReward(claim.profile, 'boss_china');
  assert.equal(dup.ok, false);
});
