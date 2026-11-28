import { useEffect, useRef, type PointerEvent } from 'react';
import {
  FEED_TROUGH_POS,
  RANCH_HEIGHT,
  RANCH_WIDTH,
  TRAIN_POST_POS,
} from '../data/gameData';
import {
  drawPixelSprite,
  getMonsterPalette,
  MONSTER_SPRITE_SIZE,
  PIXEL_ICONS,
  SPECIES_SPRITES,
} from '../data/sprites';
import type {
  BubbleIconType,
  FloatingText,
  Monster,
  RanchParticle,
  SpritePose,
} from '../types/game';

interface RanchCanvasProps {
  monsters: Monster[];
  selectedMonsterId: string;
  floatingTexts: FloatingText[];
  particles: RanchParticle[];
  onSelectMonster: (id: string) => void;
}

// Render at 2x logical pixel density (640x400) while keeping simulation coords (320x200) untouched
const RENDER_SCALE = 2;
const CANVAS_WIDTH = RANCH_WIDTH * RENDER_SCALE;
const CANVAS_HEIGHT = RANCH_HEIGHT * RENDER_SCALE;

// Muted, low-contrast grass tufts and wildflowers so vibrant 32x32 monsters pop cleanly
const GRASS_TUFTS = [
  { x: 46, y: 140, tone: 'dark' as const },
  { x: 102, y: 248, tone: 'dark' as const },
  { x: 174, y: 304, tone: 'light' as const },
  { x: 234, y: 168, tone: 'dark' as const },
  { x: 298, y: 132, tone: 'light' as const },
  { x: 356, y: 236, tone: 'dark' as const },
  { x: 408, y: 310, tone: 'light' as const },
  { x: 478, y: 266, tone: 'dark' as const },
  { x: 548, y: 196, tone: 'dark' as const },
  { x: 564, y: 314, tone: 'light' as const },
  { x: 76, y: 320, tone: 'light' as const },
  { x: 264, y: 294, tone: 'dark' as const },
  { x: 384, y: 158, tone: 'dark' as const },
  { x: 522, y: 280, tone: 'light' as const },
  { x: 142, y: 214, tone: 'light' as const },
  { x: 318, y: 204, tone: 'light' as const },
  { x: 444, y: 214, tone: 'dark' as const },
  { x: 210, y: 268, tone: 'light' as const },
];

const FLOWERS = [
  { x: 72, y: 196, petal: '#d9d0a0' },
  { x: 216, y: 326, petal: '#d6cfc2' },
  { x: 438, y: 326, petal: '#cfa097' },
  { x: 552, y: 238, petal: '#d9d0a0' },
  { x: 328, y: 148, petal: '#d6cfc2' },
  { x: 128, y: 296, petal: '#cfa097' },
  { x: 492, y: 344, petal: '#d6cfc2' },
];

const PEBBLES = [
  { x: 112, y: 142 },
  { x: 176, y: 162 },
  { x: 138, y: 174 },
  { x: 454, y: 146 },
  { x: 518, y: 164 },
  { x: 486, y: 178 },
  { x: 300, y: 356 },
  { x: 334, y: 374 },
  { x: 312, y: 388 },
];

