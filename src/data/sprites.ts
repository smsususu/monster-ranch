import type {
  AccessoryId,
  BodyColorId,
  BodyShapeId,
  BubbleIconType,
  DecorationId,
  EggColor,
  PartnerFormId,
  PatternId,
  SpritePose,
} from '../types/game';
import { BODY_COLORS, EGG_OPTION_MAP } from './gameData';

export type PixelPalette = Record<string, string>;

export const MONSTER_SPRITE_SIZE = 32;

type Grid = string[][];

function makeGrid(): Grid {
  return Array.from({ length: MONSTER_SPRITE_SIZE }, () =>
    Array.from({ length: MONSTER_SPRITE_SIZE }, () => '.')
  );
}

function px(g: Grid, x: number, y: number, ch: string): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= MONSTER_SPRITE_SIZE || iy < 0 || iy >= MONSTER_SPRITE_SIZE) {
    return;
  }
  g[iy][ix] = ch;
}

function rect(g: Grid, x: number, y: number, w: number, h: number, ch: string): void {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      px(g, x0 + dx, y0 + dy, ch);
    }
  }
}

function ellipse(
  g: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ch: string,
  onlyOn?: Set<string>
): void {
  const minX = Math.max(0, Math.floor(cx - rx - 1));
  const maxX = Math.min(MONSTER_SPRITE_SIZE - 1, Math.ceil(cx + rx + 1));
  const minY = Math.max(0, Math.floor(cy - ry - 1));
  const maxY = Math.min(MONSTER_SPRITE_SIZE - 1, Math.ceil(cy + ry + 1));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1.0) {
        if (!onlyOn || onlyOn.has(g[y][x])) {
          g[y][x] = ch;
        }
      }
    }
  }
}

function triangle(
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ch: string
): void {
  const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
  const maxX = Math.min(MONSTER_SPRITE_SIZE - 1, Math.ceil(Math.max(x0, x1, x2)));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
  const maxY = Math.min(MONSTER_SPRITE_SIZE - 1, Math.ceil(Math.max(y0, y1, y2)));
  const sign = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
    (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d1 = sign(x, y, x0, y0, x1, y1);
      const d2 = sign(x, y, x1, y1, x2, y2);
      const d3 = sign(x, y, x2, y2, x0, y0);
      const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
      const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(hasNeg && hasPos)) {
        g[y][x] = ch;
      }
    }
  }
}

function applyBodyShading(g: Grid, splitY: number): void {
  const snapshot = g.map((row) => [...row]);
  for (let y = 1; y < MONSTER_SPRITE_SIZE - 1; y++) {
    for (let x = 1; x < MONSTER_SPRITE_SIZE - 1; x++) {
      if (snapshot[y][x] !== 'A') continue;
      if (
        y < splitY &&
        (snapshot[y - 1][x] === '.' || snapshot[y - 1][x] === 'O') &&
        snapshot[y + 1][x] === 'A'
      ) {
        g[y][x] = 'H';
      } else if (
        y >= splitY &&
        (snapshot[y + 1][x] === '.' ||
          snapshot[y + 1][x] === 'O' ||
          snapshot[y + 2]?.[x] === '.')
      ) {
        g[y][x] = 'B';
      }
    }
  }
}

function applyOutline(g: Grid, outlineCh = 'O'): void {
  const snapshot = g.map((row) => [...row]);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < MONSTER_SPRITE_SIZE; y++) {
    for (let x = 0; x < MONSTER_SPRITE_SIZE; x++) {
      if (snapshot[y][x] !== '.') continue;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (
          nx >= 0 &&
          nx < MONSTER_SPRITE_SIZE &&
          ny >= 0 &&
          ny < MONSTER_SPRITE_SIZE &&
          snapshot[ny][nx] !== '.' &&
          snapshot[ny][nx] !== outlineCh
        ) {
          g[y][x] = outlineCh;
          break;
        }
      }
    }
  }
}

function toStrings(g: Grid): string[] {
  return g.map((row) => row.join(''));
}

function applyPatternOverlay(
  g: Grid,
  pattern: PatternId,
  bodyCx: number,
  bodyCy: number
): void {
  if (pattern === 'plain') return;
  const bodyTokens = new Set(['A', 'H', 'B']);
  const paintIfBody = (x: number, y: number, ch: string) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= MONSTER_SPRITE_SIZE || iy < 0 || iy >= MONSTER_SPRITE_SIZE) return;
    if (bodyTokens.has(g[iy][ix])) {
      g[iy][ix] = ch;
    }
  };

  if (pattern === 'spots') {
    const spots = [
      [bodyCx - 4, bodyCy - 3],
      [bodyCx - 2, bodyCy + 2],
      [bodyCx - 6, bodyCy + 1],
      [bodyCx + 1, bodyCy - 5],
    ];
    for (const [sx, sy] of spots) {
      paintIfBody(sx, sy, 'P');
      paintIfBody(sx + 1, sy, 'P');
      paintIfBody(sx, sy + 1, 'P');
    }
  } else if (pattern === 'stripes') {
    for (let y = bodyCy - 6; y <= bodyCy + 4; y += 3) {
      for (let x = bodyCx - 7; x <= bodyCx + 3; x++) {
        paintIfBody(x, y, 'P');
      }
    }
  } else if (pattern === 'heart') {
    const hx = bodyCx - 4;
    const hy = bodyCy - 1;
    paintIfBody(hx - 1, hy - 1, 'P');
    paintIfBody(hx + 1, hy - 1, 'P');
    paintIfBody(hx - 2, hy, 'P');
    paintIfBody(hx - 1, hy, 'P');
    paintIfBody(hx, hy, 'P');
    paintIfBody(hx + 1, hy, 'P');
    paintIfBody(hx + 2, hy, 'P');
    paintIfBody(hx - 1, hy + 1, 'P');
    paintIfBody(hx, hy + 1, 'P');
    paintIfBody(hx + 1, hy + 1, 'P');
    paintIfBody(hx, hy + 2, 'P');
  } else if (pattern === 'starlight') {
    const stars = [
      [bodyCx - 5, bodyCy - 3],
      [bodyCx - 1, bodyCy - 5],
      [bodyCx - 4, bodyCy + 2],
      [bodyCx + 2, bodyCy - 1],
    ];
    for (const [sx, sy] of stars) {
      paintIfBody(sx, sy, 'W');
      paintIfBody(sx - 1, sy, 'P');
      paintIfBody(sx + 1, sy, 'P');
      paintIfBody(sx, sy - 1, 'Q');
      paintIfBody(sx, sy + 1, 'Q');
    }
  } else if (pattern === 'rainbow') {
    for (let x = bodyCx - 7; x <= bodyCx + 3; x++) {
      paintIfBody(x, bodyCy - 4, 'P');
      paintIfBody(x, bodyCy - 2, 'Q');
      paintIfBody(x, bodyCy, 'F');
      paintIfBody(x, bodyCy + 2, 'D');
    }
  }
}

