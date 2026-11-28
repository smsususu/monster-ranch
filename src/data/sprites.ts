import type { BubbleIconType, SpeciesId, SpritePose } from '../types/game';

export type PixelPalette = Record<string, string>;

export interface SpeciesSpriteSet {
  normalPalette: PixelPalette;
  variantPalette: PixelPalette;
  variantLabel: string;
  poses: Record<SpritePose, string[]>;
}

export const MONSTER_SPRITE_SIZE = 32;

// 32x32 pixel-art grid builder (facing RIGHT by default)
// Palette legend:
// . = transparent
// O = crisp dark outline
// A = primary body
// B = body shade / rear limb / deep tone
// H = soft upper highlight
// C = belly / muzzle / face / inner fur
// D = accent / horn / leaf / spike / beak / fin / shell rim
// E = eye pupil / nose / sleeping lash
// F = cheek blush / flame tip / crest / shell marking
// W = crisp eye catchlight / gleam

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

function line(
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ch: string,
  thickness = 1
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  const stamp = (x: number, y: number) => {
    if (thickness <= 1) {
      px(g, x, y, ch);
      return;
    }
    const r = Math.floor(thickness / 2);
    for (let oy = -r; oy <= r; oy++) {
      for (let ox = -r; ox <= r; ox++) {
        if (Math.abs(ox) + Math.abs(oy) <= thickness) {
          px(g, x + ox, y + oy, ch);
        }
      }
    }
  };

  while (true) {
    stamp(ix0, iy0);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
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

// Adds natural 16-bit top highlight (H) & bottom shade (B) on primary coat 'A'
function applyBodyShading(g: Grid, splitY: number): void {
  const snapshot = g.map((row) => [...row]);
  for (let y = 1; y < MONSTER_SPRITE_SIZE - 1; y++) {
    for (let x = 1; x < MONSTER_SPRITE_SIZE - 1; x++) {
      if (snapshot[y][x] !== 'A') continue;
      // Top-left rim highlight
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

// Traces crisp 4-connected dark outline around all filled pixels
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
      let touches = false;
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
          touches = true;
          break;
        }
      }
      if (touches) {
        g[y][x] = outlineCh;
      }
    }
  }
}

function finalizeGrid(g: Grid): string[] {
  return g.map((row) => row.join(''));
}

interface PoseMotion {
  isSleep: boolean;
  isEat: boolean;
  isTrain: boolean;
  frame2: boolean;
  bodyDy: number;
  headDx: number;
  headDy: number;
  legPhase: number; // -1, 0, 1
  tailDy: number;
  wingDy: number;
  mouthOpen: boolean;
}

function getPoseMotion(pose: SpritePose): PoseMotion {
  switch (pose) {
    case 'walk1':
      return {
        isSleep: false,
        isEat: false,
        isTrain: false,
        frame2: false,
        bodyDy: 0,
        headDx: 0,
        headDy: 0,
        legPhase: 1,
        tailDy: 0,
        wingDy: 0,
        mouthOpen: false,
      };
    case 'walk2':
      return {
        isSleep: false,
        isEat: false,
        isTrain: false,
        frame2: true,
        bodyDy: 1,
        headDx: 0,
        headDy: 1,
        legPhase: -1,
        tailDy: 1,
        wingDy: -1,
        mouthOpen: false,
      };
    case 'eat1':
      return {
        isSleep: false,
        isEat: true,
        isTrain: false,
        frame2: false,
        bodyDy: 1,
        headDx: 1,
        headDy: 3,
        legPhase: 0,
        tailDy: -1,
        wingDy: 0,
        mouthOpen: true,
      };
    case 'eat2':
      return {
        isSleep: false,
        isEat: true,
        isTrain: false,
        frame2: true,
        bodyDy: 2,
        headDx: 1,
        headDy: 4,
        legPhase: 0,
        tailDy: 0,
        wingDy: 0,
        mouthOpen: false,
      };
    case 'train1':
      return {
        isSleep: false,
        isEat: false,
        isTrain: true,
        frame2: false,
        bodyDy: -3,
        headDx: 0,
        headDy: -3,
        legPhase: 2,
        tailDy: -2,
        wingDy: -3,
        mouthOpen: true,
      };
    case 'train2':
      return {
        isSleep: false,
        isEat: false,
        isTrain: true,
        frame2: true,
        bodyDy: 1,
        headDx: 0,
        headDy: 1,
        legPhase: -2,
        tailDy: 1,
        wingDy: 1,
        mouthOpen: false,
      };
    case 'sleep1':
      return {
        isSleep: true,
        isEat: false,
        isTrain: false,
        frame2: false,
        bodyDy: 4,
        headDx: 0,
        headDy: 5,
        legPhase: 0,
        tailDy: 3,
        wingDy: 3,
        mouthOpen: false,
      };
    case 'sleep2':
      return {
        isSleep: true,
        isEat: false,
        isTrain: false,
        frame2: true,
        bodyDy: 5,
        headDx: 0,
        headDy: 6,
        legPhase: 0,
        tailDy: 4,
        wingDy: 4,
        mouthOpen: false,
      };
  }
}

// Expressive 32x32 eyes (open with specular highlight W, determined for training, closed arc for sleep)
function drawEye(
  g: Grid,
  x: number,
  y: number,
  m: PoseMotion,
  size: 'normal' | 'large' = 'normal'
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (m.isSleep) {
    // Peaceful curved closed eye
    px(g, ix - 1, iy, 'E');
    px(g, ix, iy + 1, 'E');
    px(g, ix + 1, iy + 1, 'E');
    px(g, ix + 2, iy, 'E');
    return;
  }
  if (size === 'large') {
    rect(g, ix, iy, 3, 4, 'E');
    px(g, ix, iy, 'W');
    px(g, ix + 1, iy, 'W');
    px(g, ix, iy + 1, 'W');
    if (m.isTrain) {
      // Determined angled eyebrow
      px(g, ix - 1, iy - 1, 'O');
      px(g, ix, iy - 1, 'O');
      px(g, ix + 1, iy, 'O');
    }
  } else {
    rect(g, ix, iy, 2, 3, 'E');
    px(g, ix, iy, 'W');
    if (m.isTrain) {
      px(g, ix - 1, iy - 1, 'O');
      px(g, ix, iy - 1, 'O');
    }
  }
}

function drawMouth(g: Grid, x: number, y: number, m: PoseMotion): void {
  if (m.isSleep) return;
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (m.mouthOpen) {
    rect(g, ix, iy, 3, 2, 'O');
    px(g, ix + 1, iy + 1, 'F');
  } else if (m.isEat) {
    px(g, ix, iy, 'O');
    px(g, ix + 1, iy, 'F');
    px(g, ix + 2, iy, 'O');
  } else {
    px(g, ix, iy, 'O');
    px(g, ix + 1, iy, 'O');
  }
}

function drawCheek(g: Grid, x: number, y: number): void {
  px(g, x, y, 'F');
  px(g, x + 1, y, 'F');
}