function drawRanchBackground(ctx: CanvasRenderingContext2D) {
  // 1. Muted distant woodland strip above north fence
  ctx.fillStyle = '#44573b';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 76);

  // Distant treeline ridge
  ctx.fillStyle = '#3b4c33';
  for (let x = 0; x < CANVAS_WIDTH; x += 48) {
    ctx.fillRect(x, 6, 32, 34);
    ctx.fillRect(x + 6, 2, 20, 8);
    ctx.fillRect(x + 24, 10, 28, 30);
  }

  // Rolling detailed 2x pixel hedgerow along northern horizon (muted sage/olive)
  const bushCenters = [28, 92, 166, 250, 344, 434, 520, 598];
  for (const bx of bushCenters) {
    // Deep shadow base
    ctx.fillStyle = '#384830';
    ctx.fillRect(bx - 38, 22, 76, 46);
    ctx.fillRect(bx - 30, 14, 60, 12);
    ctx.fillRect(bx - 18, 10, 36, 8);
    // Mid foliage canopy
    ctx.fillStyle = '#4b6041';
    ctx.fillRect(bx - 32, 22, 62, 28);
    ctx.fillRect(bx - 24, 14, 46, 12);
    // Soft upper leaf highlights
    ctx.fillStyle = '#5a714f';
    ctx.fillRect(bx - 24, 16, 30, 12);
    ctx.fillRect(bx + 8, 22, 18, 10);
    ctx.fillRect(bx - 14, 12, 16, 6);
    // Subtle leaf pixel dither
    ctx.fillStyle = '#3f5136';
    ctx.fillRect(bx - 20, 36, 6, 4);
    ctx.fillRect(bx + 4, 34, 8, 4);
    ctx.fillRect(bx - 4, 44, 10, 4);
  }

  // 2. Main muted meadow grass (low saturation & low contrast)
  ctx.fillStyle = '#6a8059';
  ctx.fillRect(0, 68, CANVAS_WIDTH, CANVAS_HEIGHT - 68);

  // Gentle tile checker texture (very subtle contrast)
  ctx.fillStyle = '#657a54';
  for (let ty = 72; ty < CANVAS_HEIGHT; ty += 32) {
    for (let tx = 0; tx < CANVAS_WIDTH; tx += 32) {
      if (((tx / 32 + ty / 32) | 0) % 2 === 0) {
        ctx.fillRect(tx, ty, 32, 32);
      }
    }
  }

  // Soft shaded grass strip right under northern fence
  ctx.fillStyle = '#5b6f4b';
  ctx.fillRect(20, 92, CANVAS_WIDTH - 40, 8);

  // 3. Soft warm taupe dirt patches (muted so monsters stand out cleanly)
  // Feeding trough dirt clearing
  drawRoundedDirtPatch(ctx, 82, 118, 134, 72);
  // Training post dirt clearing
  drawRoundedDirtPatch(ctx, 434, 122, 122, 70);
  // South gate dirt path
  ctx.fillStyle = '#8b7d65';
  ctx.fillRect(280, 332, 80, 68);
  ctx.fillStyle = '#9a8b72';
  ctx.fillRect(286, 336, 68, 64);
  ctx.fillStyle = '#a4957c';
  ctx.fillRect(294, 342, 52, 54);

  // Subtle pebbles on dirt areas
  for (const pb of PEBBLES) {
    ctx.fillStyle = '#756852';
    ctx.fillRect(pb.x, pb.y + 2, 6, 2);
    ctx.fillStyle = '#b1a38a';
    ctx.fillRect(pb.x, pb.y, 6, 2);
  }

  // 4. Fine 2x pixel grass tufts
  for (const tuft of GRASS_TUFTS) {
    ctx.fillStyle = tuft.tone === 'dark' ? '#586d48' : '#748b63';
    ctx.fillRect(tuft.x, tuft.y, 2, 8);
    ctx.fillRect(tuft.x - 4, tuft.y + 4, 2, 4);
    ctx.fillRect(tuft.x - 2, tuft.y + 2, 2, 6);
    ctx.fillRect(tuft.x + 4, tuft.y + 2, 2, 6);
    ctx.fillRect(tuft.x + 6, tuft.y + 4, 2, 4);
  }

  // 5. Muted wildflowers
  for (const f of FLOWERS) {
    ctx.fillStyle = '#506441';
    ctx.fillRect(f.x, f.y + 4, 2, 4);
    ctx.fillRect(f.x - 2, f.y + 6, 2, 2);
    ctx.fillStyle = f.petal;
    ctx.fillRect(f.x - 4, f.y, 4, 2);
    ctx.fillRect(f.x + 2, f.y, 4, 2);
    ctx.fillRect(f.x, f.y - 4, 2, 4);
    ctx.fillRect(f.x, f.y + 2, 2, 2);
    ctx.fillStyle = '#b98f4d';
    ctx.fillRect(f.x, f.y, 2, 2);
  }

  // 6. Back (North) Wooden Fence at 2x detail
  drawHorizontalFence(ctx, 20, CANVAS_WIDTH - 20, 68);

  // 7. Detailed 2x Feeding Trough (餌場) in upper-left
  drawFeedingTrough(
    ctx,
    FEED_TROUGH_POS.x * RENDER_SCALE,
    FEED_TROUGH_POS.y * RENDER_SCALE
  );

  // 8. Detailed 2x Training Post (訓練場) in upper-right
  drawTrainingPost(
    ctx,
    TRAIN_POST_POS.x * RENDER_SCALE,
    TRAIN_POST_POS.y * RENDER_SCALE
  );

  // 9. Side Vertical Fences (Left & Right)
  drawVerticalFence(ctx, 20, 68, 368);
  drawVerticalFence(ctx, CANVAS_WIDTH - 32, 68, 368);
}

function drawRoundedDirtPatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  // Soft grass-dirt border
  ctx.fillStyle = '#7c765a';
  ctx.fillRect(x + 8, y, w - 16, h);
  ctx.fillRect(x, y + 8, w, h - 16);
  // Outer taupe rim
  ctx.fillStyle = '#8c7e66';
  ctx.fillRect(x + 10, y + 4, w - 20, h - 8);
  ctx.fillRect(x + 4, y + 10, w - 8, h - 20);
  // Inner packed earth
  ctx.fillStyle = '#9b8c73';
  ctx.fillRect(x + 14, y + 8, w - 28, h - 16);
  ctx.fillRect(x + 8, y + 14, w - 16, h - 28);
  // Subtle dry highlight speckles
  ctx.fillStyle = '#a6977e';
  ctx.fillRect(x + 22, y + 18, 16, 4);
  ctx.fillRect(x + w - 42, y + h - 22, 18, 4);
}

function drawFeedingTrough(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number
) {
  const fx = centerX - 42;
  const fy = centerY - 34;

  // Ground shadow
  ctx.fillStyle = '#6f624c';
  ctx.fillRect(fx + 4, fy + 34, 80, 8);
  ctx.fillRect(fx + 8, fy + 40, 72, 4);

  // Trough legs
  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(fx + 4, fy + 28, 10, 10);
  ctx.fillRect(fx + 70, fy + 28, 10, 10);
  ctx.fillStyle = '#634934';
  ctx.fillRect(fx + 6, fy + 30, 6, 6);
  ctx.fillRect(fx + 72, fy + 30, 6, 6);

  // Main wooden trough box outline
  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(fx, fy + 8, 84, 26);

  // Wooden planks & grain
  ctx.fillStyle = '#735840';
  ctx.fillRect(fx + 4, fy + 12, 76, 18);
  ctx.fillStyle = '#886b50';
  ctx.fillRect(fx + 4, fy + 12, 76, 4);
  ctx.fillStyle = '#5c4430';
  ctx.fillRect(fx + 4, fy + 20, 76, 2);
  ctx.fillRect(fx + 4, fy + 26, 76, 4);

  // Iron reinforcing bands
  ctx.fillStyle = '#474a4f';
  ctx.fillRect(fx + 14, fy + 10, 4, 22);
  ctx.fillRect(fx + 66, fy + 10, 4, 22);
  ctx.fillStyle = '#6d7178';
  ctx.fillRect(fx + 14, fy + 12, 2, 18);
  ctx.fillRect(fx + 66, fy + 12, 2, 18);

  // Muted golden hay & pasture greens inside trough
  ctx.fillStyle = '#b99c52';
  ctx.fillRect(fx + 8, fy + 4, 68, 10);
  ctx.fillStyle = '#cfb56b';
  ctx.fillRect(fx + 12, fy + 2, 30, 8);
  ctx.fillRect(fx + 22, fy, 14, 4);
  ctx.fillStyle = '#6b9150';
  ctx.fillRect(fx + 42, fy + 4, 28, 8);
  ctx.fillStyle = '#7da65f';
  ctx.fillRect(fx + 46, fy + 2, 18, 4);
  // Small root veggies
  ctx.fillStyle = '#be6b52';
  ctx.fillRect(fx + 28, fy + 4, 6, 6);
  ctx.fillRect(fx + 56, fy + 6, 6, 6);

  // Small wooden water bucket beside trough
  const bx = fx + 88;
  const by = fy + 18;
  ctx.fillStyle = '#6f624c';
  ctx.fillRect(bx, by + 16, 18, 4);
  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(bx, by + 2, 18, 16);
  ctx.fillStyle = '#755b44';
  ctx.fillRect(bx + 2, by + 4, 14, 12);
  ctx.fillStyle = '#474a4f';
  ctx.fillRect(bx + 2, by + 10, 14, 2);
  ctx.fillStyle = '#5c8294';
  ctx.fillRect(bx + 4, by + 4, 10, 4);
}