function drawFace(
  g: Grid,
  eyeX: number,
  eyeY: number,
  pose: SpritePose,
  narrow = false
): void {
  const isSleep = pose === 'sleep1' || pose === 'sleep2';
  const isHappy = pose === 'happy1' || pose === 'happy2' || pose === 'play1' || pose === 'play2';
  const isEat = pose === 'eat1' || pose === 'eat2';
  const isTrain = pose === 'train1' || pose === 'train2';
  const isSick = pose === 'sick1' || pose === 'sick2';

  const leftEyeX = eyeX - (narrow ? 4 : 5);
  const rightEyeX = eyeX + 2;

  if (isSleep) {
    rect(g, leftEyeX - 1, eyeY + 1, 3, 1, 'E');
    rect(g, rightEyeX - 1, eyeY + 1, 3, 1, 'E');
    px(g, leftEyeX - 2, eyeY + 2, 'F');
    px(g, rightEyeX + 2, eyeY + 2, 'F');
  } else if (isHappy) {
    px(g, leftEyeX - 1, eyeY + 1, 'E');
    px(g, leftEyeX, eyeY, 'E');
    px(g, leftEyeX + 1, eyeY + 1, 'E');
    px(g, rightEyeX - 1, eyeY + 1, 'E');
    px(g, rightEyeX, eyeY, 'E');
    px(g, rightEyeX + 1, eyeY + 1, 'E');
    rect(g, leftEyeX - 2, eyeY + 2, 2, 1, 'F');
    rect(g, rightEyeX + 1, eyeY + 2, 2, 1, 'F');
    px(g, eyeX - 1, eyeY + 3, 'E');
    px(g, eyeX, eyeY + 3, 'E');
  } else if (isSick) {
    px(g, leftEyeX - 1, eyeY, 'E');
    px(g, leftEyeX, eyeY + 1, 'E');
    px(g, leftEyeX - 1, eyeY + 2, 'E');
    px(g, rightEyeX + 1, eyeY, 'E');
    px(g, rightEyeX, eyeY + 1, 'E');
    px(g, rightEyeX + 1, eyeY + 2, 'E');
    px(g, eyeX - 1, eyeY + 3, 'E');
    px(g, eyeX, eyeY + 2, 'E');
    px(g, eyeX + 1, eyeY + 3, 'E');
  } else {
    rect(g, leftEyeX, eyeY, 2, 3, 'E');
    rect(g, rightEyeX, eyeY, 2, 3, 'E');
    px(g, leftEyeX, eyeY, 'W');
    px(g, rightEyeX, eyeY, 'W');
    if (isTrain) {
      px(g, leftEyeX, eyeY - 1, 'O');
      px(g, leftEyeX + 1, eyeY, 'O');
      px(g, rightEyeX + 1, eyeY - 1, 'O');
      px(g, rightEyeX, eyeY, 'O');
    }
    rect(g, leftEyeX - 2, eyeY + 3, 2, 1, 'F');
    rect(g, rightEyeX + 2, eyeY + 3, 2, 1, 'F');

    if (isEat) {
      const mouthH = pose === 'eat1' ? 2 : 1;
      rect(g, eyeX - 1, eyeY + 3, 3, mouthH, 'E');
      if (mouthH === 2) px(g, eyeX, eyeY + 4, 'F');
    } else {
      px(g, eyeX - 1, eyeY + 3, 'E');
      px(g, eyeX, eyeY + 3, 'E');
    }
  }
}

function roundedBox(
  g: Grid,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  ch: string
): void {
  const x0 = Math.round(cx - halfW);
  const y0 = Math.round(cy - halfH);
  const w = Math.round(halfW * 2);
  const h = Math.round(halfH * 2);
  rect(g, x0 + 1, y0, w - 2, h, ch);
  rect(g, x0, y0 + 1, w, h - 2, ch);
}

function buildBabyPose(
  pose: SpritePose,
  pattern: PatternId,
  bodyShape: BodyShapeId
): string[] {
  const g = makeGrid();
  const f2 = pose.endsWith('2');
  const isSleep = pose === 'sleep1' || pose === 'sleep2';
  const isPlay = pose === 'play1' || pose === 'play2';
  const isTrain = pose === 'train1' || pose === 'train2';
  const isHappy = pose === 'happy1' || pose === 'happy2';

  const bounceY = isSleep ? 3 : isPlay && f2 ? -3 : isTrain && f2 ? -2 : isHappy && f2 ? -2 : f2 ? -1 : 0;
  const cx = 16;
  const cy = 19 + bounceY;

  // Shape-specific head/crown & back accents before body
  if (bodyShape === 'spiky') {
    triangle(g, cx - 3, cy - 6, cx, cy - 12, cx + 3, cy - 6, 'D');
    triangle(g, cx - 8, cy - 3, cx - 12, cy - 7, cx - 5, cy - 6, 'D');
    triangle(g, cx + 5, cy - 6, cx + 11, cy - 7, cx + 8, cy - 3, 'D');
    triangle(g, cx - 8, cy + 1, cx - 12, cy + 2, cx - 7, cy + 4, 'B');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 5, cy - 7, 3.6, 3.0, 'H');
    ellipse(g, cx + 1, cy - 8, 4.0, 3.2, 'H');
    ellipse(g, cx + 6, cy - 6, 3.4, 2.8, 'H');
    ellipse(g, cx - 9, cy - 1, 3.4, 3.4, 'A');
    ellipse(g, cx + 9, cy - 1, 3.4, 3.4, 'A');
    ellipse(g, cx - 7, cy + 4, 3.4, 3.0, 'A');
    ellipse(g, cx + 7, cy + 4, 3.4, 3.0, 'A');
  } else if (bodyShape === 'square') {
    rect(g, cx - 7, cy - 11, 4, 4, 'D');
    rect(g, cx + 3, cy - 11, 4, 4, 'D');
    rect(g, cx - 2, cy - 10, 4, 2, 'H');
  } else {
    // round: cute little top tuft + rounded ear nubs
    ellipse(g, cx - 6, cy - 7, 2.6, 2.6, 'A');
    ellipse(g, cx + 6, cy - 7, 2.6, 2.6, 'A');
    px(g, cx - 1, cy - 9, 'D');
    px(g, cx, cy - 10, 'D');
    px(g, cx + 1, cy - 9, 'D');
    px(g, cx, cy - 8, 'D');
  }

  // Feet
  if (!isSleep) {
    const legShift = f2 ? 1 : 0;
    if (bodyShape === 'square') {
      rect(g, cx - 7 - legShift, cy + 6, 4, 4, 'B');
      rect(g, cx + 3 + legShift, cy + 6, 4, 4, 'B');
    } else {
      ellipse(g, cx - 4 - legShift, cy + 7, 2.6, 1.8, 'B');
      ellipse(g, cx + 4 + legShift, cy + 7, 2.6, 1.8, 'B');
    }
  }

  // Main baby body silhouette
  if (bodyShape === 'square') {
    roundedBox(g, cx, cy, isSleep ? 9 : 8, isSleep ? 6 : 7, 'A');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx, cy, isSleep ? 9.8 : 8.8, isSleep ? 6.8 : 7.8, 'A');
  } else if (bodyShape === 'spiky') {
    ellipse(g, cx, cy, isSleep ? 9.0 : 8.0, isSleep ? 6.2 : 7.2, 'A');
    triangle(g, cx - 7, cy - 5, cx - 10, cy - 10, cx - 3, cy - 7, 'A');
    triangle(g, cx + 3, cy - 7, cx + 10, cy - 10, cx + 7, cy - 5, 'A');
  } else {
    ellipse(g, cx, cy, isSleep ? 9.5 : 8.5, isSleep ? 6.5 : 7.5, 'A');
  }

  applyPatternOverlay(g, pattern, cx, cy);
  if (bodyShape === 'square') {
    rect(g, cx - 4, cy + 1, 9, 5, 'C');
  } else {
    ellipse(g, cx + 1, cy + 3, 5.2, 3.6, 'C', new Set(['A', 'H', 'B', 'P', 'Q']));
  }

  if (isPlay || isHappy || isTrain) {
    if (bodyShape === 'square') {
      rect(g, cx - 10, cy - 3 + (f2 ? -1 : 1), 3, 3, 'A');
      rect(g, cx + 7, cy - 3 + (f2 ? -1 : 1), 3, 3, 'A');
    } else {
      ellipse(g, cx - 8, cy - 2 + (f2 ? -1 : 1), 2, 1.6, 'A');
      ellipse(g, cx + 8, cy - 2 + (f2 ? -1 : 1), 2, 1.6, 'A');
    }
  } else if (!isSleep) {
    if (bodyShape === 'square') {
      rect(g, cx - 10, cy + 1, 3, 3, 'B');
      rect(g, cx + 7, cy + 1, 3, 3, 'B');
    } else {
      ellipse(g, cx - 8, cy + 2, 1.8, 1.5, 'B');
      ellipse(g, cx + 8, cy + 2, 1.8, 1.5, 'B');
    }
  }

  applyBodyShading(g, cy + 1);
  drawFace(g, cx + 2, cy - 2, pose, true);
  applyOutline(g);
  return toStrings(g);
}