function drawFourLegs(
  g: Grid,
  backX: number,
  frontX: number,
  topY: number,
  m: PoseMotion,
  legCh: string,
  footCh: string
): void {
  if (m.isSleep) return;
  const stride = m.legPhase === 1 ? 2 : m.legPhase === -1 ? -2 : 0;
  const lift = m.legPhase === 2 ? -2 : 0;
  const splay = m.legPhase === 2 ? 2 : 0;

  // Rear pair (slightly shaded B)
  rect(g, backX - stride - splay, topY + lift, 3, 4, 'B');
  rect(g, backX - stride - splay, topY + 3 + lift, 3, 2, footCh);

  rect(g, frontX + stride + splay - 2, topY + lift, 3, 4, 'B');
  rect(g, frontX + stride + splay - 2, topY + 3 + lift, 3, 2, footCh);

  // Foreground pair
  rect(g, backX + 2 + stride - splay, topY + lift, 3, 4, legCh);
  rect(g, backX + 2 + stride - splay, topY + 3 + lift, 3, 2, footCh);

  rect(g, frontX - stride + splay, topY + lift, 3, 4, legCh);
  rect(g, frontX - stride + splay, topY + 3 + lift, 3, 2, footCh);
}

function drawTwoLegs(
  g: Grid,
  leftX: number,
  rightX: number,
  topY: number,
  m: PoseMotion,
  legCh: string,
  footCh: string,
  wide = false
): void {
  if (m.isSleep) return;
  const stride = m.legPhase === 1 ? 2 : m.legPhase === -1 ? -2 : 0;
  const lift = m.legPhase === 2 ? -2 : 0;
  const splay = m.legPhase === 2 ? 2 : 0;
  const w = wide ? 4 : 3;

  // Back leg
  rect(g, leftX - stride - splay, topY + lift, w, 4, 'B');
  rect(g, leftX - stride - splay, topY + 3 + lift, w + 1, 2, footCh);

  // Front leg
  rect(g, rightX + stride + splay, topY + lift, w, 4, legCh);
  rect(g, rightX + stride + splay, topY + 3 + lift, w + 1, 2, footCh);
}

type SpeciesDrawer = (g: Grid, m: PoseMotion) => void;

// =========================================================================
// 18 DISTINCT 32x32 MONSTER DRAWERS (8 BASE + 10 HYBRIDS)
// =========================================================================

// 1. mocorin (草): Fluffy scalloped sheep with golden curled horn & peach face
const drawMocorin: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  drawFourLegs(g, 8, 19, 22 + by, m, 'C', 'O');

  // Fluffy tail puff on left
  ellipse(g, 5, 16 + by + m.tailDy, 3, 3, 'A');
  ellipse(g, 5, 15 + by + m.tailDy, 2, 1.5, 'H');

  // Scalloped wool cloud body
  ellipse(g, 14, 17 + by, 8.5, 6.2, 'A');
  ellipse(g, 9, 13 + by, 4.5, 4, 'A');
  ellipse(g, 14, 11 + by, 5, 4, 'A');
  ellipse(g, 19, 13 + by, 4.5, 4, 'A');
  ellipse(g, 10, 20 + by, 4.5, 3.2, 'B');
  ellipse(g, 16, 21 + by, 5, 3, 'B');
  applyBodyShading(g, 18 + by);

  // Wool texture dimples
  px(g, 10, 14 + by, 'B');
  px(g, 11, 15 + by, 'B');
  px(g, 15, 14 + by, 'B');
  px(g, 16, 15 + by, 'B');

  // Head & warm peach face on right
  ellipse(g, 22 + hx, 14 + hy, 5.2, 4.8, 'C');
  // Fluffy forehead bangs over face
  ellipse(g, 21 + hx, 9 + hy, 4.2, 2.8, 'A');
  ellipse(g, 20 + hx, 8 + hy, 2.5, 1.5, 'H');

  // Droopy ear behind face
  ellipse(g, 17 + hx, 13 + hy, 2, 3, 'C');
  px(g, 17 + hx, 14 + hy, 'F');

  // Curled golden horn
  line(g, 21 + hx, 8 + hy, 24 + hx, 6 + hy, 'D', 2);
  line(g, 24 + hx, 6 + hy, 25 + hx, 9 + hy, 'D', 1);
  px(g, 23 + hx, 6 + hy, 'W');

  drawEye(g, 22 + hx, 13 + hy, m, 'large');
  drawCheek(g, 20 + hx, 17 + hy);
  drawMouth(g, 24 + hx, 17 + hy, m);
  applyOutline(g);
};

// 2. gaodon (火): Sturdy chibi dinosaur with orange dorsal plates & sweeping tail
const drawGaodon: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  // Sweeping tail on left
  line(g, 3, 21 + by + m.tailDy, 11, 20 + by, 'A', 3);
  line(g, 3, 22 + by + m.tailDy, 10, 21 + by, 'B', 1);
  // Tail dorsal spike
  triangle(g, 5, 17 + by + m.tailDy, 7, 20 + by, 4, 20 + by + m.tailDy, 'D');

  drawTwoLegs(g, 10, 18, 22 + by, m, 'A', 'D', true);

  // Upright dino torso
  ellipse(g, 15, 18 + by, 6.5, 6.2, 'A');
  // Striped cream belly
  ellipse(g, 18, 19 + by, 4.2, 4.8, 'C');
  line(g, 16, 18 + by, 21, 18 + by, 'B', 1);
  line(g, 16, 21 + by, 21, 21 + by, 'B', 1);

  // Cute dino arms
  line(g, 20, 18 + by, 23, 19 + by + (m.isTrain ? -2 : 0), 'A', 2);

  // Dorsal orange spikes along back & head
  triangle(g, 11, 5 + hy, 14, 8 + hy, 10, 9 + hy, 'D');
  triangle(g, 9, 10 + by, 12, 12 + by, 8, 13 + by, 'D');
  triangle(g, 8, 14 + by, 11, 16 + by, 8, 17 + by, 'D');

  // Dino head & strong snout
  ellipse(g, 18 + hx, 10 + hy, 6.2, 5.0, 'A');
  ellipse(g, 23 + hx, 11 + hy, 4.4, 3.4, 'A');
  applyBodyShading(g, 17 + by);

  // Nostril & jaw accent
  px(g, 26 + hx, 10 + hy, 'O');
  drawEye(g, 19 + hx, 8 + hy, m, 'large');
  drawCheek(g, 17 + hx, 12 + hy);
  drawMouth(g, 23 + hx, 13 + hy, m);
  applyOutline(g);
};

// 3. fukuron (雷): Scholarly feathered owl with ear tufts, heart facial disc & golden beak
const drawFukuron: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hy = m.headDy;
  const wy = m.wingDy;

  // Golden talons
  if (!m.isSleep) {
    const stride = m.legPhase === 1 ? 1 : m.legPhase === -1 ? -1 : 0;
    const lift = m.legPhase === 2 ? -2 : 0;
    rect(g, 11 - stride, 25 + by + lift, 3, 2, 'D');
    px(g, 10 - stride, 27 + by + lift, 'D');
    px(g, 12 - stride, 27 + by + lift, 'D');
    px(g, 14 - stride, 27 + by + lift, 'D');

    rect(g, 18 + stride, 25 + by + lift, 3, 2, 'D');
    px(g, 17 + stride, 27 + by + lift, 'D');
    px(g, 19 + stride, 27 + by + lift, 'D');
    px(g, 21 + stride, 27 + by + lift, 'D');
  }

  // Round feathered owl body
  ellipse(g, 16, 17 + by, 8.2, 8.5, 'A');
  applyBodyShading(g, 19 + by);

  // Cream speckled chest belly
  ellipse(g, 17, 20 + by, 5.2, 4.8, 'C');
  px(g, 15, 19 + by, 'B');
  px(g, 18, 19 + by, 'B');
  px(g, 16, 21 + by, 'B');
  px(g, 19, 21 + by, 'B');

  // Layered wing on left
  ellipse(g, 9, 18 + by + wy, 3.6, 5.4, 'B');
  line(g, 7, 17 + by + wy, 10, 17 + by + wy, 'A', 1);
  line(g, 7, 20 + by + wy, 10, 20 + by + wy, 'A', 1);
  if (m.isTrain) {
    // Flapping wing tip
    ellipse(g, 5, 15 + by + wy, 2.5, 3, 'B');
  }

  // Ear tufts (plumes)
  triangle(g, 8, 4 + hy, 13, 9 + hy, 9, 10 + hy, 'F');
  triangle(g, 24, 4 + hy, 19, 9 + hy, 23, 10 + hy, 'F');

  // Heart-shaped bright facial disc
  ellipse(g, 14, 12 + hy, 4.2, 3.6, 'C');
  ellipse(g, 20, 12 + hy, 4.2, 3.6, 'C');

  // Twin owl eyes
  drawEye(g, 13, 10 + hy, m, 'normal');
  drawEye(g, 19, 10 + hy, m, 'normal');

  // Diamond golden beak
  triangle(g, 16, 13 + hy, 20, 14 + hy, 17, 16 + hy, 'D');
  if (m.mouthOpen) {
    px(g, 17, 16 + hy, 'O');
    px(g, 18, 16 + hy, 'F');
  }
  applyOutline(g);
};

