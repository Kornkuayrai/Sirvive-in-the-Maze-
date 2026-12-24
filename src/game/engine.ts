import { gameAudio } from './audio';
import {
  CLASS_DEFS,
  getOutfitById,
  getWeaponSkinById,
  THEME_PALETTES,
} from './catalog';
import {
  applyDamageWithShield,
  buildStageConfig,
  calculateRunReward,
  calculateStarRating,
  generateMaze,
  GeneratedMaze,
} from './mazeLogic';
import { drawHero, drawMonster } from './spriteRenderer';
import {
  Direction,
  GameScreen,
  HudSnapshot,
  MonsterAIPolicy,
  MonsterSpecies,
  PlayerProfile,
  RunSummary,
  StageConfig,
  ThemeId,
} from './types';
import {
  bakeStaticMazeFloor,
  bakeWallStamp,
  drawExitPortal,
  drawLantern,
  drawPickup,
  drawTrap,
  drawWeatherOverlay,
  PickupState,
  TILE_SIZE,
  TrapState,
} from './worldRenderer';

interface EnemyEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  species: MonsterSpecies;
  ai: MonsterAIPolicy;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  facingLeft: boolean;
  walkPhase: number;
  hitFlashTimer: number;
  frozenTimer: number;
  poisonTimer: number;
  poisonTick: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphAngle: number;
  chargeTimer: number;
  koTimer: number; // 0 = alive, >0 dying animation
  hasToken: boolean;
  orbitSign: number;
  bossPattern: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  damage: number;
  radius: number;
  color: string;
  life: number;
  pierce: number;
  hitIds: Set<number>;
  aoeRadius: number;
  poison: boolean;
  kind: 'arrow' | 'fireball' | 'dagger' | 'orb' | 'rock';
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Afterimage {
  x: number;
  y: number;
  dir: Direction;
  life: number;
  color: string;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRunEnd: (summary: RunSummary) => void;
  onScreenChange: (screen: GameScreen) => void;
}

const PARTICLE_POOL_SIZE = 220;