function buildChildPose(
  pose: SpritePose,
  pattern: PatternId,
  bodyShape: BodyShapeId
): string[] {
  const g = makeGrid();
  const f2 = pose.endsWith('2');
  const isSleep = pose === 'sleep1' || pose === 'sleep2';
  const isPlay = pose === 'play1' || pose === 'play2';
  const isTrain = pose === 'train1' || pose === 'train2';
  const isHappy = pose === 'happy1' || pose === 'happy2';

  const bounceY = isSleep ? 3 : isPlay && f2 ? -3 : isTrain && f2 ? -2 : isHappy && f2 ? -2 : f2 ? -1 : 0;
  const cx = 16;
  const cy = 18 + bounceY;

  // Tail (shape-themed)
  const tailY = cy + 3 + (f2 ? -2 : 0);
  if (bodyShape === 'spiky') {
    triangle(g, cx - 8, tailY + 1, cx - 15, tailY - 3, cx - 9, tailY - 2, 'D');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 10, tailY, 3.8, 3.2, 'H');
    ellipse(g, cx - 12, tailY - 2, 2.6, 2.4, 'C');
  } else if (bodyShape === 'square') {
    rect(g, cx - 13, tailY - 2, 5, 4, 'D');
  } else {
    ellipse(g, cx - 10, tailY, 3.2, 2.0, 'A');
    ellipse(g, cx - 12, tailY - 1, 2.0, 1.6, 'D');
  }

  // Ears / Crest (shape-themed)
  if (bodyShape === 'spiky') {
    triangle(g, cx - 7, cy - 7, cx - 11, cy - 15 + (f2 ? 1 : 0), cx - 2, cy - 9, 'A');
    triangle(g, cx + 2, cy - 9, cx + 9, cy - 15 + (f2 ? 1 : 0), cx + 8, cy - 7, 'A');
    triangle(g, cx - 3, cy - 9, cx + 1, cy - 15, cx + 4, cy - 9, 'D');
    triangle(g, cx - 9, cy + 1, cx - 13, cy - 2, cx - 8, cy - 2, 'D');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 6, cy - 10 + (f2 ? 1 : 0), 3.4, 3.2, 'A');
    ellipse(g, cx + 6, cy - 10 + (f2 ? 1 : 0), 3.4, 3.2, 'A');
    ellipse(g, cx, cy - 10, 4.4, 2.8, 'H');
    ellipse(g, cx - 8, cy + 2, 3.6, 3.4, 'H');
    ellipse(g, cx + 7, cy + 2, 3.4, 3.2, 'H');
  } else if (bodyShape === 'square') {
    rect(g, cx - 8, cy - 14 + (f2 ? 1 : 0), 4, 6, 'A');
    rect(g, cx + 4, cy - 14 + (f2 ? 1 : 0), 4, 6, 'A');
    rect(g, cx - 7, cy - 13 + (f2 ? 1 : 0), 2, 3, 'D');
    rect(g, cx + 5, cy - 13 + (f2 ? 1 : 0), 2, 3, 'D');
  } else {
    triangle(g, cx - 6, cy - 7, cx - 8, cy - 14 + (f2 ? 1 : 0), cx - 2, cy - 9, 'A');
    triangle(g, cx + 2, cy - 9, cx + 6, cy - 14 + (f2 ? 1 : 0), cx + 7, cy - 7, 'A');
    px(g, cx - 6, cy - 11 + (f2 ? 1 : 0), 'D');
    px(g, cx + 5, cy - 11 + (f2 ? 1 : 0), 'D');
    triangle(g, cx - 2, cy - 10, cx, cy - 13, cx + 2, cy - 10, 'D');
  }

  // Legs
  if (!isSleep) {
    const step = f2 ? 2 : 0;
    rect(g, cx - 6 - step / 2, cy + 6, 4, 5, 'B');
    rect(g, cx + 2 + step / 2, cy + 6, 4, 5, 'A');
    rect(g, cx - 6 - step / 2, cy + 10, 4, 1, 'D');
    rect(g, cx + 2 + step / 2, cy + 10, 4, 1, 'D');
  }

  // Torso & Head
  if (bodyShape === 'square') {
    roundedBox(g, cx - 1, cy + 2, isSleep ? 9 : 8, isSleep ? 5 : 6, 'A');
    roundedBox(g, cx + 1, cy - 4, 7, 6, 'A');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 1, cy + 2, isSleep ? 9.8 : 8.8, isSleep ? 6.2 : 6.6, 'A');
    ellipse(g, cx + 1, cy - 4, 8.0, 6.4, 'A');
  } else {
    ellipse(g, cx - 1, cy + 2, isSleep ? 9.5 : 8.2, isSleep ? 5.8 : 6.2, 'A');
    ellipse(g, cx + 1, cy - 4, 7.6, 6.2, 'A');
  }

  applyPatternOverlay(g, pattern, cx - 1, cy + 1);
  ellipse(g, cx + 2, cy + 3, 4.8, 3.8, 'C', new Set(['A', 'H', 'B', 'P', 'Q']));

  if (isPlay || isHappy || isTrain) {
    if (bodyShape === 'square') {
      rect(g, cx - 10, cy - 2 + (f2 ? -2 : 0), 4, 3, 'A');
      rect(g, cx + 7, cy - 3 + (f2 ? -2 : 0), 4, 3, 'A');
    } else {
      ellipse(g, cx - 8, cy - 1 + (f2 ? -2 : 0), 2.5, 1.8, 'A');
      ellipse(g, cx + 9, cy - 2 + (f2 ? -2 : 0), 2.5, 1.8, 'A');
    }
  } else if (!isSleep) {
    if (bodyShape === 'square') {
      rect(g, cx - 9, cy + 1, 3, 4, 'B');
      rect(g, cx + 7, cy + 1, 3, 4, 'A');
    } else {
      ellipse(g, cx - 7, cy + 2, 2.2, 1.8, 'B');
      ellipse(g, cx + 8, cy + 2, 2.2, 1.8, 'A');
    }
  }

  applyBodyShading(g, cy + 2);
  drawFace(g, cx + 3, cy - 5, pose, false);
  applyOutline(g);
  return toStrings(g);
}

