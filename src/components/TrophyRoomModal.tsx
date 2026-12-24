import {
  Check,
  CloudRain,
  Coins,
  Crown,
  Flame,
  Globe,
  KeyRound,
  Lock,
  Shield,
  Snowflake,
  Star,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  ACHIEVEMENT_DEFS,
  AchievementCategory,
  AchievementDef,
  claimAchievementReward,
} from '../game/achievements';
import { gameAudio } from '../game/audio';
import { PlayerProfile } from '../game/types';

interface TrophyRoomModalProps {
  profile: PlayerProfile;
  onChange: (next: PlayerProfile) => void;
  onClose: () => void;
}

type TrophyFilter = 'all' | AchievementCategory;

function renderIcon(icon: AchievementDef['icon'], unlocked: boolean) {
  const cls = `w-6 h-6 ${unlocked ? 'text-[#1f1305]' : 'text-[#80705e]'}`;
  switch (icon) {
    case 'star':
      return <Star className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'key':
      return <KeyRound className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'snow':
      return <Snowflake className={cls} />;
    case 'rain':
      return <CloudRain className={cls} />;
    case 'forest':
      return <Trees className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    default:
      return <Trophy className={cls} />;
  }
}

function getTierColors(tier: AchievementDef['tier'], unlocked: boolean) {
  if (!unlocked) {
    return {
      medal: 'bg-[#2a231c] border-[#4d3f32]',
      border: 'border-[#3d3227]',
      label: 'ล็อคอยู่',
      labelColor: 'text-[#8c7b67]',
    };
  }
  switch (tier) {
    case 'mythic':
      return {
        medal: 'bg-gradient-to-br from-[#ffe99e] via-[#d98aff] to-[#6ec6ff] border-[#fff6cf]',
        border: 'border-[#d6a3ff]',
        label: 'ตำนาน',
        labelColor: 'text-[#e3b8ff]',
      };
    case 'gold':
      return {
        medal: 'bg-gradient-to-br from-[#fff2ab] to-[#d9911e] border-[#ffeb99]',
        border: 'border-[#f0bd4d]',
        label: 'ทองคำ',
        labelColor: 'text-[#ffd866]',
      };
    case 'silver':
      return {
        medal: 'bg-gradient-to-br from-[#f2f7fc] to-[#8ea4ba] border-[#ffffff]',
        border: 'border-[#a7bed4]',
        label: 'เงิน',
        labelColor: 'text-[#c9dcf0]',
      };
    default:
      return {
        medal: 'bg-gradient-to-br from-[#f2be8a] to-[#a65c29] border-[#ffdbb3]',
        border: 'border-[#c98449]',
        label: 'ทองแดง',
        labelColor: 'text-[#e8ad76]',
      };
  }
}