function drawTrainingPost(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number
) {
  const tx = centerX - 12;
  const ty = centerY - 50;

  // Ground shadow
  ctx.fillStyle = '#6f624c';
  ctx.fillRect(tx - 10, ty + 48, 46, 10);
  ctx.fillRect(tx - 6, ty + 54, 38, 4);

  // Stone base anchor
  ctx.fillStyle = '#4f514d';
  ctx.fillRect(tx - 2, ty + 44, 28, 10);
  ctx.fillStyle = '#747770';
  ctx.fillRect(tx, ty + 46, 24, 6);
  ctx.fillStyle = '#8b8e87';
  ctx.fillRect(tx + 2, ty + 46, 10, 2);

  // Main wooden vertical post
  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(tx + 4, ty + 4, 16, 44);
  ctx.fillStyle = '#765940';
  ctx.fillRect(tx + 6, ty + 6, 12, 40);
  ctx.fillStyle = '#8e7054';
  ctx.fillRect(tx + 8, ty + 6, 4, 38);
  // Post top cap
  ctx.fillStyle = '#9c7e62';
  ctx.fillRect(tx + 6, ty + 6, 12, 4);

  // Crossbar arm
  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(tx - 14, ty + 14, 52, 12);
  ctx.fillStyle = '#7d6046';
  ctx.fillRect(tx - 12, ty + 16, 48, 8);
  ctx.fillStyle = '#96775a';
  ctx.fillRect(tx - 12, ty + 16, 48, 2);

  // Padded canvas training wraps on left & right ends
  ctx.fillStyle = '#5e5545';
  ctx.fillRect(tx - 12, ty + 14, 12, 12);
  ctx.fillRect(tx + 24, ty + 14, 12, 12);
  ctx.fillStyle = '#b9ab8d';
  ctx.fillRect(tx - 10, ty + 16, 8, 8);
  ctx.fillRect(tx + 26, ty + 16, 8, 8);

  // Coiled rope wrapping around center trunk
  ctx.fillStyle = '#5e5545';
  ctx.fillRect(tx + 4, ty + 28, 16, 10);
  ctx.fillStyle = '#c5b48b';
  ctx.fillRect(tx + 6, ty + 28, 12, 2);
  ctx.fillRect(tx + 6, ty + 32, 12, 2);
  ctx.fillRect(tx + 6, ty + 36, 12, 2);
  ctx.fillStyle = '#a4926a';
  ctx.fillRect(tx + 6, ty + 30, 12, 2);
  ctx.fillRect(tx + 6, ty + 34, 12, 2);

  // Small stone training weight beside post
  ctx.fillStyle = '#4a4c49';
  ctx.fillRect(tx + 34, ty + 42, 18, 12);
  ctx.fillStyle = '#6d706b';
  ctx.fillRect(tx + 36, ty + 44, 14, 8);
  ctx.fillStyle = '#898c86';
  ctx.fillRect(tx + 38, ty + 44, 6, 4);
}

