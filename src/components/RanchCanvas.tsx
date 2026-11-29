import {
  memo,
  useCallback,
  useEffect,
  useRef,
  type MutableRefObject,
  type PointerEvent,
} from 'react';
import { DECORATION_MAP } from '../data/customization';
import {
  FEED_TROUGH_POS,
  RANCH_HEIGHT,
  RANCH_WIDTH,
  TRAIN_POST_POS,
} from '../data/gameData';
import {
  drawAccessoryOverlay,
  drawPixelSprite,
  drawRanchDecoration,
  getPartnerPalette,
  getPartnerSpriteGrid,
  MONSTER_SPRITE_SIZE,
  PIXEL_ICONS,
} from '../data/sprites';
import type {
  BubbleIconType,
  DecorationId,
  FloatingText,
  Partner,
  RanchParticle,
  SpritePose,
} from '../types/game';

export interface LiveRanchSimState {
  partner: Partner;
  floatingTexts: FloatingText[];
  particles: RanchParticle[];
}

interface RanchCanvasProps {
  liveSimRef: MutableRefObject<LiveRanchSimState | null>;
  drawFnRef: MutableRefObject<((nowMs: number) => void) | null>;
  homePartners: Partner[];
  placedDecorations: DecorationId[];
  onTapRanch: (ranchX: number, ranchY: number, hitPartner: boolean) => void;
}

const RENDER_SCALE = 2;
const CANVAS_WIDTH = RANCH_WIDTH * RENDER_SCALE;
const CANVAS_HEIGHT = RANCH_HEIGHT * RENDER_SCALE;

const GRASS_TUFTS = [
  { x: 46, y: 140, tone: 'dark' as const },
  { x: 102, y: 248, tone: 'dark' as const },
  { x: 174, y: 318, tone: 'light' as const },
  { x: 234, y: 168, tone: 'dark' as const },
  { x: 298, y: 132, tone: 'light' as const },
  { x: 356, y: 236, tone: 'dark' as const },
  { x: 408, y: 332, tone: 'light' as const },
  { x: 478, y: 266, tone: 'dark' as const },
  { x: 548, y: 196, tone: 'dark' as const },
  { x: 564, y: 356, tone: 'light' as const },
  { x: 76, y: 392, tone: 'light' as const },
  { x: 264, y: 374, tone: 'dark' as const },
  { x: 384, y: 158, tone: 'dark' as const },
  { x: 522, y: 420, tone: 'light' as const },
  { x: 142, y: 468, tone: 'light' as const },
  { x: 318, y: 446, tone: 'light' as const },
  { x: 444, y: 486, tone: 'dark' as const },
  { x: 210, y: 528, tone: 'light' as const },
  { x: 92, y: 542, tone: 'dark' as const },
  { x: 542, y: 536, tone: 'dark' as const },
];

const FLOWERS = [
  { x: 72, y: 196, petal: '#d9d0a0' },
  { x: 216, y: 352, petal: '#d6cfc2' },
  { x: 438, y: 344, petal: '#cfa097' },
  { x: 552, y: 238, petal: '#d9d0a0' },
  { x: 328, y: 148, petal: '#d6cfc2' },
  { x: 128, y: 444, petal: '#cfa097' },
  { x: 492, y: 464, petal: '#d6cfc2' },
  { x: 86, y: 556, petal: '#d9d0a0' },
  { x: 548, y: 552, petal: '#cfa097' },
];

const PEBBLES = [
  { x: 112, y: 142 },
  { x: 176, y: 162 },
  { x: 138, y: 174 },
  { x: 454, y: 146 },
  { x: 518, y: 164 },
  { x: 486, y: 178 },
  { x: 300, y: 582 },
  { x: 334, y: 604 },
  { x: 312, y: 622 },
];

// Cached static offscreen layers so 400+ background fillRect calls run only ONCE.
let cachedStaticBg: HTMLCanvasElement | null = null;
let cachedSouthFence: HTMLCanvasElement | null = null;