// Unified builder for all 3 Youth Forms & 9 Mature Forms with distinct silhouettes + inherited bodyShape!
function buildEvolvedPose(
  formId: PartnerFormId,
  pose: SpritePose,
  pattern: PatternId,
  bodyShape: BodyShapeId
): string[] {
  const g = makeGrid();
  const f2 = pose.endsWith('2');
  const isSleep = pose === 'sleep1' || pose === 'sleep2';
  const isPlay = pose === 'play1' || pose === 'play2';
  const isTrain = pose === 'train1' || pose === 'train2';
  const isHappy = pose === 'happy1' || pose === 'happy2';

  const bounceY = isSleep ? 4 : isPlay && f2 ? -3 : isTrain && f2 ? -2 : isHappy && f2 ? -2 : f2 ? -1 : 0;
  const cx = 16;
  const cy = 17 + bounceY;

  const isPowerLine =
    formId === 'youth_power' || formId === 'guardian' || formId === 'hero' || formId === 'buddy';
  const isSpeedLine =
    formId === 'youth_speed' || formId === 'runner_kai' || formId === 'star' || formId === 'wind';
  const isWitLine =
    formId === 'youth_wit' || formId === 'tactician' || formId === 'mage' || formId === 'sage';

  // --- Back Capes / Wings / Tails / Floating Orbs ---
  if (formId === 'hero' || formId === 'tactician' || formId === 'mage') {
    const flutter = f2 ? -1 : 1;
    triangle(g, cx - 2, cy - 1, cx - 14, cy + 8 + flutter, cx - 4, cy + 10, 'D');
    triangle(g, cx - 3, cy, cx - 12, cy + 6 + flutter, cx - 5, cy + 8, 'F');
  } else if (formId === 'wind' || formId === 'star') {
    const flap = f2 ? -2 : 1;
    triangle(g, cx - 5, cy, cx - 15, cy - 6 + flap, cx - 9, cy + 4, 'H');
    triangle(g, cx - 6, cy + 1, cx - 13, cy - 2 + flap, cx - 9, cy + 5, 'D');
    ellipse(g, cx - 11, cy + 4 + (f2 ? -1 : 0), 3.6, 2.0, 'D');
  } else if (formId === 'sage') {
    ellipse(g, cx + 1, cy - 14 + (f2 ? -1 : 0), 6.2, 1.6, 'D');
    ellipse(g, cx + 1, cy - 14 + (f2 ? -1 : 0), 3.8, 0.8, '.');
    ellipse(g, cx - 11, cy + 2 + (f2 ? -2 : 0), 3.2, 1.8, 'D');
  } else {
    const tailLift = f2 ? -2 : 0;
    if (bodyShape === 'fluffy') {
      ellipse(g, cx - 10, cy + 3 + tailLift, 4.4, 3.4, 'H');
      ellipse(g, cx - 13, cy + tailLift, 3.0, 2.8, 'C');
    } else if (bodyShape === 'square') {
      rect(g, cx - 14, cy + 1 + tailLift, 6, 4, 'D');
    } else {
      ellipse(g, cx - 10, cy + 3 + tailLift, isPowerLine ? 4.8 : 4.2, isPowerLine ? 2.8 : 2.1, 'A');
      ellipse(g, cx - 13, cy + tailLift, 2.8, 2.2, 'D');
    }
    if (isSpeedLine || bodyShape === 'spiky') {
      triangle(g, cx - 12, cy + tailLift, cx - 15, cy - 4 + tailLift, cx - 10, cy - 1 + tailLift, 'D');
    }
  }

  // Inherited bodyShape shoulder/back accents so evolved forms retain original character
  if (bodyShape === 'spiky') {
    triangle(g, cx - 7, cy - 1, cx - 13, cy - 4, cx - 7, cy + 3, 'D');
    triangle(g, cx + 7, cy - 1, cx + 13, cy - 4, cx + 7, cy + 3, 'D');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 8, cy + 1, 3.8, 3.6, 'H');
    ellipse(g, cx + 8, cy + 1, 3.6, 3.4, 'H');
    ellipse(g, cx - 5, cy - 9, 3.2, 2.6, 'H');
    ellipse(g, cx + 7, cy - 9, 3.0, 2.4, 'H');
  } else if (bodyShape === 'square') {
    rect(g, cx - 11, cy - 2, 4, 5, 'B');
    rect(g, cx + 7, cy - 2, 4, 5, 'A');
  }

  // --- Head Silhouette: Horns / Ears / Hats / Crowns ---
  if (formId === 'mage') {
    triangle(g, cx - 8, cy - 8, cx + 1, cy - 16, cx + 9, cy - 8, 'D');
    rect(g, cx - 9, cy - 9, 19, 2, 'D');
    rect(g, cx - 5, cy - 10, 11, 1, 'F');
    ellipse(g, cx - 11, cy - 8 + (f2 ? -1 : 1), 2.3, 2.3, 'Q');
    px(g, cx - 11, cy - 9 + (f2 ? -1 : 1), 'W');
  } else if (formId === 'guardian') {
    triangle(g, cx - 7, cy - 7, cx - 11, cy - 15, cx - 2, cy - 10, 'D');
    triangle(g, cx + 4, cy - 10, cx + 11, cy - 15, cx + 8, cy - 7, 'D');
    rect(g, cx - 5, cy - 12, 12, 3, 'D');
    px(g, cx + 1, cy - 13, 'W');
  } else if (formId === 'hero') {
    triangle(g, cx - 6, cy - 8, cx - 10, cy - 15, cx - 2, cy - 10, 'A');
    triangle(g, cx + 3, cy - 10, cx + 10, cy - 15, cx + 7, cy - 8, 'A');
    triangle(g, cx - 3, cy - 10, cx + 1, cy - 16, cx + 5, cy - 10, 'D');
    px(g, cx + 1, cy - 13, 'W');
  } else if (formId === 'star') {
    triangle(g, cx - 5, cy - 9, cx - 7, cy - 15, cx - 2, cy - 10, 'D');
    triangle(g, cx - 2, cy - 10, cx + 1, cy - 16, cx + 4, cy - 10, 'D');
    triangle(g, cx + 3, cy - 10, cx + 8, cy - 15, cx + 6, cy - 9, 'D');
    px(g, cx + 1, cy - 13, 'W');
  } else if (formId === 'runner_kai' || formId === 'youth_speed') {
    triangle(g, cx - 4, cy - 8, cx - 13, cy - 14, cx - 1, cy - 11, 'A');
    triangle(g, cx + 1, cy - 10, cx - 6, cy - 16, cx + 6, cy - 9, 'D');
  } else if (formId === 'tactician' || formId === 'youth_wit') {
    triangle(g, cx - 5, cy - 8, cx - 8, cy - 15, cx - 1, cy - 10, 'A');
    triangle(g, cx + 2, cy - 10, cx + 7, cy - 15, cx + 7, cy - 8, 'A');
    rect(g, cx - 1, cy - 11, 4, 2, 'Q');
    px(g, cx, cy - 11, 'W');
  } else if (bodyShape === 'square') {
    rect(g, cx - 8, cy - 15, 4, 7, 'A');
    rect(g, cx + 5, cy - 15, 4, 7, 'A');
    rect(g, cx - 7, cy - 14, 2, 4, 'D');
    rect(g, cx + 6, cy - 14, 2, 4, 'D');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 6, cy - 12, 3.4, 3.6, 'A');
    ellipse(g, cx + 6, cy - 12, 3.4, 3.6, 'A');
    ellipse(g, cx + 1, cy - 12, 4.2, 2.4, 'H');
  } else {
    triangle(g, cx - 6, cy - 8, cx - 9, cy - 16, cx - 1, cy - 10, 'A');
    triangle(g, cx + 2, cy - 10, cx + 8, cy - 16, cx + 7, cy - 8, 'A');
    triangle(g, cx - 6, cy - 10, cx - 8, cy - 14, cx - 3, cy - 10, 'D');
    triangle(g, cx + 3, cy - 10, cx + 7, cy - 14, cx + 6, cy - 10, 'D');
  }

  // Extra spiky crown fin if spiky shape on non-hat forms
  if (bodyShape === 'spiky' && formId !== 'mage') {
    triangle(g, cx - 2, cy - 10, cx + 1, cy - 16, cx + 4, cy - 10, 'D');
  }

  // --- Legs ---
  if (!isSleep) {
    const stride = f2 ? 2 : 0;
    const legW = formId === 'guardian' || formId === 'youth_power' || bodyShape === 'square' ? 5 : 4;
    rect(g, cx - 6 - stride / 2, cy + 7, legW, 6, 'B');
    rect(g, cx + 2 + stride / 2, cy + 7, legW, 6, 'A');
    rect(g, cx - 7 - stride / 2, cy + 11, legW + 1, 2, 'D');
    rect(g, cx + 2 + stride / 2, cy + 11, legW + 1, 2, 'D');
  }

  // --- Torso & Head ---
  const torsoRx = isPowerLine ? 9.5 : isSpeedLine ? 7.8 : 8.4;
  const torsoRy = isPowerLine ? 7.2 : 6.4;
  if (bodyShape === 'square') {
    roundedBox(g, cx - 1, cy + 3, isSleep ? 9 : Math.round(torsoRx), isSleep ? 5 : Math.round(torsoRy), 'A');
    roundedBox(g, cx + 1, cy - 5, isPowerLine ? 8 : 7, 6, 'A');
  } else if (bodyShape === 'fluffy') {
    ellipse(g, cx - 1, cy + 3, isSleep ? 10.4 : torsoRx + 0.8, isSleep ? 6.2 : torsoRy + 0.6, 'A');
    ellipse(g, cx + 1, cy - 5, (isPowerLine ? 8.4 : 7.8) + 0.4, 6.4, 'A');
  } else {
    ellipse(g, cx - 1, cy + 3, isSleep ? 10 : torsoRx, isSleep ? 5.8 : torsoRy, 'A');
    ellipse(g, cx + 1, cy - 5, isPowerLine ? 8.2 : 7.5, 6.2, 'A');
  }

  applyPatternOverlay(g, pattern, cx - 1, cy + 2);

  // Chest / Shoulder armor / Fluffy ruff / Scarf
  if (formId === 'guardian') {
    ellipse(g, cx - 8, cy + 1, 3.6, 3.0, 'D');
    ellipse(g, cx + 9, cy + 1, 3.6, 3.0, 'D');
    rect(g, cx - 2, cy + 1, 7, 6, 'D');
    rect(g, cx, cy + 2, 3, 4, 'W');
  } else if (formId === 'buddy' || formId === 'sage' || bodyShape === 'fluffy') {
    ellipse(g, cx + 1, cy, 7.2, 2.8, 'C');
    ellipse(g, cx + 1, cy + 1, 5.2, 1.8, 'D');
  } else if (formId === 'runner_kai' || formId === 'hero') {
    ellipse(g, cx + 1, cy, 6.2, 2.2, 'D');
    px(g, cx + 2, cy + 1, 'W');
  } else {
    ellipse(g, cx + 1, cy, 5.8, 2.2, 'D');
  }

  // Belly patch
  ellipse(g, cx + 2, cy + 4, 4.8, 3.8, 'C', new Set(['A', 'H', 'B', 'P', 'Q']));

  // --- Arms ---
  const armSize = isPowerLine ? 3.2 : 2.6;
  if (isPlay || isHappy || isTrain) {
    if (bodyShape === 'square') {
      rect(g, cx - 12, cy - 3 + (f2 ? -2 : 0), 4, 4, 'A');
      rect(g, cx + 8, cy - 4 + (f2 ? -2 : 0), 4, 4, 'A');
    } else {
      ellipse(g, cx - 9, cy - 1 + (f2 ? -2 : 0), armSize, 2.1, 'A');
      ellipse(g, cx + 9, cy - 2 + (f2 ? -2 : 0), armSize, 2.1, 'A');
    }
    if (isPowerLine || formId === 'runner_kai') {
      px(g, cx + 11, cy - 2 + (f2 ? -2 : 0), 'D');
    }
  } else if (!isSleep) {
    if (bodyShape === 'square') {
      rect(g, cx - 11, cy + 1, 4, 4, 'B');
      rect(g, cx + 7, cy + 1, 4, 4, 'A');
    } else {
      ellipse(g, cx - 8, cy + 2, armSize - 0.3, 2.1, 'B');
      ellipse(g, cx + 8, cy + 2, armSize - 0.3, 2.1, 'A');
    }
  }

  // Extra sparkle orbit for star / wit mature forms
  if (formId === 'star' || (isWitLine && formId !== 'youth_wit' && formId !== 'mage')) {
    const ox = cx + 11;
    const oy = cy - 9 + (f2 ? -1 : 1);
    px(g, ox, oy, 'W');
    px(g, ox - 1, oy, 'D');
    px(g, ox + 1, oy, 'D');
    px(g, ox, oy - 1, 'D');
    px(g, ox, oy + 1, 'D');
  }

  applyBodyShading(g, cy + 2);
  drawFace(g, cx + 3, cy - 6, pose, false);
  applyOutline(g);
  return toStrings(g);
}

