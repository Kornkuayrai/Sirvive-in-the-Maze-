import { GeneratedMaze } from './mazeLogic';
import { PickupKind, ThemeId, ThemePalette, TrapKind } from './types';

export const TILE_SIZE = 56;

export interface TrapState {
  x: number;
  y: number;
  kind: TrapKind;
  phase: number; // cycle timer
  active: boolean;
  triggeredFlash: number;
}

export interface PickupState {
  id: number;
  x: number;
  y: number;
  kind: PickupKind;
  collected: boolean;
  bobOffset: number;
}

// Deterministic tile hash so foliage, stones, and flowers never flicker
function tileHash(c: number, r: number): number {
  let n = c * 374761393 + r * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

export function drawMazeFloor(
  ctx: CanvasRenderingContext2D,
  maze: GeneratedMaze,
  palette: ThemePalette,
  startC: number,
  endC: number,
  startR: number,
  endR: number,
  time: number
): void {
  const T = TILE_SIZE;
  for (let r = startR; r <= endR; r++) {
    for (let c = startC; c <= endC; c++) {
      if (r < 0 || r >= maze.rows || c < 0 || c >= maze.cols) continue;
      const x = c * T;
      const y = r * T;
      const h = tileHash(c, r);

      // Base rich pixel terrain
      ctx.fillStyle = (c + r) % 2 === 0 ? palette.grassBase : palette.grassAlt;
      ctx.fillRect(x, y, T, T);

      if (maze.grid[r][c] === 0) {
        // Textured winding dirt/stone path matching reference screenshot
        const margin = 8;
        ctx.fillStyle = palette.pathEdge;
        ctx.fillRect(x + margin - 2, y + margin - 2, T - (margin - 2) * 2, T - (margin - 2) * 2);
        ctx.fillStyle = palette.pathBase;
        ctx.fillRect(x + margin, y + margin, T - margin * 2, T - margin * 2);

        // Connect adjacent floor paths seamlessly
        if (c > 0 && maze.grid[r][c - 1] === 0) {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(x, y + margin - 2, margin, T - (margin - 2) * 2);
          ctx.fillStyle = palette.pathBase;
          ctx.fillRect(x, y + margin, margin + 2, T - margin * 2);
        }
        if (c < maze.cols - 1 && maze.grid[r][c + 1] === 0) {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(x + T - margin, y + margin - 2, margin, T - (margin - 2) * 2);
          ctx.fillStyle = palette.pathBase;
          ctx.fillRect(x + T - margin - 2, y + margin, margin + 2, T - margin * 2);
        }
        if (r > 0 && maze.grid[r - 1][c] === 0) {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(x + margin - 2, y, T - (margin - 2) * 2, margin);
          ctx.fillStyle = palette.pathBase;
          ctx.fillRect(x + margin, y, T - margin * 2, margin + 2);
        }
        if (r < maze.rows - 1 && maze.grid[r + 1][c] === 0) {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(x + margin - 2, y + T - margin, T - (margin - 2) * 2, margin);
          ctx.fillStyle = palette.pathBase;
          ctx.fillRect(x + margin, y + T - margin - 2, T - margin * 2, margin + 2);
        }

        // Fill diagonal corners smoothly inside wide open clearings (eliminates isolated green corner squares)
        const floorAt = (cc: number, rr: number) =>
          rr >= 0 && rr < maze.rows && cc >= 0 && cc < maze.cols && maze.grid[rr][cc] === 0;
        ctx.fillStyle = palette.pathBase;
        if (floorAt(c - 1, r) && floorAt(c, r - 1) && floorAt(c - 1, r - 1)) {
          ctx.fillRect(x, y, margin + 2, margin + 2);
        }
        if (floorAt(c + 1, r) && floorAt(c, r - 1) && floorAt(c + 1, r - 1)) {
          ctx.fillRect(x + T - margin - 2, y, margin + 2, margin + 2);
        }
        if (floorAt(c - 1, r) && floorAt(c, r + 1) && floorAt(c - 1, r + 1)) {
          ctx.fillRect(x, y + T - margin - 2, margin + 2, margin + 2);
        }
        if (floorAt(c + 1, r) && floorAt(c, r + 1) && floorAt(c + 1, r + 1)) {
          ctx.fillRect(x + T - margin - 2, y + T - margin - 2, margin + 2, margin + 2);
        }

        // Theme-specific ground micro-detail
        if (palette.id === 'lava' && h > 0.58) {
          ctx.fillStyle = `rgba(255, 160, 42, ${0.55 + Math.sin(time * 4 + h * 10) * 0.25})`;
          ctx.fillRect(x + 16, y + 26, 20, 3);
          ctx.fillRect(x + 28, y + 20, 4, 12);
        } else if (palette.id === 'rain' && h > 0.62) {
          // Wet puddle with subtle raindrop ripple
          ctx.fillStyle = 'rgba(130, 215, 240, 0.28)';
          ctx.beginPath();
          ctx.ellipse(x + 28, y + 28, 13, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          const rip = ((time * 1.4 + h * 5) % 1) * 11;
          ctx.strokeStyle = `rgba(200, 245, 255, ${0.45 * (1 - rip / 11)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x + 28, y + 28, rip, rip * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (palette.id === 'snow' && h > 0.5) {
          ctx.fillStyle = 'rgba(255,255,255,0.68)';
          ctx.fillRect(x + 14 + h * 12, y + 18, 6, 3);
          ctx.fillRect(x + 30, y + 34, 4, 4);
        } else if (palette.id === 'india' || palette.id === 'china') {
          // Decorative palace stone tiles
          ctx.strokeStyle = palette.pathEdge;
          ctx.globalAlpha = 0.22;
          ctx.strokeRect(x + 12, y + 12, T - 24, T - 24);
          ctx.globalAlpha = 1;
        } else if (h > 0.42) {
          // Crisp pebble / speck
          ctx.fillStyle = palette.pathSpeck;
          ctx.fillRect(x + 14 + Math.floor(h * 18), y + 20, 4, 3);
          ctx.fillRect(x + 34, y + 32 + Math.floor((h - 0.4) * 12), 3, 3);
        }

        // Tiny grass tufts / flowers along path edge just like reference image
        if (palette.id === 'forest' && h > 0.78) {
          ctx.fillStyle = '#e04f3e'; // cute pixel mushroom
          ctx.fillRect(x + 4, y + 8, 5, 4);
          ctx.fillStyle = '#fff5e0';
          ctx.fillRect(x + 5.5, y + 12, 2, 3);
        } else if (palette.id === 'japan' && h > 0.68) {
          ctx.fillStyle = '#ffb8d4'; // fallen sakura petals
          ctx.fillRect(x + 6, y + 10, 4, 2);
          ctx.fillRect(x + 44, y + 40, 3, 2);
        } else if (palette.id === 'india' && h > 0.7) {
          ctx.fillStyle = '#ffbf38'; // marigold petals
          ctx.fillRect(x + 6, y + 42, 4, 3);
        }

        // Dappled canopy shadow beneath wall tiles above
        if (r > 0 && maze.grid[r - 1][c] === 1) {
          ctx.fillStyle = 'rgba(10, 14, 12, 0.26)';
          ctx.fillRect(x, y, T, 16);
        }
      } else {
        // Under-wall shadow pad
        ctx.fillStyle = palette.grassShade;
        ctx.fillRect(x, y, T, T);
      }
    }
  }
}

export function bakeStaticMazeFloor(maze: GeneratedMaze, palette: ThemePalette): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = maze.cols * TILE_SIZE;
  c.height = maze.rows * TILE_SIZE;
  const ctx = c.getContext('2d');
  if (ctx) {
    drawMazeFloor(ctx, maze, palette, 0, maze.cols - 1, 0, maze.rows - 1, 0);
  }
  return c;
}

export function bakeWallStamp(palette: ThemePalette): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE + 16;
  c.height = TILE_SIZE + 28;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.translate(8, 22);
    drawMazeWallTile(ctx, 0, 0, palette, 0);
    ctx.restore();
  }
  return c;
}

export function drawMazeWallTile(
  ctx: CanvasRenderingContext2D,
  c: number,
  r: number,
  palette: ThemePalette,
  time: number
): void {
  const T = TILE_SIZE;
  const x = c * T;
  const y = r * T;
  const h = tileHash(c, r);
  const cx = x + T / 2;

  // Ground cast shadow
  ctx.fillStyle = 'rgba(8, 12, 10, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx + 3, y + T - 4, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (palette.id === 'china') {
    // Crimson pagoda pillar + emerald bamboo / curved golden roof
    ctx.fillStyle = palette.outline;
    ctx.fillRect(x + 6, y - 6, T - 12, T + 4);
    ctx.fillStyle = palette.wallTrunk;
    ctx.fillRect(x + 8, y + 16, T - 16, T - 20);
    // Pagoda eaves
    ctx.fillStyle = palette.wallLeafDark;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 18);
    ctx.lineTo(cx, y - 14);
    ctx.lineTo(x + T + 2, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.wallLeafLight;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 14);
    ctx.lineTo(cx, y - 10);
    ctx.lineTo(x + T - 4, y + 14);
    ctx.closePath();
    ctx.fill();
    // Gold ridge trim
    ctx.fillStyle = palette.wallHighlight;
    ctx.fillRect(x + 6, y + 15, T - 12, 4);
    ctx.fillRect(cx - 4, y - 13, 8, 5);
    return;
  }

  if (palette.id === 'japan' && h > 0.55) {
    // Vermilion Torii pillar block
    ctx.fillStyle = palette.outline;
    ctx.fillRect(x + 6, y + 4, 10, T - 6);
    ctx.fillRect(x + T - 16, y + 4, 10, T - 6);
    ctx.fillStyle = '#cf352e';
    ctx.fillRect(x + 8, y + 6, 6, T - 10);
    ctx.fillRect(x + T - 14, y + 6, 6, T - 10);
    ctx.fillRect(x + 2, y + 2, T - 4, 9);
    ctx.fillStyle = '#1f1616';
    ctx.fillRect(x, y - 2, T, 5);
    return;
  }

  if (palette.id === 'india' && h > 0.45) {
    // Sandstone dome turret
    ctx.fillStyle = palette.outline;
    ctx.fillRect(x + 4, y + 12, T - 8, T - 14);
    ctx.fillStyle = '#d99e63';
    ctx.fillRect(x + 6, y + 14, T - 12, T - 18);
    ctx.fillStyle = palette.wallLeafMid;
    ctx.beginPath();
    ctx.arc(cx, y + 14, 21, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = palette.wallHighlight;
    ctx.fillRect(cx - 3, y - 12, 6, 8);
    ctx.fillRect(x + 6, y + 14, T - 12, 4);
    return;
  }

  if (palette.id === 'usa' && h > 0.5) {
    // Layered canyon red-rock mesa
    ctx.fillStyle = palette.outline;
    ctx.fillRect(x + 2, y - 2, T - 4, T);
    ctx.fillStyle = palette.wallLeafDark;
    ctx.fillRect(x + 4, y + 22, T - 8, T - 26);
    ctx.fillStyle = palette.wallLeafMid;
    ctx.fillRect(x + 4, y + 10, T - 8, 16);
    ctx.fillStyle = palette.wallLeafLight;
    ctx.fillRect(x + 6, y, T - 12, 12);
    ctx.fillStyle = palette.wallHighlight;
    ctx.fillRect(x + 10, y + 2, T - 20, 4);
    return;
  }

  // Lush 2.5D Pixel Tree Canopy matching the user's attached forest reference!
  // Warm brown outlined tree trunk
  ctx.fillStyle = palette.outline;
  ctx.fillRect(cx - 9, y + 22, 18, T - 24);
  ctx.fillStyle = palette.wallTrunk;
  ctx.fillRect(cx - 7, y + 24, 14, T - 28);
  ctx.fillStyle = '#1b120e';
  ctx.fillRect(cx + 2, y + 26, 4, T - 32);

  const sway = (palette.id === 'rain' ? 2.4 : 0.9) * Math.sin(time * 2.2 + c + r);

  // Outer dark canopy silhouette
  ctx.fillStyle = palette.outline;
  const lobes: Array<[number, number, number]> = [
    [cx + sway, y + 14, 24],
    [cx - 14 + sway * 0.7, y + 20, 17],
    [cx + 14 + sway * 0.7, y + 20, 17],
    [cx + sway, y + 2, 19],
  ];
  for (const [lx, ly, lr] of lobes) {
    ctx.beginPath();
    ctx.arc(lx, ly, lr + 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep shadow leaf tier
  ctx.fillStyle = palette.wallLeafDark;
  for (const [lx, ly, lr] of lobes) {
    ctx.beginPath();
    ctx.arc(lx, ly + 2, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mid leaf cluster tier
  ctx.fillStyle = palette.wallLeafMid;
  for (const [lx, ly, lr] of lobes) {
    ctx.beginPath();
    ctx.arc(lx - 1, ly - 3, lr * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit bright foliage highlight tufts
  ctx.fillStyle = palette.wallLeafLight;
  ctx.beginPath();
  ctx.arc(cx - 6 + sway, y + 2, 12, 0, Math.PI * 2);
  ctx.arc(cx + 8 + sway, y + 8, 10, 0, Math.PI * 2);
  ctx.arc(cx - 10 + sway, y + 16, 8, 0, Math.PI * 2);
  ctx.fill();

  // Top pixel specular leaf dots (snow frost, fiery embers, blossoms, sun flecks!)
  ctx.fillStyle = palette.wallHighlight;
  ctx.fillRect(cx - 10 + sway, y - 4, 8, 4);
  ctx.fillRect(cx + 3 + sway, y + 1, 7, 4);
  if (palette.id === 'lava' && h > 0.45) {
    ctx.fillStyle = '#ffe052';
    ctx.fillRect(cx + sway, y + 12 + Math.sin(time * 8 + c) * 3, 4, 4);
  }
}

export function drawLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: ThemePalette,
  time: number
): void {
  const pulse = 0.85 + Math.sin(time * 4.5 + x * 0.1) * 0.15;
  // Soft warm radial pool
  const grad = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 72 * pulse);
  grad.addColorStop(0, `${palette.lanternGlow}55`);
  grad.addColorStop(1, `${palette.lanternGlow}00`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y - 16, 72 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Iron post + glowing lantern box (matching attached forest reference!)
  ctx.fillStyle = '#1f1d24';
  ctx.fillRect(x - 2, y - 24, 4, 24);
  ctx.fillStyle = '#3b4861';
  ctx.fillRect(x - 7, y - 34, 14, 11);
  ctx.fillStyle = palette.lanternGlow;
  ctx.fillRect(x - 4.5, y - 31.5, 9, 6.5);
  ctx.fillStyle = '#242938';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 34);
  ctx.lineTo(x, y - 42);
  ctx.lineTo(x + 9, y - 34);
  ctx.closePath();
  ctx.fill();
}

export function drawTrap(ctx: CanvasRenderingContext2D, trap: TrapState, time: number): void {
  const { x, y, kind, active } = trap;
  ctx.save();
  ctx.translate(x, y);

  if (kind === 'flame') {
    // Iron scorch grate
    ctx.fillStyle = '#2e1a14';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffbe40' : '#733722';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (active) {
      const h = 24 + Math.sin(time * 24 + x) * 6;
      ctx.fillStyle = '#ff5117';
      ctx.beginPath();
      ctx.moveTo(-13, 3);
      ctx.lineTo(-4, -h);
      ctx.lineTo(4, -h * 0.72);
      ctx.lineTo(13, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe65c';
      ctx.beginPath();
      ctx.moveTo(-7, 2);
      ctx.lineTo(0, -h * 0.72);
      ctx.lineTo(7, 2);
      ctx.closePath();
      ctx.fill();
    } else if (trap.phase > 1.7) {
      // Warning glow before eruption!
      ctx.fillStyle = 'rgba(255, 110, 28, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'electric') {
    ctx.fillStyle = active ? 'rgba(60, 185, 255, 0.55)' : 'rgba(42, 110, 145, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#d4faff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(-4, 5);
      ctx.lineTo(3, -8);
      ctx.lineTo(14, 4);
      ctx.stroke();
    }
  } else if (kind === 'ice') {
    ctx.fillStyle = 'rgba(135, 212, 245, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (active) {
      ctx.fillStyle = '#c4f2ff';
      ctx.strokeStyle = '#2d6c8f';
      ctx.lineWidth = 1.5;
      for (const ox of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(ox - 4, 4);
        ctx.lineTo(ox, -20);
        ctx.lineTo(ox + 4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (kind === 'beartrap') {
    ctx.strokeStyle = '#1f1c1c';
    ctx.fillStyle = active ? '#8c2222' : '#5e646e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9e0e8';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillRect(Math.cos(a) * 8 - 1.5, Math.sin(a) * 6 - 1.5, 3, 3);
    }
  } else if (kind === 'spikes') {
    ctx.fillStyle = '#3d3936';
    ctx.fillRect(-14, -10, 28, 20);
    ctx.fillStyle = active ? '#e6edf5' : '#6e7580';
    for (const ox of [-8, 0, 8]) {
      for (const oy of [-4, 4]) {
        if (active) {
          ctx.beginPath();
          ctx.moveTo(ox - 3, oy + 2);
          ctx.lineTo(ox, oy - 12);
          ctx.lineTo(ox + 3, oy + 2);
          ctx.fill();
        } else {
          ctx.fillRect(ox - 2, oy - 1, 4, 3);
        }
      }
    }
  } else {
    // Thorny bramble patch
    ctx.fillStyle = '#2d4224';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#759e40';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(12, 3);
    ctx.moveTo(-10, 5);
    ctx.lineTo(11, -5);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPickup(ctx: CanvasRenderingContext2D, p: PickupState, time: number): void {
  if (p.collected) return;
  const bob = Math.sin(time * 4.2 + p.bobOffset) * 4;
  ctx.save();
  ctx.translate(p.x, p.y - 12 + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 14 - bob, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.kind === 'key') {
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    grad.addColorStop(0, 'rgba(255, 224, 92, 0.72)');
    grad.addColorStop(1, 'rgba(255, 200, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    // Ornate golden key
    ctx.fillStyle = '#3d2506';
    ctx.fillRect(-12, -4, 24, 8);
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(-8, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c3c0e';
    ctx.beginPath();
    ctx.arc(-8, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe680';
    ctx.fillRect(-2, -2.5, 14, 5);
    ctx.fillRect(6, 2.5, 2.5, 4);
    ctx.fillRect(10, 2.5, 2.5, 5);
  } else if (p.kind === 'heal') {
    // RPG Ruby Health Potion
    ctx.fillStyle = '#291014';
    ctx.beginPath();
    ctx.arc(0, 2, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e83e4c';
    ctx.beginPath();
    ctx.arc(0, 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9ea6';
    ctx.fillRect(-3.5, -2, 3, 5);
    ctx.fillStyle = '#d9cbb2';
    ctx.fillRect(-3.5, -10, 7, 5);
  } else if (p.kind === 'shield') {
    // Glowing RPG Protection Shield
    ctx.fillStyle = '#182b3d';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(10, -6);
    ctx.lineTo(8, 6);
    ctx.lineTo(0, 12);
    ctx.lineTo(-8, 6);
    ctx.lineTo(-10, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#59c7ff';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -4);
    ctx.lineTo(5.5, 4.5);
    ctx.lineTo(0, 9);
    ctx.lineTo(-5.5, 4.5);
    ctx.lineTo(-7, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0f7ff';
    ctx.fillRect(-1.5, -5, 3, 10);
  } else {
    // Gold coin
    const spin = Math.max(0.3, Math.abs(Math.cos(time * 5 + p.bobOffset)));
    ctx.fillStyle = '#473007';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5 * spin, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.8 * spin, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawExitPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  open: boolean,
  keysFound: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Stone rune pedestal
  ctx.fillStyle = '#292421';
  ctx.beginPath();
  ctx.ellipse(0, 4, 29, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = open ? '#7cf7d0' : '#85705a';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (open) {
    const grad = ctx.createRadialGradient(0, -14, 4, 0, -14, 38);
    grad.addColorStop(0, 'rgba(205, 255, 240, 0.92)');
    grad.addColorStop(0.55, 'rgba(54, 214, 170, 0.65)');
    grad.addColorStop(1, 'rgba(20, 140, 110, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -14, 38, 0, Math.PI * 2);
    ctx.fill();

    // Swirling rune ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -12, 18, 22, 0, time * 3, time * 3 + Math.PI * 1.4);
    ctx.stroke();
  } else {
    // Locked arch indicator showing 3 key slots
    for (let i = 0; i < 3; i++) {
      const kx = (i - 1) * 14;
      ctx.fillStyle = i < keysFound ? '#ffd64d' : '#4a423b';
      ctx.beginPath();
      ctx.arc(kx, -26, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.font = `700 11px 'Kanit', sans-serif`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#14100d';
  ctx.lineWidth = 3;
  const label = open ? 'ทางออกเปิดแล้ว!' : `ทางออก (${keysFound}/3)`;
  ctx.strokeText(label, 0, -40);
  ctx.fillStyle = open ? '#b8ffe6' : '#ffe3a8';
  ctx.fillText(label, 0, -40);
  ctx.restore();
}

export function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: ThemePalette,
  time: number
): void {
  // Subtle biome color wash for dramatic atmosphere
  ctx.fillStyle = palette.ambientTint;
  ctx.fillRect(0, 0, w, h);

  if (palette.id === 'rain') {
    // Heavy slanted monsoon rain
    ctx.strokeStyle = 'rgba(186, 238, 255, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 68; i++) {
      const rx = ((i * 197 + time * 420) % (w + 160)) - 80;
      const ry = ((i * 113 + time * 880) % (h + 120)) - 60;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 14, ry + 28);
    }
    ctx.stroke();

    // Occasional distant lightning flash
    const flashPhase = time % 7.5;
    if (flashPhase > 7.22 && flashPhase < 7.36) {
      ctx.fillStyle = 'rgba(220, 245, 255, 0.2)';
      ctx.fillRect(0, 0, w, h);
    }
  } else if (palette.id === 'snow') {
    // Swirling snow blizzard flakes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 173 + time * (65 + (i % 4) * 20) + Math.sin(time * 2 + i) * 32) % (w + 40)) - 20;
      const sy = ((i * 97 + time * (95 + (i % 3) * 28)) % (h + 40)) - 20;
      const r = 1.8 + (i % 3) * 1.1;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (palette.id === 'lava') {
    // Rising hot embers & glowing ash
    for (let i = 0; i < 42; i++) {
      const ex = ((i * 151 + Math.sin(time * 1.7 + i) * 40) % w + w) % w;
      const ey = h - (((i * 89 + time * (95 + (i % 4) * 22)) % (h + 40)) - 20);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 166, 40, 0.8)' : 'rgba(255, 76, 20, 0.72)';
      ctx.fillRect(ex, ey, 3, 3);
    }
  } else if (palette.id === 'japan' || palette.id === 'china' || palette.id === 'india') {
    // Falling sakura / golden luck / marigold petals
    for (let i = 0; i < 32; i++) {
      const px = ((i * 167 + time * 42 + Math.sin(time * 2 + i) * 26) % (w + 30)) - 15;
      const py = ((i * 109 + time * 55) % (h + 30)) - 15;
      ctx.fillStyle = palette.particleColor;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 2 + i);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
  } else {
    // Forest golden pollen / fireflies & USA warm sun dust
    for (let i = 0; i < 24; i++) {
      const fx = ((i * 181 + Math.sin(time * 0.9 + i) * 50) % w + w) % w;
      const fy = ((i * 127 + Math.cos(time * 0.8 + i) * 35) % h + h) % h;
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 2.4 + i));
      ctx.fillStyle = palette.id === 'usa'
        ? `rgba(255, 210, 128, ${alpha})`
        : `rgba(226, 255, 130, ${alpha})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft edge vignette framing the maze
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, palette.id === 'snow' ? 'rgba(42, 74, 102, 0.32)' : 'rgba(10, 8, 8, 0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}
