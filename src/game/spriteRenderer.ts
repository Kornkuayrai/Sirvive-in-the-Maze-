import { CLASS_DEFS } from './catalog';
import {
  ClassId,
  Direction,
  Gender,
  MonsterSpecies,
  OutfitEffect,
  OutfitItem,
  ThemeId,
  WeaponSkinItem,
} from './types';

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string
) {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export interface HeroRenderParams {
  x: number;
  y: number;
  scale?: number;
  dir: Direction;
  aimAngle?: number;
  walkPhase: number;
  moving: boolean;
  attackProgress: number; // 0..1 active slash/shoot
  hitFlash: boolean;
  gender: Gender;
  skinColor: string;
  hairColor: string;
  classId: ClassId;
  outfit: OutfitItem;
  weaponSkin: WeaponSkinItem;
  time: number;
  squashX?: number;
  squashY?: number;
  shieldBuffActive?: boolean;
  cloakActive?: boolean;
  label?: string;
}

export function drawOutfitAuraBehind(
  ctx: CanvasRenderingContext2D,
  effect: OutfitEffect,
  x: number,
  y: number,
  s: number,
  time: number
) {
  if (effect === 'none') return;
  ctx.save();
  ctx.translate(x, y);

  if (effect === 'sparkle_gold' || effect === 'dragon_lantern' || effect === 'lotus_royal') {
    const grad = ctx.createRadialGradient(0, -10 * s, 2 * s, 0, -10 * s, 24 * s);
    grad.addColorStop(
      0,
      effect === 'lotus_royal' ? 'rgba(255, 190, 64, 0.36)' : 'rgba(255, 224, 110, 0.38)'
    );
    grad.addColorStop(1, 'rgba(255, 200, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'flame_aura') {
    const grad = ctx.createRadialGradient(0, -8 * s, 2 * s, 0, -8 * s, 25 * s);
    grad.addColorStop(0, 'rgba(255, 120, 28, 0.45)');
    grad.addColorStop(1, 'rgba(255, 60, 10, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -8 * s, 25 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'frost_crystal') {
    const grad = ctx.createRadialGradient(0, -10 * s, 2 * s, 0, -10 * s, 24 * s);
    grad.addColorStop(0, 'rgba(130, 228, 255, 0.4)');
    grad.addColorStop(1, 'rgba(90, 190, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'sakura_petals') {
    const grad = ctx.createRadialGradient(0, -10 * s, 2 * s, 0, -10 * s, 24 * s);
    grad.addColorStop(0, 'rgba(255, 165, 205, 0.36)');
    grad.addColorStop(1, 'rgba(255, 140, 190, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'thunder_arc') {
    ctx.strokeStyle = `rgba(128, 234, 255, ${0.55 + Math.sin(time * 18) * 0.35})`;
    ctx.lineWidth = Math.max(1.2, 1.8 * s);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = time * 4 + (i / 6) * Math.PI * 2;
      const r = (17 + ((i * 7) % 5) * Math.sin(time * 24 + i)) * s;
      const px = Math.cos(a) * r;
      const py = -12 * s + Math.sin(a) * r * 0.65;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (effect === 'starlight_cosmic') {
    const grad = ctx.createRadialGradient(0, -12 * s, 2 * s, 0, -12 * s, 27 * s);
    grad.addColorStop(0, 'rgba(182, 140, 255, 0.44)');
    grad.addColorStop(0.6, 'rgba(110, 180, 255, 0.16)');
    grad.addColorStop(1, 'rgba(80, 40, 160, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -12 * s, 27 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground lotus ring for royal outfits
  if (effect === 'lotus_royal') {
    ctx.strokeStyle = 'rgba(255, 210, 82, 0.7)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(0, 1 * s, 16 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawOutfitAuraFront(
  ctx: CanvasRenderingContext2D,
  effect: OutfitEffect,
  x: number,
  y: number,
  s: number,
  time: number
) {
  if (effect === 'none') return;
  ctx.save();
  ctx.translate(x, y);

  const count = effect === 'starlight_cosmic' ? 6 : 4;
  for (let i = 0; i < count; i++) {
    const phase = time * (effect === 'flame_aura' ? 3.4 : 2.2) + i * ((Math.PI * 2) / count);
    const rx = Math.cos(phase) * (13 + (i % 2) * 5) * s;
    const ry = -12 * s + Math.sin(phase * 1.4) * 9 * s - ((time * 12 + i * 7) % 10) * 0.35 * s;

    if (effect === 'sparkle_gold' || effect === 'starlight_cosmic') {
      const sz = (1.6 + Math.sin(phase * 3) * 0.9) * s;
      ctx.fillStyle = effect === 'starlight_cosmic' && i % 2 === 0 ? '#e5b8ff' : '#fff3a1';
      ctx.fillRect(rx - sz, ry - 0.5 * s, sz * 2, 1 * s);
      ctx.fillRect(rx - 0.5 * s, ry - sz, 1 * s, sz * 2);
    } else if (effect === 'flame_aura') {
      ctx.fillStyle = i % 2 === 0 ? '#ff6a1a' : '#ffdb4d';
      ctx.beginPath();
      ctx.moveTo(rx, ry - 3.6 * s);
      ctx.lineTo(rx + 2.2 * s, ry + 1.5 * s);
      ctx.lineTo(rx - 2.2 * s, ry + 1.5 * s);
      ctx.closePath();
      ctx.fill();
    } else if (effect === 'frost_crystal') {
      ctx.fillStyle = '#dff8ff';
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(phase);
      ctx.fillRect(-1.8 * s, -1.8 * s, 3.6 * s, 3.6 * s);
      ctx.restore();
    } else if (effect === 'sakura_petals') {
      ctx.fillStyle = i % 2 === 0 ? '#ff9cc4' : '#ffe3ef';
      ctx.beginPath();
      ctx.ellipse(rx, ry, 2.8 * s, 1.4 * s, phase, 0, Math.PI * 2);
      ctx.fill();
    } else if (effect === 'dragon_lantern') {
      ctx.fillStyle = '#ff4b33';
      ctx.fillRect(rx - 1.8 * s, ry - 2.4 * s, 3.6 * s, 4.8 * s);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(rx - 1 * s, ry - 1 * s, 2 * s, 2 * s);
    } else if (effect === 'lotus_royal') {
      ctx.fillStyle = i % 2 === 0 ? '#ffcf4d' : '#ff70a6';
      ctx.beginPath();
      ctx.ellipse(rx, ry, 2.4 * s, 1.4 * s, Math.sin(phase), 0, Math.PI * 2);
      ctx.fill();
    } else if (effect === 'thunder_arc') {
      ctx.fillStyle = '#fff394';
      ctx.fillRect(rx - 1 * s, ry - 2.2 * s, 1.6 * s, 4.2 * s);
    }
  }
  ctx.restore();
}

export function drawHero(ctx: CanvasRenderingContext2D, p: HeroRenderParams): void {
  const s = p.scale ?? 1;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * -2.6 * s : Math.sin(p.time * 3.1) * -0.9 * s;
  const swing = p.moving ? Math.sin(p.walkPhase) * 3.5 * s : 0;
  const capeSway = Math.sin(p.time * (p.moving ? 9 : 3.2)) * (p.moving ? 2.8 : 1.3) * s;

  ctx.save();
  if (p.cloakActive) {
    ctx.globalAlpha = 0.48;
  }

  // Grounded Ragnarok drop shadow
  ctx.fillStyle = 'rgba(12, 16, 12, 0.36)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 1 * s, 10.5 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Behind outfit shimmer aura
  drawOutfitAuraBehind(ctx, p.outfit.effect, p.x, p.y, s, p.time);

  // Shield buff halo
  if (p.shieldBuffActive) {
    ctx.strokeStyle = `rgba(110, 222, 255, ${0.55 + Math.sin(p.time * 8) * 0.25})`;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 12 * s, 16 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(p.x, p.y + bob);
  ctx.scale(p.squashX ?? 1, p.squashY ?? 1);

  const flipX = p.dir === 'left' ? -1 : 1;
  const isSide = p.dir === 'left' || p.dir === 'right';
  const isBack = p.dir === 'up';

  const outline = '#1b1412';
  const bodyPrimary = p.hitFlash ? '#ffffff' : p.outfit.primaryColor;
  const bodyDark = p.hitFlash ? '#fff2f2' : shadeHex(p.outfit.primaryColor, -34);
  const bodySec = p.hitFlash ? '#ffffff' : p.outfit.secondaryColor;
  const capeCol = p.hitFlash ? '#ffffff' : p.outfit.capeColor;
  const skin = p.hitFlash ? '#ffffff' : p.skinColor;
  const skinDark = p.hitFlash ? '#ffe5e5' : shadeHex(p.skinColor, -24);
  const hair = p.hitFlash ? '#ffffff' : p.hairColor;
  const hairLight = p.hitFlash ? '#ffffff' : shadeHex(p.hairColor, 34);
  const bootCol = p.hitFlash ? '#ffffff' : '#3d281b';

  ctx.save();
  if (isSide) ctx.scale(flipX, 1);

  // Optional Celestial wings behind back
  if (p.outfit.headgear === 'wings') {
    const flap = Math.sin(p.time * 5.2) * 2.5 * s;
    ctx.fillStyle = p.hitFlash ? '#ffffff' : '#fff7d6';
    ctx.strokeStyle = '#9c7ae0';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -15 * s);
    ctx.lineTo(-19 * s, -24 * s + flap);
    ctx.lineTo(-15 * s, -11 * s + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4 * s, -15 * s);
    ctx.lineTo(19 * s, -24 * s + flap);
    ctx.lineTo(15 * s, -11 * s + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cape (drawn behind when facing down/side, over back when facing up)
  if (!isBack) {
    pxRect(ctx, -7 * s + capeSway * 0.4, -18 * s, 14 * s, 13 * s, outline);
    pxRect(ctx, -6 * s + capeSway * 0.4, -17 * s, 12 * s, 11 * s, capeCol);
  }

  // Boots / animated legs
  const leftLegY = -6 * s + (isSide ? swing * 0.45 : swing * 0.35);
  const rightLegY = -6 * s - (isSide ? swing * 0.45 : swing * 0.35);
  // Left leg
  pxRect(ctx, -5.5 * s, leftLegY - 1 * s, 4.8 * s, 7.2 * s, outline);
  pxRect(ctx, -4.5 * s, leftLegY, 2.8 * s, 5.2 * s, bootCol);
  // Right leg
  pxRect(ctx, 0.7 * s, rightLegY - 1 * s, 4.8 * s, 7.2 * s, outline);
  pxRect(ctx, 1.7 * s, rightLegY, 2.8 * s, 5.2 * s, bootCol);

  // Torso (Ragnarok tunic / armor with dimension)
  const waist = p.gender === 'female' ? 11 * s : 12.6 * s;
  pxRect(ctx, -waist / 2 - 1 * s, -19.5 * s, waist + 2 * s, 13.5 * s, outline);
  pxRect(ctx, -waist / 2, -18.5 * s, waist, 11.5 * s, bodyPrimary);
  // Right-side shading for 2.5D volume
  pxRect(ctx, 1.2 * s, -18.5 * s, waist / 2 - 1.2 * s, 11.5 * s, bodyDark);
  // Skirt/hem trim for female or tabard for male
  if (p.gender === 'female') {
    pxRect(ctx, -7 * s, -9.5 * s, 14 * s, 3.6 * s, outline);
    pxRect(ctx, -6 * s, -8.8 * s, 12 * s, 2.2 * s, bodySec);
  } else {
    pxRect(ctx, -2.5 * s, -17.5 * s, 5 * s, 9.5 * s, bodySec);
  }
  // Belt / Sash
  pxRect(ctx, -waist / 2, -11.5 * s, waist, 2 * s, p.outfit.accentColor);
  pxRect(ctx, -1.6 * s, -12 * s, 3.2 * s, 3 * s, '#fff0b3');

  // If facing up, draw flowing cape over back with emblem trim
  if (isBack) {
    pxRect(ctx, -7.2 * s + capeSway * 0.4, -18.2 * s, 14.4 * s, 13.5 * s, outline);
    pxRect(ctx, -6.2 * s + capeSway * 0.4, -17.2 * s, 12.4 * s, 11.5 * s, capeCol);
    pxRect(ctx, -1.8 * s + capeSway * 0.4, -15 * s, 3.6 * s, 6.5 * s, p.outfit.accentColor);
  }

  // Arms
  const armSwing = isSide ? -swing * 0.4 : swing * 0.25;
  pxRect(ctx, -9 * s, -18 * s + armSwing, 3.4 * s, 7 * s, outline);
  pxRect(ctx, -8.2 * s, -17.2 * s + armSwing, 1.8 * s, 5.4 * s, skin);
  pxRect(ctx, 5.6 * s, -18 * s - armSwing, 3.4 * s, 7 * s, outline);
  pxRect(ctx, 6.4 * s, -17.2 * s - armSwing, 1.8 * s, 5.4 * s, skin);

  // Head (Ragnarok chibi-heroic expressive proportion)
  pxRect(ctx, -8.5 * s, -34 * s, 17 * s, 15.5 * s, outline);
  pxRect(ctx, -7.5 * s, -33 * s, 15 * s, 13.5 * s, isBack ? hair : skin);
  if (!isBack) {
    // Chin / cheek subtle shadow
    pxRect(ctx, -7.5 * s, -22 * s, 15 * s, 2.5 * s, skinDark);
    // Expressive RPG eyes
    const eyeX = isSide ? 1.5 * s : 0;
    if (isSide) {
      pxRect(ctx, eyeX + 1.4 * s, -27 * s, 2.6 * s, 3.8 * s, '#1f1614');
      pxRect(ctx, eyeX + 2.2 * s, -26.5 * s, 1.1 * s, 1.4 * s, '#ffffff');
    } else {
      // Left eye
      pxRect(ctx, -4.5 * s, -27 * s, 2.6 * s, 3.8 * s, '#1f1614');
      pxRect(ctx, -4 * s, -26.4 * s, 1.1 * s, 1.3 * s, '#ffffff');
      // Right eye
      pxRect(ctx, 1.9 * s, -27 * s, 2.6 * s, 3.8 * s, '#1f1614');
      pxRect(ctx, 2.4 * s, -26.4 * s, 1.1 * s, 1.3 * s, '#ffffff');
    }
    // Rosy cheek accent
    if (p.gender === 'female') {
      pxRect(ctx, -6 * s, -23.5 * s, 2.1 * s, 1.1 * s, 'rgba(235, 110, 120, 0.45)');
      pxRect(ctx, 3.9 * s, -23.5 * s, 2.1 * s, 1.1 * s, 'rgba(235, 110, 120, 0.45)');
    }
  }

  // Hair silhouette (gender-distinct!)
  pxRect(ctx, -8.5 * s, -35.5 * s, 17 * s, 6.5 * s, outline);
  pxRect(ctx, -7.5 * s, -34.5 * s, 15 * s, 5.2 * s, hair);
  pxRect(ctx, -6 * s, -34.5 * s, 9 * s, 1.8 * s, hairLight);
  if (p.gender === 'female') {
    // Longer flowing twin/side locks
    pxRect(ctx, -9 * s, -30 * s, 3 * s, 12 * s, hair);
    pxRect(ctx, 6 * s, -30 * s, 3 * s, 12 * s, hair);
    pxRect(ctx, -3 * s, -30.2 * s, 6 * s, 2 * s, hair);
  } else {
    // Spiky adventurer bangs
    pxRect(ctx, -7.5 * s, -30.5 * s, 3.5 * s, 3 * s, hair);
    pxRect(ctx, 4 * s, -30.5 * s, 3.5 * s, 3 * s, hair);
    pxRect(ctx, -1.5 * s, -30.5 * s, 3.5 * s, 2.4 * s, hair);
  }

  // Outfit Headgear / Limited Country Hats
  drawHeadgear(ctx, p.outfit.headgear, s, p.outfit.accentColor, p.outfit.secondaryColor, p.hitFlash);

  ctx.restore(); // undo side flip for clean directional weapon rotation

  // Equipped Class Weapon with Weapon Skin & Attack Swing
  drawClassWeapon(
    ctx,
    p.classId,
    p.dir,
    p.aimAngle,
    p.weaponSkin,
    p.attackProgress,
    s,
    p.time
  );

  ctx.restore();

  // Foreground sparkling particles
  drawOutfitAuraFront(ctx, p.outfit.effect, p.x, p.y, s, p.time);

  // Floating player name label in-world
  if (p.label) {
    ctx.save();
    ctx.font = `600 ${Math.max(10, Math.round(10.5 * s))}px 'Kanit', sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(12, 10, 10, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(p.label, p.x, p.y - 42 * s);
    ctx.fillStyle = '#fff5d6';
    ctx.fillText(p.label, p.x, p.y - 42 * s);
    ctx.restore();
  }
}

function drawHeadgear(
  ctx: CanvasRenderingContext2D,
  gear: OutfitItem['headgear'],
  s: number,
  accent: string,
  sec: string,
  hitFlash: boolean
) {
  if (gear === 'none' || gear === 'wings') return;
  if (gear === 'crown') {
    pxRect(ctx, -6 * s, -39 * s, 12 * s, 4 * s, hitFlash ? '#fff' : '#f5be3b');
    pxRect(ctx, -6 * s, -41 * s, 2.6 * s, 2.4 * s, '#ffe88a');
    pxRect(ctx, -1.3 * s, -42.5 * s, 2.6 * s, 3.8 * s, '#ffe88a');
    pxRect(ctx, 3.4 * s, -41 * s, 2.6 * s, 2.4 * s, '#ffe88a');
    pxRect(ctx, -1 * s, -38 * s, 2 * s, 2 * s, '#e83e3e');
  } else if (gear === 'halo') {
    ctx.strokeStyle = '#99ecff';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(0, -40.5 * s, 7.5 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (gear === 'horns') {
    ctx.fillStyle = '#ff9933';
    ctx.beginPath();
    ctx.moveTo(-6 * s, -34 * s);
    ctx.lineTo(-10.5 * s, -43 * s);
    ctx.lineTo(-2.5 * s, -35 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6 * s, -34 * s);
    ctx.lineTo(10.5 * s, -43 * s);
    ctx.lineTo(2.5 * s, -35 * s);
    ctx.fill();
  } else if (gear === 'hood') {
    pxRect(ctx, -9.5 * s, -36.5 * s, 19 * s, 6 * s, '#1f324d');
    pxRect(ctx, -7 * s, -39 * s, 14 * s, 3 * s, '#78d9ff');
  } else if (gear === 'china_hat') {
    // Imperial red-gold conical hat
    ctx.fillStyle = '#b81d18';
    ctx.strokeStyle = '#ffd65c';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(0, -44 * s);
    ctx.lineTo(-12 * s, -33.5 * s);
    ctx.lineTo(12 * s, -33.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    pxRect(ctx, -1.6 * s, -46 * s, 3.2 * s, 3 * s, '#ffd65c');
  } else if (gear === 'usa_cowboy') {
    // Frontier cowboy hat
    pxRect(ctx, -12 * s, -35.5 * s, 24 * s, 3 * s, '#5c3118');
    pxRect(ctx, -7 * s, -41.5 * s, 14 * s, 6.2 * s, '#7d4423');
    pxRect(ctx, -7 * s, -37.2 * s, 14 * s, 1.8 * s, '#c93838');
    pxRect(ctx, -1.5 * s, -39.5 * s, 3 * s, 2 * s, '#ffe066');
  } else if (gear === 'japan_fox') {
    // Kitsune side mask / fox ears
    ctx.fillStyle = '#fff0f5';
    ctx.beginPath();
    ctx.moveTo(-7.5 * s, -34 * s);
    ctx.lineTo(-5.5 * s, -42.5 * s);
    ctx.lineTo(-1.5 * s, -34 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7.5 * s, -34 * s);
    ctx.lineTo(5.5 * s, -42.5 * s);
    ctx.lineTo(1.5 * s, -34 * s);
    ctx.fill();
    pxRect(ctx, -6 * s, -39.5 * s, 1.8 * s, 3.5 * s, '#e84878');
    pxRect(ctx, 4.2 * s, -39.5 * s, 1.8 * s, 3.5 * s, '#e84878');
  } else if (gear === 'india_turban') {
    // Jeweled royal turban
    pxRect(ctx, -9 * s, -40.5 * s, 18 * s, 7.2 * s, '#9e2666');
    pxRect(ctx, -8 * s, -38.5 * s, 16 * s, 2 * s, sec);
    pxRect(ctx, -2.2 * s, -42.5 * s, 4.4 * s, 4.8 * s, accent);
    pxRect(ctx, -1 * s, -41 * s, 2 * s, 2.2 * s, '#ff3d73');
  }
}

function drawClassWeapon(
  ctx: CanvasRenderingContext2D,
  classId: ClassId,
  dir: Direction,
  aimAngle: number | undefined,
  skin: WeaponSkinItem,
  atk: number,
  s: number,
  time: number
) {
  const def = CLASS_DEFS[classId];
  let baseAngle =
    aimAngle !== undefined
      ? aimAngle
      : dir === 'right'
        ? -0.22
        : dir === 'left'
          ? Math.PI + 0.22
          : dir === 'up'
            ? -Math.PI * 0.22
            : 0.22;

  const offsetX = dir === 'left' ? -7 * s : 7 * s;
  const offsetY = -12 * s;
  const swingArc = atk > 0 ? Math.sin(atk * Math.PI) * 1.45 - 0.55 : 0;
  const angle = baseAngle + (def.weaponType === 'sword' || def.weaponType === 'dagger' ? swingArc : 0);

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(angle);

  if (skin.effect !== 'none') {
    ctx.fillStyle = skin.glowColor;
    ctx.globalAlpha = atk > 0 ? 0.36 : 0.18 + Math.sin(time * 5) * 0.06;
    ctx.beginPath();
    ctx.ellipse(15 * s, 0, 12 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (def.weaponType === 'sword') {
    // Hilt & guard
    pxRect(ctx, 0, -2 * s, 5 * s, 4 * s, skin.hiltColor);
    pxRect(ctx, 4 * s, -5 * s, 2.6 * s, 10 * s, '#e8be5a');
    // Broad gleaming blade
    pxRect(ctx, 6.6 * s, -2.8 * s, 15.5 * s, 5.6 * s, '#1f1918');
    pxRect(ctx, 7 * s, -2 * s, 14 * s, 4 * s, skin.bladeColor);
    pxRect(ctx, 7 * s, -1.2 * s, 13 * s, 1.5 * s, '#ffffff');
    // Slash arc trail when attacking
    if (atk > 0.08 && atk < 0.92) {
      ctx.strokeStyle = skin.glowColor;
      ctx.lineWidth = 4 * s;
      ctx.globalAlpha = 1 - atk;
      ctx.beginPath();
      ctx.arc(0, 0, 24 * s, -0.9, 0.9);
      ctx.stroke();
    }
  } else if (def.weaponType === 'bow') {
    ctx.strokeStyle = skin.bladeColor;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.arc(2 * s, 0, 11 * s, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#f2ede1';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(6 * s, -10 * s);
    ctx.lineTo(atk > 0 ? -2 * s : 6 * s, 0);
    ctx.lineTo(6 * s, 10 * s);
    ctx.stroke();
    if (atk > 0) {
      pxRect(ctx, 1 * s, -1 * s, 15 * s, 2 * s, skin.glowColor);
    }
  } else if (def.weaponType === 'staff') {
    pxRect(ctx, 0, -1.6 * s, 18 * s, 3.2 * s, skin.hiltColor);
    // Glowing crystal orb
    const pulse = 1 + Math.sin(time * 7) * 0.14;
    ctx.fillStyle = skin.bladeColor;
    ctx.beginPath();
    ctx.arc(19 * s, 0, 4.4 * s * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(18 * s, -1.2 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Twin daggers held cleanly at hip/hand
    pxRect(ctx, 2 * s, -6.5 * s, 11 * s, 2.8 * s, skin.bladeColor);
    pxRect(ctx, 4 * s, 4 * s, 11 * s, 2.8 * s, skin.bladeColor);
    pxRect(ctx, 2 * s, -6.5 * s, 3 * s, 2.8 * s, skin.hiltColor);
    pxRect(ctx, 4 * s, 4 * s, 3 * s, 2.8 * s, skin.hiltColor);
    if (atk > 0.08 && atk < 0.9) {
      ctx.strokeStyle = skin.glowColor;
      ctx.lineWidth = 2.6 * s;
      ctx.globalAlpha = 1 - atk;
      ctx.beginPath();
      ctx.moveTo(6 * s, -8 * s);
      ctx.lineTo(22 * s, 6 * s);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function getSpeciesColors(species: MonsterSpecies, theme: ThemeId): {
  body: string;
  dark: string;
  accent: string;
  eye: string;
} {
  if (theme === 'lava') {
    return {
      body: species === 'bear' ? '#4a1c17' : '#8c2819',
      dark: '#2e0e0b',
      accent: '#ff8a24',
      eye: '#fff066',
    };
  }
  if (theme === 'snow') {
    return {
      body: species === 'wolf' ? '#d4e6f2' : species === 'bear' ? '#eef7fc' : '#a8c9e0',
      dark: '#5b7c96',
      accent: '#63d1ff',
      eye: '#26a9ff',
    };
  }
  if (theme === 'rain') {
    return {
      body: species === 'wildcat' ? '#2c4a5e' : '#355966',
      dark: '#192d38',
      accent: '#7de3ff',
      eye: '#fff275',
    };
  }
  if (theme === 'japan') {
    return {
      body: species === 'wildcat' ? '#f5eff2' : '#73364f',
      dark: '#401b2a',
      accent: '#ff70a6',
      eye: '#ff3b6b',
    };
  }
  if (theme === 'china') {
    return {
      body: species === 'tiger' ? '#d45824' : '#7a2520',
      dark: '#3b110f',
      accent: '#ffd452',
      eye: '#ffe666',
    };
  }
  if (theme === 'india') {
    return {
      body: species === 'tiger' ? '#e08926' : '#783452',
      dark: '#3b1627',
      accent: '#ffe066',
      eye: '#fff7a8',
    };
  }
  if (theme === 'usa') {
    return {
      body: species === 'bear' ? '#704124' : '#b86833',
      dark: '#422211',
      accent: '#f5be6b',
      eye: '#fff078',
    };
  }
  // Forest default
  switch (species) {
    case 'wolf':
      return { body: '#6b7582', dark: '#39404a', accent: '#c9d4e0', eye: '#ff5247' };
    case 'tiger':
      return { body: '#de7c26', dark: '#331e10', accent: '#ffe0b3', eye: '#ffe64d' };
    case 'bear':
      return { body: '#6e452b', dark: '#3b2113', accent: '#c99c75', eye: '#ff6640' };
    case 'monkey':
      return { body: '#8f5932', dark: '#472814', accent: '#e0b384', eye: '#ffcf40' };
    case 'wildcat':
      return { body: '#453a4d', dark: '#241c2b', accent: '#d99ef5', eye: '#ff52a8' };
  }
}

export interface MonsterRenderParams {
  x: number;
  y: number;
  species: MonsterSpecies;
  theme: ThemeId;
  isBoss: boolean;
  facingLeft: boolean;
  walkPhase: number;
  telegraphPct: number; // 0..1 attack windup
  hitFlash: boolean;
  frozen: boolean;
  poisoned: boolean;
  hp: number;
  maxHp: number;
  koProgress: number; // 0 = alive, >0 dying fade/topple
  time: number;
}

export function drawMonster(ctx: CanvasRenderingContext2D, m: MonsterRenderParams): void {
  const s = m.isBoss ? 1.95 : 1.1;
  const col = getSpeciesColors(m.species, m.theme);
  const body = m.hitFlash ? '#ffffff' : m.frozen ? '#9ae8ff' : col.body;
  const dark = m.hitFlash ? '#ffe6e6' : m.frozen ? '#4d9ec4' : col.dark;
  const accent = m.hitFlash ? '#ffffff' : col.accent;
  const outline = '#17100e';
  const hop = Math.abs(Math.sin(m.walkPhase)) * -2.6 * s;
  const crouch = m.telegraphPct > 0 ? Math.sin(m.telegraphPct * Math.PI) * 3.5 * s : 0;

  ctx.save();
  if (m.koProgress > 0) {
    ctx.globalAlpha = Math.max(0, 1 - m.koProgress);
  }

  // Ground drop shadow
  ctx.fillStyle = 'rgba(10, 12, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y + 1 * s, 13 * s, 5.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss menace aura ring
  if (m.isBoss && m.koProgress === 0) {
    ctx.strokeStyle = `rgba(255, 72, 40, ${0.42 + Math.sin(m.time * 6) * 0.2})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 1, 28, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(m.x, m.y + hop + crouch);
  if (m.koProgress > 0) {
    ctx.rotate(m.koProgress * 1.1 * (m.facingLeft ? -1 : 1));
  }
  if (m.facingLeft) ctx.scale(-1, 1);

  const legSwing = Math.sin(m.walkPhase) * 3 * s;

  // Articulated fierce pixel beast anatomy per species (ZERO round blobs!)
  if (m.species === 'wolf' || m.species === 'wildcat') {
    // Whipping/bushy tail
    const tailWag = Math.sin(m.time * 9 + m.walkPhase) * 2.5 * s;
    pxRect(ctx, -17 * s, -15 * s + tailWag, 8 * s, 3.8 * s, outline);
    pxRect(ctx, -16 * s, -14.2 * s + tailWag, 6.2 * s, 2.2 * s, m.species === 'wildcat' ? accent : body);

    // 4 agile animated legs
    pxRect(ctx, -9 * s, -6 * s + legSwing * 0.5, 4 * s, 7.5 * s, outline);
    pxRect(ctx, -8.2 * s, -5.2 * s + legSwing * 0.5, 2.4 * s, 5.8 * s, dark);
    pxRect(ctx, 4 * s, -6 * s - legSwing * 0.5, 4 * s, 7.5 * s, outline);
    pxRect(ctx, 4.8 * s, -5.2 * s - legSwing * 0.5, 2.4 * s, 5.8 * s, dark);

    // Lean angular torso
    pxRect(ctx, -11 * s, -16 * s, 21 * s, 11.5 * s, outline);
    pxRect(ctx, -10 * s, -15 * s, 19 * s, 9.5 * s, body);
    // Fur ruff / stripes
    pxRect(ctx, 2 * s, -15 * s, 6.5 * s, 9 * s, accent);

    // Fierce pointed snout head
    pxRect(ctx, 4 * s, -22 * s, 12.5 * s, 11 * s, outline);
    pxRect(ctx, 5 * s, -21 * s, 10.5 * s, 9 * s, body);
    // Snout & white fangs
    pxRect(ctx, 13 * s, -17 * s, 6 * s, 5 * s, outline);
    pxRect(ctx, 13 * s, -16.2 * s, 4.8 * s, 3.4 * s, dark);
    pxRect(ctx, 15 * s, -13.4 * s, 1.5 * s, 2 * s, '#ffffff');
    // Sharp ears
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.moveTo(5.5 * s, -22 * s);
    ctx.lineTo(7.5 * s, -28 * s);
    ctx.lineTo(10.5 * s, -22 * s);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(6.3 * s, -22 * s);
    ctx.lineTo(7.6 * s, -26.4 * s);
    ctx.lineTo(9.6 * s, -22 * s);
    ctx.fill();
    // Glowing fierce eye
    pxRect(ctx, 10.5 * s, -19.2 * s, 3 * s, 2.2 * s, m.telegraphPct > 0 ? '#ffffff' : col.eye);
  } else if (m.species === 'tiger') {
    // Long curling striped tail
    pxRect(ctx, -18 * s, -14 * s + Math.sin(m.time * 7) * 2 * s, 9 * s, 3.2 * s, body);
    pxRect(ctx, -15 * s, -14 * s + Math.sin(m.time * 7) * 2 * s, 2 * s, 3.2 * s, dark);

    // Muscular legs & claws
    pxRect(ctx, -10 * s, -7 * s + legSwing * 0.45, 5 * s, 8.5 * s, outline);
    pxRect(ctx, -9 * s, -6 * s + legSwing * 0.45, 3.2 * s, 6.5 * s, body);
    pxRect(ctx, 5 * s, -7 * s - legSwing * 0.45, 5 * s, 8.5 * s, outline);
    pxRect(ctx, 6 * s, -6 * s - legSwing * 0.45, 3.2 * s, 6.5 * s, body);

    // Broad muscular striped body
    pxRect(ctx, -12 * s, -18 * s, 23 * s, 13 * s, outline);
    pxRect(ctx, -11 * s, -17 * s, 21 * s, 11 * s, body);
    pxRect(ctx, -6 * s, -17 * s, 2.2 * s, 8 * s, dark);
    pxRect(ctx, -1 * s, -17 * s, 2.2 * s, 8.5 * s, dark);
    pxRect(ctx, 4 * s, -17 * s, 2.2 * s, 7.5 * s, dark);

    // Roaring feline head
    pxRect(ctx, 5 * s, -24 * s, 13.5 * s, 12.5 * s, outline);
    pxRect(ctx, 6 * s, -23 * s, 11.5 * s, 10.5 * s, body);
    pxRect(ctx, 11 * s, -18.5 * s, 7.5 * s, 5.5 * s, accent);
    pxRect(ctx, 14 * s, -14.5 * s, 1.8 * s, 2.6 * s, '#ffffff');
    pxRect(ctx, 16.5 * s, -14.5 * s, 1.5 * s, 2.2 * s, '#ffffff');
    // Fierce slanted eyes
    pxRect(ctx, 11.5 * s, -21 * s, 3.4 * s, 2.2 * s, col.eye);
    // Rounded feline ears
    pxRect(ctx, 5.5 * s, -26.5 * s, 3.5 * s, 3 * s, dark);
    pxRect(ctx, 12 * s, -26.5 * s, 3.5 * s, 3 * s, dark);
  } else if (m.species === 'bear') {
    // Heavy stomping legs
    pxRect(ctx, -9.5 * s, -7.5 * s + legSwing * 0.35, 6 * s, 9 * s, outline);
    pxRect(ctx, -8.5 * s, -6.5 * s + legSwing * 0.35, 4 * s, 7 * s, dark);
    pxRect(ctx, 3.5 * s, -7.5 * s - legSwing * 0.35, 6 * s, 9 * s, outline);
    pxRect(ctx, 4.5 * s, -6.5 * s - legSwing * 0.35, 4 * s, 7 * s, dark);

    // Huge hunched bruiser shoulders
    pxRect(ctx, -13 * s, -24 * s, 26 * s, 19 * s, outline);
    pxRect(ctx, -12 * s, -23 * s, 24 * s, 17 * s, body);
    pxRect(ctx, -6 * s, -17 * s, 13 * s, 9 * s, accent); // chest crest

    // Raised smashing claw arm
    const slamLift = m.telegraphPct > 0 ? -9 * s * m.telegraphPct : Math.sin(m.walkPhase) * 2 * s;
    pxRect(ctx, 8 * s, -20 * s + slamLift, 7 * s, 11 * s, outline);
    pxRect(ctx, 9 * s, -19 * s + slamLift, 5 * s, 9 * s, body);
    pxRect(ctx, 13 * s, -11 * s + slamLift, 2.6 * s, 2.6 * s, '#fff5db');

    // Heavy snout head
    pxRect(ctx, -6 * s, -32 * s, 16 * s, 12 * s, outline);
    pxRect(ctx, -5 * s, -31 * s, 14 * s, 10 * s, body);
    pxRect(ctx, 6 * s, -26 * s, 7 * s, 5.5 * s, accent);
    pxRect(ctx, 9.5 * s, -22.5 * s, 2 * s, 2.2 * s, '#ffffff');
    pxRect(ctx, 3.5 * s, -28.5 * s, 3.2 * s, 2.2 * s, col.eye);
    pxRect(ctx, -5.5 * s, -34 * s, 3.5 * s, 3 * s, dark);
    pxRect(ctx, 5 * s, -34 * s, 3.5 * s, 3 * s, dark);
  } else {
    // Monkey / Ape ranged kiter
    // Curled tail
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-7 * s, -10 * s);
    ctx.quadraticCurveTo(-18 * s, -18 * s, -13 * s, -26 * s + Math.sin(m.time * 6) * 2 * s);
    ctx.stroke();

    // Agile legs
    pxRect(ctx, -6 * s, -6 * s + legSwing * 0.5, 4 * s, 7 * s, outline);
    pxRect(ctx, 2 * s, -6 * s - legSwing * 0.5, 4 * s, 7 * s, outline);
    // Crouched torso
    pxRect(ctx, -8 * s, -17 * s, 16 * s, 12 * s, outline);
    pxRect(ctx, -7 * s, -16 * s, 14 * s, 10 * s, body);
    pxRect(ctx, -3.5 * s, -14 * s, 8 * s, 7 * s, accent);
    // Throwing arm with projectile ready
    const armY = m.telegraphPct > 0 ? -24 * s : -15 * s;
    pxRect(ctx, 5 * s, armY, 5 * s, 8 * s, body);
    if (m.telegraphPct > 0.15) {
      ctx.fillStyle = col.eye;
      ctx.beginPath();
      ctx.arc(8 * s, armY - 2 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fierce primate face
    pxRect(ctx, -7 * s, -27 * s, 14 * s, 12 * s, outline);
    pxRect(ctx, -6 * s, -26 * s, 12 * s, 10 * s, body);
    pxRect(ctx, -3 * s, -23 * s, 9 * s, 6.5 * s, accent);
    pxRect(ctx, 0.5 * s, -22 * s, 2.2 * s, 2.2 * s, col.eye);
    pxRect(ctx, 4 * s, -22 * s, 2.2 * s, 2.2 * s, col.eye);
    pxRect(ctx, 1 * s, -18.5 * s, 4.5 * s, 1.8 * s, '#ffffff'); // bared teeth
    pxRect(ctx, -9 * s, -24 * s, 3 * s, 4 * s, dark);
    pxRect(ctx, 6 * s, -24 * s, 3 * s, 4 * s, dark);
  }

  // Boss royal horns / spike crown
  if (m.isBoss) {
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -32 * s);
    ctx.lineTo(-1 * s, -39 * s);
    ctx.lineTo(2 * s, -32 * s);
    ctx.lineTo(5 * s, -41 * s);
    ctx.lineTo(8 * s, -32 * s);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Telegraph flash exclamation
  if (m.telegraphPct > 0 && m.koProgress === 0) {
    ctx.save();
    ctx.font = `700 ${Math.round(14 * s)}px 'Chakra Petch', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe652';
    ctx.strokeStyle = '#330a0a';
    ctx.lineWidth = 3;
    ctx.strokeText('!', m.x, m.y - 36 * s);
    ctx.fillText('!', m.x, m.y - 36 * s);
    ctx.restore();
  }

  // Status tint dots (poison / freeze)
  if (m.poisoned && m.koProgress === 0) {
    ctx.fillStyle = '#7dff66';
    ctx.beginPath();
    ctx.arc(m.x + Math.sin(m.time * 7) * 8, m.y - 26 * s, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Compact overhead HP bar for regular damaged monsters
  if (!m.isBoss && m.hp < m.maxHp && m.hp > 0 && m.koProgress === 0) {
    const bw = 30;
    const bh = 4;
    const bx = m.x - bw / 2;
    const by = m.y - 38 * s;
    ctx.fillStyle = 'rgba(12, 10, 10, 0.85)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#e03e36';
    ctx.fillRect(bx, by, Math.max(0, (m.hp / m.maxHp) * bw), bh);
  }
}