// 4. kabutos (土): Glossy domed rhinoceros beetle with Y-horn & chevron shell
const drawKabutos: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  // 3 sturdy beetle legs
  if (!m.isSleep) {
    const stride = m.legPhase === 1 ? 1 : m.legPhase === -1 ? -1 : 0;
    const lift = m.legPhase === 2 ? -2 : 0;
    rect(g, 7 - stride, 23 + by + lift, 3, 4, 'C');
    rect(g, 14 + stride, 23 + by + lift, 3, 4, 'C');
    rect(g, 21 - stride, 23 + by + lift, 3, 4, 'C');
  }

  // Armored green underside & head
  ellipse(g, 15, 21 + by, 9.5, 4.2, 'C');
  ellipse(g, 22 + hx, 18 + hy, 5.4, 4.4, 'C');

  // Glossy domed carapace shell
  ellipse(g, 13, 15 + by, 9.2, 6.8, 'A');
  // Bottom trim of shell
  rect(g, 5, 19 + by, 17, 2, 'B');
  applyBodyShading(g, 16 + by);

  // Shell ridge, gloss highlight & chevron markings
  line(g, 6, 18 + by, 21, 18 + by, 'O', 1);
  line(g, 12, 9 + by, 12, 18 + by, 'B', 1);
  rect(g, 9, 11 + by, 3, 2, 'W');
  px(g, 15, 12 + by, 'F');
  px(g, 16, 13 + by, 'F');
  px(g, 15, 14 + by, 'F');
  px(g, 17, 13 + by, 'F');

  // Proud forked golden Y-horn
  line(g, 25 + hx, 16 + hy, 28 + hx, 10 + hy, 'D', 2);
  line(g, 28 + hx, 10 + hy, 26 + hx, 7 + hy, 'D', 1);
  line(g, 28 + hx, 10 + hy, 30 + hx, 8 + hy, 'D', 1);
  px(g, 27 + hx, 11 + hy, 'W');

  drawEye(g, 23 + hx, 16 + hy, m, 'normal');
  drawMouth(g, 25 + hx, 20 + hy, m);
  applyOutline(g);
};

// 5. shizukun (水): Tear-shaped water seal with crystal droplet crest & wave tail
const drawShizukun: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  // Curved wave tail fin on left
  ellipse(g, 6, 22 + by + m.tailDy, 4.2, 2.6, 'B');
  triangle(g, 2, 19 + by + m.tailDy, 7, 21 + by + m.tailDy, 4, 24 + by + m.tailDy, 'D');

  // Sleek pear-shaped body
  ellipse(g, 15, 19 + by, 8.2, 6.2, 'A');
  // Head dome
  ellipse(g, 18 + hx, 13 + hy, 6.2, 5.5, 'A');
  applyBodyShading(g, 19 + by);

  // Cream soft belly & face mask
  ellipse(g, 19 + hx, 19 + by, 5.0, 4.6, 'C');
  ellipse(g, 20 + hx, 14 + hy, 4.5, 3.6, 'C');

  // Flippers
  if (!m.isSleep) {
    const stride = m.legPhase === 1 ? 1 : m.legPhase === -1 ? -1 : 0;
    const lift = m.legPhase === 2 ? -2 : 0;
    ellipse(g, 12 - stride, 24 + by + lift, 3.2, 2.0, 'B');
    ellipse(g, 20 + stride, 24 + by + lift, 3.2, 2.0, 'A');
  }

  // Water droplet crest on crown
  ellipse(g, 18 + hx, 6 + hy, 2.4, 2.4, 'D');
  triangle(g, 18 + hx, 2 + hy, 16 + hx, 6 + hy, 20 + hx, 6 + hy, 'D');
  px(g, 17 + hx, 5 + hy, 'W');

  // Glossy water highlight on back
  px(g, 11, 15 + by, 'W');
  px(g, 12, 14 + by, 'W');

  drawEye(g, 19 + hx, 12 + hy, m, 'large');
  drawCheek(g, 17 + hx, 16 + hy);
  drawMouth(g, 22 + hx, 16 + hy, m);
  applyOutline(g);
};

// 6. hinokon (火): Energetic flame-tailed fox cub with tall ears & cream chest ruff
const drawHinokon: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;
  const ty = m.tailDy;

  // Big blazing multi-layered flame tail on left
  ellipse(g, 7, 14 + by + ty, 4.6, 5.2, 'F');
  triangle(g, 5, 6 + by + ty, 10, 12 + by + ty, 3, 13 + by + ty, 'F');
  ellipse(g, 7, 15 + by + ty, 2.6, 3.2, 'D');
  px(g, 6, 12 + by + ty, 'W');

  drawFourLegs(g, 10, 19, 22 + by, m, 'A', 'B');

  // Sleek fox torso
  ellipse(g, 15, 19 + by, 6.4, 4.6, 'A');
  // Fluffy cream chest ruff
  ellipse(g, 19, 19 + by, 3.6, 3.8, 'C');

  // Fox head & pointed muzzle
  ellipse(g, 20 + hx, 12 + hy, 5.6, 4.6, 'A');
  ellipse(g, 24 + hx, 14 + hy, 3.8, 2.4, 'C');
  applyBodyShading(g, 18 + by);

  // Tall pointed fox ears with cream inner tufts
  triangle(g, 15 + hx, 3 + hy, 19 + hx, 9 + hy, 15 + hx, 10 + hy, 'A');
  triangle(g, 16 + hx, 5 + hy, 18 + hx, 8 + hy, 16 + hx, 9 + hy, 'C');
  triangle(g, 22 + hx, 3 + hy, 25 + hx, 9 + hy, 20 + hx, 9 + hy, 'A');
  triangle(g, 22 + hx, 5 + hy, 24 + hx, 8 + hy, 21 + hx, 8 + hy, 'C');

  // Fox nose
  px(g, 27 + hx, 13 + hy, 'E');
  drawEye(g, 20 + hx, 10 + hy, m, 'large');
  drawCheek(g, 19 + hx, 14 + hy);
  drawMouth(g, 24 + hx, 15 + hy, m);
  applyOutline(g);
};

