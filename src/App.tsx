import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterModal } from './components/CharacterModal';
import { GameHUD } from './components/GameHUD';
import { ShopModal } from './components/ShopModal';
import { StageSelectModal } from './components/StageSelectModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { TrophyRoomModal } from './components/TrophyRoomModal';
import { AchievementDef, applyRunAndEvaluateAchievements } from './game/achievements';
import { gameAudio } from './game/audio';
import { DEFAULT_PROFILE } from './game/catalog';
import { MazeGameEngine } from './game/engine';
import { GameScreen, HudSnapshot, PlayerProfile, RunSummary, ThemeId } from './game/types';

const STORAGE_KEY = 'survive_in_the_maze_profile_v1';

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      ownedOutfits: Array.isArray(parsed.ownedOutfits) ? parsed.ownedOutfits : DEFAULT_PROFILE.ownedOutfits,
      ownedWeaponSkins: Array.isArray(parsed.ownedWeaponSkins) ? parsed.ownedWeaponSkins : DEFAULT_PROFILE.ownedWeaponSkins,
      stageStars: parsed.stageStars ?? {},
      stageBestTime: parsed.stageBestTime ?? {},
      defeatedBossThemes: Array.isArray(parsed.defeatedBossThemes) ? parsed.defeatedBossThemes : [],
      clearedThemes: Array.isArray(parsed.clearedThemes) ? parsed.clearedThemes : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

type ActiveModal = 'none' | 'stages' | 'customize' | 'shop' | 'trophies';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [screen, setScreen] = useState<GameScreen>('title');
  const [modal, setModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementDef[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MazeGameEngine | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const updateProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    profileRef.current = next;
    engineRef.current?.updateProfile(next);
    gameAudio.setMuted(next.muted);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  // Mount Canvas2D simulation engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    gameAudio.setMuted(profileRef.current.muted);
    const engine = new MazeGameEngine(canvas, profileRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onScreenChange: (s) => setScreen(s),
      onRunEnd: (summary) => {
        setRunSummary(summary);
        const outcome = applyRunAndEvaluateAchievements(profileRef.current, summary);
        setNewlyUnlocked(outcome.newlyUnlocked);
        updateProfile(outcome.profile);
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const stageParam = Number(params.get('stage')) || 1;
      const themeParam = (params.get('theme') as ThemeId | null) ?? undefined;
      engine.loadStage(Math.max(1, Math.min(50, stageParam)), themeParam, true);
    } else {
      document.body.dataset.state = 'title';
      gameAudio.startMusic('title');
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
      gameAudio.stopMusicLoop();
    };
  }, [updateProfile]);

  const handleStartRandomNext = useCallback(() => {
    gameAudio.unlock();
    const targetStage = Math.max(1, Math.min(50, profileRef.current.highestUnlockedStage));
    setModal('none');
    setNewlyUnlocked([]);
    setRunSummary(null);
    engineRef.current?.loadStage(targetStage, undefined, true);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const handleSelectStage = useCallback((stage: number, forcedTheme?: ThemeId) => {
    gameAudio.unlock();
    setModal('none');
    setNewlyUnlocked([]);
    setRunSummary(null);
    engineRef.current?.loadStage(stage, forcedTheme, true);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const handleToggleMute = useCallback(() => {
    gameAudio.unlock();
    updateProfile({ ...profileRef.current, muted: !profileRef.current.muted });
  }, [updateProfile]);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (screen === 'playing') engine.setScreen('paused');
    else if (screen === 'paused') engine.setScreen('playing');
  }, [screen]);

  const handleMinimapRef = useCallback((el: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(el);
  }, []);

  // Enter / Space starts immediately from title screen when no modal is open
  useEffect(() => {
    if (screen !== 'title' || modal !== 'none') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStartRandomNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, modal, handleStartRandomNext]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#12141a]">
      {/* Isolated full-viewport game canvas */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full touch-none cursor-crosshair"
        aria-label="พื้นที่เล่นเกมเขาวงกต Survive in the Maze"
      />

      {/* Title Cover Screen */}
      {screen === 'title' && (
        <TitleScreen
          profile={profile}
          onStart={handleStartRandomNext}
          onOpenStages={() => setModal('stages')}
          onOpenCustomize={() => setModal('customize')}
          onOpenShop={() => setModal('shop')}
          onOpenTrophies={() => setModal('trophies')}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Gameplay HUD */}
      {(screen === 'playing' || screen === 'paused') && hud && (
        <GameHUD
          hud={hud}
          muted={profile.muted}
          onMinimapRef={handleMinimapRef}
          onToggleMute={handleToggleMute}
          onPause={handlePauseToggle}
          onRestart={() => engineRef.current?.restartStage()}
          onAttack={() => engineRef.current?.triggerAttack()}
          onAttackHold={(held) => engineRef.current?.setTouchAttackHeld(held)}
          onDash={() => engineRef.current?.triggerDash()}
          onSkill={(slot) => engineRef.current?.triggerSkill(slot)}
          onJoystick={(nx, ny) => engineRef.current?.setTouchJoystick(nx, ny)}
        />
      )}

      {/* Status Modals (Pause / Victory / Defeat) */}
      <StatusModal
        screen={screen}
        summary={runSummary}
        newlyUnlocked={newlyUnlocked}
        onResume={() => engineRef.current?.setScreen('playing')}
        onRestart={() => {
          setNewlyUnlocked([]);
          engineRef.current?.restartStage();
        }}
        onNextStage={() => {
          setNewlyUnlocked([]);
          engineRef.current?.nextStage();
        }}
        onOpenTrophies={() => setModal('trophies')}
        onGoTitle={() => {
          setModal('none');
          engineRef.current?.setScreen('title');
        }}
      />

      {/* Menu Modals */}
      {modal === 'stages' && (
        <StageSelectModal
          profile={profile}
          onSelectStage={handleSelectStage}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'customize' && (
        <CharacterModal
          profile={profile}
          onChange={updateProfile}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'shop' && (
        <ShopModal
          profile={profile}
          onChange={updateProfile}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'trophies' && (
        <TrophyRoomModal
          profile={profile}
          onChange={updateProfile}
          onClose={() => setModal('none')}
        />
      )}
    </main>
  );
}
