import { useEffect, useRef } from 'react';
import {
  drawPixelSprite,
  getMonsterPalette,
  MONSTER_SPRITE_SIZE,
  PIXEL_ICONS,
  SPECIES_SPRITES,
  type PixelIconKey,
} from '../data/sprites';
import type { SpeciesId, SpritePose } from '../types/game';

interface MonsterSpriteCanvasProps {
  species: SpeciesId;
  isVariant?: boolean;
  pose?: SpritePose;
  animate?: boolean;
  /** Integer pixel multiplier for 32x32 sprites (1 = 32px, 2 = 64px, 3 = 96px) */
  pixelSize?: number;
  flipX?: boolean;
  className?: string;
}

export function MonsterSpriteCanvas({
  species,
  isVariant = false,
  pose = 'walk1',
  animate = false,
  pixelSize = 2,
  flipX = false,
  className = '',
}: MonsterSpriteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotSize = Math.max(1, Math.round(pixelSize));
  const size = MONSTER_SPRITE_SIZE * dotSize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const spriteSet = SPECIES_SPRITES[species] ?? SPECIES_SPRITES.mocorin;
    const palette = getMonsterPalette(species, isVariant);

    const drawFrame = (framePose: SpritePose) => {
      ctx.clearRect(0, 0, size, size);
      drawPixelSprite(
        ctx,
        spriteSet.poses[framePose],
        palette,
        0,
        0,
        dotSize,
        flipX
      );
    };

    if (!animate) {
      drawFrame(pose);
      return;
    }

    let toggle = false;
    const basePrefix = pose.slice(0, -1) as 'walk' | 'eat' | 'train' | 'sleep';
    drawFrame(`${basePrefix}1` as SpritePose);

    const timer = window.setInterval(() => {
      toggle = !toggle;
      drawFrame(`${basePrefix}${toggle ? '2' : '1'}` as SpritePose);
    }, 360);

    return () => window.clearInterval(timer);
  }, [species, isVariant, pose, animate, dotSize, flipX, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pixel-canvas block shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

interface PixelIconCanvasProps {
  icon: PixelIconKey;
  pixelSize?: number;
  className?: string;
}

export function PixelIconCanvas({
  icon,
  pixelSize = 2,
  className = '',
}: PixelIconCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = 8 * pixelSize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    const data = PIXEL_ICONS[icon];
    drawPixelSprite(ctx, data.grid, data.palette, 0, 0, pixelSize, false);
  }, [icon, pixelSize, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pixel-canvas block shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