function drawHorizontalFence(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  gapStart?: number,
  gapEnd?: number
) {
  // Subtle cast shadow under fence
  ctx.fillStyle = 'rgba(38, 49, 31, 0.28)';
  if (gapStart !== undefined && gapEnd !== undefined) {
    ctx.fillRect(x1, y + 30, gapStart - x1, 4);
    ctx.fillRect(gapEnd, y + 30, x2 - gapEnd, 4);
  } else {
    ctx.fillRect(x1, y + 30, x2 - x1, 4);
  }

  // Horizontal wooden rails with grain & trim
  const drawRail = (ry: number) => {
    const drawSegment = (sx: number, sw: number) => {
      if (sw <= 0) return;
      ctx.fillStyle = '#412f20';
      ctx.fillRect(sx, ry, sw, 8);
      ctx.fillStyle = '#735840';
      ctx.fillRect(sx, ry + 2, sw, 4);
      ctx.fillStyle = '#8b6e52';
      ctx.fillRect(sx, ry + 2, sw, 2);
    };

    if (gapStart !== undefined && gapEnd !== undefined) {
      drawSegment(x1, gapStart - x1);
      drawSegment(gapEnd, x2 - gapEnd);
    } else {
      drawSegment(x1, x2 - x1);
    }
  };

  drawRail(y + 8);
  drawRail(y + 20);

  // Vertical fence posts
  for (let px = x1; px <= x2 - 12; px += 48) {
    if (
      gapStart !== undefined &&
      gapEnd !== undefined &&
      px + 12 > gapStart &&
      px < gapEnd
    ) {
      continue;
    }
    drawFencePost(ctx, px, y);
  }

  // Emphasized gateposts when a south gate gap exists
  if (gapStart !== undefined && gapEnd !== undefined) {
    drawFencePost(ctx, gapStart - 12, y - 2, true);
    drawFencePost(ctx, gapEnd, y - 2, true);
  }
}

function drawFencePost(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  isGatePost = false
) {
  const h = isGatePost ? 34 : 32;
  ctx.fillStyle = '#3b2a1c';
  ctx.fillRect(px, py, 12, h);
  ctx.fillStyle = '#6c523b';
  ctx.fillRect(px + 2, py + 2, 8, h - 4);
  ctx.fillStyle = '#896c50';
  ctx.fillRect(px + 2, py + 2, 4, h - 6);
  // Beveled top cap
  ctx.fillStyle = '#9c7e62';
  ctx.fillRect(px + 2, py + 2, 8, 4);
}