const SPRITE_CACHE = new Map<string, string[]>();

export function getPartnerSpriteGrid(
  formId: PartnerFormId,
  pose: SpritePose,
  pattern: PatternId,
  bodyShape: BodyShapeId = 'round'
): string[] {
  const key = `${formId}:${pose}:${pattern}:${bodyShape}`;
  const cached = SPRITE_CACHE.get(key);
  if (cached) return cached;

  let grid: string[];
  if (formId === 'baby') {
    grid = buildBabyPose(pose, pattern, bodyShape);
  } else if (formId === 'child') {
    grid = buildChildPose(pose, pattern, bodyShape);
  } else {
    grid = buildEvolvedPose(formId, pose, pattern, bodyShape);
  }
  SPRITE_CACHE.set(key, grid);
  return grid;
}

const FORM_ACCENT_OVERRIDE: Partial<Record<PartnerFormId, string>> = {
  guardian: '#a8b8c8',
  hero: '#ffd84d',
  buddy: '#ff8cb8',
  runner_kai: '#5ee6c8',
  star: '#ffe66d',
  wind: '#9ee8ff',
  tactician: '#7ec4a6',
  mage: '#c98aff',
  sage: '#fff0a6',
};

export function getPartnerPalette(
  bodyColor: BodyColorId,
  pattern: PatternId,
  isSick = false,
  formId?: PartnerFormId
): PixelPalette {
  const meta = BODY_COLORS[bodyColor] ?? BODY_COLORS.coral;
  const accentColor = (formId && FORM_ACCENT_OVERRIDE[formId]) || meta.accent;

  let patternPrimary = accentColor;
  let patternSecondary = meta.highlight;

  if (pattern === 'starlight') {
    patternPrimary = '#ffe66d';
    patternSecondary = '#8cdbff';
  } else if (pattern === 'rainbow') {
    patternPrimary = '#ff6b8b';
    patternSecondary = '#6ecbff';
  } else if (pattern === 'heart') {
    patternPrimary = '#ff7096';
  }

  return {
    O: '#1e1916',
    A: isSick ? '#b8bfa8' : meta.main,
    B: isSick ? '#88917a' : meta.shade,
    H: isSick ? '#d6dec8' : meta.highlight,
    C: isSick ? '#edf0e4' : meta.belly,
    D: isSick ? '#9da68e' : accentColor,
    E: '#221c18',
    F: isSick ? '#99a8c2' : meta.blush,
    W: '#ffffff',
    P: patternPrimary,
    Q: patternSecondary,
  };
}

export function getSilhouettePalette(): PixelPalette {
  return {
    O: '#696052',
    A: '#1c1915',
    B: '#161310',
    H: '#2a2520',
    C: '#1c1915',
    D: '#24201b',
    E: '#1c1915',
    F: '#1c1915',
    W: '#2c2721',
    P: '#1c1915',
    Q: '#24201b',
  };
}

