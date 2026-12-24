import { Coins, Home, Play, RotateCcw, Star, Trophy } from 'lucide-react';
import { AchievementDef } from '../game/achievements';
import { THEME_PALETTES } from '../game/catalog';
import { GameScreen, RunSummary } from '../game/types';

interface StatusModalProps {
  screen: GameScreen;
  summary: RunSummary | null;
  newlyUnlocked: AchievementDef[];
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onOpenTrophies: () => void;
  onGoTitle: () => void;
}

export function StatusModal({
  screen,
  summary,
  newlyUnlocked,
  onResume,
  onRestart,
  onNextStage,
  onOpenTrophies,
  onGoTitle,
}: StatusModalProps) {
  if (screen === 'paused') {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="พักเกม"
      >
        <div className="rpg-panel-warm w-full max-w-sm rounded-2xl p-6 text-center">
          <h2 className="font-display font-bold text-2xl text-[#ffe399] mb-4">พักเกมชั่วคราว</h2>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="rpg-btn-primary w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>เล่นต่อ</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="rpg-btn-secondary w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>เริ่มด่านนี้ใหม่</span>
            </button>
            <button
              type="button"
              onClick={onGoTitle}
              className="rpg-btn-secondary w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>กลับหน้าหลัก</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if ((screen === 'victory' || screen === 'defeat') && summary) {
    const pal = THEME_PALETTES[summary.theme];
    const isWin = summary.victory;

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={isWin ? 'ผ่านด่านสำเร็จ' : 'พ่ายแพ้'}
      >
        <div className="rpg-panel-warm w-full max-w-md rounded-2xl p-6 text-center">
          <div className="text-xs text-[#cbb58a] mb-1">
            ด่าน {summary.stage} · {pal.labelTh}
          </div>
          <h2
            className={`font-display font-bold text-3xl ${
              isWin ? 'text-[#ffe066]' : 'text-[#ff7d70]'
            }`}
          >
            {isWin
              ? 'ผ่านด่านสำเร็จ!'
              : summary.timeoutDefeat
                ? 'หมดเวลาการเอาชีวิตรอด!'
                : 'ถูกกำจัดในเขาวงกต'}
          </h2>

          {/* Stars Row on Victory */}
          {isWin && (
            <div className="flex items-center justify-center gap-2 my-3">
              {[1, 2, 3].map((i) => (
                <Star
                  key={i}
                  className={`w-10 h-10 transition-transform ${
                    i <= summary.stars
                      ? 'fill-[#ffd24c] text-[#ffd24c] scale-110'
                      : 'text-[#4f4234]'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Tabular Metrics */}
          <div className="grid grid-cols-3 gap-2.5 my-4 text-center">
            <div className="rounded-xl bg-[#181410] border border-[#4f3d28] py-2.5 px-2">
              <div className="text-[11px] text-[#aa9675]">
                {isWin ? 'เวลาที่ใช้' : 'กุญแจที่ได้'}
              </div>
              <div className="font-mono-num font-bold text-base text-[#fff4d4] mt-0.5">
                {isWin ? `${summary.clearTime.toFixed(1)}วิ` : `${summary.keysFound}/3`}
              </div>
            </div>
            <div className="rounded-xl bg-[#181410] border border-[#4f3d28] py-2.5 px-2">
              <div className="text-[11px] text-[#aa9675]">สัตว์ที่กำจัด</div>
              <div className="font-mono-num font-bold text-base text-[#ff9f7d] mt-0.5">
                {summary.kills}
              </div>
            </div>
            <div className="rounded-xl bg-[#181410] border border-[#4f3d28] py-2.5 px-2">
              <div className="text-[11px] text-[#aa9675]">รางวัลเงิน</div>
              <div className="font-mono-num font-bold text-base text-[#ffe066] mt-0.5 flex items-center justify-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                <span>+{summary.coinsEarned}</span>
              </div>
            </div>
          </div>

          {/* Newly Unlocked Trophies Banner */}
          {newlyUnlocked.length > 0 && (
            <button
              type="button"
              onClick={onOpenTrophies}
              className="w-full mb-4 rounded-xl bg-[#2f2414] border border-[#e3b24b] px-3.5 py-2.5 flex items-center justify-between text-left cursor-pointer hover:bg-[#3b2d18]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Trophy className="w-5 h-5 text-[#ffd966] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#ffe38a]">
                    ปลดล็อคถ้วยรางวัลใหม่ {newlyUnlocked.length} รายการ!
                  </div>
                  <div className="text-[11px] text-[#d6c29c] truncate">
                    {newlyUnlocked.map((t) => t.nameTh).join(' · ')}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#ffd257] shrink-0 ml-2">ดูเลย</span>
            </button>
          )}

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            {isWin && summary.stage < 50 ? (
              <button
                type="button"
                data-start="true"
                onClick={onNextStage}
                className="rpg-btn-primary flex-1 py-2.5 rounded-xl font-bold cursor-pointer"
              >
                ไปด่าน {summary.stage + 1}
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="rpg-btn-primary flex-1 py-2.5 rounded-xl font-bold cursor-pointer"
              >
                เล่นอีกครั้ง
              </button>
            )}
            <button
              type="button"
              onClick={onGoTitle}
              className="rpg-btn-secondary py-2.5 px-5 rounded-xl font-semibold cursor-pointer"
            >
              หน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