// 7. raipii (雷): Nimble electric squirrel with jagged zigzag lightning tail
const drawRaipii: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;
  const ty = m.tailDy;

  // Iconic zigzag lightning-bolt tail on left
  line(g, 11, 20 + by, 6, 17 + by + ty, 'D', 2);
  line(g, 6, 17 + by + ty, 9, 12 + by + ty, 'F', 2);
  line(g, 9, 12 + by + ty, 4, 6 + by + ty, 'F', 2);
  px(g, 5, 7 + by + ty, 'W');

  drawTwoLegs(g, 13, 19, 23 + by, m, 'A', 'B', false);

  // Upright sprightly squirrel torso
  ellipse(g, 17, 19 + by, 5.4, 5.6, 'A');
  // Back stripes
  line(g, 13, 17 + by, 15, 17 + by, 'B', 1);
  line(g, 12, 20 + by, 15, 20 + by, 'B', 1);
  // Cream tummy
  ellipse(g, 19, 20 + by, 3.2, 3.8, 'C');

  // Round squirrel head
  ellipse(g, 19 + hx, 11 + hy, 5.5, 4.8, 'A');
  applyBodyShading(g, 18 + by);

  // Tall alert ears with dark tips
  triangle(g, 15 + hx, 2 + hy, 18 + hx, 8 + hy, 14 + hx, 8 + hy, 'A');
  px(g, 15 + hx, 3 + hy, 'E');
  px(g, 15 + hx, 4 + hy, 'E');
  triangle(g, 22 + hx, 2 + hy, 24 + hx, 8 + hy, 20 + hx, 8 + hy, 'A');
  px(g, 22 + hx, 3 + hy, 'E');
  px(g, 22 + hx, 4 + hy, 'E');

  // Electric rosy cheek pouch (D)
  ellipse(g, 21 + hx, 13 + hy, 1.8, 1.4, 'D');
  px(g, 21 + hx, 13 + hy, 'W');

  drawEye(g, 20 + hx, 9 + hy, m, 'large');
  drawMouth(g, 23 + hx, 13 + hy, m);
  applyOutline(g);
};

// 8. morikuma (草): Plump woodland bear cub with sprouting twin green leaves on head
const drawMorikuma: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  drawTwoLegs(g, 10, 18, 22 + by, m, 'A', 'B', true);

  // Sturdy teddy torso
  ellipse(g, 16, 19 + by, 7.6, 6.2, 'A');
  // Broad cream belly patch
  ellipse(g, 18, 20 + by, 4.6, 4.2, 'C');

  // Round bear arms
  ellipse(g, 10, 19 + by, 2.5, 3.0, 'B');
  ellipse(g, 22, 19 + by + (m.isTrain ? -3 : 0), 2.5, 3.0, 'A');

  // Round bear ears
  ellipse(g, 11 + hx, 7 + hy, 2.6, 2.6, 'A');
  px(g, 11 + hx, 7 + hy, 'C');
  ellipse(g, 22 + hx, 7 + hy, 2.6, 2.6, 'A');
  px(g, 22 + hx, 7 + hy, 'C');

  // Bear head
  ellipse(g, 17 + hx, 12 + hy, 6.8, 5.6, 'A');
  applyBodyShading(g, 18 + by);

  // Sprouting twin green leaf stem on top of head
  line(g, 17 + hx, 6 + hy, 17 + hx, 4 + hy, 'D', 1);
  ellipse(g, 14 + hx, 4 + hy, 2.4, 1.4, 'D');
  ellipse(g, 20 + hx, 3 + hy, 2.6, 1.5, 'F');
  px(g, 20 + hx, 3 + hy, 'W');

  // Broad cream snout muzzle & cute bear nose
  ellipse(g, 19 + hx, 14 + hy, 3.8, 2.6, 'C');
  rect(g, 19 + hx, 12 + hy, 2, 2, 'E');

  drawEye(g, 14 + hx, 10 + hy, m, 'normal');
  drawEye(g, 20 + hx, 10 + hy, m, 'normal');
  drawMouth(g, 19 + hx, 15 + hy, m);
  applyOutline(g);
};

// 9. mocodon (草×火): Fluffy flame-maned dragon-sheep
const drawMocodon: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;
  const ty = m.tailDy;

  // Flame-tipped dragon tail
  line(g, 4, 18 + by + ty, 10, 19 + by, 'C', 2);
  ellipse(g, 4, 15 + by + ty, 2.8, 3.2, 'F');
  px(g, 4, 15 + by + ty, 'D');

  drawFourLegs(g, 9, 19, 22 + by, m, 'C', 'O');

  // Fluffy wool torso + warm belly
  ellipse(g, 14, 17 + by, 7.6, 5.8, 'A');
  ellipse(g, 10, 13 + by, 4.2, 3.6, 'A');
  ellipse(g, 15, 11 + by, 4.6, 3.6, 'A');
  ellipse(g, 16, 20 + by, 5.2, 3.2, 'C');
  applyBodyShading(g, 18 + by);

  // Flame mane collar
  triangle(g, 17 + hx, 9 + hy, 21 + hx, 12 + hy, 17 + hx, 14 + hy, 'F');
  triangle(g, 16 + hx, 13 + hy, 20 + hx, 16 + hy, 16 + hx, 18 + hy, 'F');

  // Dragon-sheep head
  ellipse(g, 22 + hx, 13 + hy, 5.4, 4.6, 'C');
  ellipse(g, 21 + hx, 9 + hy, 3.8, 2.2, 'A');

  // Twin curved golden dragon horns
  line(g, 19 + hx, 8 + hy, 17 + hx, 4 + hy, 'D', 2);
  line(g, 23 + hx, 8 + hy, 25 + hx, 4 + hy, 'D', 2);
  px(g, 24 + hx, 5 + hy, 'W');

  drawEye(g, 22 + hx, 12 + hy, m, 'large');
  drawCheek(g, 20 + hx, 16 + hy);
  drawMouth(g, 24 + hx, 16 + hy, m);
  applyOutline(g);
};

// 10. fuwakuron (草×雷): Cloud-fluffy owl with wool ruff collar & wide wings
const drawFuwakuron: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hy = m.headDy;
  const wy = m.wingDy;

  if (!m.isSleep) {
    const stride = m.legPhase === 1 ? 1 : m.legPhase === -1 ? -1 : 0;
    const lift = m.legPhase === 2 ? -2 : 0;
    rect(g, 11 - stride, 25 + by + lift, 3, 2, 'D');
    rect(g, 18 + stride, 25 + by + lift, 3, 2, 'D');
  }

  // Fluffy cloud wings on both sides
  ellipse(g, 7, 17 + by + wy, 4.2, 5.4, 'B');
  ellipse(g, 25, 17 + by + wy, 3.2, 4.6, 'B');

  // Cloud-fluffy body & scalloped chest ruff
  ellipse(g, 16, 17 + by, 8.2, 8.2, 'A');
  ellipse(g, 11, 20 + by, 4.0, 3.4, 'A');
  ellipse(g, 16, 21 + by, 4.6, 3.4, 'A');
  ellipse(g, 21, 20 + by, 4.0, 3.4, 'A');
  applyBodyShading(g, 19 + by);

  // Ear tufts
  triangle(g, 7, 4 + hy, 13, 9 + hy, 8, 10 + hy, 'F');
  triangle(g, 25, 4 + hy, 19, 9 + hy, 24, 10 + hy, 'F');

  // Warm golden facial disc
  ellipse(g, 14, 12 + hy, 4.2, 3.6, 'C');
  ellipse(g, 20, 12 + hy, 4.2, 3.6, 'C');

  drawEye(g, 13, 10 + hy, m, 'normal');
  drawEye(g, 19, 10 + hy, m, 'normal');
  triangle(g, 16, 13 + hy, 20, 14 + hy, 17, 16 + hy, 'D');
  applyOutline(g);
};

