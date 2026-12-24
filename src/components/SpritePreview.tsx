import { useEffect, useRef } from 'react';
import { getOutfitById, getWeaponSkinById } from '../game/catalog';
import { drawHero } from '../game/spriteRenderer';
import { ClassId, Direction, Gender } from '../game/types';

interface SpritePreviewProps {
  width?: number;
  height?: number;
  scale?: number;
  gender: Gender;
  skinColor: string;
  hairColor: string;
  classId: ClassId;
  outfitId: string;
  weaponSkinId: string;
  dir?: Direction;
  moving?: boolean;
  label?: string;
}

export function SpritePreview({
  width = 120,
  height = 120,
  scale = 1.9,
  gender,
  skinColor,
  hairColor,
  classId,
  outfitId,
  weaponSkinId,
  dir = 'down',
  moving = false,
  label,
}: SpritePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    const start = performance.now();
    const outfit = getOutfitById(outfitId);
    const weaponSkin = getWeaponSkinById(weaponSkinId);

    const draw = (ts: number) => {
      const t = (ts - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      drawHero(ctx, {
        x: width / 2,
        y: height * 0.78,
        scale,
        dir,
        walkPhase: t * (moving ? 9 : 0),
        moving,
        attackProgress: moving ? 0 : (Math.sin(t * 2.2) > 0.75 ? (Math.sin(t * 2.2) - 0.75) * 3.5 : 0),
        hitFlash: false,
        gender,
        skinColor,
        hairColor,
        classId,
        outfit,
        weaponSkin,
        time: t,
        label,
      });

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [width, height, scale, gender, skinColor, hairColor, classId, outfitId, weaponSkinId, dir, moving, label]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="pixelated block mx-auto pointer-events-none"
      aria-hidden="true"
    />
  );
}