export function getEggSpriteGrid(phase: 'idle' | 'wobble' | 'crack'): string[] {
  const key = `egg:${phase}`;
  const cached = SPRITE_CACHE.get(key);
  if (cached) return cached;

  const g = makeGrid();
  const offsetX = phase === 'wobble' ? 2 : 0;
  const cx = 16 + offsetX;
  const cy = 18;

  ellipse(g, cx, cy + 2, 8.5, 9.5, 'A');
  ellipse(g, cx, cy - 3, 6.8, 7.5, 'A');
  ellipse(g, cx, cy - 7, 4.5, 4.0, 'A');

  ellipse(g, cx - 4, cy + 1, 2.3, 2.3, 'D', new Set(['A']));
  ellipse(g, cx + 4, cy - 2, 2.0, 2.4, 'D', new Set(['A']));
  ellipse(g, cx + 1, cy + 6, 2.6, 2.0, 'D', new Set(['A']));
  ellipse(g, cx - 2, cy - 6, 1.6, 1.6, 'D', new Set(['A']));

  rect(g, cx - 4, cy - 7, 2, 4, 'W');
  px(g, cx - 2, cy - 8, 'W');

  applyBodyShading(g, cy + 2);

  if (phase === 'crack') {
    const crackPts = [
      [cx - 6, cy - 1],
      [cx - 4, cy - 2],
      [cx - 2, cy],
      [cx, cy - 2],
      [cx + 2, cy + 1],
      [cx + 4, cy - 1],
      [cx + 6, cy],
    ];
    for (const [x, y] of crackPts) {
      px(g, x, y, 'O');
      px(g, x + 1, y, 'O');
      px(g, x, y + 1, 'W');
    }
  }

  applyOutline(g);
  const res = toStrings(g);
  SPRITE_CACHE.set(key, res);
  return res;
}

export function getEggPalette(color: EggColor): PixelPalette {
  const opt = EGG_OPTION_MAP[color] ?? EGG_OPTION_MAP.red;
  return {
    O: '#241c14',
    A: opt.shellMain,
    B: opt.shellShade,
    H: '#fffdf5',
    D: opt.spotColor,
    W: '#ffffff',
  };
}

export type PixelIconKey =
  | Exclude<BubbleIconType, 'none'>
  | 'coin'
  | 'trophy'
  | 'gear'
  | 'feed_basic'
  | 'feed_meat'
  | 'feed_veggie'
  | 'feed_sweet'
  | 'egg'
  | 'hand'
  | 'soap'
  | 'star'
  | 'info'
  | 'sword'
  | 'mail'
  | 'crown'
  | 'evo'
  | 'home'
  | 'album'
  | 'medal'
  | 'shop'
  | 'walk'
  | 'ribbon'
  | 'sound_on'
  | 'sound_off';

export const PIXEL_ICONS: Record<
  PixelIconKey,
  { grid: string[]; palette: PixelPalette }