// 11. mokobuto (草×土): Woolly armored horn-beetle with fluffy wool body under shell
const drawMokobuto: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  drawFourLegs(g, 8, 19, 22 + by, m, 'C', 'O');

  // Fluffy cream wool body & mane underneath
  ellipse(g, 15, 20 + by, 9.6, 4.8, 'C');
  ellipse(g, 8, 20 + by, 3.8, 3.4, 'C');
  ellipse(g, 22 + hx, 17 + hy, 5.2, 4.6, 'C');

  // Domed armored carapace on top
  ellipse(g, 13, 13 + by, 8.6, 6.2, 'A');
  rect(g, 6, 17 + by, 15, 2, 'B');
  applyBodyShading(g, 15 + by);
  // Patterned shell sheen
  rect(g, 9, 10 + by, 3, 2, 'W');
  px(g, 15, 11 + by, 'F');
  px(g, 16, 12 + by, 'F');
  px(g, 15, 13 + by, 'F');

  // Twin curved beetle-ram horns
  line(g, 24 + hx, 14 + hy, 28 + hx, 9 + hy, 'D', 2);
  line(g, 21 + hx, 11 + hy, 25 + hx, 7 + hy, 'D', 1);
  px(g, 27 + hx, 9 + hy, 'W');

  drawEye(g, 22 + hx, 15 + hy, m, 'large');
  drawCheek(g, 20 + hx, 19 + hy);
  drawMouth(g, 25 + hx, 19 + hy, m);
  applyOutline(g);
};

// 12. gaokuron (火×雷): Crested draconic wyvern-owl
const drawGaokuron: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;
  const wy = m.wingDy;

  // Sweeping dragon tail on left
  line(g, 3, 22 + by + m.tailDy, 11, 21 + by, 'A', 3);
  triangle(g, 2, 19 + by + m.tailDy, 6, 21 + by + m.tailDy, 4, 24 + by + m.tailDy, 'F');

  // Golden talons
  drawTwoLegs(g, 12, 19, 23 + by, m, 'A', 'D', false);

  // Wyvern-owl torso & chest
  ellipse(g, 16, 18 + by, 7.2, 7.0, 'A');
  ellipse(g, 19, 19 + by, 4.4, 4.8, 'C');

  // Swept feathered wyvern wing
  ellipse(g, 9, 17 + by + wy, 4.2, 5.4, 'B');
  triangle(g, 4, 12 + by + wy, 10, 15 + by + wy, 6, 19 + by + wy, 'B');

  // Head & draconic flame-crest tufts
  ellipse(g, 18 + hx, 11 + hy, 6.0, 5.0, 'A');
  applyBodyShading(g, 18 + by);
  triangle(g, 11 + hx, 3 + hy, 16 + hx, 8 + hy, 12 + hx, 9 + hy, 'F');
  triangle(g, 23 + hx, 3 + hy, 19 + hx, 8 + hy, 23 + hx, 9 + hy, 'F');

  // Facial mask & hooked golden beak
  ellipse(g, 20 + hx, 11 + hy, 4.4, 3.4, 'C');
  drawEye(g, 19 + hx, 9 + hy, m, 'large');
  triangle(g, 23 + hx, 11 + hy, 28 + hx, 13 + hy, 23 + hx, 15 + hy, 'D');
  applyOutline(g);
};

// 13. gaobuto (火×土): Spiky armored ankylosaur with dual dorsal spikes & club tail
const drawGaobuto: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  // Spiked club tail on left
  line(g, 4, 20 + by + m.tailDy, 9, 20 + by, 'C', 2);
  ellipse(g, 4, 20 + by + m.tailDy, 2.6, 2.6, 'D');
  px(g, 3, 19 + by + m.tailDy, 'W');

  drawFourLegs(g, 8, 19, 22 + by, m, 'C', 'O');

  // Green armored underbody & head
  ellipse(g, 16, 21 + by, 9.2, 4.0, 'C');
  ellipse(g, 23 + hx, 18 + hy, 5.2, 4.2, 'C');

  // Heavy banded carapace
  ellipse(g, 14, 15 + by, 8.8, 6.2, 'A');
  line(g, 7, 15 + by, 21, 15 + by, 'B', 2);
  rect(g, 6, 19 + by, 16, 2, 'B');
  applyBodyShading(g, 16 + by);

  // Dual sharp golden dorsal spikes
  triangle(g, 10, 4 + by, 13, 10 + by, 8, 10 + by, 'D');
  triangle(g, 16, 4 + by, 19, 10 + by, 14, 10 + by, 'D');
  px(g, 10, 6 + by, 'W');
  px(g, 16, 6 + by, 'W');

  // Snout horn & eye
  triangle(g, 26 + hx, 13 + hy, 29 + hx, 16 + hy, 25 + hx, 17 + hy, 'D');
  drawEye(g, 23 + hx, 16 + hy, m, 'normal');
  drawMouth(g, 25 + hx, 20 + hy, m);
  applyOutline(g);
};

// 14. fukubuto (雷×土): Wise armored sage owl-beetle
const drawFukubuto: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hy = m.headDy;

  drawTwoLegs(g, 11, 19, 24 + by, m, 'C', 'D', false);

  // Armored domed beetle-cape shell behind/around body
  ellipse(g, 15, 17 + by, 9.2, 8.2, 'A');
  line(g, 7, 19 + by, 23, 19 + by, 'B', 2);
  applyBodyShading(g, 18 + by);
  // Golden shell trim & sage crest lines
  line(g, 7, 21 + by, 23, 21 + by, 'D', 1);
  rect(g, 10, 11 + by, 2, 2, 'W');

  // Leaf-green sage ear plumes
  triangle(g, 8, 3 + hy, 13, 8 + hy, 9, 9 + hy, 'F');
  triangle(g, 24, 3 + hy, 19, 8 + hy, 23, 9 + hy, 'F');

  // Wide wise cream facial disc & chest
  ellipse(g, 17, 13 + hy, 6.2, 4.4, 'C');
  ellipse(g, 17, 21 + by, 5.0, 3.6, 'C');

  drawEye(g, 14, 11 + hy, m, 'normal');
  drawEye(g, 20, 11 + hy, m, 'normal');
  triangle(g, 16, 14 + hy, 20, 15 + hy, 17, 17 + hy, 'D');
  applyOutline(g);
};

// 15. yukemurin (火×水): Billowing steam-cloud otter-dragon
const drawYukemurin: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;
  const ty = m.tailDy;

  // Curling steam-wisp tail on left
  ellipse(g, 6, 17 + by + ty, 3.6, 3.4, 'A');
  ellipse(g, 4, 13 + by + ty, 2.6, 2.4, 'H');
  px(g, 5, 16 + by + ty, 'F');

  // Aqua webbed paws
  drawFourLegs(g, 9, 19, 22 + by, m, 'D', 'B');

  // Billowing steam-cloud torso
  ellipse(g, 15, 18 + by, 7.6, 5.6, 'A');
  ellipse(g, 10, 13 + by, 4.0, 3.4, 'A');
  ellipse(g, 15, 10 + by, 4.6, 3.4, 'A');
  applyBodyShading(g, 18 + by);

  // Warm coral belly & otter face
  ellipse(g, 18, 20 + by, 5.0, 3.6, 'C');
  ellipse(g, 22 + hx, 14 + hy, 5.4, 4.6, 'C');
  // Steam puff crown & aqua horn-fin
  ellipse(g, 20 + hx, 9 + hy, 4.0, 2.6, 'A');
  triangle(g, 23 + hx, 5 + hy, 26 + hx, 10 + hy, 22 + hx, 10 + hy, 'D');
  px(g, 24 + hx, 7 + hy, 'W');

  drawEye(g, 22 + hx, 12 + hy, m, 'large');
  drawCheek(g, 20 + hx, 16 + hy);
  drawMouth(g, 25 + hx, 16 + hy, m);
  applyOutline(g);
};

