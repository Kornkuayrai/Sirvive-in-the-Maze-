import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Flame,
  Gamepad2,
  Heart,
  KeyRound,
  Pause,
  RotateCcw,
  Shield,
  Snowflake,
  Sparkles,
  Sword,
  Target,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CLASS_DEFS } from '../game/catalog';
import { HudSnapshot, SkillDef } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onMinimapRef: (el: HTMLCanvasElement | null) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onAttack: () => void;
  onAttackHold: (held: boolean) => void;
  onDash: () => void;
  onSkill: (slot: 0 | 1 | 2) => void;
  onJoystick: (nx: number, ny: number) => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.max(0, sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function detectTouchControlsDefault(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  return coarse || hasTouch || window.innerWidth <= 1024;
}

const SHORT_SKILL_LABELS: Record<string, string> = {
  bash_wave: 'คลื่นดาบ',
  magnum_spin: 'พายุหมุน',
  iron_aegis: 'โล่แสง',
  piercing_arrow: 'ศรทะลวง',
  arrow_shower: 'ฝนธนู',
  wind_step: 'ก้าวลม',
  firebolt: 'ลูกไฟ',
  frost_nova: 'น้ำแข็ง',
  sanctuary: 'ฮีลแสง',
  sonic_fang: 'ฟันเงา',
  venom_star: 'ดาวพิษ',
  shadow_cloak: 'พรางตัว',
};

function renderSkillIcon(iconType: SkillDef['iconType'], cls = 'w-5 h-5') {
  switch (iconType) {
    case 'slash':
    case 'fang':
      return <Sword className={cls} />;
    case 'spin':
      return <RotateCcw className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'pierce':
    case 'shower':
      return <Target className={cls} />;
    case 'wind':
    case 'cloak':
      return <Wind className={cls} />;
    case 'fireball':
      return <Flame className={cls} />;
    case 'frost':
      return <Snowflake className={cls} />;
    case 'heal':
      return <Heart className={cls} />;
    case 'poison':
      return <Zap className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

export function GameHUD({
  hud,
  muted,
  onMinimapRef,
  onToggleMute,
  onPause,
  onRestart,
  onAttack,
  onAttackHold,
  onDash,
  onSkill,
  onJoystick,
}: GameHUDProps) {
  const cls = CLASS_DEFS[hud.classId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpGhostPct = Math.max(0, Math.min(100, (hud.hpGhost / hud.maxHp) * 100));
  const spPct = Math.max(0, Math.min(100, (hud.sp / hud.maxSp) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100));

  const [touchMode, setTouchMode] = useState<boolean>(() => detectTouchControlsDefault());
  const [attackPressed, setAttackPressed] = useState(false);

  const joyRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const joyActiveId = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth <= 960) {
        setTouchMode(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') onToggleMute();
      if (e.code === 'KeyP' || e.code === 'Escape') onPause();
      if (e.code === 'KeyR' && e.shiftKey) onRestart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onToggleMute, onPause, onRestart]);

  // Clear stuck touch inputs if switching mode or unmounting
  useEffect(() => {
    return () => {
      onJoystick(0, 0);
      onAttackHold(false);
    };
  }, [onJoystick, onAttackHold]);

  const updateJoy = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    const nx = dx / maxR;
    const ny = dy / maxR;
    // Small deadzone for clean neutral stop
    if (Math.hypot(nx, ny) < 0.14) {
      onJoystick(0, 0);
    } else {
      onJoystick(nx, ny);
    }
  };

  const resetJoy = () => {
    joyActiveId.current = null;
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const renderSkillArcButton = (slot: 0 | 1 | 2, className: string) => {
    const sk = cls.skills[slot];
    const cdPct = hud.skillCooldowns[slot];
    const cdSec = hud.skillCooldownSecs[slot];
    const notEnoughSp = hud.sp < sk.spCost;

    return (
      <button
        key={sk.id}
        type="button"
        tabIndex={-1}
        aria-label={`${sk.nameTh} ใช้ ${sk.spCost} SP`}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSkill(slot);
        }}
        onClick={(e) => e.currentTarget.blur()}
        className={`relative rounded-full border-[2.5px] flex flex-col items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.55)] active:scale-90 transition-transform touch-none overflow-hidden cursor-pointer ${
          notEnoughSp ? 'opacity-55' : ''
        } ${className}`}
        style={{
          backgroundColor: 'rgba(26, 21, 17, 0.9)',
          borderColor: sk.accentColor,
          color: '#fff4d6',
        }}
      >
        <span style={{ color: sk.accentColor }}>
          {renderSkillIcon(sk.iconType, 'w-5 h-5')}
        </span>
        <span className="text-[9px] font-bold leading-tight mt-0.5 whitespace-nowrap">
          {SHORT_SKILL_LABELS[sk.id] ?? sk.nameTh}
        </span>
        <span className="text-[8px] font-mono-num text-[#ffd666] leading-none">
          {sk.spCost}SP
        </span>

        {cdPct > 0.01 && (
          <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num font-bold text-sm text-white">
            {cdSec.toFixed(1)}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Compact RPG Character Vitality & Resource Plate */}
        <div className="rpg-panel rounded-xl px-2.5 py-1 sm:px-3 sm:py-1.5 w-[166px] sm:w-[218px] pointer-events-auto">
          <div className="flex items-center justify-between gap-1.5 mb-1">
            <span className="font-bold text-[11px] sm:text-sm text-[#fff2cc] truncate">
              {hud.playerName}
            </span>
            <span className="text-[10px] sm:text-[11px] font-medium shrink-0" style={{ color: cls.accentColor }}>
              {cls.nameTh}
            </span>
          </div>

          {/* HP Bar with delayed damage ghost trail */}
          <div className="mb-1">
            <div className="flex justify-between text-[9px] sm:text-[10px] font-mono-num text-[#ffd6d6] leading-none mb-0.5">
              <span>HP</span>
              <span>
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="relative h-2 sm:h-2.5 rounded bg-[#2b1717] overflow-hidden border border-[#592c2c]">
              <div
                className="absolute inset-y-0 left-0 bg-[#ffe0b8] transition-[width] duration-150"
                style={{ width: `${hpGhostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#d9363e] to-[#ff6b57]"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* SP / Stamina (ค่าแรง) */}
          <div className="mb-1">
            <div className="flex justify-between text-[9px] sm:text-[10px] font-mono-num text-[#ffe6a8] leading-none mb-0.5">
              <span>ค่าแรง (SP)</span>
              <span>
                {hud.sp}/{hud.maxSp}
              </span>
            </div>
            <div className="h-1.5 sm:h-2 rounded bg-[#2b2214] overflow-hidden border border-[#594624]">
              <div
                className="h-full bg-gradient-to-r from-[#d99521] to-[#ffde66]"
                style={{ width: `${spPct}%` }}
              />
            </div>
          </div>

          {/* Shield Bar (โล่ลดดาเมจ) */}
          <div className="mb-1">
            <div className="flex justify-between text-[9px] sm:text-[10px] font-mono-num text-[#b8ecff] leading-none mb-0.5">
              <span>โล่{hud.shieldBuffActive ? ' (ลด)' : ''}</span>
              <span>{hud.shield}</span>
            </div>
            <div className="h-1.5 sm:h-2 rounded bg-[#152430] overflow-hidden border border-[#2c526e]">
              <div
                className="h-full bg-gradient-to-r from-[#349cd9] to-[#7ce3ff]"
                style={{ width: `${shieldPct}%` }}
              />
            </div>
          </div>

          {/* Keys & Gold Row */}
          <div className="flex items-center justify-between pt-0.5 border-t border-[#423424] text-[10px] sm:text-xs font-mono-num">
            <div className="flex items-center gap-1 text-[#ffe066]">
              <KeyRound className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>
                {hud.keysFound}/{hud.keysTotal}
              </span>
              {hud.portalOpen && (
                <span className="text-[9px] text-[#7cf7d0] ml-0.5 font-sans">เปิด!</span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[#ffd466]">
              <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>{hud.coinsInRun}G</span>
            </div>
          </div>
        </div>

        {/* Top-Center: Stage, Biome, Timer & Boss HP */}
        <div className="flex flex-col items-center gap-1">
          <div className="rpg-panel rounded-xl px-2.5 sm:px-4 py-1 sm:py-1.5 text-center">
            <div className="text-[9px] sm:text-[10px] text-[#cbb58a] leading-none whitespace-nowrap">
              ด่าน {hud.stage} · {hud.themeLabelTh}
            </div>
            <div
              className={`font-mono-num font-bold text-base sm:text-xl leading-tight ${
                hud.timeRemaining <= 20 ? 'text-[#ff6b5c]' : 'text-[#fff4d4]'
              }`}
            >
              {formatTimer(hud.timeRemaining)}
            </div>
          </div>

          {/* Boss HP Bar */}
          {hud.bossNameTh && (
            <div className="rpg-panel rounded-lg px-2.5 py-1 w-[150px] sm:w-[300px] border-[#b83232]">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-[#ffccc7] mb-0.5">
                <span className="truncate">{hud.bossNameTh}</span>
                <span className="font-mono-num ml-1 shrink-0">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2 rounded bg-[#2b0f12] overflow-hidden border border-[#732127]">
                <div
                  className="h-full bg-gradient-to-r from-[#b81d2a] via-[#e83c3c] to-[#ff7d4d]"
                  style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Utility Icons (with Touch Controls toggle!) & Minimap */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label={touchMode ? 'ซ่อนปุ่มสัมผัสมือถือ' : 'แสดงปุ่มสัมผัสมือถือ'}
              title={touchMode ? 'สลับเป็นโหมดคีย์บอร์ด' : 'เปิดปุ่มเดิน/โจมตีมือถือ'}
              onClick={(e) => {
                setTouchMode((v) => {
                  const next = !v;
                  if (!next) {
                    resetJoy();
                    onAttackHold(false);
                  }
                  return next;
                });
                e.currentTarget.blur();
              }}
              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-2 transition-colors ${
                touchMode
                  ? 'bg-[#c98b2c] border-[#ffe394] text-[#1f1305]'
                  : 'rpg-btn-secondary text-[#e6d5b3]'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              onClick={(e) => {
                onToggleMute();
                e.currentTarget.blur();
              }}
              className="rpg-btn-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#ff8a7a]" /> : <Volume2 className="w-4 h-4 text-[#ffd97d]" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="เริ่มด่านใหม่"
              onClick={(e) => {
                onRestart();
                e.currentTarget.blur();
              }}
              className="rpg-btn-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="พักเกม"
              onClick={(e) => {
                onPause();
                e.currentTarget.blur();
              }}
              className="rpg-btn-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Live Minimap Canvas (now visible on mobile too!) */}
          <div className="rpg-panel rounded-lg p-1 pointer-events-none">
            <canvas
              ref={onMinimapRef}
              width={124}
              height={96}
              className="block rounded pixelated w-[86px] h-[66px] sm:w-[124px] sm:h-[96px]"
              aria-label="มินิแมพ"
            />
          </div>
        </div>
      </div>

      {/* Bottom Controls Area */}
      {touchMode ? (
        /* Authentic Mobile ARPG Thumb Controls (works in BOTH Portrait & Landscape phones/tablets!) */
        <div className="flex items-end justify-between gap-2 pb-1 sm:pb-2 px-1 sm:px-3">
          {/* Left Thumb: Large Ergonomic Analog Joystick + Directional Arrows */}
          <div className="flex flex-col items-start gap-1.5">
            <div
              ref={joyRef}
              role="application"
              aria-label="ปุ่มควบคุมทิศทางเดิน"
              className="pointer-events-auto relative w-[124px] h-[124px] sm:w-[138px] sm:h-[138px] rounded-full bg-[#1a1510]/65 border-[3px] border-[#c49a52]/80 shadow-[0_8px_22px_rgba(0,0,0,0.55)] touch-none flex items-center justify-center select-none"
              onPointerDown={(e) => {
                e.stopPropagation();
                joyActiveId.current = e.pointerId;
                setJoyActive(true);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateJoy(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyActiveId.current === e.pointerId) {
                  e.stopPropagation();
                  updateJoy(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (joyActiveId.current === e.pointerId) {
                  resetJoy();
                }
              }}
              onPointerCancel={resetJoy}
            >
              {/* Subtle directional guide arrows */}
              <ChevronUp className="absolute top-1.5 left-1/2 -translate-x-1/2 w-5 h-5 text-[#ffe6a3]/75 pointer-events-none" />
              <ChevronDown className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 text-[#ffe6a3]/75 pointer-events-none" />
              <ChevronLeft className="absolute left-1.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#ffe6a3]/75 pointer-events-none" />
              <ChevronRight className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#ffe6a3]/75 pointer-events-none" />

              {/* Inner ring */}
              <div className="absolute inset-5 rounded-full border border-[#d6b06b]/25 pointer-events-none" />

              {/* Movable Golden Thumb Knob */}
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-[#fff3bf] shadow-[0_4px_12px_rgba(0,0,0,0.55)] pointer-events-none transition-transform duration-75 ${
                  joyActive
                    ? 'bg-gradient-to-b from-[#ffdf75] to-[#d48b1c] scale-105'
                    : 'bg-gradient-to-b from-[#e8b84d]/95 to-[#b8761a]/95'
                }`}
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>

            <span className="text-[10px] sm:text-[11px] font-medium text-[#f2e4c4]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ml-1">
              ©itsmekorn2026
            </span>
          </div>

          {/* Right Thumb: ARPG Fan Arc — Big Holdable Attack + Dash + 3 Large Skill Circles */}
          <div className="pointer-events-auto relative w-[200px] h-[168px] sm:w-[228px] sm:h-[188px] shrink-0 select-none">
            {/* Skill 1 (Top-Left of Arc) */}
            <div className="absolute left-[14px] bottom-[96px] sm:left-[18px] sm:bottom-[108px]">
              {renderSkillArcButton(0, 'w-[58px] h-[58px] sm:w-[64px] sm:h-[64px]')}
            </div>

            {/* Skill 2 (Top-Center of Arc) */}
            <div className="absolute left-[78px] bottom-[106px] sm:left-[88px] sm:bottom-[120px]">
              {renderSkillArcButton(1, 'w-[58px] h-[58px] sm:w-[64px] sm:h-[64px]')}
            </div>

            {/* Skill 3 (Far-Right Top) */}
            <div className="absolute right-[2px] bottom-[92px] sm:right-[4px] sm:bottom-[104px]">
              {renderSkillArcButton(2, 'w-[58px] h-[58px] sm:w-[64px] sm:h-[64px]')}
            </div>

            {/* Dash Button (Bottom-Left beside Attack) */}
            <button
              type="button"
              tabIndex={-1}
              aria-label="แดชหลบหลีก"
              onPointerDown={(e) => {
                e.stopPropagation();
                onDash();
              }}
              onClick={(e) => e.currentTarget.blur()}
              className="absolute left-[26px] bottom-[18px] sm:left-[34px] sm:bottom-[20px] w-[60px] h-[60px] sm:w-[66px] sm:h-[66px] rounded-full bg-[#1a3342]/92 border-[2.5px] border-[#6ed4ff] shadow-[0_4px_14px_rgba(0,0,0,0.55)] flex flex-col items-center justify-center text-[#c9f3ff] active:scale-90 transition-transform touch-none overflow-hidden cursor-pointer"
            >
              <Wind className="w-6 h-6" />
              <span className="text-[10px] font-bold leading-none mt-0.5">แดช</span>
              {hud.dashCooldownPct > 0.05 && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/65"
                  style={{ height: `${hud.dashCooldownPct * 100}%` }}
                />
              )}
            </button>

            {/* Primary Big Attack Button (Press-and-Hold continuous!) */}
            <button
              type="button"
              tabIndex={-1}
              aria-label="โจมตี (กดค้างได้)"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                setAttackPressed(true);
                onAttackHold(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setAttackPressed(false);
                onAttackHold(false);
              }}
              onPointerCancel={() => {
                setAttackPressed(false);
                onAttackHold(false);
              }}
              className={`absolute right-[6px] bottom-[6px] sm:right-[8px] sm:bottom-[6px] w-[78px] h-[78px] sm:w-[86px] sm:h-[86px] rounded-full border-[3px] border-[#fff0b3] shadow-[0_6px_20px_rgba(0,0,0,0.62)] flex flex-col items-center justify-center text-[#241304] touch-none overflow-hidden cursor-pointer transition-transform ${
                attackPressed
                  ? 'bg-gradient-to-b from-[#ffdf73] to-[#cc7a18] scale-92'
                  : 'bg-gradient-to-b from-[#f0be4d] to-[#c47a1b]'
              }`}
            >
              <Sword className="w-8 h-8" />
              <span className="text-[11px] font-display font-bold leading-none mt-0.5">โจมตี</span>
              {hud.attackCooldownPct > 0.08 && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/35 pointer-events-none"
                  style={{ height: `${hud.attackCooldownPct * 100}%` }}
                />
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Desktop Compact Skill Dock */
        <div className="flex items-end justify-between gap-2 relative">
          <span className="text-[11px] font-medium text-[#f2e4c4]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            ©itsmekorn2026
          </span>

          <div className="rpg-panel rounded-xl px-2 py-1.5 flex items-center gap-2 pointer-events-auto mx-auto">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                onAttack();
                e.currentTarget.blur();
              }}
              aria-label="โจมตีปกติ"
              className="relative w-12 h-12 rounded-lg bg-[#38271b] border-2 border-[#d49d44] flex flex-col items-center justify-center text-[#ffe6a6] cursor-pointer active:scale-95 overflow-hidden"
            >
              <Sword className="w-5 h-5" />
              <span className="text-[9px] font-mono-num leading-none mt-0.5">J</span>
              {hud.attackCooldownPct > 0.05 && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/55"
                  style={{ height: `${hud.attackCooldownPct * 100}%` }}
                />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                onDash();
                e.currentTarget.blur();
              }}
              aria-label="แดชหลบหลีก"
              className="relative w-12 h-12 rounded-lg bg-[#1d2e38] border-2 border-[#64bde0] flex flex-col items-center justify-center text-[#c2f0ff] cursor-pointer active:scale-95 overflow-hidden"
            >
              <Wind className="w-5 h-5" />
              <span className="text-[9px] font-mono-num leading-none mt-0.5">SPC</span>
              {hud.dashCooldownPct > 0.05 && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-black/60"
                  style={{ height: `${hud.dashCooldownPct * 100}%` }}
                />
              )}
            </button>

            {cls.skills.map((sk, idx) => {
              const slot = idx as 0 | 1 | 2;
              const cdPct = hud.skillCooldowns[slot];
              const cdSec = hud.skillCooldownSecs[slot];
              const notEnoughSp = hud.sp < sk.spCost;

              return (
                <button
                  key={sk.id}
                  type="button"
                  tabIndex={-1}
                  title={`${sk.nameTh} — ${sk.descTh}`}
                  aria-label={`${sk.nameTh} กด ${sk.keyLabel}`}
                  onClick={(e) => {
                    onSkill(slot);
                    e.currentTarget.blur();
                  }}
                  className={`relative w-[108px] h-12 rounded-lg border-2 flex flex-col items-center justify-center px-1.5 cursor-pointer active:scale-95 overflow-hidden ${
                    notEnoughSp ? 'opacity-60' : ''
                  }`}
                  style={{
                    backgroundColor: '#241e19',
                    borderColor: sk.accentColor,
                  }}
                >
                  <span className="text-[10px] font-bold text-[#fff5dc] truncate max-w-full leading-tight">
                    {sk.nameTh}
                  </span>
                  <span className="text-[9px] font-mono-num text-[#ffd666] leading-none mt-0.5">
                    [{sk.keyLabel}] · {sk.spCost}SP
                  </span>

                  {cdPct > 0.01 && (
                    <div className="absolute inset-0 bg-black/72 flex items-center justify-center font-mono-num font-bold text-xs text-white">
                      {cdSec.toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 min-w-[90px] justify-end">
            {hud.shieldBuffActive && (
              <div className="rpg-panel px-2.5 py-1 rounded-lg flex items-center gap-1 text-xs text-[#8fe8ff] font-semibold">
                <Shield className="w-3.5 h-3.5" />
                <span>ลดดาเมจ</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