> = {
  sound_on: {
    grid: [
      '...OO...',
      '..OAAO.W',
      'OOAAAO..',
      'OAAAAOW.',
      'OAAAAOW.',
      'OOAAAO..',
      '..OAAO.W',
      '...OO...',
    ],
    palette: { O: '#1c1812', A: '#f5eed9', W: '#ffd866' },
  },
  sound_off: {
    grid: [
      '...OO...',
      '..OAAO..',
      'OOAAAOR.',
      'OAAAAO.R',
      'OAAAAOR.',
      'OOAAAO.R',
      '..OAAO..',
      '...OO...',
    ],
    palette: { O: '#1c1812', A: '#b0a695', R: '#ff7066' },
  },
  hungry: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAAFFAAO',
      'OAAAAABO',
      'OAAABBBO',
      '.OBBBBO.',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#2e1d14', A: '#e67e3e', B: '#b34b1e', F: '#ffd08a' },
  },
  tired: {
    grid: [
      '...OO...',
      '..OAAO..',
      '.OAFAAO.',
      '.OAAAAO.',
      'OAAAAABO',
      'OAAABBBO',
      '.OBBBBO.',
      '..OOOO..',
    ],
    palette: { O: '#1c2b3d', A: '#6cb8f2', B: '#3e84bf', F: '#d6f0ff' },
  },
  gloomy: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAEOOEAO',
      'OAAAAAAO',
      'OAOOOOAO',
      'OAO..OAO',
      '.OOOOOO.',
      '........',
    ],
    palette: { O: '#282633', A: '#9da5bd', E: '#282633' },
  },
  dirty: {
    grid: [
      '...OO...',
      '..OAAO..',
      '.OABBBO.',
      'OAAABBAO',
      'OABBBBBO',
      '.OBBBBO.',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#2b1e12', A: '#9e7548', B: '#6e4d29' },
  },
  sick: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAEAAEEO',
      'OAAAAAAO',
      'OABBBBAO',
      '.OAAAAO.',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#261e2e', A: '#c9a6f0', B: '#7b4aa8', E: '#261e2e' },
  },
  heart: {
    grid: [
      '.OO..OO.',
      'OAAOOAAO',
      'OAFAAAAO',
      'OAAAAAOO',
      '.OAAAAO.',
      '..OAAO..',
      '...OO...',
      '........',
    ],
    palette: { O: '#421622', A: '#f05478', F: '#ffb0c4' },
  },
  sparkle: {
    grid: [
      '...OO...',
      '...OA...',
      '.O.OA.O.',
      'OOAAAAOO',
      '.O.OA.O.',
      '...OA...',
      '...OO...',
      '........',
    ],
    palette: { O: '#47300a', A: '#ffd84d' },
  },
  train: {
    grid: [
      '.OO..OO.',
      'OAO..OAO',
      'OAAAAAAO',
      'OABBBBAO',
      'OAO..OAO',
      '.OO..OO.',
      '........',
      '........',
    ],
    palette: { O: '#21242b', A: '#a3b4cc', B: '#5e6b7d' },
  },
  sleep: {
    grid: [
      'OOOOO...',
      '...O....',
      '..O..OOO',
      '.O....O.',
      'OOOOOO..',
      '.....OOO',
      '........',
      '........',
    ],
    palette: { O: '#2d4b6e' },
  },
  play: {
    grid: [
      '..OOOO..',
      '.OAFAAO.',
      'OAFAAAAO',
      'OAAABBBO',
      'OAABBBBO',
      '.OBBBBO.',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#2e1b14', A: '#f25c54', B: '#fff3d6', F: '#ffada8' },
  },
  medicine: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAAFFAAO',
      'OAAAAAAO',
      'OBBBBBBO',
      '.OBBBBO.',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#1f2b22', A: '#5ad17a', B: '#f7f5eb', F: '#baffcc' },
  },
  hand: {
    grid: [
      '..O.O.O.',
      '.OAOAOAO',
      '.OAAAAAO',
      'OAAAAAAO',
      'OAAAAAOO',
      '.OAAAAO.',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#3b2416', A: '#ffd2a6' },
  },
  soap: {
    grid: [
      '..OO....',
      '.OFAO.OO',
      '.OAAOOFO',
      '..OO.OAO',
      '....O.OO',
      '.OO..OO.',
      'OFAO....',
      '.OO.....',
    ],
    palette: { O: '#244d66', A: '#8fe2ff', F: '#ffffff' },
  },
  coin: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAFAAABO',
      'OAFAAABO',
      'OAFAAABO',
      'OAAABBOO',
      '.OBBBBO.',
      '..OOOO..',
    ],
    palette: { O: '#3b260b', A: '#f2c43d', B: '#bf881b', F: '#fff0a6' },
  },
  trophy: {
    grid: [
      '.OOOOOO.',
      'OAFAAABO',
      'OAAAAABO',
      '.OAAABO.',
      '..OABO..',
      '...OO...',
      '..OAAO..',
      '.OOOOOO.',
    ],
    palette: { O: '#3b260b', A: '#f2c43d', B: '#bf881b', F: '#fff4bd' },
  },
  feed_basic: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAFAAAAO',
      'OAAABBBO',
      '.OBBBBO.',
      'OCCCCCC.',
      '.OOOOOO.',
      '........',
    ],
    palette: { O: '#2e2214', A: '#d4a96a', B: '#9c733d', C: '#6b4e2b', F: '#f5d9a8' },
  },
  feed_meat: {
    grid: [
      '..OOO...',
      '.OAAAO..',
      'OAAFFAO.',
      'OAAAABO.',
      '.OABBOO.',
      '..OO.OEO',
      '.....OEO',
      '......OO',
    ],
    palette: { O: '#2e1d14', A: '#d95b43', B: '#9e3826', F: '#f5a98c', E: '#f7f1de' },
  },
  feed_veggie: {
    grid: [
      '....O...',
      '.O.OAO..',
      '.OAOAO..',
      '..OAAO.O',
      '..OAAOAO',
      '...OAAO.',
      '..OBBBO.',
      '..OOOOO.',
    ],
    palette: { O: '#1e3317', A: '#72ba4c', B: '#48822c' },
  },
  feed_sweet: {
    grid: [
      '...OO...',
      '..OGGO..',
      '.OAAAAO.',
      'OAFAAAAO',
      'OAAAAABO',
      'OAAABBBO',
      '.OBBBBO.',
      '..OOOO..',
    ],
    palette: { O: '#2b1912', A: '#f29bc0', B: '#c45e8a', F: '#ffe0ee', G: '#67b046' },
  },
  egg: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAFAAAAO',
      'OAAFFAAO',
      'OAAAAABO',
      'OAAABBBO',
      '.OBBBBO.',
      '..OOOO..',
    ],
    palette: { O: '#2e2418', A: '#f7f0dc', B: '#d6c7a5', F: '#78b85c' },
  },
  gear: {
    grid: [
      '...OO...',
      '.O.OO.O.',
      '..OOOO..',
      'OOO..OOO',
      'OOO..OOO',
      '..OOOO..',
      '.O.OO.O.',
      '...OO...',
    ],
    palette: { O: '#f2ead8' },
  },
  star: {
    grid: [
      '...OO...',
      '...OA...',
      'OOAAAAOO',
      '.OAFAAO.',
      '..OAAO..',
      '.OAO.AO.',
      '.OO..OO.',
      '........',
    ],
    palette: { O: '#472d0b', A: '#f2c43d', F: '#fff4bd' },
  },
  info: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAAWWAAO',
      'OAAAAAAO',
      'OAAWWAAO',
      'OAAWWAAO',
      '.OAAAAO.',
      '..OOOO..',
    ],
    palette: { O: '#1d2d3d', A: '#5aa6e6', W: '#ffffff' },
  },
  sword: {
    grid: [
      '.....OOO',
      '....OAAO',
      '...OAAO.',
      '..OAAO..',
      '.OBOO...',
      'OBBO....',
      'OBO.....',
      'OO......',
    ],
    palette: { O: '#24201c', A: '#dce8f5', B: '#d49a38' },
  },
  mail: {
    grid: [
      'OOOOOOOO',
      'OAFAAFAO',
      'OAFAACAO',
      'OAAFFAAO',
      'OAAAAAAO',
      'OAAAAAAO',
      'OOOOOOOO',
      '........',
    ],
    palette: { O: '#2e2214', A: '#f7f0dc', F: '#d96b52', C: '#d4c39c' },
  },
  crown: {
    grid: [
      '........',
      'O..OO..O',
      'OA.OA.AO',
      'OAAOAAAO',
      'OAFAAFAO',
      'OAAAAAAO',
      'OOOOOOOO',
      '........',
    ],
    palette: { O: '#3b260b', A: '#ffd84d', F: '#ff6b8b' },
  },
  evo: {
    grid: [
      '...OO...',
      '..OAAO..',
      '.OAFAAO.',
      'OAAFFAAO',
      '..OAAO..',
      '..OAAO..',
      '..OOOO..',
      '........',
    ],
    palette: { O: '#33240a', A: '#ffd866', F: '#fff7cc' },
  },
  home: {
    grid: [
      '...OO...',
      '..OAAO..',
      '.OAAAAO.',
      'OAAAAAAO',
      '.OBBBBO.',
      '.OBCCBO.',
      '.OBCCBO.',
      '.OOOOOO.',
    ],
    palette: { O: '#2b1f14', A: '#d96b4a', B: '#f2e6cf', C: '#8c6239' },
  },
  album: {
    grid: [
      '.OOOOOO.',
      'OAAAAAAO',
      'OAFFAAAO',
      'OAFAAAAO',
      'OAAABBBO',
      'OABBBBBO',
      '.OOOOOO.',
      '........',
    ],
    palette: { O: '#2b2016', A: '#8fd2ff', B: '#6ec458', F: '#ffd866' },
  },
  medal: {
    grid: [
      '.OO..OO.',
      '.OAO.OA.',
      '..OOOO..',
      '.OBFFBO.',
      '.OBBBBO.',
      '..OBBO..',
      '...OO...',
      '........',
    ],
    palette: { O: '#38240b', A: '#e85858', B: '#f2c43d', F: '#fff4bd' },
  },
  shop: {
    grid: [
      'OOOOOOOO',
      'OAFAFFAO',
      'OOOOOOOO',
      '.OCCCCO.',
      '.OCBBCO.',
      '.OCBBCO.',
      '.OOOOOO.',
      '........',
    ],
    palette: { O: '#2b1e14', A: '#e85c5c', F: '#fff5e0', C: '#f2dec2', B: '#85b8db' },
  },
  walk: {
    grid: [
      '....OO..',
      '...OAAO.',
      '.OO.OO..',
      'OAAO....',
      'OAAO.OO.',
      '.OO.OAAO',
      '....OAAO',
      '.....OO.',
    ],
    palette: { O: '#2b1e14', A: '#a6d978' },
  },
  ribbon: {
    grid: [
      '........',
      'OO....OO',
      'OAO..OAO',
      'OAAOOAAO',
      'OAOFOOAO',
      'OO.OO.OO',
      '..O..O..',
      '........',
    ],
    palette: { O: '#381620', A: '#ff6b8b', F: '#ffd866' },
  },
};

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: PixelPalette,
  x: number,
  y: number,
  pixelSize: number,
  flipX = false
): void {
  const height = grid.length;
  const width = grid[0]?.length ?? 0;

  for (let row = 0; row < height; row++) {
    const lineStr = grid[row];
    for (let col = 0; col < width; col++) {
      const ch = lineStr[col];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      const drawCol = flipX ? width - 1 - col : col;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(x + drawCol * pixelSize),
        Math.round(y + row * pixelSize),
        pixelSize,
        pixelSize
      );
    }
  }
}

const ACCESSORY_GRIDS: Record<
  AccessoryId,
  { grid: string[]; palette: PixelPalette; offsetY: number; offsetX: number }