// 16. hasurin (草×水): Lotus-crowned botanical pond sprite
const drawHasurin: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  drawTwoLegs(g, 12, 18, 24 + by, m, 'B', 'O', false);

  // Ruffled lily-pad leaf cape body
  ellipse(g, 16, 19 + by, 8.2, 6.2, 'A');
  ellipse(g, 9, 20 + by, 3.4, 2.8, 'B');
  ellipse(g, 23, 20 + by, 3.4, 2.8, 'A');
  applyBodyShading(g, 20 + by);

  // Bright aqua-white sprite face & tummy
  ellipse(g, 17 + hx, 15 + hy, 6.0, 5.2, 'C');

  // Blooming multi-petal lotus flower crown on head
  ellipse(g, 13 + hx, 8 + hy, 3.0, 2.4, 'D');
  ellipse(g, 21 + hx, 8 + hy, 3.0, 2.4, 'D');
  ellipse(g, 17 + hx, 6 + hy, 3.2, 3.0, 'D');
  // Golden pollen center
  ellipse(g, 17 + hx, 7 + hy, 1.8, 1.4, 'F');
  px(g, 17 + hx, 6 + hy, 'W');

  drawEye(g, 14 + hx, 14 + hy, m, 'normal');
  drawEye(g, 20 + hx, 14 + hy, m, 'normal');
  drawMouth(g, 17 + hx, 18 + hy, m);
  applyOutline(g);
};

// 17. raishizu (雷×水): Storm-fin electric sea sprite
const drawRaishizu: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;
  const ty = m.tailDy;

  // Electric zigzag tail fin on left
  line(g, 10, 20 + by, 5, 17 + by + ty, 'D', 2);
  line(g, 5, 17 + by + ty, 8, 12 + by + ty, 'F', 2);
  line(g, 8, 12 + by + ty, 4, 8 + by + ty, 'D', 2);

  // Sleek aquatic body
  ellipse(g, 15, 19 + by, 7.6, 5.8, 'A');
  ellipse(g, 19 + hx, 13 + hy, 5.8, 5.0, 'A');
  applyBodyShading(g, 19 + by);

  // Cream belly & face
  ellipse(g, 19, 20 + by, 4.6, 4.0, 'C');
  ellipse(g, 21 + hx, 14 + hy, 4.0, 3.2, 'C');

  // Flippers
  if (!m.isSleep) {
    const stride = m.legPhase === 1 ? 1 : m.legPhase === -1 ? -1 : 0;
    const lift = m.legPhase === 2 ? -2 : 0;
    ellipse(g, 12 - stride, 24 + by + lift, 3.0, 1.8, 'B');
    ellipse(g, 20 + stride, 24 + by + lift, 3.0, 1.8, 'A');
  }

  // Jagged lightning dorsal fin on crown
  triangle(g, 17 + hx, 3 + hy, 22 + hx, 9 + hy, 16 + hx, 9 + hy, 'D');
  triangle(g, 13 + hx, 6 + hy, 17 + hx, 10 + hy, 13 + hx, 11 + hy, 'F');
  px(g, 18 + hx, 5 + hy, 'W');

  // Electric cheek spark
  ellipse(g, 20 + hx, 16 + hy, 1.6, 1.2, 'F');
  drawEye(g, 20 + hx, 11 + hy, m, 'large');
  drawMouth(g, 23 + hx, 16 + hy, m);
  applyOutline(g);
};

// 18. dorogame (土×水): Mossy rock-shelled water turtle
const drawDorogame: SpeciesDrawer = (g, m) => {
  const by = m.bodyDy;
  const hx = m.headDx;
  const hy = m.headDy;

  // Webbed aqua turtle legs
  drawFourLegs(g, 8, 19, 22 + by, m, 'C', 'B');

  // Aqua turtle body & friendly head
  ellipse(g, 15, 21 + by, 9.2, 3.8, 'C');
  ellipse(g, 24 + hx, 17 + hy, 4.8, 4.2, 'C');

  // Faceted rocky dome shell
  ellipse(g, 13, 15 + by, 9.2, 6.8, 'A');
  rect(g, 5, 19 + by, 17, 2, 'B');
  applyBodyShading(g, 16 + by);
  // Stone facet lines & crystal gleams
  line(g, 8, 14 + by, 13, 11 + by, 'B', 1);
  line(g, 13, 11 + by, 18, 14 + by, 'B', 1);
  line(g, 13, 11 + by, 13, 19 + by, 'B', 1);
  px(g, 11, 14 + by, 'F');
  px(g, 12, 14 + by, 'W');
  px(g, 16, 15 + by, 'F');

  // Lush moss tufts growing on rock shell
  ellipse(g, 11, 9 + by, 3.2, 1.8, 'D');
  ellipse(g, 16, 10 + by, 2.8, 1.6, 'D');
  px(g, 10, 8 + by, 'W');

  drawEye(g, 24 + hx, 15 + hy, m, 'normal');
  drawMouth(g, 26 + hx, 19 + hy, m);
  applyOutline(g);
};

const ALL_POSES: SpritePose[] = [
  'walk1',
  'walk2',
  'eat1',
  'eat2',
  'train1',
  'train2',
  'sleep1',
  'sleep2',
];

function buildAllPoses(drawer: SpeciesDrawer): Record<SpritePose, string[]> {
  const out = {} as Record<SpritePose, string[]>;
  for (const pose of ALL_POSES) {
    const g = makeGrid();
    drawer(g, getPoseMotion(pose));
    out[pose] = finalizeGrid(g);
  }
  return out;
}

function lightenHex(hex: string, ratio = 0.24): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#fffdf7';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const nr = Math.min(255, Math.round(r + (255 - r) * ratio));
  const ng = Math.min(255, Math.round(g + (255 - g) * ratio));
  const nb = Math.min(255, Math.round(b + (255 - b) * ratio));
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

function enrichPalette(base: PixelPalette): PixelPalette {
  return {
    ...base,
    H: base.H ?? lightenHex(base.A, 0.26),
    W: base.W ?? '#fffdf7',
  };
}

function makeSpeciesSpriteSet(
  variantLabel: string,
  normalPalette: PixelPalette,
  variantPalette: PixelPalette,
  drawer: SpeciesDrawer
): SpeciesSpriteSet {
  return {
    variantLabel,
    normalPalette: enrichPalette(normalPalette),
    variantPalette: enrichPalette(variantPalette),
    poses: buildAllPoses(drawer),
  };
}