export function TrophyRoomModal({ profile, onChange, onClose }: TrophyRoomModalProps) {
  const [filter, setFilter] = useState<TrophyFilter>('all');
  const [note, setNote] = useState<string | null>(null);

  const unlockedCount = profile.unlockedAchievements.length;
  const totalCount = ACHIEVEMENT_DEFS.length;
  const completionPct = Math.round((unlockedCount / totalCount) * 100);

  const claimableCount = ACHIEVEMENT_DEFS.filter(
    (a) =>
      profile.unlockedAchievements.includes(a.id) &&
      !profile.claimedAchievements.includes(a.id)
  ).length;

  const visibleList = ACHIEVEMENT_DEFS.filter(
    (a) => filter === 'all' || a.category === filter
  );

  const handleClaim = (id: string) => {
    gameAudio.unlock();
    const res = claimAchievementReward(profile, id);
    if (res.ok) {
      gameAudio.playShopBuy();
      onChange(res.profile);
      setNote(`รับรางวัล +${res.reward} G สำเร็จ!`);
      window.setTimeout(() => setNote(null), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="หอเกียรติยศและความสำเร็จ"
    >
      <div className="rpg-panel-warm w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl overflow-hidden">
        {/* Grand Hall Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#6e5435] bg-[#211a14]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#ffe28a] to-[#b87419] border-2 border-[#fff3bf] flex items-center justify-center">
              <Trophy className="w-6 h-6 text-[#241404]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-[#ffe399] leading-tight">
                หอเกียรติยศ &amp; รางวัลความสำเร็จ
              </h2>
              <p className="text-xs text-[#cbb58a] mt-0.5">
                ปลดล็อคแล้ว {unlockedCount} / {totalCount} ({completionPct}%)
                {claimableCount > 0 ? ` · มี ${claimableCount} รางวัลรอรับ` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#17130e] border border-[#8a6d3f] text-[#ffe078] font-mono-num font-bold text-sm">
              <Coins className="w-4 h-4 text-[#ffca3a]" />
              <span>{profile.coins.toLocaleString()} G</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหอเกียรติยศ"
              className="rpg-btn-secondary w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary Progress Strip & Cumulative Counters */}
        <div className="px-5 py-3 border-b border-[#473724] bg-[#1a1510] flex flex-col gap-2.5">
          <div className="w-full h-2.5 rounded-full bg-[#2e261d] overflow-hidden border border-[#59442c]">
            <div
              className="h-full bg-gradient-to-r from-[#d48d24] to-[#ffe478] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'stars', label: '3 ดาว' },
                  { id: 'boss', label: 'ปราบบอส' },
                  { id: 'keys', label: 'กุญแจ & สำรวจ' },
                  { id: 'mastery', label: 'พิชิตด่าน' },
                ] as Array<{ id: TrophyFilter; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    filter === t.id
                      ? 'bg-[#cf922f] text-[#1f1305]'
                      : 'bg-[#2a2219] text-[#decba7] hover:bg-[#3a2f23]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Quiet Unboxed Stats Summary */}
            <div className="text-xs text-[#cbb58a] flex items-center gap-2 font-mono-num">
              <span>กุญแจรวม {profile.totalKeysCollected}</span>
              <span aria-hidden="true">·</span>
              <span>โค่นบอส {profile.totalBossesDefeated}</span>
              <span aria-hidden="true">·</span>
              <span>ชนะ {profile.totalRunsCleared} ครั้ง</span>
            </div>
          </div>

          {note && (
            <div className="text-xs font-semibold text-[#ffe685]">{note}</div>
          )}
        </div>

        {/* Trophy Display Case Grid */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleList.map((ach) => {
              const progress = ach.getProgress(profile);
              const unlocked = profile.unlockedAchievements.includes(ach.id) || progress >= ach.target;
              const claimed = profile.claimedAchievements.includes(ach.id);
              const pct = Math.min(100, Math.round((progress / ach.target) * 100));
              const sty = getTierColors(ach.tier, unlocked);

              return (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${sty.border} ${
                    unlocked && !claimed ? 'shimmer-card-effect bg-[#2b2218]' : unlocked ? 'bg-[#221c15]' : 'bg-[#171310] opacity-80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center shrink-0 ${sty.medal}`}
                    >
                      {unlocked ? renderIcon(ach.icon, true) : <Lock className="w-5 h-5 text-[#756556]" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-semibold ${sty.labelColor}`}>
                          {sty.label}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#ffd466]">
                          +{ach.rewardCoins} G
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#fff3cf] leading-snug mt-0.5">
                        {ach.nameTh}
                      </h3>
                      <p className="text-xs text-[#bfa982] mt-1 leading-snug">
                        {ach.descTh}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar & Action */}
                  <div className="mt-3.5 pt-2.5 border-t border-[#3d3022]">
                    <div className="flex items-center justify-between text-[11px] text-[#cbb58a] mb-1 font-mono-num">
                      <span>ความคืบหน้า</span>
                      <span>
                        {Math.min(progress, ach.target)} / {ach.target}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#2e261d] overflow-hidden mb-2.5">
                      <div
                        className={`h-full transition-all duration-300 ${
                          unlocked ? 'bg-[#f2c14e]' : 'bg-[#73624d]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {unlocked && !claimed ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(ach.id)}
                        className="rpg-btn-primary w-full py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>รับรางวัล +{ach.rewardCoins} G</span>
                      </button>
                    ) : claimed ? (
                      <div className="w-full py-1.5 rounded-lg text-xs font-semibold text-[#90e8b3] bg-[#1e3d2b] border border-[#428f61] flex items-center justify-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>รับรางวัลแล้ว</span>
                      </div>
                    ) : (
                      <div className="text-center text-[11px] text-[#8f7e69] py-1">
                        ยังไม่ปลดล็อค
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