> = {
  ribbon_red: {
    offsetX: 11,
    offsetY: 3,
    grid: [
      '.OO....OO.',
      'OAAO..OAAO',
      'OAFAAAAFAO',
      '.OOOBBOOO.',
      '...OAAO...',
    ],
    palette: { O: '#2e1419', A: '#e84a5f', B: '#b82c3f', F: '#ff9eb0' },
  },
  ribbon_blue: {
    offsetX: 11,
    offsetY: 3,
    grid: [
      '.OO....OO.',
      'OAAO..OAAO',
      'OAFAAAAFAO',
      '.OOOBBOOO.',
      '...OAAO...',
    ],
    palette: { O: '#162838', A: '#56b4e9', B: '#2f7eb3', F: '#b8e4ff' },
  },
  flower_crown: {
    offsetX: 9,
    offsetY: 4,
    grid: [
      '..O..O..O..O..',
      '.OAOOBOOAOOBO.',
      'OGGOGGGOGGOGGO',
      '.OOOOOOOOOOOO.',
    ],
    palette: { O: '#26301b', G: '#6ec458', A: '#ff8cb8', B: '#ffe066' },
  },
  straw_hat: {
    offsetX: 8,
    offsetY: 2,
    grid: [
      '....OOOOOO....',
      '...OAAAAAAO...',
      '..OAAFFFFAAO..',
      '..ORRRRRRRRO..',
      'OOAAAAAAAAAOO.',
      '.OOOOOOOOOOO..',
    ],
    palette: { O: '#3b2914', A: '#e8c26b', F: '#fff0b8', R: '#d94c4c' },
  },
  scarf_star: {
    offsetX: 10,
    offsetY: 18,
    grid: [
      '.OOOOOOOOOO.',
      'OAAAFAAAFAAO',
      '.OOBBBBBBOO.',
      '......OAAO..',
      '......OAFO..',
      '......OOOO..',
    ],
    palette: { O: '#1e1938', A: '#7a68d9', B: '#5545ab', F: '#ffe66d' },
  },
  mini_crown: {
    offsetX: 12,
    offsetY: 2,
    grid: [
      'O..OO..O',
      'OA.OA.AO',
      'OAAOAAAO',
      'OAFAAFAO',
      'OAAAAAAO',
      'OOOOOOOO',
    ],
    palette: { O: '#3b260b', A: '#ffd84d', F: '#ff6b8b' },
  },
};

export function drawAccessoryOverlay(
  ctx: CanvasRenderingContext2D,
  accessoryId: AccessoryId | null | undefined,
  x: number,
  y: number,
  pixelSize: number,
  flipX = false
): void {
  if (!accessoryId) return;
  const def = ACCESSORY_GRIDS[accessoryId];
  if (!def) return;
  const gridW = def.grid[0]?.length ?? 0;
  const drawX = flipX
    ? x + (MONSTER_SPRITE_SIZE - def.offsetX - gridW) * pixelSize
    : x + def.offsetX * pixelSize;
  const drawY = y + def.offsetY * pixelSize;
  drawPixelSprite(ctx, def.grid, def.palette, drawX, drawY, pixelSize, flipX);
}

/** Draws a placed ranch decoration in crisp pixel-art on the 640x400 ranch canvas */
export function drawRanchDecoration(
  ctx: CanvasRenderingContext2D,
  id: DecorationId,
  cx: number,
  cy: number,
  animTick: number
): void {
  if (id === 'flowerbed') {
    const x = cx - 26;
    const y = cy - 12;
    ctx.fillStyle = '#3b2b1d';
    ctx.fillRect(x, y + 8, 52, 16);
    ctx.fillStyle = '#7d5f42';
    ctx.fillRect(x + 2, y + 10, 48, 12);
    ctx.fillStyle = '#5a432e';
    ctx.fillRect(x + 4, y + 12, 44, 6);
    const colors = ['#ff7a9e', '#ffd866', '#8fd2ff', '#ff9e66', '#d19eff'];
    for (let i = 0; i < 5; i++) {
      const fx = x + 6 + i * 9;
      ctx.fillStyle = '#4f8f3b';
      ctx.fillRect(fx + 2, y + 4, 2, 10);
      ctx.fillStyle = colors[i];
      ctx.fillRect(fx, y, 6, 6);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(fx + 2, y + 2, 2, 2);
    }
  } else if (id === 'lantern') {
    const x = cx - 10;
    const y = cy - 30;
    ctx.fillStyle = 'rgba(255, 224, 120, 0.22)';
    ctx.fillRect(x - 6, y + 4, 32, 24);
    ctx.fillStyle = '#3b2a1c';
    ctx.fillRect(x + 8, y + 16, 4, 22);
    ctx.fillRect(x + 2, y + 34, 16, 4);
    ctx.fillRect(x + 2, y, 16, 18);
    ctx.fillStyle = '#735840';
    ctx.fillRect(x + 4, y + 2, 12, 4);
    ctx.fillStyle = animTick % 2 === 0 ? '#ffe680' : '#ffd24d';
    ctx.fillRect(x + 4, y + 6, 12, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 8, y + 8, 4, 4);
  } else if (id === 'windmill') {
    const x = cx - 4;
    const y = cy - 38;
    ctx.fillStyle = '#3b2a1c';
    ctx.fillRect(x + 2, y + 12, 4, 32);
    ctx.fillStyle = '#8b6e52';
    ctx.fillRect(x + 3, y + 14, 2, 28);
    const rot = animTick % 2 === 0;
    ctx.fillStyle = '#e86858';
    ctx.fillRect(rot ? x - 10 : x - 6, rot ? y + 6 : y, 12, 8);
    ctx.fillStyle = '#56b4e9';
    ctx.fillRect(rot ? x + 6 : x + 2, rot ? y + 12 : y + 14, 12, 8);
    ctx.fillStyle = '#ffd866';
    ctx.fillRect(rot ? x + 2 : x - 8, rot ? y - 2 : y + 12, 8, 12);
    ctx.fillStyle = '#6ec458';
    ctx.fillRect(rot ? x - 2 : x + 6, rot ? y + 16 : y + 2, 8, 12);
    ctx.fillStyle = '#fffbf0';
    ctx.fillRect(x + 2, y + 10, 4, 4);
  } else if (id === 'bench') {
    const x = cx - 28;
    const y = cy - 16;
    ctx.fillStyle = 'rgba(32, 42, 26, 0.3)';
    ctx.fillRect(x + 2, y + 22, 52, 6);
    ctx.fillStyle = '#3b2a1c';
    ctx.fillRect(x, y, 56, 22);
    ctx.fillStyle = '#8c694a';
    ctx.fillRect(x + 2, y + 2, 52, 6);
    ctx.fillRect(x + 2, y + 10, 52, 6);
    ctx.fillStyle = '#6b4d32';
    ctx.fillRect(x + 6, y + 16, 6, 8);
    ctx.fillRect(x + 44, y + 16, 6, 8);
  } else if (id === 'fountain') {
    const x = cx - 24;
    const y = cy - 22;
    ctx.fillStyle = '#3b3f45';
    ctx.fillRect(x, y + 14, 48, 18);
    ctx.fillStyle = '#8d949e';
    ctx.fillRect(x + 2, y + 16, 44, 14);
    ctx.fillStyle = '#5ab8e6';
    ctx.fillRect(x + 6, y + 18, 36, 8);
    ctx.fillStyle = '#757c85';
    ctx.fillRect(x + 18, y + 6, 12, 16);
    ctx.fillStyle = '#a8e8ff';
    const splash = animTick % 2 === 0 ? 0 : -2;
    ctx.fillRect(x + 20, y + splash, 8, 6);
    ctx.fillRect(x + 12, y + 8 - splash, 6, 4);
    ctx.fillRect(x + 30, y + 8 - splash, 6, 4);
  } else if (id === 'arch') {
    const x = cx - 44;
    const y = cy - 36;
    ctx.fillStyle = '#3b2a1c';
    ctx.fillRect(x, y + 8, 8, 34);
    ctx.fillRect(x + 80, y + 8, 8, 34);
    ctx.fillRect(x + 4, y, 80, 10);
    ctx.fillStyle = '#5c9c46';
    ctx.fillRect(x + 2, y + 8, 4, 30);
    ctx.fillRect(x + 82, y + 8, 4, 30);
    ctx.fillRect(x + 6, y + 2, 76, 6);
    const blossoms = [x + 10, x + 26, x + 42, x + 58, x + 72];
    const cols = ['#ff8cb8', '#ffd866', '#fff5d6', '#ff8cb8', '#ffd866'];
    blossoms.forEach((bx, idx) => {
      ctx.fillStyle = cols[idx];
      ctx.fillRect(bx, y + 2, 6, 6);
    });
  }
}