export const SPECIES_SPRITES: Record<SpeciesId, SpeciesSpriteSet> = {
  // === 8 BASE SPECIES ===
  mocorin: makeSpeciesSpriteSet(
    'さくら色',
    {
      O: '#2d251d',
      A: '#f5efe0',
      B: '#cfc2a6',
      C: '#f2cba5',
      D: '#e8b339',
      E: '#1f1914',
      F: '#e67878',
    },
    {
      O: '#362028',
      A: '#f7d4dc',
      B: '#d699aa',
      C: '#faebd7',
      D: '#7bc99a',
      E: '#24141a',
      F: '#e0587a',
    },
    drawMocorin
  ),

  gaodon: makeSpeciesSpriteSet(
    'あかね色',
    {
      O: '#1c2918',
      A: '#5ba84a',
      B: '#38752d',
      C: '#f5e4a8',
      D: '#eb7d34',
      E: '#1a1a16',
      F: '#e05353',
    },
    {
      O: '#2e1816',
      A: '#d45244',
      B: '#943026',
      C: '#f7e5a8',
      D: '#f0b832',
      E: '#1f1210',
      F: '#ffdf78',
    },
    drawGaodon
  ),

  fukuron: makeSpeciesSpriteSet(
    'しろがね色',
    {
      O: '#2b1e14',
      A: '#c9883e',
      B: '#8f5922',
      C: '#f7eed6',
      D: '#f2c541',
      E: '#1f1610',
      F: '#6ba349',
    },
    {
      O: '#222b28',
      A: '#e3ebe6',
      B: '#a6bab0',
      C: '#fcfaf2',
      D: '#e89935',
      E: '#1a211f',
      F: '#d96348',
    },
    drawFukuron
  ),

  kabutos: makeSpeciesSpriteSet(
    'こがね色',
    {
      O: '#241914',
      A: '#b85e35',
      B: '#7d3b1e',
      C: '#9cb360',
      D: '#f2da8d',
      E: '#1a1410',
      F: '#e6724e',
    },
    {
      O: '#292012',
      A: '#e6b83c',
      B: '#a8781d',
      C: '#58a388',
      D: '#faf3d7',
      E: '#1a1710',
      F: '#f2e07c',
    },
    drawKabutos
  ),

  shizukun: makeSpeciesSpriteSet(
    'さんご色',
    {
      O: '#162836',
      A: '#5db8e6',
      B: '#3584b5',
      C: '#e3f7ff',
      D: '#9ee8ff',
      E: '#14202b',
      F: '#f08989',
    },
    {
      O: '#361b26',
      A: '#f08a9e',
      B: '#bd576d',
      C: '#fff0f3',
      D: '#ffd4a3',
      E: '#26121b',
      F: '#ffe066',
    },
    drawShizukun
  ),

  hinokon: makeSpeciesSpriteSet(
    'あおいほのお色',
    {
      O: '#2e1912',
      A: '#e86f38',
      B: '#b5461b',
      C: '#fff2d6',
      D: '#ffd24c',
      E: '#1f120d',
      F: '#f04a3a',
    },
    {
      O: '#182433',
      A: '#4c99d9',
      B: '#2d689e',
      C: '#f0f8ff',
      D: '#a8f0ff',
      E: '#111a24',
      F: '#f5b841',
    },
    drawHinokon
  ),

  raipii: makeSpeciesSpriteSet(
    'プラチナ色',
    {
      O: '#2e2412',
      A: '#f5cc42',
      B: '#c9961e',
      C: '#fff8d6',
      D: '#e85d38',
      E: '#1f190e',
      F: '#fff380',
    },
    {
      O: '#24262e',
      A: '#ebeef5',
      B: '#b2bac9',
      C: '#ffffff',
      D: '#54b8e6',
      E: '#181a21',
      F: '#f5d442',
    },
    drawRaipii
  ),

  morikuma: makeSpeciesSpriteSet(
    'あきば色',
    {
      O: '#261e16',
      A: '#8c623d',
      B: '#5e3e23',
      C: '#e8d4b0',
      D: '#6dbd48',
      E: '#1a1410',
      F: '#a8e678',
    },
    {
      O: '#2b1b14',
      A: '#b56e43',
      B: '#7d4423',
      C: '#f5e6c8',
      D: '#e66e38',
      E: '#1f140e',
      F: '#f5c249',
    },
    drawMorikuma
  ),

  // === 10 HYBRID SPECIES ===
  mocodon: makeSpeciesSpriteSet(
    'ほむら色',
    {
      O: '#2e1f18',
      A: '#f5e8d0',
      B: '#d9be98',
      C: '#e87d3e',
      D: '#f2c441',
      E: '#1f1612',
      F: '#d94c3d',
    },
    {
      O: '#21262e',
      A: '#e8f0eb',
      B: '#b8ccc2',
      C: '#e85b5b',
      D: '#f7d863',
      E: '#161a1f',
      F: '#58b38c',
    },
    drawMocodon
  ),

  fuwakuron: makeSpeciesSpriteSet(
    'わかば色',
    {
      O: '#29221c',
      A: '#f2ecdc',
      B: '#cfc2a5',
      C: '#e6b86a',
      D: '#f2c441',
      E: '#1f1812',
      F: '#e0896b',
    },
    {
      O: '#1e2b21',
      A: '#d9f0d8',
      B: '#a3cca4',
      C: '#f7f0cf',
      D: '#e8a238',
      E: '#172119',
      F: '#d96b6b',
    },
    drawFuwakuron
  ),

  mokobuto: makeSpeciesSpriteSet(
    'こはく色',
    {
      O: '#261e17',
      A: '#b57445',
      B: '#7d4a26',
      C: '#f5efe0',
      D: '#f0c84b',
      E: '#1a1410',
      F: '#e6945c',
    },
    {
      O: '#292214',
      A: '#d9a438',
      B: '#9c6c19',
      C: '#fae0e6',
      D: '#7bc99a',
      E: '#1a1610',
      F: '#f5d478',
    },
    drawMokobuto
  ),

  gaokuron: makeSpeciesSpriteSet(
    'もみじ色',
    {
      O: '#21261b',
      A: '#5f9c54',
      B: '#3b6b34',
      C: '#f2e4b8',
      D: '#e89535',
      E: '#1a1814',
      F: '#d9573b',
    },
    {
      O: '#2e1a16',
      A: '#cf5f38',
      B: '#91381c',
      C: '#faf0cc',
      D: '#f2c441',
      E: '#1f1210',
      F: '#f0e06e',
    },
    drawGaokuron
  ),

  gaobuto: makeSpeciesSpriteSet(
    'くろがね色',
    {
      O: '#241a14',
      A: '#a65032',
      B: '#6e311c',
      C: '#6ea84c',
      D: '#f0b83e',
      E: '#1a1410',
      F: '#e0633f',
    },
    {
      O: '#1a1c1e',
      A: '#5c666e',
      B: '#383f45',
      C: '#d45946',
      D: '#f5cc45',
      E: '#121212',
      F: '#e88b3a',
    },
    drawGaobuto
  ),

  fukubuto: makeSpeciesSpriteSet(
    'ひすい色',
    {
      O: '#241d15',
      A: '#8c693e',
      B: '#5c4122',
      C: '#f2e6c9',
      D: '#e8b93c',
      E: '#1c1510',
      F: '#6da84c',
    },
    {
      O: '#192622',
      A: '#3e8c73',
      B: '#265c4b',
      C: '#f7f2dc',
      D: '#f2c849',
      E: '#121c18',
      F: '#e67c5c',
    },
    drawFukubuto
  ),

  yukemurin: makeSpeciesSpriteSet(
    'ゆうやけ色',
    {
      O: '#262124',
      A: '#f2f5f7',
      B: '#c2d1db',
      C: '#f08259',
      D: '#6ec4e8',
      E: '#1c181a',
      F: '#f7c852',
    },
    {
      O: '#2e1d26',
      A: '#ffe8dc',
      B: '#e0b0a4',
      C: '#e8586e',
      D: '#f2b84b',
      E: '#1f1219',
      F: '#8fd9c8',
    },
    drawYukemurin
  ),

  hasurin: makeSpeciesSpriteSet(
    'ももはす色',
    {
      O: '#1a2e22',
      A: '#6dc48c',
      B: '#418c5e',
      C: '#e8faf2',
      D: '#f285a2',
      E: '#14241a',
      F: '#ffe073',
    },
    {
      O: '#2e1d29',
      A: '#f2b8cc',
      B: '#bf7c96',
      C: '#fff5fa',
      D: '#75d6a6',
      E: '#21141d',
      F: '#fff080',
    },
    drawHasurin
  ),

  raishizu: makeSpeciesSpriteSet(
    'いなずま色',
    {
      O: '#182433',
      A: '#4da3d9',
      B: '#2b6b99',
      C: '#f7f4d4',
      D: '#f5cc42',
      E: '#111924',
      F: '#fff080',
    },
    {
      O: '#262112',
      A: '#f2c849',
      B: '#b88b1d',
      C: '#e8f8ff',
      D: '#4dc4e6',
      E: '#1a160c',
      F: '#ffffff',
    },
    drawRaishizu
  ),

  dorogame: makeSpeciesSpriteSet(
    'るりこうら色',
    {
      O: '#1e241c',
      A: '#6b7d5e',
      B: '#46543d',
      C: '#6bc4d9',
      D: '#9ee070',
      E: '#151a14',
      F: '#e6f8ff',
    },
    {
      O: '#172230',
      A: '#3d78a6',
      B: '#254d6e',
      C: '#e8d89e',
      D: '#8cf0d8',
      E: '#101721',
      F: '#ffffff',
    },
    drawDorogame
  ),
};

