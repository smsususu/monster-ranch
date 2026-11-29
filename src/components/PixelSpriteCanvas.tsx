import { memo, useEffect, useRef } from 'react';
import {
  drawAccessoryOverlay,
  drawPixelSprite,
  getEggPalette,
  getEggSpriteGrid,
  getPartnerPalette,
  getPartnerSpriteGrid,
  getSilhouettePalette,
  MONSTER_SPRITE_SIZE,
  PIXEL_ICONS,
  type PixelIconKey,
} from '../data/sprites';
import type {
  AccessoryId,
  BodyColorId,
  BodyShapeId,
  EggColor,
  PartnerFormId,
  PatternId,
  SpritePose,
} from '../types/game';

interface PartnerSpriteCanvasProps {
  formId: PartnerFormId;
  bodyColor: BodyColorId;
  pattern: PatternId;
  bodyShape?: BodyShapeId;
  accessoryId?: AccessoryId | null;
  pose?: SpritePose;
  isSick?: boolean;
  silhouette?: boolean;
  pixelSize?: number;
  flipX?: boolean;
  className?: string;
}

export const PartnerSpriteCanvas = memo(function PartnerSpriteCanvas({
  formId,
  bodyColor,
  pattern,
  bodyShape = 'round',
  accessoryId = null,
  pose = 'walk1',
  isSick = false,
  silhouette = false,
  pixelSize = 2,
  flipX = false,
  className = '',
}: PartnerSpriteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = MONSTER_SPRITE_SIZE * pixelSize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    const grid = getPartnerSpriteGrid(
      formId,
      pose,
      silhouette ? 'plain' : pattern,
      bodyShape
    );
    const palette = silhouette
      ? getSilhouettePalette()
      : getPartnerPalette(bodyColor, pattern, isSick, formId);
    drawPixelSprite(ctx, grid, palette, 0, 0, pixelSize, flipX);
    if (!silhouette && accessoryId) {
      drawAccessoryOverlay(ctx, accessoryId, 0, 0, pixelSize, flipX);
    }
  }, [
    formId,
    bodyColor,
    pattern,
    bodyShape,
    accessoryId,
    pose,
    isSick,
    silhouette,
    pixelSize,
    flipX,
    size,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pixel-canvas block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
});

interface EggSpriteCanvasProps {
  eggColor: EggColor;
  phase?: 'idle' | 'wobble' | 'crack';
  pixelSize?: number;
  className?: string;
}

export const EggSpriteCanvas = memo(function EggSpriteCanvas({
  eggColor,
  phase = 'idle',
  pixelSize = 2,
  className = '',
}: EggSpriteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = MONSTER_SPRITE_SIZE * pixelSize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    const grid = getEggSpriteGrid(phase);
    const palette = getEggPalette(eggColor);
    drawPixelSprite(ctx, grid, palette, 0, 0, pixelSize, false);
  }, [eggColor, phase, pixelSize, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pixel-canvas block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
});

interface PixelIconCanvasProps {
  icon: PixelIconKey;
  pixelSize?: number;
  className?: string;
}

export const PixelIconCanvas = memo(function PixelIconCanvas({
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
    const iconData = PIXEL_ICONS[icon];
    if (!iconData) return;
    drawPixelSprite(ctx, iconData.grid, iconData.palette, 0, 0, pixelSize, false);
  }, [icon, pixelSize, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pixel-canvas inline-block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
});
