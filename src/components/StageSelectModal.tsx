import { Crown, Lock, Shuffle, Star, X } from 'lucide-react';
import { ALL_THEMES, THEME_PALETTES } from '../game/catalog';
import { buildStageConfig } from '../game/mazeLogic';
import { PlayerProfile, ThemeId } from '../game/types';

interface StageSelectModalProps {
  profile: PlayerProfile;
  onSelectStage: (stage: number, forcedTheme?: ThemeId) => void;
  onClose: () => void;
}

const STAGES = Array.from({ length: 50 }, (_, i) => i + 1);

export function StageSelectModal({ profile, onSelectStage, onClose }: StageSelectModalProps) {
  const handleRandomStage = () => {
    const unlockedMax = Math.max(1, Math.min(50, profile.highestUnlockedStage));
    const randomStage = 1 + Math.floor(Math.random() * unlockedMax);
    const randomTheme = ALL_THEMES[Math.floor(Math.random() * ALL_THEMES.length)];
    onSelectStage(randomStage, randomTheme);
  };

  const totalStars = Object.values(profile.stageStars).reduce((sum, n) => sum + n, 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="เลือกด่าน 1 ถึง 50"
    >
      <div className="rpg-panel-warm w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#6e5435]">
          <div>
            <h2 className="font-display font-bold text-xl text-[#ffe399]">เลือกด่านผจญภัย (1 - 50)</h2>
            <p className="text-xs text-[#cbb58a] mt-0.5">
              ดาวสะสม {totalStars} / 150 · ยิ่งด่านสูง สัตว์ร้ายและกับดักยิ่งท้าทาย
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleRandomStage}
              className="rpg-btn-primary flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4" />
              <span>สุ่มด่าน</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าเลือกด่าน"
              className="rpg-btn-secondary w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Biome Quick Theme Play Strip */}
        <div className="px-5 py-2.5 border-b border-[#473724] bg-[#1a1611] flex items-center gap-2 overflow-x-auto rpg-scroll">
          <span className="text-xs text-[#cbb58a] whitespace-nowrap shrink-0 mr-1">
            เลือกสุ่มตามสภาพอากาศ/ประเทศ:
          </span>
          {ALL_THEMES.map((tid) => {
            const p = THEME_PALETTES[tid];
            return (
              <button
                key={tid}
                type="button"
                onClick={() => onSelectStage(Math.max(1, profile.highestUnlockedStage), tid)}
                className="px-2.5 py-1 rounded-md text-xs font-medium border border-[#59442d] hover:border-[#ffd257] bg-[#241e18] text-[#f5e7c9] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{ borderBottomColor: p.accent, borderBottomWidth: 2 }}
              >
                {p.labelTh}
              </button>
            );
          })}
        </div>

        {/* 50-Stage Grid */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-5">
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-10 gap-2.5">
            {STAGES.map((stage) => {
              const cfg = buildStageConfig(stage);
              const pal = THEME_PALETTES[cfg.theme];
              const unlocked = stage <= profile.highestUnlockedStage;
              const stars = profile.stageStars[stage] ?? 0;

              return (
                <button
                  key={stage}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectStage(stage, cfg.theme)}
                  aria-label={`ด่าน ${stage} ${pal.labelTh}${cfg.isBossStage ? ' ด่านบอส' : ''}${unlocked ? '' : ' ล็อค'}`}
                  className={`relative rounded-xl p-2 border flex flex-col items-center justify-center min-h-[76px] transition-transform ${
                    unlocked
                      ? 'bg-[#211b15] hover:bg-[#30271d] hover:-translate-y-0.5 cursor-pointer border-[#664e32]'
                      : 'bg-[#15120f] border-[#2e261e] opacity-55 cursor-not-allowed'
                  }`}
                  style={unlocked ? { borderTopColor: pal.accent, borderTopWidth: 3 } : undefined}
                >
                  {cfg.isBossStage && (
                    <Crown
                      className="w-3.5 h-3.5 text-[#ffca3a] mb-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-display font-bold text-lg leading-none text-[#fff2cf]">
                    {unlocked ? stage : <Lock className="w-4 h-4 text-[#786858]" />}
                  </span>
                  <span className="text-[10px] text-[#cbb58a] mt-1 truncate max-w-full">
                    {pal.labelTh.replace('ด่านประเทศ', '')}
                  </span>

                  {/* Stars Row */}
                  {unlocked && (
                    <div className="flex items-center gap-0.5 mt-1">
                      {[1, 2, 3].map((idx) => (
                        <Star
                          key={idx}
                          className={`w-3 h-3 ${
                            idx <= stars
                              ? 'fill-[#ffd24c] text-[#ffd24c]'
                              : 'text-[#4d4033]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