// 8x8 pixel icons for speech bubbles & compact HUD/UI symbols
export type PixelIconKey =
  | Exclude<BubbleIconType, 'none'>
  | 'coin'
  | 'trophy'
  | 'feed_grass'
  | 'feed_meat'
  | 'feed_berry'
  | 'egg'
  | 'scroll'
  | 'gear'
  | 'book'
  | 'star'
  | 'tree';

export const PIXEL_ICONS: Record<
  PixelIconKey,
  { grid: string[]; palette: PixelPalette }
> = {
  hungry: {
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
    palette: {
      O: '#2e1d14',
      A: '#d95b43',
      B: '#9e3826',
      F: '#f5a98c',
      E: '#f7f1de',
    },
  },
  tired: {
    grid: [
      '...OO...',
      '..OAAO..',
      '..OFAO..',
      '.OFAAAO.',
      '.OAAAABO',
      '.OAAABBO',
      '..OBBBO.',
      '...OOO..',
    ],
    palette: {
      O: '#1e2c36',
      A: '#6cc4e0',
      B: '#3e8fab',
      F: '#e0f7ff',
    },
  },
  happy: {
    grid: [
      '....OOOO',
      '....OAAO',
      '....OA.O',
      '....OA..',
      '..OOOA..',
      '.OAAAO..',
      '.OAAO...',
      '..OO....',
    ],
    palette: {
      O: '#36230d',
      A: '#f2b830',
    },
  },
  heart: {
    grid: [
      '........',
      '.OO..OO.',
      'OAAOOAAO',
      'OFAAAAAO',
      'OAAAAAOO',
      '.OAAAAO.',
      '..OAAO..',
      '...OO...',
    ],
    palette: {
      O: '#47151f',
      A: '#e84f69',
      F: '#ffa6b6',
    },
  },
  gloomy: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAAFFAAO',
      'OABBBBAO',
      '.OOOOOO.',
      '..O..O..',
      '.O..O...',
      '........',
    ],
    palette: {
      O: '#1f1e24',
      A: '#7a7570',
      B: '#544f4b',
      F: '#a8a29b',
    },
  },
  eating: {
    grid: [
      '....OO..',
      '...OGGO.',
      '.OO.OO..',
      'OAAOOAAO',
      'OFAAAAAO',
      'OAAAAABO',
      '.OAAABO.',
      '..OOOO..',
    ],
    palette: {
      O: '#2e1d14',
      A: '#e04f3e',
      B: '#a63024',
      F: '#ffa399',
      G: '#67b046',
    },
  },
  training: {
    grid: [
      '...OO...',
      '...OA...',
      '.O.OA.O.',
      'OOAAAAOO',
      '.OAAAAO.',
      '..OAAO..',
      '.OA..AO.',
      '.O....O.',
    ],
    palette: {
      O: '#4a2f0c',
      A: '#f5c842',
    },
  },
  sleeping: {
    grid: [
      'OOOO....',
      '..OO....',
      '.OO.....',
      'OOOO.OOO',
      '......O.',
      '.....O..',
      '.....OOO',
      '........',
    ],
    palette: {
      O: '#2c4a39',
    },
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
    palette: {
      O: '#3b260b',
      A: '#f2c43d',
      B: '#bf881b',
      F: '#fff0a6',
    },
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
    palette: {
      O: '#3b260b',
      A: '#f2c43d',
      B: '#bf881b',
      F: '#fff4bd',
    },
  },
  feed_grass: {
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
    palette: {
      O: '#1e3317',
      A: '#72ba4c',
      B: '#48822c',
    },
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
    palette: {
      O: '#2e1d14',
      A: '#d95b43',
      B: '#9e3826',
      F: '#f5a98c',
      E: '#f7f1de',
    },
  },
  feed_berry: {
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
    palette: {
      O: '#2b1912',
      A: '#e8962e',
      B: '#b36114',
      F: '#ffe08a',
      G: '#67b046',
    },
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
    palette: {
      O: '#2e2418',
      A: '#f7f0dc',
      B: '#d6c7a5',
      F: '#78b85c',
    },
  },
  scroll: {
    grid: [
      '.OOOOOO.',
      'OAAAAAAO',
      'OABBBBAO',
      'OAAAAAAO',
      'OABBBBAO',
      'OAAAAAAO',
      'OABBBAAO',
      '.OOOOOO.',
    ],
    palette: {
      O: '#362717',
      A: '#f2e3be',
      B: '#9c7c4e',
    },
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
    palette: {
      O: '#f2ead8',
    },
  },
  book: {
    grid: [
      '.OOOOOO.',
      'OBAAAAAO',
      'OBAFFAAO',
      'OBAAAAAO',
      'OBAAAAAO',
      'OBAAAAAO',
      'OCCCCCC.',
      '.OOOOOO.',
    ],
    palette: {
      O: '#2e1d14',
      A: '#b5563c',
      B: '#7d3421',
      C: '#f2e8cc',
      F: '#f2c441',
    },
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
    palette: {
      O: '#472d0b',
      A: '#f2c43d',
      F: '#fff4bd',
    },
  },
  tree: {
    grid: [
      '..OOOO..',
      '.OAAAAO.',
      'OAFAAAAO',
      '.OABBBO.',
      '...OO...',
      '..OBBO..',
      '.OB..BO.',
      '.OO..OO.',
    ],
    palette: {
      O: '#1e2e17',
      A: '#6db846',
      B: '#8f5d32',
      F: '#a8e682',
    },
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

export function getMonsterPalette(
  species: SpeciesId,
  isVariant: boolean
): PixelPalette {
  const set = SPECIES_SPRITES[species] ?? SPECIES_SPRITES.mocorin;
  return isVariant ? set.variantPalette : set.normalPalette;
}