function getStaticBackgroundCanvas(): HTMLCanvasElement {
  if (cachedStaticBg) return cachedStaticBg;
  const off = document.createElement('canvas');
  off.width = CANVAS_WIDTH;
  off.height = CANVAS_HEIGHT;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawRanchBackground(ctx);
  }
  cachedStaticBg = off;
  return off;
}

function getSouthFenceCanvas(): HTMLCanvasElement {
  if (cachedSouthFence) return cachedSouthFence;
  const off = document.createElement('canvas');
  off.width = CANVAS_WIDTH;
  off.height = CANVAS_HEIGHT;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawHorizontalFence(ctx, 20, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 40, 280, 360);
  }
  cachedSouthFence = off;
  return off;
}

function drawRanchBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#44573b';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 76);

  ctx.fillStyle = '#3b4c33';
  for (let x = 0; x < CANVAS_WIDTH; x += 48) {
    ctx.fillRect(x, 6, 32, 34);
    ctx.fillRect(x + 6, 2, 20, 8);
    ctx.fillRect(x + 24, 10, 28, 30);
  }

  const bushCenters = [28, 92, 166, 250, 344, 434, 520, 598];
  for (const bx of bushCenters) {
    ctx.fillStyle = '#384830';
    ctx.fillRect(bx - 38, 22, 76, 46);
    ctx.fillRect(bx - 30, 14, 60, 12);
    ctx.fillRect(bx - 18, 10, 36, 8);
    ctx.fillStyle = '#4b6041';
    ctx.fillRect(bx - 32, 22, 62, 28);
    ctx.fillRect(bx - 24, 14, 46, 12);
    ctx.fillStyle = '#5a714f';
    ctx.fillRect(bx - 24, 16, 30, 12);
    ctx.fillRect(bx + 8, 22, 18, 10);
    ctx.fillRect(bx - 14, 12, 16, 6);
    ctx.fillStyle = '#3f5136';
    ctx.fillRect(bx - 20, 36, 6, 4);
    ctx.fillRect(bx + 4, 34, 8, 4);
    ctx.fillRect(bx - 4, 44, 10, 4);
  }

  ctx.fillStyle = '#6a8059';
  ctx.fillRect(0, 68, CANVAS_WIDTH, CANVAS_HEIGHT - 68);

  ctx.fillStyle = '#657a54';
  for (let ty = 72; ty < CANVAS_HEIGHT; ty += 32) {
    for (let tx = 0; tx < CANVAS_WIDTH; tx += 32) {
      if (((tx / 32 + ty / 32) | 0) % 2 === 0) {
        ctx.fillRect(tx, ty, 32, 32);
      }
    }
  }

  ctx.fillStyle = '#5b6f4b';
  ctx.fillRect(20, 92, CANVAS_WIDTH - 40, 8);

  drawRoundedDirtPatch(ctx, 82, 124, 134, 72);
  drawRoundedDirtPatch(ctx, 434, 126, 122, 70);
  // Subtle warm foreground meadow clearing for the enlarged partner
  ctx.fillStyle = '#71885f';
  ctx.fillRect(68, 356, CANVAS_WIDTH - 136, 196);
  ctx.fillStyle = '#789065';
  ctx.fillRect(92, 376, CANVAS_WIDTH - 184, 156);

  ctx.fillStyle = '#8b7d65';
  ctx.fillRect(280, CANVAS_HEIGHT - 68, 80, 68);
  ctx.fillStyle = '#9a8b72';
  ctx.fillRect(286, CANVAS_HEIGHT - 64, 68, 64);
  ctx.fillStyle = '#a4957c';
  ctx.fillRect(294, CANVAS_HEIGHT - 58, 52, 54);

  for (const pb of PEBBLES) {
    ctx.fillStyle = '#756852';
    ctx.fillRect(pb.x, pb.y + 2, 6, 2);
    ctx.fillStyle = '#b1a38a';
    ctx.fillRect(pb.x, pb.y, 6, 2);
  }

  for (const tuft of GRASS_TUFTS) {
    ctx.fillStyle = tuft.tone === 'dark' ? '#586d48' : '#748b63';
    ctx.fillRect(tuft.x, tuft.y, 2, 8);
    ctx.fillRect(tuft.x - 4, tuft.y + 4, 2, 4);
    ctx.fillRect(tuft.x - 2, tuft.y + 2, 2, 6);
    ctx.fillRect(tuft.x + 4, tuft.y + 2, 2, 6);
    ctx.fillRect(tuft.x + 6, tuft.y + 4, 2, 4);
  }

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

  drawHorizontalFence(ctx, 20, CANVAS_WIDTH - 20, 68);
  drawFeedingTrough(ctx, FEED_TROUGH_POS.x * RENDER_SCALE, FEED_TROUGH_POS.y * RENDER_SCALE);
  drawTrainingPost(ctx, TRAIN_POST_POS.x * RENDER_SCALE, TRAIN_POST_POS.y * RENDER_SCALE);
  drawVerticalFence(ctx, 20, 68, CANVAS_HEIGHT - 32);
  drawVerticalFence(ctx, CANVAS_WIDTH - 32, 68, CANVAS_HEIGHT - 32);
}

function drawRoundedDirtPatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = '#7c765a';
  ctx.fillRect(x + 8, y, w - 16, h);
  ctx.fillRect(x, y + 8, w, h - 16);
  ctx.fillStyle = '#8c7e66';
  ctx.fillRect(x + 10, y + 4, w - 20, h - 8);
  ctx.fillRect(x + 4, y + 10, w - 8, h - 20);
  ctx.fillStyle = '#9b8c73';
  ctx.fillRect(x + 14, y + 8, w - 28, h - 16);
  ctx.fillRect(x + 8, y + 14, w - 16, h - 28);
  ctx.fillStyle = '#a6977e';
  ctx.fillRect(x + 22, y + 18, 16, 4);
  ctx.fillRect(x + w - 42, y + h - 22, 18, 4);
}

function drawFeedingTrough(ctx: CanvasRenderingContext2D, centerX: number, centerY: number) {
  const fx = centerX - 42;
  const fy = centerY - 34;

  ctx.fillStyle = '#6f624c';
  ctx.fillRect(fx + 4, fy + 34, 80, 8);
  ctx.fillRect(fx + 8, fy + 40, 72, 4);

  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(fx + 4, fy + 28, 10, 10);
  ctx.fillRect(fx + 70, fy + 28, 10, 10);
  ctx.fillStyle = '#634934';
  ctx.fillRect(fx + 6, fy + 30, 6, 6);
  ctx.fillRect(fx + 72, fy + 30, 6, 6);

  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(fx, fy + 8, 84, 26);

  ctx.fillStyle = '#735840';
  ctx.fillRect(fx + 4, fy + 12, 76, 18);
  ctx.fillStyle = '#886b50';
  ctx.fillRect(fx + 4, fy + 12, 76, 4);
  ctx.fillStyle = '#5c4430';
  ctx.fillRect(fx + 4, fy + 20, 76, 2);
  ctx.fillRect(fx + 4, fy + 26, 76, 4);

  ctx.fillStyle = '#474a4f';
  ctx.fillRect(fx + 14, fy + 10, 4, 22);
  ctx.fillRect(fx + 66, fy + 10, 4, 22);
  ctx.fillStyle = '#6d7178';
  ctx.fillRect(fx + 14, fy + 12, 2, 18);
  ctx.fillRect(fx + 66, fy + 12, 2, 18);

  ctx.fillStyle = '#b99c52';
  ctx.fillRect(fx + 8, fy + 4, 68, 10);
  ctx.fillStyle = '#cfb56b';
  ctx.fillRect(fx + 12, fy + 2, 30, 8);
  ctx.fillRect(fx + 22, fy, 14, 4);
  ctx.fillStyle = '#6b9150';
  ctx.fillRect(fx + 42, fy + 4, 28, 8);
  ctx.fillStyle = '#7da65f';
  ctx.fillRect(fx + 46, fy + 2, 18, 4);
  ctx.fillStyle = '#be6b52';
  ctx.fillRect(fx + 28, fy + 4, 6, 6);
  ctx.fillRect(fx + 56, fy + 6, 6, 6);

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

function drawTrainingPost(ctx: CanvasRenderingContext2D, centerX: number, centerY: number) {
  const tx = centerX - 12;
  const ty = centerY - 50;

  ctx.fillStyle = '#6f624c';
  ctx.fillRect(tx - 10, ty + 48, 46, 10);
  ctx.fillRect(tx - 6, ty + 54, 38, 4);

  ctx.fillStyle = '#4f514d';
  ctx.fillRect(tx - 2, ty + 44, 28, 10);
  ctx.fillStyle = '#747770';
  ctx.fillRect(tx, ty + 46, 24, 6);
  ctx.fillStyle = '#8b8e87';
  ctx.fillRect(tx + 2, ty + 46, 10, 2);

  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(tx + 4, ty + 4, 16, 44);
  ctx.fillStyle = '#765940';
  ctx.fillRect(tx + 6, ty + 6, 12, 40);
  ctx.fillStyle = '#8e7054';
  ctx.fillRect(tx + 8, ty + 6, 4, 38);
  ctx.fillStyle = '#9c7e62';
  ctx.fillRect(tx + 6, ty + 6, 12, 4);

  ctx.fillStyle = '#3f2d1f';
  ctx.fillRect(tx - 14, ty + 14, 52, 12);
  ctx.fillStyle = '#7d6046';
  ctx.fillRect(tx - 12, ty + 16, 48, 8);
  ctx.fillStyle = '#96775a';
  ctx.fillRect(tx - 12, ty + 16, 48, 2);

  ctx.fillStyle = '#5e5545';
  ctx.fillRect(tx - 12, ty + 14, 12, 12);
  ctx.fillRect(tx + 24, ty + 14, 12, 12);
  ctx.fillStyle = '#b9ab8d';
  ctx.fillRect(tx - 10, ty + 16, 8, 8);
  ctx.fillRect(tx + 26, ty + 16, 8, 8);

  ctx.fillStyle = '#5e5545';
  ctx.fillRect(tx + 4, ty + 28, 16, 10);
  ctx.fillStyle = '#c5b48b';
  ctx.fillRect(tx + 6, ty + 28, 12, 2);
  ctx.fillRect(tx + 6, ty + 32, 12, 2);
  ctx.fillRect(tx + 6, ty + 36, 12, 2);
  ctx.fillStyle = '#a4926a';
  ctx.fillRect(tx + 6, ty + 30, 12, 2);
  ctx.fillRect(tx + 6, ty + 34, 12, 2);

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
  ctx.fillStyle = 'rgba(38, 49, 31, 0.28)';
  if (gapStart !== undefined && gapEnd !== undefined) {
    ctx.fillRect(x1, y + 30, gapStart - x1, 4);
    ctx.fillRect(gapEnd, y + 30, x2 - gapEnd, 4);
  } else {
    ctx.fillRect(x1, y + 30, x2 - x1, 4);
  }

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

  for (let px = x1; px <= x2 - 12; px += 48) {
    if (gapStart !== undefined && gapEnd !== undefined && px + 12 > gapStart && px < gapEnd) {
      continue;
    }
    drawFencePost(ctx, px, y);
  }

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
  ctx.fillStyle = '#9c7e62';
  ctx.fillRect(px + 2, py + 2, 8, 4);
}

function drawVerticalFence(ctx: CanvasRenderingContext2D, x: number, y1: number, y2: number) {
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

  const iconSize = 16;
  const padX = 8;
  const w = hasText ? padX + iconSize + 6 + textW + padX : 30;
  const h = 28;
  const bx = Math.round(Math.max(12, Math.min(CANVAS_WIDTH - 12 - w, centerX - w / 2)));
  const by = Math.round(Math.max(6, bottomY - h));

  ctx.fillStyle = '#1e1913';
  ctx.fillRect(bx + 2, by, w - 4, h);
  ctx.fillRect(bx, by + 2, w, h - 4);

  ctx.fillStyle = '#fcfaf2';
  ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);

  const tailX = Math.round(Math.max(bx + 6, Math.min(bx + w - 12, centerX - 3)));
  ctx.fillStyle = '#1e1913';
  ctx.fillRect(tailX - 2, by + h, 10, 4);
  ctx.fillRect(tailX, by + h + 4, 6, 2);
  ctx.fillStyle = '#fcfaf2';
  ctx.fillRect(tailX, by + h - 2, 6, 4);

  const iconData = PIXEL_ICONS[icon];
  if (iconData) {
    drawPixelSprite(
      ctx,
      iconData.grid,
      iconData.palette,
      bx + (hasText ? padX : 7),
      by + 6,
      2,
      false
    );
  }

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
  const bx = Math.round(Math.max(8, Math.min(CANVAS_WIDTH - 8 - w, centerX - w / 2)));
  const by = Math.round(Math.min(CANVAS_HEIGHT - h - 4, topY));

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

function drawSleepBadge(ctx: CanvasRenderingContext2D, x: number, y: number, label: string) {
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
  const bx = Math.round(Math.max(8, Math.min(CANVAS_WIDTH - 8 - w, centerX - w / 2)));
  const by = Math.round(Math.max(6, Math.min(CANVAS_HEIGHT - h - 6, centerY - h / 2)));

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

function getPartnerPose(partner: Partner): SpritePose {
  const frame = partner.animFrame === 0 ? '1' : '2';
  if (partner.isSick && partner.activity !== 'resting' && partner.activity !== 'curing') {
    return `sick${frame}` as SpritePose;
  }
  switch (partner.activity) {
    case 'eating':
      return `eat${frame}` as SpritePose;
    case 'training':
      return `train${frame}` as SpritePose;
    case 'resting':
      return `sleep${frame}` as SpritePose;
    case 'playing':
      return `play${frame}` as SpritePose;
    case 'petting':
    case 'washing':
    case 'curing':
      return `happy${frame}` as SpritePose;
    default:
      return `walk${frame}` as SpritePose;
  }
}

export const RanchCanvas = memo(function RanchCanvas({
  liveSimRef,
  drawFnRef,
  homePartners,
  placedDecorations,
  onTapRanch,
}: RanchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const homePartnersRef = useRef(homePartners);
  const placedDecorationsRef = useRef(placedDecorations);

  homePartnersRef.current = homePartners;
  placedDecorationsRef.current = placedDecorations;

  const drawFrame = useCallback(
    (nowMs: number) => {
      const sim = liveSimRef.current;
      if (!sim) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      let ctx = ctxRef.current;
      if (!ctx) {
        ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctxRef.current = ctx;
      }

      const { partner, floatingTexts, particles } = sim;
      const curHome = homePartnersRef.current;
      const curDecos = placedDecorationsRef.current;

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getStaticBackgroundCanvas(), 0, 0);

      const nowSec = nowMs / 1000;
      const decoAnimTick = Math.floor(nowSec * 2);

      // Background ranch decorations (behind partner)
      for (const decoId of curDecos) {
        if (decoId === 'arch') continue;
        const def = DECORATION_MAP[decoId];
        if (def) {
          drawRanchDecoration(ctx, decoId, def.x, def.y, decoAnimTick);
        }
      }

      // Archived home partners strolling gently in the upper background meadow (small for depth)
      if (curHome.length > 0) {
        const visibleHome = curHome.slice(0, 6);
        for (let idx = 0; idx < visibleHome.length; idx++) {
          const hp = visibleHome[idx];
          const laneY = 110 + (idx % 2) * 26;
          const speed = 16 + (idx % 3) * 4;
          const span = 420;
          const phase = (nowSec * speed + idx * 95) % (span * 2);
          const goingRight = phase < span;
          const hx = Math.round(108 + (goingRight ? phase : span * 2 - phase));
          const hy = laneY + Math.round(Math.sin(nowSec * 2.2 + idx * 1.7) * 3);
          const hPose: SpritePose = Math.floor(nowSec * 2.4 + idx) % 2 === 0 ? 'walk1' : 'walk2';

          ctx.fillStyle = 'rgba(32, 42, 26, 0.26)';
          ctx.fillRect(hx - 20, hy + 52, 40, 10);

          const hGrid = getPartnerSpriteGrid(hp.formId, hPose, hp.pattern, hp.bodyShape ?? 'round');
          const hPal = getPartnerPalette(hp.bodyColor, hp.pattern, false, hp.formId);
          drawPixelSprite(ctx, hGrid, hPal, hx - 32, hy, 2, !goingRight);
          if (hp.equippedAccessory) {
            drawAccessoryOverlay(ctx, hp.equippedAccessory, hx - 32, hy, 2, !goingRight);
          }
        }
      }

      const mx = Math.round(partner.x * RENDER_SCALE);
      const my = Math.round(partner.y * RENDER_SCALE);
      const partnerPixelSize = 14;
      const spriteDisplayPx = MONSTER_SPRITE_SIZE * partnerPixelSize; // 32 * 14 = 448px (~70% of 640px canvas, ~40% of screen height)

      // Ground shadow scaled proportionally for 448px foreground partner
      ctx.fillStyle = 'rgba(32, 42, 26, 0.34)';
      ctx.fillRect(mx - 128, my - 10, 256, 26);
      ctx.fillRect(mx - 104, my - 16, 208, 38);

      const hopY =
        (partner.activity === 'training' || partner.activity === 'playing') &&
        partner.animFrame === 0
          ? -18
          : partner.activity === 'petting' && partner.animFrame === 1
            ? -14
            : partner.activity === 'walking' && partner.animFrame === 1
              ? -7
              : 0;

      const pose = getPartnerPose(partner);
      const grid = getPartnerSpriteGrid(
        partner.formId,
        pose,
        partner.pattern,
        partner.bodyShape ?? 'round'
      );
      const palette = getPartnerPalette(
        partner.bodyColor,
        partner.pattern,
        partner.isSick,
        partner.formId
      );
      const spriteDrawX = mx - spriteDisplayPx / 2;
      const spriteDrawY = my - 394 + hopY;
      drawPixelSprite(
        ctx,
        grid,
        palette,
        spriteDrawX,
        spriteDrawY,
        partnerPixelSize,
        partner.facing === 'left'
      );
      if (partner.equippedAccessory) {
        drawAccessoryOverlay(
          ctx,
          partner.equippedAccessory,
          spriteDrawX,
          spriteDrawY,
          partnerPixelSize,
          partner.facing === 'left'
        );
      }

      if (partner.activity === 'resting') {
        const zY = Math.max(24, my - 292 - (partner.animFrame === 1 ? 12 : 0));
        const zX = Math.min(CANVAS_WIDTH - 24, mx + 132 + (partner.animFrame === 1 ? 10 : 0));
        drawSleepBadge(ctx, zX, zY, partner.animFrame === 1 ? 'Z' : 'z');
      }

      if (partner.actionDuration > 0 && partner.activity !== 'petting') {
        const pct = Math.max(0, Math.min(1, partner.actionProgress / partner.actionDuration));
        const barW = 136;
        const barX = mx - barW / 2;
        const barY = Math.min(CANVAS_HEIGHT - 44, my + 12);
        ctx.fillStyle = '#1b1712';
        ctx.fillRect(barX - 2, barY - 2, barW + 4, 14);
        ctx.fillStyle = '#3d372e';
        ctx.fillRect(barX, barY, barW, 10);
        ctx.fillStyle =
          partner.activity === 'training'
            ? '#f5cb4d'
            : partner.activity === 'eating'
              ? '#ed8152'
              : partner.activity === 'playing'
                ? '#ff96c5'
                : partner.activity === 'washing'
                  ? '#7ce0ff'
                  : '#79d698';
        ctx.fillRect(barX, barY, Math.round(barW * pct), 10);
      }

      // Speech bubble (isolated inside Canvas, zero React re-renders)
      let displayBubble: BubbleIconType = partner.bubble;
      let displayText = partner.bubbleText;
      if (displayBubble === 'none') {
        if (partner.isSick) {
          displayBubble = 'sick';
          displayText = 'うぅ…だるいよ…';
        } else if (partner.hunger <= 35) {
          displayBubble = 'hungry';
          displayText = 'おなかすいたな…';
        } else if (partner.cleanliness <= 35) {
          displayBubble = 'dirty';
          displayText = 'ちょっと汚れたかも';
        } else if (partner.fatigue >= 68) {
          displayBubble = 'tired';
          displayText = 'すこし休みたいな…';
        } else if (partner.mood <= 36) {
          displayBubble = 'gloomy';
          displayText = '遊んでほしいな…';
        }
      }

      if (displayBubble !== 'none') {
        const bubbleBottomY = Math.max(38, my - 344 + hopY);
        drawSpeechBubble(ctx, mx, bubbleBottomY, displayBubble, displayText);
      }

      const labelY = partner.actionDuration > 0 && partner.activity !== 'petting' ? my + 30 : my + 16;
      drawSolidNameplate(ctx, mx, labelY, partner.name);

      // Cached foreground south fence & optional gate flower arch
      ctx.drawImage(getSouthFenceCanvas(), 0, 0);
      if (curDecos.includes('arch')) {
        const archDef = DECORATION_MAP.arch;
        drawRanchDecoration(ctx, 'arch', archDef.x, archDef.y, decoAnimTick);
      }

      for (const pt of particles) {
        const px = Math.round(pt.x * RENDER_SCALE);
        const py = Math.round(pt.y * RENDER_SCALE);
        if (pt.kind === 'zzz') {
          drawSleepBadge(ctx, px, py, 'z');
        } else if (pt.kind === 'heart') {
          const heart = PIXEL_ICONS.heart;
          drawPixelSprite(ctx, heart.grid, heart.palette, px - 6, py - 6, 2, false);
        } else if (pt.kind === 'bubble') {
          const soap = PIXEL_ICONS.soap;
          drawPixelSprite(ctx, soap.grid, soap.palette, px - 6, py - 6, 2, false);
        } else {
          const sz = Math.max(4, pt.size * RENDER_SCALE);
          ctx.fillStyle = '#1f1b14';
          ctx.fillRect(px - 1, py - 1, sz + 2, sz + 2);
          ctx.fillStyle = pt.color;
          ctx.fillRect(px, py, sz, sz);
        }
      }

      for (const ft of floatingTexts) {
        drawFloatingToast(
          ctx,
          Math.round(ft.x * RENDER_SCALE),
          Math.round(ft.y * RENDER_SCALE),
          ft.text,
          ft.color
        );
      }
    },
    [liveSimRef]
  );

  useEffect(() => {
    drawFnRef.current = drawFrame;
    drawFrame(performance.now());
    return () => {
      if (drawFnRef.current === drawFrame) {
        drawFnRef.current = null;
      }
    };
  }, [drawFnRef, drawFrame]);

  useEffect(() => {
    drawFrame(performance.now());
  }, [homePartners, placedDecorations, drawFrame]);

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      const sim = liveSimRef.current;
      if (!canvas || !sim) return;
      const rect = canvas.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * RANCH_WIDTH;
      const clickY = ((e.clientY - rect.top) / rect.height) * RANCH_HEIGHT;

      const dx = clickX - sim.partner.x;
      const dy = clickY - (sim.partner.y - 96);
      const hitPartner = Math.abs(dx) <= 92 && Math.abs(dy) <= 96;
      onTapRanch(clickX, clickY, hitPartner);
    },
    [liveSimRef, onTapRanch]
  );

  return (
    <div className="rpg-window p-0.5 select-none flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="relative flex-1 min-h-0 w-full overflow-hidden border-2 border-[#3b2f1f] bg-[#44573b] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handlePointerDown}
          className="pixel-canvas block max-w-full max-h-full w-auto h-auto cursor-pointer touch-manipulation"
          aria-label="モンスター牧場（タップするとパートナーが寄ってきて撫でられます）"
        />
      </div>
    </div>
  );
});