export class MazeGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private callbacks: EngineCallbacks;
  private profile: PlayerProfile;

  private rafId: number | null = null;
  private lastTs = 0;
  private simTime = 0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver | null = null;
  private viewW = 1280;
  private viewH = 720;

  private screen: GameScreen = 'title';
  private config: StageConfig = buildStageConfig(1);
  private maze!: GeneratedMaze;
  private floorCache: HTMLCanvasElement | null = null;
  private wallStamp: HTMLCanvasElement | null = null;

  // Player state
  private px = 120;
  private py = 120;
  private pvx = 0;
  private pvy = 0;
  private dir: Direction = 'down';
  private aimAngle = 0;
  private walkPhase = 0;
  private hp = 120;
  private maxHp = 120;
  private hpGhost = 120;
  private sp = 100;
  private maxSp = 100;
  private shield = 20;
  private maxShield = 100;
  private invulnTimer = 0;
  private hitFlashTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 1;
  private dashDirY = 0;
  private attackCooldown = 0;
  private attackAnim = 0;
  private skillCooldowns: [number, number, number] = [0, 0, 0];
  private shieldBuffTimer = 0;
  private windStepTimer = 0;
  private cloakTimer = 0;

  // Run telemetry
  private timeRemaining = 120;
  private elapsedRunTime = 0;
  private keysFound = 0;
  private coinsInRun = 0;
  private kills = 0;
  private damageTaken = 0;
  private bossDefeated = false;
  private endDelayTimer = 0;
  private pendingVictory: boolean | null = null;
  private pendingTimeout = false;

  // Camera & Juice
  private camX = 120;
  private camY = 120;
  private trauma = 0;
  private hitstopTimer = 0;
  private freezeEndTriggered = false;

  // Entities
  private enemies: EnemyEntity[] = [];
  private traps: TrapState[] = [];
  private pickups: PickupState[] = [];
  private projectiles: Projectile[] = [];
  private floatTexts: FloatingText[] = [];
  private afterimages: Afterimage[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;
  private nextId = 1;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private pointerWorldX = 0;
  private pointerWorldY = 0;
  private pointerActive = false;
  private attackHeld = false;
  private attackBuffer = 0;
  private dashBuffer = 0;
  private lastEarnedStars = 0;
  private lastEarnedCoins = 0;
  private lastClearTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    profile: PlayerProfile,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D not supported');
    this.ctx = context;
    this.profile = profile;
    this.callbacks = callbacks;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 3,
        color: '#fff',
      });
    }

    this.loadStage(1, undefined, false);
    this.bindEvents();
    this.startLoop();
  }

  public setMinimapCanvas(el: HTMLCanvasElement | null): void {
    this.minimapCanvas = el;
  }

  public updateProfile(profile: PlayerProfile): void {
    this.profile = profile;
    if (this.screen === 'playing') {
      const def = CLASS_DEFS[profile.classId];
      this.maxHp = def.maxHp;
      this.maxSp = def.maxSp;
      this.hp = Math.min(this.hp, this.maxHp);
      this.sp = Math.min(this.sp, this.maxSp);
      this.emitHud();
    }
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    document.body.dataset.state =
      screen === 'victory' || screen === 'defeat' ? 'gameover' : screen;
    gameAudio.setPaused(screen === 'paused');
    if (screen === 'playing') {
      this.keys.clear();
      this.attackHeld = false;
      gameAudio.unlock();
      gameAudio.startMusic(this.config.theme);
    } else if (screen === 'title') {
      this.keys.clear();
      this.attackHeld = false;
      gameAudio.startMusic('title');
    }
    this.callbacks.onScreenChange(screen);
    this.emitHud();
  }

  public loadStage(stage: number, forcedTheme?: ThemeId, startImmediately = true): void {
    const seed = Math.floor(Math.random() * 999999) + stage * 1337;
    this.config = buildStageConfig(stage, forcedTheme);
    this.maze = generateMaze(this.config, seed);
    const bakePalette = THEME_PALETTES[this.config.theme];
    if (typeof document !== 'undefined') {
      this.floorCache = bakeStaticMazeFloor(this.maze, bakePalette);
      this.wallStamp = bakeWallStamp(bakePalette);
    }

    const def = CLASS_DEFS[this.profile.classId];
    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.hpGhost = def.maxHp;
    this.maxSp = def.maxSp;
    this.sp = def.maxSp;
    this.shield = 25;
    this.maxShield = 100;
    this.invulnTimer = 0.8;
    this.hitFlashTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.attackCooldown = 0;
    this.attackAnim = 0;
    this.skillCooldowns = [0, 0, 0];
    this.shieldBuffTimer = 0;
    this.windStepTimer = 0;
    this.cloakTimer = 0;

    this.px = (this.maze.spawn.col + 0.5) * TILE_SIZE;
    this.py = (this.maze.spawn.row + 0.5) * TILE_SIZE;
    this.camX = this.px;
    this.camY = this.py;
    this.pvx = 0;
    this.pvy = 0;
    this.dir = 'right';
    this.aimAngle = 0;

    this.timeRemaining = this.config.timeLimitSec;
    this.elapsedRunTime = 0;
    this.keysFound = 0;
    this.coinsInRun = 0;
    this.kills = 0;
    this.damageTaken = 0;
    this.bossDefeated = false;
    this.endDelayTimer = 0;
    this.pendingVictory = null;
    this.pendingTimeout = false;
    this.freezeEndTriggered = false;
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.lastEarnedStars = 0;
    this.lastEarnedCoins = 0;
    this.lastClearTime = 0;

    this.projectiles = [];
    this.floatTexts = [];
    this.afterimages = [];
    this.particles.forEach((pt) => (pt.active = false));

    // Populate Pickups
    this.pickups = [];
    for (const k of this.maze.keys) {
      this.pickups.push({
        id: this.nextId++,
        x: (k.col + 0.5) * TILE_SIZE,
        y: (k.row + 0.5) * TILE_SIZE,
        kind: 'key',
        collected: false,
        bobOffset: Math.random() * 6,
      });
    }
    for (const h of this.maze.heals) {
      this.pickups.push({
        id: this.nextId++,
        x: (h.col + 0.5) * TILE_SIZE,
        y: (h.row + 0.5) * TILE_SIZE,
        kind: 'heal',
        collected: false,
        bobOffset: Math.random() * 6,
      });
    }
    for (const sh of this.maze.shields) {
      this.pickups.push({
        id: this.nextId++,
        x: (sh.col + 0.5) * TILE_SIZE,
        y: (sh.row + 0.5) * TILE_SIZE,
        kind: 'shield',
        collected: false,
        bobOffset: Math.random() * 6,
      });
    }
    for (const c of this.maze.coins) {
      this.pickups.push({
        id: this.nextId++,
        x: (c.col + 0.5) * TILE_SIZE,
        y: (c.row + 0.5) * TILE_SIZE,
        kind: 'coin',
        collected: false,
        bobOffset: Math.random() * 6,
      });
    }

    // Populate Traps matching biome theme
    const palette = THEME_PALETTES[this.config.theme];
    this.traps = this.maze.traps.map((t, idx) => ({
      x: (t.col + 0.5) * TILE_SIZE,
      y: (t.row + 0.5) * TILE_SIZE,
      kind: idx % 2 === 0 ? palette.trapPrimary : palette.trapSecondary,
      phase: Math.random() * 2.6,
      active: false,
      triggeredFlash: 0,
    }));

    // Populate Fierce Animal Monsters
    const speciesPool: Array<{ species: MonsterSpecies; ai: MonsterAIPolicy; baseHp: number; speed: number; dmg: number }> = [
      { species: 'wolf', ai: 'chaser', baseHp: 56, speed: 122, dmg: 12 },
      { species: 'tiger', ai: 'charger', baseHp: 74, speed: 112, dmg: 16 },
      { species: 'bear', ai: 'bruiser', baseHp: 108, speed: 84, dmg: 20 },
      { species: 'monkey', ai: 'kiter', baseHp: 52, speed: 108, dmg: 11 },
      { species: 'wildcat', ai: 'flanker', baseHp: 62, speed: 132, dmg: 13 },
    ];

    this.enemies = this.maze.monsterSpawns.map((sp, idx) => {
      const arch = speciesPool[idx % speciesPool.length];
      return {
        id: this.nextId++,
        x: (sp.col + 0.5) * TILE_SIZE,
        y: (sp.row + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        species: arch.species,
        ai: arch.ai,
        isBoss: false,
        hp: Math.round(arch.baseHp * this.config.enemyHpMult),
        maxHp: Math.round(arch.baseHp * this.config.enemyHpMult),
        speed: arch.speed * this.config.enemySpeedMult,
        damage: Math.round(arch.dmg * this.config.enemyDmgMult),
        radius: arch.species === 'bear' ? 20 : 15,
        facingLeft: Math.random() < 0.5,
        walkPhase: Math.random() * 6,
        hitFlashTimer: 0,
        frozenTimer: 0,
        poisonTimer: 0,
        poisonTick: 0,
        attackCooldown: 0.6 + Math.random(),
        telegraphTimer: 0,
        telegraphDuration: 0.55,
        telegraphAngle: 0,
        chargeTimer: 0,
        koTimer: 0,
        hasToken: false,
        orbitSign: idx % 2 === 0 ? 1 : -1,
        bossPattern: 0,
      };
    });

    if (this.maze.bossSpawn) {
      const bossHp = Math.round(380 * this.config.enemyHpMult);
      this.enemies.push({
        id: this.nextId++,
        x: (this.maze.bossSpawn.col + 0.5) * TILE_SIZE,
        y: (this.maze.bossSpawn.row + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        species: palette.bossSpecies,
        ai: 'bruiser',
        isBoss: true,
        hp: bossHp,
        maxHp: bossHp,
        speed: 96 * this.config.enemySpeedMult,
        damage: Math.round(24 * this.config.enemyDmgMult),
        radius: 28,
        facingLeft: true,
        walkPhase: 0,
        hitFlashTimer: 0,
        frozenTimer: 0,
        poisonTimer: 0,
        poisonTick: 0,
        attackCooldown: 1.4,
        telegraphTimer: 0,
        telegraphDuration: 0.72,
        telegraphAngle: 0,
        chargeTimer: 0,
        koTimer: 0,
        hasToken: false,
        orbitSign: 1,
        bossPattern: 0,
      });
    }

    if (startImmediately) {
      this.setScreen('playing');
      if (this.config.isBossStage) {
        gameAudio.playBossRoar();
      }
    } else {
      this.emitHud();
    }
  }

  public restartStage(): void {
    this.loadStage(this.config.stage, this.config.theme, true);
  }

  public nextStage(): void {
    const next = Math.min(50, this.config.stage + 1);
    this.loadStage(next, undefined, true);
  }

  public triggerAttack(): void {
    this.attackBuffer = 0.14;
  }

  public triggerDash(): void {
    this.dashBuffer = 0.14;
  }

  public triggerSkill(slot: 0 | 1 | 2): void {
    if (this.screen !== 'playing' || this.freezeEndTriggered) return;
    const def = CLASS_DEFS[this.profile.classId];
    const skill = def.skills[slot];
    if (this.skillCooldowns[slot] > 0 || this.sp < skill.spCost) return;

    this.sp -= skill.spCost;
    this.skillCooldowns[slot] = skill.cooldown;
    gameAudio.playSkill(skill.iconType);

    const wSkin = getWeaponSkinById(this.profile.equippedWeaponSkin);
    const dmgMult = 1 + wSkin.bonusDamagePct / 100;
    const baseDmg = def.attackDamage * dmgMult;
    const dirX = Math.cos(this.aimAngle);
    const dirY = Math.sin(this.aimAngle);

    if (skill.id === 'bash_wave') {
      this.attackAnim = 0.28;
      this.spawnBurst(this.px + dirX * 26, this.py - 12 + dirY * 26, skill.accentColor, 14, 140);
      this.damageEnemiesInCone(dirX, dirY, 128, Math.PI * 0.72, baseDmg * 2.1, 210);
      this.trauma = Math.min(1, this.trauma + 0.25);
    } else if (skill.id === 'magnum_spin') {
      this.attackAnim = 0.35;
      this.spawnBurst(this.px, this.py - 10, '#ff8552', 24, 180);
      this.damageEnemiesInRadius(this.px, this.py, 108, baseDmg * 2.0, 240);
      this.trauma = Math.min(1, this.trauma + 0.32);
    } else if (skill.id === 'iron_aegis') {
      this.shield = Math.min(this.maxShield, this.shield + 60);
      this.shieldBuffTimer = 4.5;
      this.spawnFloatText(this.px, this.py - 38, '+60 โล่ศักดิ์สิทธิ์!', '#8ce6ff', 1.15);
      this.spawnBurst(this.px, this.py - 14, '#7cdfff', 18, 120);
    } else if (skill.id === 'piercing_arrow') {
      this.projectiles.push({
        x: this.px + dirX * 16,
        y: this.py - 12 + dirY * 16,
        vx: dirX * 520,
        vy: dirY * 520,
        fromPlayer: true,
        damage: baseDmg * 2.2,
        radius: 8,
        color: '#9aff66',
        life: 0.9,
        pierce: 4,
        hitIds: new Set(),
        aoeRadius: 0,
        poison: false,
        kind: 'arrow',
      });
    } else if (skill.id === 'arrow_shower') {
      for (let i = -2; i <= 2; i++) {
        const ang = this.aimAngle + i * 0.22;
        this.projectiles.push({
          x: this.px + Math.cos(ang) * 14,
          y: this.py - 12 + Math.sin(ang) * 14,
          vx: Math.cos(ang) * 410,
          vy: Math.sin(ang) * 410,
          fromPlayer: true,
          damage: baseDmg * 1.15,
          radius: 7,
          color: '#ffe066',
          life: 0.72,
          pierce: 1,
          hitIds: new Set(),
          aoeRadius: 0,
          poison: false,
          kind: 'arrow',
        });
      }
    } else if (skill.id === 'wind_step') {
      this.windStepTimer = 4.0;
      this.invulnTimer = Math.max(this.invulnTimer, 0.7);
      this.spawnFloatText(this.px, this.py - 38, 'ก้าวสายลม!', '#8affdf', 1.1);
      this.spawnBurst(this.px, this.py - 10, '#96ffea', 16, 130);
    } else if (skill.id === 'firebolt') {
      this.projectiles.push({
        x: this.px + dirX * 16,
        y: this.py - 12 + dirY * 16,
        vx: dirX * 360,
        vy: dirY * 360,
        fromPlayer: true,
        damage: baseDmg * 2.4,
        radius: 11,
        color: '#ff6e24',
        life: 0.95,
        pierce: 0,
        hitIds: new Set(),
        aoeRadius: 84,
        poison: false,
        kind: 'fireball',
      });
    } else if (skill.id === 'frost_nova') {
      this.spawnBurst(this.px, this.py - 10, '#96ebff', 28, 190);
      this.damageEnemiesInRadius(this.px, this.py, 128, baseDmg * 1.5, 130, 3.2);
      this.spawnFloatText(this.px, this.py - 40, 'แช่แข็ง!', '#aef0ff', 1.15);
    } else if (skill.id === 'sanctuary') {
      this.hp = Math.min(this.maxHp, this.hp + 48);
      this.spawnBurst(this.px, this.py - 12, '#ffe873', 22, 130);
      this.damageEnemiesInRadius(this.px, this.py, 92, baseDmg * 0.9, 210);
      this.spawnFloatText(this.px, this.py - 38, '+48 HP', '#8aff94', 1.2);
    } else if (skill.id === 'sonic_fang') {
      this.px = this.moveWithWallSlide(this.px, this.py, dirX * 64, dirY * 64).x;
      this.py = this.moveWithWallSlide(this.px, this.py, 0, 0).y;
      this.damageEnemiesInCone(dirX, dirY, 92, Math.PI * 0.8, baseDmg * 2.3, 140);
      this.spawnBurst(this.px, this.py - 12, '#d88aff', 18, 160);
      this.afterimages.push({ x: this.px, y: this.py, dir: this.dir, life: 0.28, color: '#c46bff' });
    } else if (skill.id === 'venom_star') {
      for (let i = -1; i <= 1; i++) {
        const ang = this.aimAngle + i * 0.26;
        this.projectiles.push({
          x: this.px + Math.cos(ang) * 14,
          y: this.py - 12 + Math.sin(ang) * 14,
          vx: Math.cos(ang) * 420,
          vy: Math.sin(ang) * 420,
          fromPlayer: true,
          damage: baseDmg * 1.15,
          radius: 7,
          color: '#73ff66',
          life: 0.72,
          pierce: 1,
          hitIds: new Set(),
          aoeRadius: 0,
          poison: true,
          kind: 'dagger',
        });
      }
    } else if (skill.id === 'shadow_cloak') {
      this.cloakTimer = 3.6;
      this.spawnFloatText(this.px, this.py - 38, 'พรางตัวเงา!', '#d4a6ff', 1.12);
      this.spawnBurst(this.px, this.py - 12, '#9966e0', 18, 110);
    }

    this.emitHud();
  }

  public setTouchJoystick(nx: number, ny: number): void {
    this.touchMoveX = nx;
    this.touchMoveY = ny;
  }

  public setTouchAttackHeld(held: boolean): void {
    this.attackHeld = held;
    if (held) {
      this.attackBuffer = 0.14;
    }
  }

  private bindEvents(): void {
    const onResize = () => {
      const rect = this.canvas.getBoundingClientRect();
      this.viewW = Math.max(320, Math.round(rect.width));
      this.viewH = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.viewW * dpr);
      this.canvas.height = Math.round(this.viewH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    };

    onResize();
    this.resizeObserver = new ResizeObserver(onResize);
    this.resizeObserver.observe(this.canvas);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleWindowBlur);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleWindowBlur);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
  }

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.attackHeld = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.screen !== 'playing') return;

    if (!this.keys.has(code)) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.dashBuffer = 0.14;
      } else if (code === 'KeyJ' || code === 'KeyZ' || code === 'Enter') {
        this.attackBuffer = 0.14;
        this.attackHeld = true;
      } else if (code === 'KeyQ' || code === 'Digit1') {
        this.triggerSkill(0);
      } else if (code === 'KeyE' || code === 'Digit2') {
        this.triggerSkill(1);
      } else if (code === 'KeyR' || code === 'Digit3') {
        this.triggerSkill(2);
      }
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') {
      this.attackHeld = false;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    this.pointerWorldX = sx + this.camX - this.viewW / 2;
    this.pointerWorldY = sy + this.camY - this.viewH / 2;
    this.pointerActive = true;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.screen !== 'playing' || e.button !== 0) return;
    gameAudio.unlock();
    this.handlePointerMove(e);
    this.aimAngle = Math.atan2(this.pointerWorldY - this.py, this.pointerWorldX - this.px);
    this.attackBuffer = 0.14;
    this.attackHeld = true;
  };

  private handlePointerUp = (): void => {
    this.attackHeld = false;
  };

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = Math.max(0, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      if (this.screen !== 'title') {
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.simTime += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.screen !== 'playing') {
      return;
    }

    // Delayed end transition for final hit beat
    if (this.freezeEndTriggered) {
      this.endDelayTimer -= dt;
      this.updateParticles(dt);
      this.updateFloatTexts(dt);
      if (this.endDelayTimer <= 0 && this.pendingVictory !== null) {
        const victory = this.pendingVictory;
        this.pendingVictory = null;
        this.finalizeRun(victory, this.pendingTimeout);
      }
      return;
    }

    // Sim-level hitstop (freezes entities briefly on heavy impacts while camera shake keeps ticking)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt);
      return;
    }

    // Timers
    this.elapsedRunTime += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.beginEndBeat(false, true);
      return;
    }

    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt * 3.4);
    this.attackBuffer = Math.max(0, this.attackBuffer - dt);
    this.dashBuffer = Math.max(0, this.dashBuffer - dt);
    this.shieldBuffTimer = Math.max(0, this.shieldBuffTimer - dt);
    this.windStepTimer = Math.max(0, this.windStepTimer - dt);
    this.cloakTimer = Math.max(0, this.cloakTimer - dt);

    for (let i = 0; i < 3; i++) {
      this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - dt);
    }

    // Smooth squash & stretch recovery
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    // Ghost HP trailing bar
    this.hpGhost += (this.hp - this.hpGhost) * Math.min(1, dt * 4.5);

    // Stamina regen
    this.sp = Math.min(this.maxSp, this.sp + dt * 14);

    // Player movement vector
    let ix = this.touchMoveX;
    let iy = this.touchMoveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;

    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    // Update facing direction & aim angle naturally
    if (mag > 0.1) {
      if (Math.abs(ix) > Math.abs(iy)) {
        this.dir = ix > 0 ? 'right' : 'left';
      } else {
        this.dir = iy > 0 ? 'down' : 'up';
      }
      if (!this.pointerActive || this.attackHeld === false) {
        this.aimAngle = Math.atan2(iy, ix);
      }
    }

    // Dash input
    if (this.dashBuffer > 0 && this.dashCooldown <= 0 && this.sp >= 16) {
      this.dashBuffer = 0;
      this.sp -= 16;
      this.dashTimer = 0.17;
      this.dashCooldown = 0.85;
      this.invulnTimer = Math.max(this.invulnTimer, 0.24);
      this.dashDirX = mag > 0.1 ? ix : Math.cos(this.aimAngle);
      this.dashDirY = mag > 0.1 ? iy : Math.sin(this.aimAngle);
      this.squashX = 1.24;
      this.squashY = 0.8;
      gameAudio.playDash();
      this.spawnBurst(this.px, this.py - 8, '#fff2c2', 8, 90);
    }

    const def = CLASS_DEFS[this.profile.classId];
    const speedBoost = (this.windStepTimer > 0 ? 1.42 : 1) * (this.cloakTimer > 0 ? 1.25 : 1);
    const speed = def.moveSpeed * speedBoost;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.pvx = this.dashDirX * speed * 2.9;
      this.pvy = this.dashDirY * speed * 2.9;
      if (Math.random() < 0.75) {
        this.afterimages.push({
          x: this.px,
          y: this.py,
          dir: this.dir,
          life: 0.22,
          color: def.accentColor,
        });
      }
    } else {
      this.pvx = ix * speed;
      this.pvy = iy * speed;
    }

    const nextPos = this.moveWithWallSlide(this.px, this.py, this.pvx * dt, this.pvy * dt);
    const movedDist = Math.hypot(nextPos.x - this.px, nextPos.y - this.py);
    this.px = nextPos.x;
    this.py = nextPos.y;
    if (movedDist > 0.1) {
      this.walkPhase += movedDist * 0.15;
    }

    // Basic Attack
    if ((this.attackBuffer > 0 || this.attackHeld) && this.attackCooldown <= 0) {
      this.attackBuffer = 0;
      this.performBasicAttack();
    }

    // Update Pickups & Portal
    this.updatePickups();
    const exitX = (this.maze.exit.col + 0.5) * TILE_SIZE;
    const exitY = (this.maze.exit.row + 0.5) * TILE_SIZE;
    if (this.keysFound >= 3 && Math.hypot(this.px - exitX, this.py - exitY) < 34) {
      this.beginEndBeat(true, false);
      return;
    }

    // Update Traps, Enemies, Projectiles, Particles
    this.updateTraps(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    this.updateFloatTexts(dt);
    this.afterimages = this.afterimages.filter((a) => {
      a.life -= dt;
      return a.life > 0;
    });

    // Smooth camera tracking clamped to maze bounds
    const worldW = this.maze.cols * TILE_SIZE;
    const worldH = this.maze.rows * TILE_SIZE;
    let targetX = this.px;
    let targetY = this.py;
    if (worldW > this.viewW) {
      targetX = Math.max(this.viewW / 2, Math.min(worldW - this.viewW / 2, targetX));
    } else {
      targetX = worldW / 2;
    }
    if (worldH > this.viewH) {
      targetY = Math.max(this.viewH / 2, Math.min(worldH - this.viewH / 2, targetY));
    } else {
      targetY = worldH / 2;
    }
    this.camX += (targetX - this.camX) * Math.min(1, dt * 8.5);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 8.5);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private performBasicAttack(): void {
    const def = CLASS_DEFS[this.profile.classId];
    const wSkin = getWeaponSkinById(this.profile.equippedWeaponSkin);
    const dmg = def.attackDamage * (1 + wSkin.bonusDamagePct / 100) * (this.cloakTimer > 0 ? 1.85 : 1);
    const wasStealthCrit = this.cloakTimer > 0;
    if (this.cloakTimer > 0) this.cloakTimer = 0;

    this.attackCooldown = def.attackCooldown;
    this.attackAnim = 1;
    this.squashX = 1.12;
    this.squashY = 0.9;
    gameAudio.playAttack(def.weaponType);

    const dirX = Math.cos(this.aimAngle);
    const dirY = Math.sin(this.aimAngle);

    if (def.weaponType === 'sword' || def.weaponType === 'dagger') {
      this.damageEnemiesInCone(
        dirX,
        dirY,
        def.attackRange + 14,
        Math.PI * 0.85,
        dmg,
        def.weaponType === 'sword' ? 145 : 95,
        wasStealthCrit
      );
      this.spawnBurst(this.px + dirX * 24, this.py - 12 + dirY * 24, wSkin.glowColor, 6, 95);
    } else if (def.weaponType === 'bow') {
      this.projectiles.push({
        x: this.px + dirX * 16,
        y: this.py - 12 + dirY * 16,
        vx: dirX * 430,
        vy: dirY * 430,
        fromPlayer: true,
        damage: dmg,
        radius: 6,
        color: wSkin.bladeColor,
        life: 0.78,
        pierce: 0,
        hitIds: new Set(),
        aoeRadius: 0,
        poison: false,
        kind: 'arrow',
      });
    } else {
      this.projectiles.push({
        x: this.px + dirX * 16,
        y: this.py - 12 + dirY * 16,
        vx: dirX * 340,
        vy: dirY * 340,
        fromPlayer: true,
        damage: dmg,
        radius: 8,
        color: wSkin.bladeColor,
        life: 0.8,
        pierce: 0,
        hitIds: new Set(),
        aoeRadius: 36,
        poison: false,
        kind: 'orb',
      });
    }
  }

  private damageEnemiesInCone(
    dirX: number,
    dirY: number,
    range: number,
    coneRad: number,
    dmg: number,
    knockback: number,
    crit = false
  ): void {
    const cosHalf = Math.cos(coneRad / 2);
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist > range + e.radius) continue;
      const dot = dist > 0 ? (dx * dirX + dy * dirY) / dist : 1;
      if (dot >= cosHalf || dist < 30) {
        this.applyEnemyHit(e, dmg, dx, dy, knockback, crit);
      }
    }
  }

  private damageEnemiesInRadius(
    cx: number,
    cy: number,
    radius: number,
    dmg: number,
    knockback: number,
    freezeSec = 0
  ): void {
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const dx = e.x - cx;
      const dy = e.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + e.radius) {
        this.applyEnemyHit(e, dmg, dx, dy, knockback, false);
        if (freezeSec > 0) {
          e.frozenTimer = Math.max(e.frozenTimer, freezeSec);
        }
      }
    }
  }

  private applyEnemyHit(
    e: EnemyEntity,
    rawDmg: number,
    dx: number,
    dy: number,
    knockback: number,
    forceCrit = false
  ): void {
    const isCrit = forceCrit || Math.random() < (this.profile.classId === 'assassin' ? 0.28 : 0.14);
    const dmg = Math.round(rawDmg * (isCrit ? 1.55 : 1));
    e.hp -= dmg;
    e.hitFlashTimer = 0.08;
    const len = Math.max(1, Math.hypot(dx, dy));
    const kbScale = e.isBoss ? 0.28 : 1;
    e.vx += (dx / len) * knockback * kbScale;
    e.vy += (dy / len) * knockback * kbScale;

    this.spawnFloatText(
      e.x + (Math.random() - 0.5) * 14,
      e.y - (e.isBoss ? 52 : 28),
      isCrit ? `CRIT ${dmg}!` : `-${dmg}`,
      isCrit ? '#ffe45c' : '#fff7ed',
      isCrit ? 1.25 : 1
    );
    this.spawnBurst(e.x, e.y - 12, isCrit ? '#ffe066' : '#ff9966', isCrit ? 14 : 7, 130);
    gameAudio.playHit(isCrit || e.hp <= 0);

    if (e.hp <= 0 && e.koTimer === 0) {
      e.hp = 0;
      e.koTimer = 0.01;
      this.kills++;
      this.hitstopTimer = e.isBoss ? 0.08 : 0.04;
      this.trauma = Math.min(1, this.trauma + (e.isBoss ? 0.65 : 0.22));
      this.coinsInRun += e.isBoss ? 120 : 12;
      this.spawnBurst(e.x, e.y - 12, e.isBoss ? '#ffbe4d' : '#ff7043', e.isBoss ? 36 : 16, 190);
      if (e.isBoss) {
        this.bossDefeated = true;
        this.pickups.push({
          id: this.nextId++,
          x: e.x - 16,
          y: e.y,
          kind: 'heal',
          collected: false,
          bobOffset: 0,
        });
        this.pickups.push({
          id: this.nextId++,
          x: e.x + 16,
          y: e.y,
          kind: 'shield',
          collected: false,
          bobOffset: 2,
        });
        this.spawnFloatText(e.x, e.y - 68, 'โค่นบอสสำเร็จ!', '#ffe666', 1.45);
      } else if (Math.random() < 0.28) {
        this.pickups.push({
          id: this.nextId++,
          x: e.x,
          y: e.y,
          kind: Math.random() < 0.55 ? 'heal' : 'shield',
          collected: false,
          bobOffset: Math.random() * 4,
        });
      }
    } else if (isCrit) {
      this.hitstopTimer = 0.03;
      this.trauma = Math.min(1, this.trauma + 0.16);
    }
  }

  private damagePlayer(rawDmg: number, sourceX: number, sourceY: number, isTrap = false): void {
    if (this.invulnTimer > 0 || this.freezeEndTriggered) return;
    if (isTrap && this.windStepTimer > 0) return;
    if (!isTrap && this.cloakTimer > 0) return;

    const result = applyDamageWithShield({
      hp: this.hp,
      shield: this.shield,
      incomingDamage: rawDmg,
      shieldBuffActive: this.shieldBuffTimer > 0,
    });
    this.hp = result.hpAfter;
    this.shield = result.shieldAfter;
    this.damageTaken += result.hpDamage;
    this.invulnTimer = isTrap ? 0.65 : 0.7;
    this.hitFlashTimer = 0.12;
    this.trauma = Math.min(1, this.trauma + 0.32);
    this.squashX = 1.2;
    this.squashY = 0.82;
    this.hitstopTimer = 0.035;

    const dx = this.px - sourceX;
    const dy = this.py - sourceY;
    const len = Math.max(1, Math.hypot(dx, dy));
    const push = this.moveWithWallSlide(this.px, this.py, (dx / len) * 20, (dy / len) * 20);
    this.px = push.x;
    this.py = push.y;

    if (result.shieldAbsorbed > 0 && result.hpDamage === 0) {
      this.spawnFloatText(this.px, this.py - 36, `โล่กัน -${result.shieldAbsorbed}`, '#7be0ff', 1.05);
    } else {
      this.spawnFloatText(this.px, this.py - 36, `-${result.hpDamage}`, '#ff645c', 1.15);
    }
    gameAudio.playHurt();
    this.spawnBurst(this.px, this.py - 12, '#ff4d4d', 12, 130);

    if (result.dead) {
      this.beginEndBeat(false, false);
    }
  }

  private updatePickups(): void {
    for (const p of this.pickups) {
      if (p.collected) continue;
      if (Math.hypot(this.px - p.x, this.py - p.y) < 28) {
        p.collected = true;
        gameAudio.playPickup(p.kind);
        if (p.kind === 'key') {
          this.keysFound++;
          this.spawnBurst(p.x, p.y - 10, '#ffe066', 20, 140);
          this.spawnFloatText(p.x, p.y - 30, `กุญแจ ${this.keysFound}/3!`, '#ffe666', 1.25);
        } else if (p.kind === 'heal') {
          const gain = Math.round(this.maxHp * 0.34);
          this.hp = Math.min(this.maxHp, this.hp + gain);
          this.spawnBurst(p.x, p.y - 10, '#ff6e7a', 12, 90);
          this.spawnFloatText(p.x, p.y - 26, `+${gain} HP`, '#8aff9e', 1.1);
        } else if (p.kind === 'shield') {
          this.shield = Math.min(this.maxShield, this.shield + 40);
          this.spawnBurst(p.x, p.y - 10, '#73d9ff', 12, 90);
          this.spawnFloatText(p.x, p.y - 26, '+40 โล่', '#8ce6ff', 1.1);
        } else {
          this.coinsInRun += 25;
          this.spawnBurst(p.x, p.y - 10, '#ffd452', 10, 85);
          this.spawnFloatText(p.x, p.y - 24, '+25G', '#ffe675', 1.0);
        }
        this.emitHud();
      }
    }
  }

  private updateTraps(dt: number): void {
    const trapDmg = Math.round(12 * this.config.enemyDmgMult);
    for (const t of this.traps) {
      t.phase = (t.phase + dt) % 3.2;
      t.active = t.phase > 2.2 && t.phase < 3.0;
      if (t.active && Math.hypot(this.px - t.x, this.py - t.y) < 22) {
        gameAudio.playTrap();
        this.damagePlayer(trapDmg, t.x, t.y, true);
      }
    }
  }

  private updateEnemies(dt: number): void {
    // Manage attack token pool (max 3 simultaneous attackers for fair readable RPG combat)
    let activeTokens = this.enemies.filter((e) => e.hasToken && e.koTimer === 0).length;

    for (const e of this.enemies) {
      if (e.koTimer > 0) {
        e.koTimer += dt * 2.8;
        continue;
      }

      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      e.frozenTimer = Math.max(0, e.frozenTimer - dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.poisonTick -= dt;
        if (e.poisonTick <= 0) {
          e.poisonTick = 0.7;
          e.hp -= Math.max(4, Math.round(e.maxHp * 0.05));
          this.spawnFloatText(e.x, e.y - 30, 'พิษ!', '#7dff66', 0.85);
          if (e.hp <= 0) {
            e.koTimer = 0.01;
            this.kills++;
            this.coinsInRun += e.isBoss ? 120 : 12;
            continue;
          }
        }
      }

      const slowMult = e.frozenTimer > 0 ? 0.38 : 1;
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy);
      const detectRange = e.isBoss ? 480 : 310;
      const canSeePlayer = dist < detectRange && this.cloakTimer <= 0;

      // Active knockback damping
      e.vx *= Math.pow(0.06, dt);
      e.vy *= Math.pow(0.06, dt);

      let moveX = 0;
      let moveY = 0;

      // Telegraph windup phase
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          if (e.ai === 'charger') {
            e.chargeTimer = 0.38;
          } else if (e.ai === 'bruiser') {
            // Ground slam AoE
            const slamRad = e.isBoss ? 92 : 60;
            this.spawnBurst(e.x, e.y, e.isBoss ? '#ff7033' : '#d9a46c', e.isBoss ? 22 : 12, 160);
            if (Math.hypot(this.px - e.x, this.py - e.y) < slamRad) {
              this.damagePlayer(e.damage, e.x, e.y);
            }
            if (e.isBoss && e.bossPattern % 2 === 1) {
              // Boss radial projectile burst!
              for (let i = 0; i < 8; i++) {
                const ang = (i / 8) * Math.PI * 2 + this.simTime;
                this.projectiles.push({
                  x: e.x,
                  y: e.y - 10,
                  vx: Math.cos(ang) * 210,
                  vy: Math.sin(ang) * 210,
                  fromPlayer: false,
                  damage: Math.round(e.damage * 0.72),
                  radius: 8,
                  color: THEME_PALETTES[this.config.theme].accent,
                  life: 1.8,
                  pierce: 0,
                  hitIds: new Set(),
                  aoeRadius: 0,
                  poison: false,
                  kind: 'orb',
                });
              }
            }
            e.bossPattern++;
            e.attackCooldown = e.isBoss ? 1.85 : 1.7;
          } else if (e.ai === 'kiter') {
            const ang = Math.atan2(dy, dx);
            this.projectiles.push({
              x: e.x,
              y: e.y - 12,
              vx: Math.cos(ang) * 240,
              vy: Math.sin(ang) * 240,
              fromPlayer: false,
              damage: e.damage,
              radius: 7,
              color: '#ff964f',
              life: 1.7,
              pierce: 0,
              hitIds: new Set(),
              aoeRadius: 0,
              poison: false,
              kind: 'rock',
            });
            e.attackCooldown = 2.0;
          }
          if (e.hasToken) {
            e.hasToken = false;
            activeTokens = Math.max(0, activeTokens - 1);
          }
        }
      } else if (e.chargeTimer > 0) {
        e.chargeTimer -= dt;
        moveX = Math.cos(e.telegraphAngle) * e.speed * 2.55 * slowMult;
        moveY = Math.sin(e.telegraphAngle) * e.speed * 2.55 * slowMult;
        if (dist < e.radius + 18) {
          this.damagePlayer(e.damage, e.x, e.y);
          e.chargeTimer = 0;
          e.attackCooldown = 1.6;
        }
      } else if (canSeePlayer) {
        const nx = dx / Math.max(1, dist);
        const ny = dy / Math.max(1, dist);
        e.facingLeft = dx < 0;

        if (e.ai === 'chaser') {
          moveX = nx * e.speed * slowMult;
          moveY = ny * e.speed * slowMult;
        } else if (e.ai === 'flanker') {
          // Orbit tangentially before closing in
          const tangX = -ny * e.orbitSign;
          const tangY = nx * e.orbitSign;
          moveX = (nx * 0.65 + tangX * 0.7) * e.speed * slowMult;
          moveY = (ny * 0.65 + tangY * 0.7) * e.speed * slowMult;
        } else if (e.ai === 'kiter') {
          if (dist < 130) {
            moveX = -nx * e.speed * 0.85 * slowMult;
            moveY = -ny * e.speed * 0.85 * slowMult;
          } else if (dist > 220) {
            moveX = nx * e.speed * slowMult;
            moveY = ny * e.speed * slowMult;
          }
          if (e.attackCooldown <= 0 && dist < 260 && activeTokens < 3) {
            e.hasToken = true;
            activeTokens++;
            e.telegraphTimer = 0.55;
            e.telegraphDuration = 0.55;
          }
        } else if (e.ai === 'charger') {
          moveX = nx * e.speed * slowMult;
          moveY = ny * e.speed * slowMult;
          if (e.attackCooldown <= 0 && dist < 190 && dist > 55 && activeTokens < 3) {
            e.hasToken = true;
            activeTokens++;
            e.telegraphAngle = Math.atan2(dy, dx);
            e.telegraphTimer = 0.55;
            e.telegraphDuration = 0.55;
          }
        } else if (e.ai === 'bruiser') {
          moveX = nx * e.speed * slowMult;
          moveY = ny * e.speed * slowMult;
          if (e.attackCooldown <= 0 && dist < (e.isBoss ? 105 : 68) && (activeTokens < 3 || e.isBoss)) {
            if (!e.isBoss) {
              e.hasToken = true;
              activeTokens++;
            }
            e.telegraphTimer = e.isBoss ? 0.72 : 0.6;
            e.telegraphDuration = e.telegraphTimer;
          }
        }

        // Melee contact hit for chasers/flankers
        if ((e.ai === 'chaser' || e.ai === 'flanker') && dist < e.radius + 17 && e.attackCooldown <= 0) {
          this.damagePlayer(e.damage, e.x, e.y);
          e.attackCooldown = 1.05;
        }
      }

      const moved = this.moveWithWallSlide(e.x, e.y, (moveX + e.vx) * dt, (moveY + e.vy) * dt);
      const d = Math.hypot(moved.x - e.x, moved.y - e.y);
      e.x = moved.x;
      e.y = moved.y;
      if (d > 0.08) e.walkPhase += d * 0.16;
    }

    this.enemies = this.enemies.filter((e) => e.koTimer < 1);
  }

  private updateProjectiles(dt: number): void {
    const alive: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wall impact check
      const col = Math.floor(p.x / TILE_SIZE);
      const row = Math.floor(p.y / TILE_SIZE);
      if (
        row < 0 ||
        row >= this.maze.rows ||
        col < 0 ||
        col >= this.maze.cols ||
        this.maze.grid[row][col] === 1
      ) {
        if (p.aoeRadius > 0 && p.fromPlayer) {
          this.spawnBurst(p.x, p.y, p.color, 18, 160);
          this.damageEnemiesInRadius(p.x, p.y, p.aoeRadius, p.damage, 150);
        } else {
          this.spawnBurst(p.x, p.y, p.color, 5, 70);
        }
        continue;
      }

      let consumed = false;
      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.koTimer > 0 || p.hitIds.has(e.id)) continue;
          if (Math.hypot(p.x - e.x, p.y - (e.y - 12)) < p.radius + e.radius) {
            p.hitIds.add(e.id);
            if (p.aoeRadius > 0) {
              this.spawnBurst(p.x, p.y, p.color, 20, 175);
              this.damageEnemiesInRadius(p.x, p.y, p.aoeRadius, p.damage, 160);
              consumed = true;
              break;
            } else {
              this.applyEnemyHit(e, p.damage, p.vx, p.vy, 95);
              if (p.poison) {
                e.poisonTimer = 4.0;
                e.poisonTick = 0.5;
              }
              if (p.pierce > 0) {
                p.pierce--;
              } else {
                consumed = true;
                break;
              }
            }
          }
        }
      } else {
        if (Math.hypot(p.x - this.px, p.y - (this.py - 12)) < p.radius + 15) {
          this.damagePlayer(p.damage, p.x, p.y);
          consumed = true;
        }
      }

      if (!consumed) alive.push(p);
    }
    this.projectiles = alive;
  }

  private moveWithWallSlide(x: number, y: number, dx: number, dy: number): { x: number; y: number } {
    const r = 13;
    const isWalkable = (nx: number, ny: number): boolean => {
      const checks: Array<[number, number]> = [
        [nx - r, ny - r * 0.6],
        [nx + r, ny - r * 0.6],
        [nx - r, ny + r * 0.7],
        [nx + r, ny + r * 0.7],
      ];
      for (const [cx, cy] of checks) {
        const c = Math.floor(cx / TILE_SIZE);
        const row = Math.floor(cy / TILE_SIZE);
        if (row < 0 || row >= this.maze.rows || c < 0 || c >= this.maze.cols) return false;
        if (this.maze.grid[row][c] === 1) return false;
      }
      return true;
    };

    let rx = x;
    let ry = y;
    if (isWalkable(rx + dx, ry)) rx += dx;
    if (isWalkable(rx, ry + dy)) ry += dy;
    return { x: rx, y: ry };
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd - 20;
      pt.life = 0.25 + Math.random() * 0.3;
      pt.maxLife = pt.life;
      pt.size = 2.4 + Math.random() * 2.8;
      pt.color = color;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
    }
  }

  private spawnFloatText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatTexts.push({
      x,
      y,
      vy: -48,
      text,
      color,
      life: 0.78,
      maxLife: 0.78,
      scale,
    });
  }

  private updateFloatTexts(dt: number): void {
    this.floatTexts = this.floatTexts.filter((ft) => {
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
      return ft.life > 0;
    });
  }

  private beginEndBeat(victory: boolean, timeout: boolean): void {
    if (this.freezeEndTriggered) return;
    this.freezeEndTriggered = true;
    this.pendingVictory = victory;
    this.pendingTimeout = timeout;
    this.endDelayTimer = victory ? 0.35 : 0.55;
    if (victory) {
      gameAudio.playVictory();
      this.spawnBurst(this.px, this.py - 16, '#ffe666', 36, 200);
    } else {
      gameAudio.playDefeat();
    }
  }

  private finalizeRun(victory: boolean, timeoutDefeat: boolean): void {
    const clearTime = Math.round(this.elapsedRunTime * 10) / 10;
    const stars = victory ? calculateStarRating(clearTime, this.config) : 0;
    const coinsEarned = calculateRunReward({
      config: this.config,
      stars,
      kills: this.kills,
      coinsInRun: this.coinsInRun,
      bossDefeated: this.bossDefeated,
    });

    this.lastEarnedStars = stars;
    this.lastEarnedCoins = coinsEarned;
    this.lastClearTime = clearTime;

    const boss = this.enemies.find((e) => e.isBoss);
    const bossHpRemainingPct = boss ? Math.round((boss.hp / boss.maxHp) * 100) : 0;

    const prevBest = this.profile.stageBestTime[this.config.stage] ?? null;

    this.screen = victory ? 'victory' : 'defeat';
    document.body.dataset.state = 'gameover';

    this.callbacks.onRunEnd({
      victory,
      stage: this.config.stage,
      theme: this.config.theme,
      clearTime,
      stars,
      coinsEarned,
      kills: this.kills,
      keysFound: this.keysFound,
      damageTaken: this.damageTaken,
      bossDefeated: this.bossDefeated,
      bossHpRemainingPct,
      bestTime: victory ? (prevBest === null ? clearTime : Math.min(prevBest, clearTime)) : prevBest,
      timeoutDefeat,
    });
    this.callbacks.onScreenChange(this.screen);
    this.emitHud();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    const palette = THEME_PALETTES[this.config.theme];

    ctx.fillStyle = palette.fogColor;
    ctx.fillRect(0, 0, w, h);

    // Camera shake via decaying trauma squared
    const shakeMag = this.trauma * this.trauma * 10;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    const viewLeft = this.camX - w / 2 + shakeX;
    const viewTop = this.camY - h / 2 + shakeY;

    ctx.save();
    ctx.translate(-Math.round(viewLeft), -Math.round(viewTop));

    const startC = Math.max(0, Math.floor(viewLeft / TILE_SIZE) - 1);
    const endC = Math.min(this.maze.cols - 1, Math.ceil((viewLeft + w) / TILE_SIZE) + 1);
    const startR = Math.max(0, Math.floor(viewTop / TILE_SIZE) - 1);
    const endR = Math.min(this.maze.rows - 1, Math.ceil((viewTop + h) / TILE_SIZE) + 1);

    // 1. Blit pre-baked biome floor & dirt paths in a single draw call
    if (this.floorCache) {
      ctx.drawImage(this.floorCache, 0, 0);
    }

    // 2. Traps (flat on ground)
    for (const t of this.traps) {
      drawTrap(ctx, t, this.simTime);
    }

    // 3. Exit Portal
    const exitX = (this.maze.exit.col + 0.5) * TILE_SIZE;
    const exitY = (this.maze.exit.row + 0.5) * TILE_SIZE;
    drawExitPortal(ctx, exitX, exitY, this.keysFound >= 3, this.keysFound, this.simTime);

    // 4. Enemy telegraph ground rings / sight lines
    for (const e of this.enemies) {
      if (e.telegraphTimer > 0 && e.koTimer === 0) {
        const pct = 1 - e.telegraphTimer / e.telegraphDuration;
        if (e.ai === 'bruiser') {
          const rad = e.isBoss ? 92 : 60;
          ctx.fillStyle = `rgba(255, 72, 48, ${0.18 + pct * 0.28})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ff6b4a';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(e.x, e.y, rad * pct, 0, Math.PI * 2);
          ctx.stroke();
        } else if (e.ai === 'charger') {
          ctx.strokeStyle = `rgba(255, 200, 56, ${0.4 + pct * 0.5})`;
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y - 8);
          ctx.lineTo(
            e.x + Math.cos(e.telegraphAngle) * 145,
            e.y - 8 + Math.sin(e.telegraphAngle) * 145
          );
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // 5. Dash Afterimages
    const outfit = getOutfitById(this.profile.equippedOutfit);
    const wSkin = getWeaponSkinById(this.profile.equippedWeaponSkin);
    for (const ai of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = ai.life * 1.4;
      ctx.fillStyle = ai.color;
      ctx.beginPath();
      ctx.ellipse(ai.x, ai.y - 14, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Y-Sorted Render Pass (walls, lanterns, pickups, monsters, player) for true 2.5D depth!
    const drawList: Array<{ y: number; fn: () => void }> = [];

    for (let r = startR; r <= endR; r++) {
      for (let c = startC; c <= endC; c++) {
        if (this.maze.grid[r][c] === 1) {
          const stamp = this.wallStamp;
          drawList.push({
            y: (r + 1) * TILE_SIZE,
            fn: () => {
              if (stamp) {
                ctx.drawImage(stamp, c * TILE_SIZE - 8, r * TILE_SIZE - 22);
              }
            },
          });
        }
      }
    }

    for (const l of this.maze.lanterns) {
      const lx = (l.col + 0.5) * TILE_SIZE;
      const ly = (l.row + 0.5) * TILE_SIZE;
      drawList.push({
        y: ly,
        fn: () => drawLantern(ctx, lx, ly, palette, this.simTime),
      });
    }

    for (const p of this.pickups) {
      if (p.collected) continue;
      drawList.push({
        y: p.y,
        fn: () => drawPickup(ctx, p, this.simTime),
      });
    }

    for (const e of this.enemies) {
      drawList.push({
        y: e.y,
        fn: () =>
          drawMonster(ctx, {
            x: e.x,
            y: e.y,
            species: e.species,
            theme: this.config.theme,
            isBoss: e.isBoss,
            facingLeft: e.facingLeft,
            walkPhase: e.walkPhase,
            telegraphPct:
              e.telegraphTimer > 0 ? 1 - e.telegraphTimer / e.telegraphDuration : 0,
            hitFlash: e.hitFlashTimer > 0,
            frozen: e.frozenTimer > 0,
            poisoned: e.poisonTimer > 0,
            hp: e.hp,
            maxHp: e.maxHp,
            koProgress: e.koTimer,
            time: this.simTime,
          }),
      });
    }

    const moving = Math.hypot(this.pvx, this.pvy) > 10;
    drawList.push({
      y: this.py,
      fn: () =>
        drawHero(ctx, {
          x: this.px,
          y: this.py,
          scale: 1.08,
          dir: this.dir,
          aimAngle: this.aimAngle,
          walkPhase: this.walkPhase,
          moving,
          attackProgress: this.attackAnim > 0 ? 1 - this.attackAnim : 0,
          hitFlash: this.hitFlashTimer > 0,
          gender: this.profile.gender,
          skinColor: this.profile.skinColor,
          hairColor: this.profile.hairColor,
          classId: this.profile.classId,
          outfit,
          weaponSkin: wSkin,
          time: this.simTime,
          squashX: this.squashX,
          squashY: this.squashY,
          shieldBuffActive: this.shieldBuffTimer > 0,
          cloakActive: this.cloakTimer > 0,
          label: this.profile.name,
        }),
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.fn();

    // 7. Projectiles
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      if (p.kind === 'arrow') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-10, -1.8, 18, 3.6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(6, -3, 5, 6);
      } else if (p.kind === 'dagger') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-7, -2.5, 14, 5);
      } else if (p.kind === 'fireball') {
        ctx.fillStyle = '#ff571a';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe666';
        ctx.beginPath();
        ctx.arc(2, 0, p.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Pooled Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 9. Objective Compass Pointer around Player (points to nearest uncollected Key or Exit!)
    let targetPt: { x: number; y: number; color: string } | null = null;
    if (this.keysFound < 3) {
      let bestDist = Infinity;
      for (const p of this.pickups) {
        if (p.kind === 'key' && !p.collected) {
          const d = Math.hypot(p.x - this.px, p.y - this.py);
          if (d < bestDist) {
            bestDist = d;
            targetPt = { x: p.x, y: p.y, color: '#ffe052' };
          }
        }
      }
    } else {
      targetPt = { x: exitX, y: exitY, color: '#78ffd6' };
    }
    if (targetPt && Math.hypot(targetPt.x - this.px, targetPt.y - this.py) > 85) {
      const ang = Math.atan2(targetPt.y - this.py, targetPt.x - this.px);
      const ax = this.px + Math.cos(ang) * 42;
      const ay = this.py - 10 + Math.sin(ang) * 34;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = targetPt.color;
      ctx.strokeStyle = '#1a120a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 10. Floating Combat Text
    for (const ft of this.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `700 ${Math.round(14 * ft.scale)}px 'Chakra Petch', 'Kanit', sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#140f0c';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // 11. Biome Weather Atmospheric Overlay & Vignette
    drawWeatherOverlay(ctx, w, h, palette, this.simTime);

    // Low HP crimson peripheral danger pulse
    if (this.hp < this.maxHp * 0.3 && this.screen === 'playing') {
      const pulse = 0.16 + Math.abs(Math.sin(this.simTime * 6)) * 0.22;
      ctx.strokeStyle = `rgba(255, 48, 48, ${pulse})`;
      ctx.lineWidth = 26;
      ctx.strokeRect(0, 0, w, h);
    }

    // 12. Render Live Minimap
    this.renderMinimap(palette);
  }

  private renderMinimap(palette: { wallLeafDark: string; pathBase: string; accent: string }): void {
    const mc = this.minimapCanvas;
    if (!mc || this.screen !== 'playing') return;
    const mctx = mc.getContext('2d');
    if (!mctx) return;

    const mw = mc.width;
    const mh = mc.height;
    mctx.fillStyle = '#171412';
    mctx.fillRect(0, 0, mw, mh);

    const cellW = mw / this.maze.cols;
    const cellH = mh / this.maze.rows;

    for (let r = 0; r < this.maze.rows; r++) {
      for (let c = 0; c < this.maze.cols; c++) {
        mctx.fillStyle = this.maze.grid[r][c] === 1 ? palette.wallLeafDark : '#3f382e';
        mctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Pickups (Keys bright gold, heal/shield small dots)
    for (const p of this.pickups) {
      if (p.collected) continue;
      const mx = (p.x / TILE_SIZE) * cellW;
      const my = (p.y / TILE_SIZE) * cellH;
      if (p.kind === 'key') {
        mctx.fillStyle = '#ffe052';
        mctx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      } else if (p.kind === 'heal') {
        mctx.fillStyle = '#ff6978';
        mctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      } else if (p.kind === 'shield') {
        mctx.fillStyle = '#6ad4ff';
        mctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      }
    }

    // Exit portal
    const ex = (this.maze.exit.col + 0.5) * cellW;
    const ey = (this.maze.exit.row + 0.5) * cellH;
    mctx.fillStyle = this.keysFound >= 3 ? '#66ffcf' : '#9c8f80';
    mctx.beginPath();
    mctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
    mctx.fill();

    // Monsters & Boss
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const mx = (e.x / TILE_SIZE) * cellW;
      const my = (e.y / TILE_SIZE) * cellH;
      mctx.fillStyle = e.isBoss ? '#ff3352' : '#e05248';
      const r = e.isBoss ? 4.2 : 2;
      mctx.beginPath();
      mctx.arc(mx, my, r, 0, Math.PI * 2);
      mctx.fill();
    }

    // Player Marker
    const px = (this.px / TILE_SIZE) * cellW;
    const py = (this.py / TILE_SIZE) * cellH;
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.arc(px, py, 3.4, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = '#ffbd38';
    mctx.lineWidth = 1.2;
    mctx.stroke();
  }

  private emitHud(): void {
    const def = CLASS_DEFS[this.profile.classId];
    const boss = this.enemies.find((e) => e.isBoss && e.koTimer === 0);
    const pal = THEME_PALETTES[this.config.theme];

    this.callbacks.onHudUpdate({
      screen: this.screen,
      stage: this.config.stage,
      theme: this.config.theme,
      themeLabelTh: pal.labelTh,
      isBossStage: this.config.isBossStage,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      hpGhost: Math.round(this.hpGhost),
      sp: Math.round(this.sp),
      maxSp: this.maxSp,
      shield: Math.round(this.shield),
      maxShield: this.maxShield,
      keysFound: this.keysFound,
      keysTotal: 3,
      timeRemaining: Math.ceil(this.timeRemaining),
      timeLimit: this.config.timeLimitSec,
      coinsInRun: this.coinsInRun,
      totalCoins: this.profile.coins,
      kills: this.kills,
      damageTaken: this.damageTaken,
      bossNameTh: boss ? pal.bossNameTh : null,
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      playerName: this.profile.name,
      classId: this.profile.classId,
      attackCooldownPct: Math.min(1, this.attackCooldown / def.attackCooldown),
      dashCooldownPct: Math.min(1, this.dashCooldown / 0.85),
      skillCooldowns: [
        Math.min(1, this.skillCooldowns[0] / def.skills[0].cooldown),
        Math.min(1, this.skillCooldowns[1] / def.skills[1].cooldown),
        Math.min(1, this.skillCooldowns[2] / def.skills[2].cooldown),
      ],
      skillCooldownSecs: [
        this.skillCooldowns[0],
        this.skillCooldowns[1],
        this.skillCooldowns[2],
      ],
      shieldBuffActive: this.shieldBuffTimer > 0,
      cloakActive: this.cloakTimer > 0,
      portalOpen: this.keysFound >= 3,
      lastEarnedStars: this.lastEarnedStars,
      lastEarnedCoins: this.lastEarnedCoins,
      lastClearTime: this.lastClearTime,
      bestTime: this.profile.stageBestTime[this.config.stage] ?? null,
    });
  }
}