function drawVerticalFence(
  ctx: CanvasRenderingContext2D,
  x: number,
  y1: number,
  y2: number
) {
  ctx.fillStyle = '#412f20';
  ctx.fillRect(x + 2, y1, 8, y2 - y1);
  ctx.fillStyle = '#755a41';
  ctx.fillRect(x + 4, y1, 4, y2 - y1);
  ctx.fillStyle = '#8b6e52';
  ctx.fillRect(x + 4, y1, 2, y2 - y1);

  for (let py = y1; py <= y2; py += 48) {
    ctx.fillStyle = '#3b2a1c';
    ctx.fillRect(x, py, 12, 24);
    ctx.fillStyle = '#6c523b';
    ctx.fillRect(x + 2, py + 2, 8, 20);
    ctx.fillStyle = '#96785c';
    ctx.fillRect(x + 2, py + 2, 8, 4);
  }
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  bottomY: number,
  icon: Exclude<BubbleIconType, 'none'>,
  text?: string
) {
  const hasText = Boolean(text && text.length > 0);
  const bubbleFont = '700 15px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
  let textW = 0;
  if (hasText && text) {
    ctx.font = bubbleFont;
    textW = Math.ceil(ctx.measureText(text).width);
  }

  const iconSize = 16; // 8x8 icon rendered at pixelSize=2
  const padX = 8;
  const w = hasText ? padX + iconSize + 6 + textW + padX : 30;
  const h = 28;
  const bx = Math.round(
    Math.max(12, Math.min(CANVAS_WIDTH - 12 - w, centerX - w / 2))
  );
  const by = Math.round(Math.max(6, bottomY - h));

  // Crisp 2px dark border + solid cream-white panel (never translucent)
  ctx.fillStyle = '#1e1913';
  ctx.fillRect(bx + 2, by, w - 4, h);
  ctx.fillRect(bx, by + 2, w, h - 4);

  ctx.fillStyle = '#fcfaf2';
  ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);

  // Pointer tail
  const tailX = Math.round(
    Math.max(bx + 6, Math.min(bx + w - 12, centerX - 3))
  );
  ctx.fillStyle = '#1e1913';
  ctx.fillRect(tailX - 2, by + h, 10, 4);
  ctx.fillRect(tailX, by + h + 4, 6, 2);
  ctx.fillStyle = '#fcfaf2';
  ctx.fillRect(tailX, by + h - 2, 6, 4);

  // 2x pixel icon inside bubble
  const iconData = PIXEL_ICONS[icon];
  drawPixelSprite(
    ctx,
    iconData.grid,
    iconData.palette,
    bx + (hasText ? padX : 7),
    by + 6,
    2,
    false
  );

  if (hasText && text) {
    ctx.fillStyle = '#1b1610';
    ctx.font = bubbleFont;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, bx + padX + iconSize + 6, by + h / 2 + 1);
  }
}

function drawSolidNameplate(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  name: string
) {
  ctx.font = '700 15px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
  const textW = Math.ceil(ctx.measureText(name).width);
  const padX = 10;
  const w = textW + padX * 2;
  const h = 24;
  const bx = Math.round(
    Math.max(8, Math.min(CANVAS_WIDTH - 8 - w, centerX - w / 2))
  );
  const by = Math.round(Math.min(CANVAS_HEIGHT - h - 4, topY));

  // Solid retro RPG nameplate window
  ctx.fillStyle = '#191612';
  ctx.fillRect(bx, by, w, h);
  ctx.fillStyle = '#f5eed9';
  ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
  ctx.fillStyle = '#24201a';
  ctx.fillRect(bx + 4, by + 4, w - 8, h - 8);

  ctx.fillStyle = '#fffbf0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, bx + w / 2, by + h / 2 + 1);
}

function drawSleepBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string
) {
  const w = label === 'Z' ? 20 : 16;
  const h = label === 'Z' ? 20 : 16;
  const bx = Math.round(x - w / 2);
  const by = Math.round(y - h / 2);

  ctx.fillStyle = '#1d1914';
  ctx.fillRect(bx, by, w, h);
  ctx.fillStyle = '#fcfaf2';
  ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);

  ctx.fillStyle = '#233245';
  ctx.font =
    label === 'Z'
      ? '800 14px "M PLUS Rounded 1c", sans-serif'
      : '700 12px "M PLUS Rounded 1c", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + w / 2, by + h / 2 + 1);
}

function drawFloatingToast(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  text: string,
  color: string
) {
  ctx.font = '700 15px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
  const textW = Math.ceil(ctx.measureText(text).width);
  const w = textW + 16;
  const h = 24;
  const bx = Math.round(
    Math.max(8, Math.min(CANVAS_WIDTH - 8 - w, centerX - w / 2))
  );
  const by = Math.round(
    Math.max(6, Math.min(CANVAS_HEIGHT - h - 6, centerY - h / 2))
  );

  // Solid dark toast box with colored accent border so text never sits directly on grass
  ctx.fillStyle = '#16130f';
  ctx.fillRect(bx, by, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
  ctx.fillStyle = '#211d17';
  ctx.fillRect(bx + 4, by + 4, w - 8, h - 8);

  ctx.fillStyle = '#fffbf0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + h / 2 + 1);
}

function getMonsterPose(monster: Monster): SpritePose {
  const frame = monster.animFrame === 0 ? '1' : '2';
  switch (monster.activity) {
    case 'eating':
      return `eat${frame}` as SpritePose;
    case 'training':
      return `train${frame}` as SpritePose;
    case 'resting':
      return `sleep${frame}` as SpritePose;
    default:
      return `walk${frame}` as SpritePose;
  }
}

export function RanchCanvas({
  monsters,
  selectedMonsterId,
  floatingTexts,
  particles,
  onSelectMonster,
}: RanchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 1. Muted 2x pixel-art pasture scenery
    drawRanchBackground(ctx);

    // 2. Depth-sorted monsters (by Y)
    const sorted = [...monsters].sort((a, b) => a.y - b.y);
    const blinkOn = Math.floor(Date.now() / 360) % 2 === 0;
    const spriteDisplayPx = MONSTER_SPRITE_SIZE * 2; // 32x32 sprite drawn at 2x = 64x64

    for (const m of sorted) {
      const mx = Math.round(m.x * RENDER_SCALE);
      const my = Math.round(m.y * RENDER_SCALE);
      const isSelected = m.id === selectedMonsterId;

      // Selection ground cursor (crisp 2x pixel corner brackets)
      if (isSelected) {
        ctx.fillStyle = '#1f1b14';
        ctx.fillRect(mx - 32, my - 10, 12, 6);
        ctx.fillRect(mx - 32, my - 10, 6, 12);
        ctx.fillRect(mx + 20, my - 10, 12, 6);
        ctx.fillRect(mx + 26, my - 10, 6, 12);
        ctx.fillRect(mx - 32, my + 8, 12, 6);
        ctx.fillRect(mx - 32, my + 2, 6, 12);
        ctx.fillRect(mx + 20, my + 8, 12, 6);
        ctx.fillRect(mx + 26, my + 2, 6, 12);

        ctx.fillStyle = blinkOn ? '#fff29c' : '#e6b83c';
        ctx.fillRect(mx - 30, my - 8, 10, 4);
        ctx.fillRect(mx - 30, my - 8, 4, 10);
        ctx.fillRect(mx + 20, my - 8, 10, 4);
        ctx.fillRect(mx + 26, my - 8, 4, 10);
        ctx.fillRect(mx - 30, my + 8, 10, 4);
        ctx.fillRect(mx - 30, my + 2, 4, 10);
        ctx.fillRect(mx + 20, my + 8, 10, 4);
        ctx.fillRect(mx + 26, my + 2, 4, 10);
      }

      // Soft oval pixel ground shadow
      ctx.fillStyle = 'rgba(32, 42, 26, 0.36)';
      ctx.fillRect(mx - 22, my - 2, 44, 10);
      ctx.fillRect(mx - 18, my - 4, 36, 14);

      // Subtle bounce when training or walking
      const hopY =
        m.activity === 'training' && m.animFrame === 0
          ? -6
          : m.activity === 'walking' && m.animFrame === 1
            ? -2
            : 0;

      // Draw 32x32 pixel sprite at 2x scale (= 64x64)
      const spriteSet = SPECIES_SPRITES[m.species] ?? SPECIES_SPRITES.mocorin;
      const palette = getMonsterPalette(m.species, m.isVariant);
      const pose = getMonsterPose(m);
      drawPixelSprite(
        ctx,
        spriteSet.poses[pose],
        palette,
        mx - spriteDisplayPx / 2,
        my - 56 + hopY,
        2,
        m.facing === 'left'
      );

      // Unmistakable animated Zzz badge beside sleeping monsters
      if (m.activity === 'resting') {
        const zY = my - 44 - (m.animFrame === 1 ? 6 : 0);
        const zX = mx + 26 + (m.animFrame === 1 ? 4 : 0);
        drawSleepBadge(ctx, zX, zY, m.animFrame === 1 ? 'Z' : 'z');
      }

      // Progress bar beneath monster when eating / training / resting
      if (
        (m.activity === 'eating' ||
          m.activity === 'training' ||
          m.activity === 'resting') &&
        m.actionDuration > 0
      ) {
        const pct = Math.max(0, Math.min(1, m.actionProgress / m.actionDuration));
        const barW = 50;
        const barX = mx - barW / 2;
        const barY = my + 12;
        ctx.fillStyle = '#1b1712';
        ctx.fillRect(barX - 2, barY - 2, barW + 4, 10);
        ctx.fillStyle = '#3d372e';
        ctx.fillRect(barX, barY, barW, 6);
        ctx.fillStyle =
          m.activity === 'training'
            ? '#f5cb4d'
            : m.activity === 'eating'
              ? '#ed8152'
              : '#79d698';
        ctx.fillRect(barX, barY, Math.round(barW * pct), 6);
      }

      // Speech bubble / urgent need indicator
      let displayBubble: BubbleIconType = m.bubble;
      let displayText = m.bubbleText;
      if (displayBubble === 'none') {
        if (m.hunger >= 66) displayBubble = 'hungry';
        else if (m.fatigue >= 68) displayBubble = 'tired';
        else if (m.mood <= 36) displayBubble = 'gloomy';
      }

      if (displayBubble !== 'none') {
        drawSpeechBubble(ctx, mx, my - 58 + hopY, displayBubble, displayText);
      }

      // Solid opaque nameplate beneath selected monster (never bare text on grass)
      if (isSelected) {
        const labelY = m.actionDuration > 0 ? my + 24 : my + 14;
        drawSolidNameplate(ctx, mx, labelY, m.name);
      }
    }

    // 3. Foreground (South) Wooden Fence with entrance gate gap
    drawHorizontalFence(ctx, 20, CANVAS_WIDTH - 20, 360, 280, 360);

    // 4. Particles (crumbs, sweat, sparkles, Zzz)
    for (const p of particles) {
      const px = Math.round(p.x * RENDER_SCALE);
      const py = Math.round(p.y * RENDER_SCALE);
      if (p.kind === 'zzz') {
        drawSleepBadge(ctx, px, py, 'z');
      } else {
        const sz = Math.max(4, p.size * RENDER_SCALE);
        ctx.fillStyle = '#1f1b14';
        ctx.fillRect(px - 1, py - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, sz, sz);
      }
    }

    // 5. Floating stat-up / feedback toasts on solid dark panels
    for (const ft of floatingTexts) {
      drawFloatingToast(
        ctx,
        Math.round(ft.x * RENDER_SCALE),
        Math.round(ft.y * RENDER_SCALE),
        ft.text,
        ft.color
      );
    }
  }, [monsters, selectedMonsterId, floatingTexts, particles]);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * RANCH_WIDTH;
    const clickY = ((e.clientY - rect.top) / rect.height) * RANCH_HEIGHT;

    // Prioritize front-most monster (highest Y) within generous tap hitbox
    const sortedFrontFirst = [...monsters].sort((a, b) => b.y - a.y);
    for (const m of sortedFrontFirst) {
      const centerX = m.x;
      const centerY = m.y - 12;
      const dx = clickX - centerX;
      const dy = clickY - centerY;
      if (Math.abs(dx) <= 22 && Math.abs(dy) <= 22) {
        onSelectMonster(m.id);
        return;
      }
    }
  };

  return (
    <div className="rpg-window p-2 sm:p-2.5 select-none">
      <div className="relative w-full overflow-hidden border-2 border-[#3b2f1f] bg-[#44573b]">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handlePointerDown}
          className="pixel-canvas block w-full h-auto cursor-pointer touch-manipulation"
          aria-label="モンスター牧場フィールド（モンスターをタップして選択）"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-[#efe8d8]">
        <span>牧場のモンスターをタップして詳細・行動を選べます</span>
        <span className="hidden sm:inline whitespace-nowrap shrink-0 text-[#dcd3bc]">
          左奥：餌場 ／ 右奥：訓練場
        </span>
      </div>
    </div>
  );
}
