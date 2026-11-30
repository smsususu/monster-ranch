import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  AFFINITY_LABELS,
  ELEMENT_TYPES,
  PERSONALITY_META,
} from '../data/gameData';
import {
  drawAccessoryOverlay,
  drawPixelSprite,
  getPartnerPalette,
  getPartnerSpriteGrid,
  MONSTER_SPRITE_SIZE,
  PIXEL_ICONS,
} from '../data/sprites';
import type {
  BattleCommand,
  BattleEffectElement,
  BattleFighter,
  BattleMode,
  BattleState,
  BattleTurnEvent,
  LearnedSkill,
  SpritePose,
} from '../types/game';
import { CHEER_BOND_COST, getSkillCompatibility } from '../utils/battle';
import {
  buildGrandPrixShareText,
  buildTournamentWinShareText,
  buildXShareUrl,
} from '../utils/share';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface TournamentModalProps {
  battle: BattleState;
  partnerBond: number;
  muted: boolean;
  onToggleMute: () => void;
  onStartBattle: () => void;
  onSelectCommand: (command: BattleCommand) => void;
  onSelectSkill: (skillId: string) => void;
  onFinishBattle: () => void;
}

const ARENA_W = 640;
const ARENA_H = 260;
const ARENA_FRAME_MS = 40; // 25fps crisp pixel art loop
const EVENT_DURATION_MS = 1080;

const PLAYER_BASE_X = 164;
const PLAYER_BASE_Y = 216;
const ENEMY_BASE_X = 476;
const ENEMY_BASE_Y = 208;
const FIGHTER_PIXEL_SIZE = 3;
const FIGHTER_SPRITE_PX = MONSTER_SPRITE_SIZE * FIGHTER_PIXEL_SIZE;

// Precomputed deterministic audience dots for lively pixel stands
const SPECTATORS: { x: number; y: number; color: string; phase: number }[] = (() => {
  const palette = ['#f0d68a', '#e88b76', '#7ec4f2', '#9ee082', '#e8a2cc', '#fff6dc', '#d4a66a'];
  const list: { x: number; y: number; color: string; phase: number }[] = [];
  const rows = [46, 62, 78];
  for (let r = 0; r < rows.length; r++) {
    for (let x = 22; x < ARENA_W - 22; x += 16) {
      if ((x + r * 7) % 5 === 0) continue;
      list.push({
        x: x + (r % 2) * 6,
        y: rows[r],
        color: palette[(x + r * 3) % palette.length],
        phase: ((x * 13 + r * 19) % 100) / 15,
      });
    }
  }
  return list;
})();

let cachedStadiumBg: HTMLCanvasElement | null = null;

function getStaticStadiumCanvas(): HTMLCanvasElement {
  if (cachedStadiumBg) return cachedStadiumBg;
  const off = document.createElement('canvas');
  off.width = ARENA_W;
  off.height = ARENA_H;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawStaticStadium(ctx);
  }
  cachedStadiumBg = off;
  return off;
}

function drawStaticStadium(ctx: CanvasRenderingContext2D) {
  // Night stadium sky
  ctx.fillStyle = '#121a28';
  ctx.fillRect(0, 0, ARENA_W, 42);
  ctx.fillStyle = '#192438';
  ctx.fillRect(0, 20, ARENA_W, 22);

  // Subtle pixel stars in night sky
  ctx.fillStyle = '#d9e7ff';
  const stars = [
    [48, 10],
    [132, 16],
    [224, 8],
    [320, 14],
    [416, 9],
    [510, 15],
    [594, 11],
  ];
  for (const [sx, sy] of stars) {
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Overhead stadium light towers & trusses
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 28, ARENA_W, 6);
  ctx.fillStyle = '#4a5568';
  ctx.fillRect(0, 30, ARENA_W, 2);
  for (const lx of [126, 466]) {
    ctx.fillStyle = '#1c2330';
    ctx.fillRect(lx - 4, 8, 56, 20);
    ctx.fillStyle = '#3b475c';
    ctx.fillRect(lx, 10, 48, 16);
    // Warm floodlight bulbs
    ctx.fillStyle = '#fff6c4';
    for (let bx = 4; bx < 44; bx += 10) {
      ctx.fillRect(lx + bx, 13, 6, 10);
    }
  }

  // Tiered spectator stands
  ctx.fillStyle = '#212938';
  ctx.fillRect(0, 36, ARENA_W, 64);
  ctx.fillStyle = '#2b3547';
  ctx.fillRect(0, 52, ARENA_W, 12);
  ctx.fillStyle = '#252e3f';
  ctx.fillRect(0, 68, ARENA_W, 12);
  ctx.fillStyle = '#313d52';
  ctx.fillRect(0, 84, ARENA_W, 16);

  // Front stand barrier wall with retro tournament banners
  ctx.fillStyle = '#191d24';
  ctx.fillRect(0, 98, ARENA_W, 24);
  ctx.fillStyle = '#5c4d3c';
  ctx.fillRect(0, 100, ARENA_W, 4);
  ctx.fillStyle = '#8c7559';
  ctx.fillRect(0, 100, ARENA_W, 2);

  // Decorative stadium wall panels
  for (let px = 12; px < ARENA_W - 12; px += 80) {
    ctx.fillStyle = '#2b394d';
    ctx.fillRect(px, 106, 68, 12);
    ctx.fillStyle = '#ffd866';
    ctx.fillRect(px + 4, 109, 10, 6);
    ctx.fillStyle = '#e8dfca';
    ctx.fillRect(px + 18, 110, 42, 4);
  }

  // Arena pitch (striped pixel grass)
  ctx.fillStyle = '#486e3b';
  ctx.fillRect(0, 122, ARENA_W, ARENA_H - 122);
  ctx.fillStyle = '#527c43';
  for (let sx = 0; sx < ARENA_W; sx += 64) {
    ctx.fillRect(sx, 122, 32, ARENA_H - 122);
  }
  // Subtle foreground depth band
  ctx.fillStyle = '#3f6334';
  ctx.fillRect(0, 236, ARENA_W, 24);

  // Crisp white arena chalk lines
  ctx.fillStyle = 'rgba(255, 251, 240, 0.55)';
  ctx.fillRect(24, 134, ARENA_W - 48, 3);
  ctx.fillRect(24, 244, ARENA_W - 48, 3);
  ctx.fillRect(24, 134, 3, 113);
  ctx.fillRect(ARENA_W - 27, 134, 3, 113);
  // Center divider line
  ctx.fillRect(ARENA_W / 2 - 2, 134, 4, 113);

  // Center ring (pixelated ellipse)
  ctx.strokeStyle = 'rgba(255, 251, 240, 0.52)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ARENA_W / 2, 190, 52, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Fighter turf rings
  ctx.fillStyle = 'rgba(255, 248, 214, 0.12)';
  ctx.beginPath();
  ctx.ellipse(PLAYER_BASE_X, PLAYER_BASE_Y + 6, 62, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ENEMY_BASE_X, ENEMY_BASE_Y + 6, 62, 16, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawArenaSpotlights(ctx: CanvasRenderingContext2D, nowSec: number) {
  const sway = Math.sin(nowSec * 1.1) * 14;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 244, 196, 0.09)';
  // Left spotlight cone
  ctx.beginPath();
  ctx.moveTo(136, 26);
  ctx.lineTo(164, 26);
  ctx.lineTo(PLAYER_BASE_X + 76 + sway, 242);
  ctx.lineTo(PLAYER_BASE_X - 76 + sway, 242);
  ctx.closePath();
  ctx.fill();

  // Right spotlight cone
  ctx.beginPath();
  ctx.moveTo(476, 26);
  ctx.lineTo(504, 26);
  ctx.lineTo(ENEMY_BASE_X + 76 - sway, 242);
  ctx.lineTo(ENEMY_BASE_X - 76 - sway, 242);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawElementalVfx(
  ctx: CanvasRenderingContext2D,
  element: BattleEffectElement,
  tx: number,
  ty: number,
  progress: number
) {
  const p = Math.max(0, Math.min(1, progress));
  const fade = p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3);

  ctx.save();
  ctx.globalAlpha = fade;

  if (element === 'fire') {
    // Rising pixel flame columns + glowing embers
    for (let i = -2; i <= 2; i++) {
      const fx = tx + i * 18 + Math.round(Math.sin(p * 14 + i * 2) * 4);
      const colH = Math.round((34 + (2 - Math.abs(i)) * 14) * Math.sin(Math.min(1, p * 1.35) * Math.PI));
      if (colH <= 0) continue;
      ctx.fillStyle = '#d9381e';
      ctx.fillRect(fx - 8, ty + 16 - colH, 16, colH);
      ctx.fillStyle = '#ff8c33';
      ctx.fillRect(fx - 5, ty + 16 - Math.round(colH * 0.8), 10, Math.round(colH * 0.78));
      ctx.fillStyle = '#fff299';
      ctx.fillRect(fx - 2, ty + 16 - Math.round(colH * 0.5), 4, Math.round(colH * 0.45));
    }
    for (let i = 0; i < 8; i++) {
      const ex = tx + Math.round(Math.sin(i * 2.1 + p * 6) * 42);
      const ey = ty + 8 - Math.round(p * 84) - (i % 3) * 14;
      ctx.fillStyle = i % 2 === 0 ? '#ffe680' : '#ff6b35';
      ctx.fillRect(ex, ey, 5, 5);
    }
  } else if (element === 'water') {
    // Sweeping water wave + splashing droplets & foam bubbles
    const spread = Math.round(p * 56);
    ctx.fillStyle = '#1f78c1';
    ctx.fillRect(tx - spread, ty - 8, spread * 2, 18);
    ctx.fillStyle = '#57c4ff';
    ctx.fillRect(tx - Math.round(spread * 0.85), ty - 14, Math.round(spread * 1.7), 12);
    ctx.fillStyle = '#e0f7ff';
    ctx.fillRect(tx - Math.round(spread * 0.6), ty - 16, Math.round(spread * 1.2), 4);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + p * 2.4;
      const dist = 16 + p * 44;
      const dx = tx + Math.round(Math.cos(ang) * dist);
      const dy = ty - 24 + Math.round(Math.sin(ang) * dist * 0.75 - Math.sin(p * Math.PI) * 18);
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#6ee2ff';
      ctx.fillRect(dx - 3, dy - 3, 6, 6);
    }
  } else if (element === 'grass') {
    // Whirling emerald pixel leaves + petals
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + p * 7.5;
      const radius = 14 + Math.sin(p * Math.PI) * 46;
      const lx = tx + Math.round(Math.cos(ang) * radius);
      const ly = ty - 24 + Math.round(Math.sin(ang) * radius * 0.65 - p * 18);
      ctx.fillStyle = '#2d6e2c';
      ctx.fillRect(lx - 5, ly - 3, 10, 6);
      ctx.fillStyle = i % 3 === 0 ? '#d8ff8a' : '#7ae35b';
      ctx.fillRect(lx - 3, ly - 2, 6, 4);
    }
  } else if (element === 'thunder') {
    // Jagged vertical lightning bolt + electric flash & sparks
    if (p < 0.35) {
      ctx.fillStyle = 'rgba(255, 250, 190, 0.25)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }
    const pts = [
      [tx - 12, 24],
      [tx + 14, 72],
      [tx - 10, 114],
      [tx + 12, 152],
      [tx, ty + 6],
    ];
    ctx.strokeStyle = '#ffcf33';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + p * 5;
      const d = 18 + p * 38;
      ctx.fillStyle = i % 2 === 0 ? '#fff599' : '#6ec8ff';
      ctx.fillRect(
        tx + Math.round(Math.cos(ang) * d) - 3,
        ty - 16 + Math.round(Math.sin(ang) * d * 0.6) - 3,
        6,
        6
      );
    }
  } else if (element === 'earth') {
    // Rising jagged rock spires + pixel dust puffs
    const rise = Math.sin(Math.min(1, p * 1.25) * Math.PI);
    const rocks = [
      { dx: -30, w: 20, h: 42 },
      { dx: -4, w: 24, h: 58 },
      { dx: 24, w: 18, h: 38 },
    ];
    for (const rk of rocks) {
      const rh = Math.round(rk.h * rise);
      if (rh <= 2) continue;
      ctx.fillStyle = '#4f3926';
      ctx.fillRect(tx + rk.dx - rk.w / 2, ty + 14 - rh, rk.w, rh);
      ctx.fillStyle = '#8c6a4a';
      ctx.fillRect(tx + rk.dx - rk.w / 2 + 3, ty + 14 - rh + 3, rk.w - 6, Math.max(2, rh - 5));
      ctx.fillStyle = '#c49b6c';
      ctx.fillRect(tx + rk.dx - rk.w / 2 + 5, ty + 14 - rh + 4, 4, Math.max(2, rh - 10));
    }
    for (let i = 0; i < 8; i++) {
      const dx = tx + (i - 3.5) * 14 + Math.round(Math.sin(p * 8 + i) * 6);
      const dy = ty + 10 - Math.round(p * 30) - (i % 2) * 8;
      ctx.fillStyle = i % 2 === 0 ? '#c9b393' : '#9c8465';
      ctx.fillRect(dx - 5, dy - 5, 10, 10);
    }
  } else {
    // Common golden star burst
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + p * 3;
      const dist = 12 + p * 48;
      const sx = tx + Math.round(Math.cos(ang) * dist);
      const sy = ty - 24 + Math.round(Math.sin(ang) * dist * 0.72);
      ctx.fillStyle = i % 2 === 0 ? '#ffd866' : '#ffffff';
      ctx.fillRect(sx - 5, sy - 1, 10, 3);
      ctx.fillRect(sx - 1, sy - 5, 3, 10);
    }
  }

  ctx.restore();
}

function drawAttackImpactVfx(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  progress: number
) {
  const p = Math.max(0, Math.min(1, progress));
  const fade = p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.35);
  ctx.save();
  ctx.globalAlpha = fade;

  // Crisp pixel impact cross & slash
  const slashLen = Math.round(20 + p * 26);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(tx - slashLen, ty - 28 - slashLen * 0.5);
  ctx.lineTo(tx + slashLen, ty - 28 + slashLen * 0.5);
  ctx.stroke();

  ctx.strokeStyle = '#ffd866';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tx + slashLen * 0.7, ty - 28 - slashLen * 0.6);
  ctx.lineTo(tx - slashLen * 0.7, ty - 28 + slashLen * 0.6);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.4;
    const d = 10 + p * 34;
    ctx.fillStyle = i % 2 === 0 ? '#fff6cc' : '#ff9f5a';
    ctx.fillRect(
      tx + Math.round(Math.cos(ang) * d) - 3,
      ty - 28 + Math.round(Math.sin(ang) * d) - 3,
      6,
      6
    );
  }
  ctx.restore();
}

function drawCheerVfx(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number
) {
  const p = Math.max(0, Math.min(1, progress));
  const fade = p < 0.75 ? 1 : Math.max(0, 1 - (p - 0.75) / 0.25);
  ctx.save();
  ctx.globalAlpha = fade;

  // Golden-emerald light pillar
  ctx.fillStyle = 'rgba(133, 232, 148, 0.22)';
  ctx.fillRect(cx - 38, 42, 76, cy - 28);
  ctx.fillStyle = 'rgba(255, 240, 166, 0.28)';
  ctx.fillRect(cx - 20, 42, 40, cy - 28);

  // Rising pixel hearts
  const heart = PIXEL_ICONS.heart;
  for (let i = 0; i < 5; i++) {
    const hx = cx + (i - 2) * 18;
    const hy = cy - 16 - Math.round(((p * 1.2 + i * 0.18) % 1) * 86);
    drawPixelSprite(ctx, heart.grid, heart.palette, hx - 8, hy, 2, false);
  }
  ctx.restore();
}

function drawDamagePopup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  subTag?: string
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subTag) {
    ctx.font = '800 14px "M PLUS Rounded 1c", sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#14110d';
    ctx.strokeText(subTag, x, y - 24);
    ctx.fillStyle = '#ffe57f';
    ctx.fillText(subTag, x, y - 24);
  }

  ctx.font = '900 28px "DotGothic16", "M PLUS Rounded 1c", monospace';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#14110d';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

interface BattleLogBoxProps {
  logs: string[];
  isEnded: boolean;
  phase: BattleState['phase'];
  mode: BattleMode;
  legendStreakBefore: number;
  prize: number;
  learnedSkillResult: LearnedSkill | null | undefined;
  playerName: string;
  encouragementLine: string;
  rivalPostLine: string | null;
  bondBonus: number;
  homeCheerBondBonus: number;
  growthBonus: number;
}

const BattleLogBox = memo(function BattleLogBox({
  logs,
  isEnded,
  phase,
  mode,
  legendStreakBefore,
  prize,
  learnedSkillResult,
  playerName,
  encouragementLine,
  rivalPostLine,
  bondBonus,
  homeCheerBondBonus,
  growthBonus,
}: BattleLogBoxProps) {
  const recentLogs = logs.slice(-3);
  return (
    <div className="flex-1 min-h-0 overflow-y-auto rpg-subbox p-2 space-y-1 text-xs">
      {recentLogs.map((line, i) => (
        <p
          key={`${logs.length - recentLogs.length + i}_${line.slice(0, 12)}`}
          className={
            i === recentLogs.length - 1 ? 'text-[#fffbf0] font-bold' : 'text-[#cfc5b0]'
          }
        >
          ▸ {line}
        </p>
      ))}

      {isEnded && (
        <div className="pt-1.5 mt-1 border-t border-[#5c5345] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-pixel text-sm sm:text-base ${
                phase === 'victory' ? 'text-[#ffd866]' : 'text-[#e0d6bf]'
              }`}
            >
              {phase === 'victory'
                ? mode === 'walk'
                  ? '★ 野良バトル勝利！'
                  : mode === 'legend'
                    ? `★ ${legendStreakBefore + 1}連勝達成！`
                    : '★ 優勝おめでとう！'
                : '今回は惜敗…'}
            </span>
            <span className="text-xs font-bold text-[#9be880] tabular-nums">
              {prize > 0 ? `報酬 +${prize}G` : 'ペナルティなし'}
            </span>
          </div>

          {learnedSkillResult && (
            <div className="bg-[#362c14] border-2 border-[#ffd866] px-2 py-1 text-xs font-bold text-[#fff2b8]">
              ★ 見て覚えた！特技「{learnedSkillResult.name}」（
              {AFFINITY_LABELS[learnedSkillResult.affinity]}）を習得！
            </div>
          )}

          <div className="bg-[#fcfaf2] text-[#1b1610] border-2 border-[#1e1913] px-2 py-1 text-xs font-bold">
            {playerName}「{encouragementLine}」
          </div>

          {rivalPostLine && (
            <div className="bg-[#1e2d3b] text-[#e8f4ff] border border-[#6ec4ff] px-2 py-1 text-xs">
              {rivalPostLine}
            </div>
          )}

          <div className="text-xs font-bold text-[#ffb8cb] tabular-nums">
            報酬：きずな +{bondBonus}
            {homeCheerBondBonus > 0 ? `（おうち応援+${homeCheerBondBonus}含む）` : ''} · 成長P +
            {growthBonus}
          </div>
        </div>
      )}
    </div>
  );
});

interface ReplayRuntime {
  sequenceId: number;
  events: BattleTurnEvent[];
  eventIdx: number;
  eventStartMs: number;
  playedOnsetForIdx: number;
  playedImpactForIdx: number;
  active: boolean;
  finishedFanfarePlayed: boolean;
}

function renderFighterSprite(
  ctx: CanvasRenderingContext2D,
  fighter: BattleFighter,
  x: number,
  y: number,
  pose: SpritePose,
  flipX: boolean,
  hitFlash: boolean
) {
  // Ground shadow
  ctx.fillStyle = 'rgba(18, 28, 16, 0.45)';
  ctx.fillRect(x - 36, y - 4, 72, 12);
  ctx.fillRect(x - 28, y - 7, 56, 18);

  const grid = getPartnerSpriteGrid(
    fighter.formId,
    pose,
    fighter.pattern,
    fighter.bodyShape ?? 'round'
  );
  const palette = getPartnerPalette(fighter.bodyColor, fighter.pattern, false, fighter.formId);
  const drawX = Math.round(x - FIGHTER_SPRITE_PX / 2);
  const drawY = Math.round(y - 84);

  if (hitFlash) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    drawPixelSprite(ctx, grid, palette, drawX, drawY, FIGHTER_PIXEL_SIZE, flipX);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 110, 90, 0.55)';
    ctx.fillRect(drawX, drawY, FIGHTER_SPRITE_PX, FIGHTER_SPRITE_PX);
    ctx.restore();
  } else {
    drawPixelSprite(ctx, grid, palette, drawX, drawY, FIGHTER_PIXEL_SIZE, flipX);
  }

  if (fighter.accessoryId) {
    drawAccessoryOverlay(ctx, fighter.accessoryId, drawX, drawY, FIGHTER_PIXEL_SIZE, flipX);
  }
}

export const TournamentModal = memo(function TournamentModal({
  battle,
  partnerBond,
  muted,
  onToggleMute,
  onStartBattle,
  onSelectCommand,
  onSelectSkill,
  onFinishBattle,
}: TournamentModalProps) {
  const { player, enemy, tournament } = battle;
  const mode = battle.mode ?? 'ladder';
  const restriction = battle.restriction ?? 'none';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const battleRef = useRef<BattleState>(battle);
  battleRef.current = battle;

  const replayRef = useRef<ReplayRuntime>({
    sequenceId: battle.turnSequenceId ?? 0,
    events: [],
    eventIdx: 0,
    eventStartMs: 0,
    playedOnsetForIdx: -1,
    playedImpactForIdx: -1,
    active: false,
    finishedFanfarePlayed: false,
  });

  const [isAnimating, setIsAnimating] = useState(false);
  const [shownPlayerHp, setShownPlayerHp] = useState(player.hp);
  const [shownEnemyHp, setShownEnemyHp] = useState(enemy.hp);
  const [activeLogLine, setActiveLogLine] = useState<string | null>(null);

  const shownHpRef = useRef({ p: player.hp, e: enemy.hp });

  const completeSequenceNow = useCallback((playOutcomeSfx: boolean) => {
    const rt = replayRef.current;
    const cur = battleRef.current;
    rt.active = false;
    rt.eventIdx = rt.events.length;
    shownHpRef.current = { p: cur.player.hp, e: cur.enemy.hp };
    setShownPlayerHp(cur.player.hp);
    setShownEnemyHp(cur.enemy.hp);
    setActiveLogLine(null);
    setIsAnimating(false);

    if (playOutcomeSfx && !rt.finishedFanfarePlayed) {
      rt.finishedFanfarePlayed = true;
      if (cur.phase === 'victory') {
        retroSfx.battleVictory();
      } else if (cur.phase === 'defeat') {
        retroSfx.battleDefeat();
      }
    }
  }, []);

  // Trigger choreography whenever a new turn resolves
  useEffect(() => {
    const seqId = battle.turnSequenceId ?? 0;
    const events = battle.lastTurnEvents ?? [];
    const rt = replayRef.current;

    if (seqId === 0 || events.length === 0) {
      rt.sequenceId = seqId;
      rt.events = [];
      rt.active = false;
      rt.finishedFanfarePlayed = false;
      shownHpRef.current = { p: battle.player.hp, e: battle.enemy.hp };
      setShownPlayerHp(battle.player.hp);
      setShownEnemyHp(battle.enemy.hp);
      setActiveLogLine(null);
      setIsAnimating(false);
      return;
    }

    if (seqId !== rt.sequenceId) {
      rt.sequenceId = seqId;
      rt.events = events;
      rt.eventIdx = 0;
      rt.eventStartMs = performance.now();
      rt.playedOnsetForIdx = -1;
      rt.playedImpactForIdx = -1;
      rt.active = true;
      rt.finishedFanfarePlayed = false;

      const first = events[0];
      shownHpRef.current = { p: first.playerHpBefore, e: first.enemyHpBefore };
      setShownPlayerHp(first.playerHpBefore);
      setShownEnemyHp(first.enemyHpBefore);
      setActiveLogLine(first.logLine);
      setIsAnimating(true);
    }
  }, [battle.turnSequenceId, battle.lastTurnEvents, battle.player.hp, battle.enemy.hp]);

  // 25fps Stadium Arena Canvas render + choreography loop
  useEffect(() => {
    let rafId = 0;
    let lastRender = 0;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (nowMs - lastRender < ARENA_FRAME_MS) return;
      lastRender = nowMs;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cur = battleRef.current;
      const rt = replayRef.current;
      const nowSec = nowMs / 1000;

      // Advance choreography timeline
      let curEvent: BattleTurnEvent | null = null;
      let evProg = 0;

      if (rt.active && rt.events.length > 0) {
        const elapsed = nowMs - rt.eventStartMs;
        if (elapsed >= EVENT_DURATION_MS) {
          const finishedEv = rt.events[rt.eventIdx];
          if (finishedEv) {
            if (
              shownHpRef.current.p !== finishedEv.playerHpAfter ||
              shownHpRef.current.e !== finishedEv.enemyHpAfter
            ) {
              shownHpRef.current = { p: finishedEv.playerHpAfter, e: finishedEv.enemyHpAfter };
              setShownPlayerHp(finishedEv.playerHpAfter);
              setShownEnemyHp(finishedEv.enemyHpAfter);
            }
          }
          rt.eventIdx += 1;
          rt.eventStartMs = nowMs;

          if (rt.eventIdx >= rt.events.length) {
            completeSequenceNow(true);
          } else {
            const nextEv = rt.events[rt.eventIdx];
            setActiveLogLine(nextEv.logLine);
          }
        }

        if (rt.active && rt.eventIdx < rt.events.length) {
          curEvent = rt.events[rt.eventIdx];
          evProg = Math.max(0, Math.min(1, (nowMs - rt.eventStartMs) / EVENT_DURATION_MS));

          // Fire onset SFX once per event
          if (rt.playedOnsetForIdx !== rt.eventIdx) {
            rt.playedOnsetForIdx = rt.eventIdx;
            if (curEvent.command === 'attack') {
              retroSfx.battleAttack();
            } else if (curEvent.command === 'skill') {
              retroSfx.battleSkill(curEvent.element);
            } else {
              retroSfx.battleCheer();
            }
          }

          // Fire impact SFX once at impact beat
          if (evProg >= 0.28 && rt.playedImpactForIdx !== rt.eventIdx) {
            rt.playedImpactForIdx = rt.eventIdx;
            if (curEvent.command !== 'cheer') {
              if (curEvent.isEndured) {
                retroSfx.battleEndure();
              } else {
                retroSfx.battleDamage(Boolean(curEvent.isGreat || curEvent.isCrit));
              }
            }
          }

          // Smoothly interpolate HP bars during impact window (0.30 .. 0.72)
          if (evProg >= 0.3) {
            const hpT = Math.min(1, (evProg - 0.3) / 0.42);
            const interpP = Math.round(
              curEvent.playerHpBefore + (curEvent.playerHpAfter - curEvent.playerHpBefore) * hpT
            );
            const interpE = Math.round(
              curEvent.enemyHpBefore + (curEvent.enemyHpAfter - curEvent.enemyHpBefore) * hpT
            );
            if (shownHpRef.current.p !== interpP) {
              shownHpRef.current.p = interpP;
              setShownPlayerHp(interpP);
            }
            if (shownHpRef.current.e !== interpE) {
              shownHpRef.current.e = interpE;
              setShownEnemyHp(interpE);
            }
          }
        }
      }

      // Compute subtle screen shake on skill impacts
      let shakeX = 0;
      let shakeY = 0;
      if (curEvent && curEvent.command === 'skill' && evProg >= 0.28 && evProg <= 0.68) {
        const decay = 1 - (evProg - 0.28) / 0.4;
        const mag = (curEvent.isGreat || curEvent.element === 'earth' || curEvent.element === 'thunder' ? 8 : 5) * decay;
        shakeX = Math.round(Math.sin(nowMs * 0.085) * mag);
        shakeY = Math.round(Math.cos(nowMs * 0.11) * mag * 0.7);
      } else if (curEvent && curEvent.command === 'attack' && evProg >= 0.28 && evProg <= 0.48) {
        const decay = 1 - (evProg - 0.28) / 0.2;
        shakeX = Math.round(Math.sin(nowMs * 0.1) * 3.5 * decay);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. Cached static stadium
      ctx.drawImage(getStaticStadiumCanvas(), 0, 0);

      // 2. Animated cheering spectators in stands
      const excitement =
        cur.phase === 'victory' || (curEvent && evProg >= 0.28 && evProg <= 0.75) ? 9 : 3.2;
      for (const sp of SPECTATORS) {
        const bounce = Math.sin(nowSec * excitement + sp.phase) > 0.35 ? -2 : 0;
        ctx.fillStyle = '#151922';
        ctx.fillRect(sp.x - 1, sp.y + bounce - 1, 8, 8);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x, sp.y + bounce, 6, 6);
      }

      // 3. Home partners cheering live in the front row of stands!
      const homeCheers = cur.homeCheers ?? [];
      if (homeCheers.length > 0) {
        homeCheers.forEach((hc, idx) => {
          const hx = 196 + idx * 54;
          const hop = Math.floor(nowSec * 3.5 + idx) % 2 === 0 ? -3 : 0;
          const hy = 68 + hop;
          const hPose: SpritePose = Math.floor(nowSec * 3 + idx) % 2 === 0 ? 'happy1' : 'happy2';
          const hGrid = getPartnerSpriteGrid(
            hc.formId,
            hPose,
            hc.pattern,
            hc.bodyShape ?? 'round'
          );
          const hPal = getPartnerPalette(hc.bodyColor, hc.pattern, false, hc.formId);
          drawPixelSprite(ctx, hGrid, hPal, hx, hy, 1, false);
          if (hc.accessoryId) {
            drawAccessoryOverlay(ctx, hc.accessoryId, hx, hy, 1, false);
          }
          // Tiny cheering sparkle above home partner
          if (Math.floor(nowSec * 4 + idx) % 2 === 0) {
            ctx.fillStyle = '#ffd866';
            ctx.fillRect(hx + 14, hy - 5, 4, 4);
          }
        });
      }

      // 4. Overhead spotlight cones
      drawArenaSpotlights(ctx, nowSec);

      // 5. Compute fighter positions, poses, and hit-flash
      const idleFrame = Math.floor(nowSec * 2.5) % 2;
      let px = PLAYER_BASE_X;
      let py = PLAYER_BASE_Y + (idleFrame === 0 ? 0 : -2);
      let ex = ENEMY_BASE_X;
      let ey = ENEMY_BASE_Y + (idleFrame === 1 ? 0 : -2);

      let pPose: SpritePose =
        !rt.active && cur.phase === 'victory'
          ? idleFrame === 0
            ? 'happy1'
            : 'happy2'
          : !rt.active && cur.phase === 'defeat'
            ? 'sick1'
            : idleFrame === 0
              ? 'train1'
              : 'train2';

      let ePose: SpritePose =
        !rt.active && cur.phase === 'victory'
          ? 'sick1'
          : !rt.active && cur.phase === 'defeat'
            ? idleFrame === 0
              ? 'happy1'
              : 'happy2'
            : idleFrame === 0
              ? 'train1'
              : 'train2';

      let pHitFlash = false;
      let eHitFlash = false;

      if (curEvent) {
        const isPActor = curEvent.actor === 'player';
        if (curEvent.command === 'attack') {
          // Lunge toward opponent and spring back
          const lunge =
            evProg < 0.28
              ? evProg / 0.28
              : evProg < 0.45
                ? 1
                : Math.max(0, 1 - (evProg - 0.45) / 0.35);
          const deltaX = Math.round(lunge * 92);
          const hop = Math.round(Math.sin(lunge * Math.PI) * -14);
          if (isPActor) {
            px += deltaX;
            py += hop;
            pPose = 'play1';
            if (evProg >= 0.28 && evProg <= 0.6) {
              eHitFlash = Math.floor(evProg * 28) % 2 === 0;
              ex += Math.round(Math.sin(((evProg - 0.28) / 0.32) * Math.PI) * 16);
              ePose = 'sick1';
            }
          } else {
            ex -= deltaX;
            ey += hop;
            ePose = 'play1';
            if (evProg >= 0.28 && evProg <= 0.6) {
              pHitFlash = Math.floor(evProg * 28) % 2 === 0;
              px -= Math.round(Math.sin(((evProg - 0.28) / 0.32) * Math.PI) * 16);
              pPose = 'sick1';
            }
          }
        } else if (curEvent.command === 'skill') {
          const castLift = evProg < 0.3 ? Math.round(Math.sin((evProg / 0.3) * Math.PI) * -12) : 0;
          if (isPActor) {
            py += castLift;
            pPose = 'happy1';
            if (evProg >= 0.28 && evProg <= 0.7) {
              eHitFlash = Math.floor(evProg * 26) % 2 === 0;
              ex += Math.round(Math.sin(((evProg - 0.28) / 0.42) * Math.PI) * 18);
              ePose = 'sick1';
            }
          } else {
            ey += castLift;
            ePose = 'happy1';
            if (evProg >= 0.28 && evProg <= 0.7) {
              pHitFlash = Math.floor(evProg * 26) % 2 === 0;
              px -= Math.round(Math.sin(((evProg - 0.28) / 0.42) * Math.PI) * 18);
              pPose = 'sick1';
            }
          }
        } else {
          // Cheer bounce
          const bounce = Math.round(Math.abs(Math.sin(evProg * Math.PI * 3)) * -12);
          if (isPActor) {
            py += bounce;
            pPose = idleFrame === 0 ? 'happy1' : 'happy2';
          } else {
            ey += bounce;
            ePose = idleFrame === 0 ? 'happy1' : 'happy2';
          }
        }
      }

      // Draw fighters (draw defender first so lunging attacker overlaps cleanly)
      if (curEvent && curEvent.actor === 'player') {
        renderFighterSprite(ctx, cur.enemy, ex, ey, ePose, true, eHitFlash);
        renderFighterSprite(ctx, cur.player, px, py, pPose, false, pHitFlash);
      } else {
        renderFighterSprite(ctx, cur.player, px, py, pPose, false, pHitFlash);
        renderFighterSprite(ctx, cur.enemy, ex, ey, ePose, true, eHitFlash);
      }

      // 6. Skill cast aura during windup
      if (curEvent && curEvent.command === 'skill' && evProg < 0.32) {
        const cx = curEvent.actor === 'player' ? px : ex;
        const cy = curEvent.actor === 'player' ? py - 32 : ey - 32;
        const auraColor =
          curEvent.element !== 'common' ? ELEMENT_TYPES[curEvent.element].color : '#ffd866';
        ctx.save();
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(cx, cy, 24 + evProg * 70, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Impact & Cheer VFX
      if (curEvent) {
        const isPActor = curEvent.actor === 'player';
        if (curEvent.command === 'cheer') {
          drawCheerVfx(
            ctx,
            isPActor ? px : ex,
            isPActor ? py : ey,
            evProg
          );
        } else if (evProg >= 0.28 && evProg <= 0.78) {
          const vfxProg = (evProg - 0.28) / 0.5;
          const tx = isPActor ? ENEMY_BASE_X : PLAYER_BASE_X;
          const ty = isPActor ? ENEMY_BASE_Y : PLAYER_BASE_Y;
          if (curEvent.command === 'attack') {
            drawAttackImpactVfx(ctx, tx, ty, vfxProg);
          } else {
            drawElementalVfx(ctx, curEvent.element, tx, ty, vfxProg);
          }
        }

        // 8. Bouncing Damage / Heal numbers
        if (evProg >= 0.3 && evProg <= 0.96) {
          const numT = (evProg - 0.3) / 0.66;
          const bounceY = -Math.round(Math.sin(Math.min(1, numT * 1.4) * Math.PI) * 24) - Math.round(numT * 18);
          if (curEvent.command === 'cheer' && curEvent.heal) {
            const cx = isPActor ? PLAYER_BASE_X : ENEMY_BASE_X;
            const cy = (isPActor ? PLAYER_BASE_Y : ENEMY_BASE_Y) - 72 + bounceY;
            drawDamagePopup(ctx, cx, cy, `+${curEvent.heal}`, '#85f285', 'かいふく！');
          } else if (curEvent.damage) {
            const tx = isPActor ? ENEMY_BASE_X : PLAYER_BASE_X;
            const ty = (isPActor ? ENEMY_BASE_Y : PLAYER_BASE_Y) - 74 + bounceY;
            const subTag = curEvent.isEndured
              ? 'きずなで踏ん張った！'
              : curEvent.isGreat
                ? 'ばつぐん！'
                : curEvent.isCrit
                  ? 'かいしん！'
                  : curEvent.isWeak
                    ? 'いまひとつ'
                    : undefined;
            const numColor = curEvent.isEndured
              ? '#ff96c5'
              : curEvent.isGreat || curEvent.isCrit
                ? '#ffd866'
                : '#ff7b6b';
            drawDamagePopup(ctx, tx, ty, `-${curEvent.damage}`, numColor, subTag);
          }
        }
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [completeSequenceNow]);

  const compat = getSkillCompatibility(
    player.skillAffinity,
    enemy.affinity,
    enemy.personality
  );

  const playerHpPct = Math.max(0, Math.min(100, (shownPlayerHp / player.maxHp) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (shownEnemyHp / enemy.maxHp) * 100));
  const skillBlocked = restriction === 'no_skill';
  const cheerBlocked = restriction === 'no_cheer';
  const canSkill = !isAnimating && !skillBlocked && player.skillUses > 0;
  const canCheer = !isAnimating && !cheerBlocked && battle.battleBond >= CHEER_BOND_COST;

  const isEnded = !isAnimating && (battle.phase === 'victory' || battle.phase === 'defeat');
  const homeCheers = battle.homeCheers ?? [];
  const skills = player.skills ?? [];

  const playerElem = player.elementType ? ELEMENT_TYPES[player.elementType] : null;
  const enemyElem = enemy.elementType ? ELEMENT_TYPES[enemy.elementType] : null;

  const displayedLogs = activeLogLine
    ? [...battle.logs.slice(0, Math.max(0, battle.logs.length - (battle.lastTurnEvents?.length ?? 1))), activeLogLine]
    : battle.logs;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#12161d] text-[#fffbf0] flex justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="試合場（バトルアリーナ）"
    >
      <div className="w-full max-w-[480px] h-full flex flex-col p-2 gap-1.5 overflow-hidden">
        {/* Arena Top Bar */}
        <div className="shrink-0 rpg-window px-2.5 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas
              icon={
                mode === 'walk'
                  ? 'walk'
                  : mode === 'legend' || tournament.isGrandChampion
                    ? 'crown'
                    : 'trophy'
              }
              pixelSize={2}
            />
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm text-[#ffd866] truncate">
                {mode === 'walk' || mode === 'legend'
                  ? tournament.name
                  : `${tournament.rankLabel} ${tournament.stepInRank}/4 · ${tournament.name}`}
              </h2>
              <div className="text-[11px] text-[#dcd2bc] truncate">
                {battle.restrictionLabel || `試合場アリーナ · お題：${tournament.topicStatHint}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-xs font-bold text-[#ffd866] tabular-nums px-1.5 py-0.5 bg-[#1b1814] border border-[#6e6450]">
              TURN {battle.turn}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[28px] px-1.5 py-0.5 text-xs flex items-center justify-center ${
                muted ? 'rpg-btn opacity-80' : 'rpg-btn'
              }`}
              aria-label={muted ? '音声ミュートを解除' : '音声をミュート'}
              aria-pressed={muted}
              title={muted ? '音声：OFF（クリックでON）' : '音声：ON（クリックでミュート）'}
            >
              <PixelIconCanvas icon={muted ? 'sound_off' : 'sound_on'} pixelSize={2} />
            </button>
          </div>
        </div>

        {/* Dedicated Stadium Arena Canvas (Tap anywhere to fast-forward while animating!) */}
        <div
          onClick={() => {
            if (isAnimating) {
              retroSfx.select();
              completeSequenceNow(true);
            }
          }}
          className={`shrink-0 relative rpg-window p-1 select-none ${
            isAnimating ? 'cursor-pointer' : ''
          }`}
        >
          <div className="relative w-full aspect-[640/260] bg-[#121a28] border-2 border-[#3b2f1f] overflow-hidden">
            <canvas
              ref={canvasRef}
              width={ARENA_W}
              height={ARENA_H}
              className="pixel-canvas block w-full h-full"
              aria-label="バトル試合場アリーナ"
            />
            {isAnimating && (
              <div className="absolute top-1.5 right-1.5 bg-[#191612]/90 border border-[#ffd866] px-2 py-0.5 text-[11px] font-bold text-[#ffd866] pointer-events-none">
                タップで早送り ▶▶
              </div>
            )}
            {homeCheers.length > 0 && !isAnimating && (
              <div className="absolute top-1.5 left-1.5 bg-[#1b2919]/90 border border-[#8db874] px-2 py-0.5 text-[11px] font-bold text-[#e5ffd6] max-w-[78%] truncate pointer-events-none">
                応援席：{homeCheers[0].name}「{homeCheers[0].line}」
              </div>
            )}
          </div>
        </div>

        {/* Compact Side-by-Side Fighter HUD Strip */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5">
          {/* Player Fighter Card */}
          <div className="rpg-subbox p-1.5 space-y-1 border-[#ffd866]">
            <div className="flex items-center justify-between gap-1">
              <span className="font-pixel text-xs sm:text-sm text-[#ffd866] truncate">
                {player.name}
              </span>
              {playerElem && (
                <span
                  className="px-1 text-[10px] font-bold border border-[#14110d] shrink-0"
                  style={{ backgroundColor: playerElem.bgColor, color: playerElem.color }}
                >
                  {playerElem.shortLabel}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <div className="flex-1 h-2.5 bg-[#12100d] border border-[#5c5345]">
                <div
                  className="h-full"
                  style={{
                    width: `${playerHpPct}%`,
                    backgroundColor:
                      playerHpPct <= 25 ? '#ff6b6b' : playerHpPct <= 50 ? '#f5b841' : '#79d679',
                  }}
                />
              </div>
              <span className="text-[11px] font-bold text-[#fffbf0] tabular-nums shrink-0">
                {shownPlayerHp}/{player.maxHp}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-[#ffb8cb] font-bold">きずなP {battle.battleBond}</span>
              <span className="text-[#ffd866] font-bold truncate">
                {player.braceActive ? '★踏ん張りUP' : player.enduredOnce ? '踏ん張り済' : player.title}
              </span>
            </div>
          </div>

          {/* Enemy Fighter Card */}
          <div className="rpg-subbox p-1.5 space-y-1 border-[#8c6b5e]">
            <div className="flex items-center justify-between gap-1">
              <span className="font-pixel text-xs sm:text-sm text-[#fffbf0] truncate">
                {enemy.name}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {enemyElem && (
                  <span
                    className="px-1 text-[10px] font-bold border border-[#14110d]"
                    style={{ backgroundColor: enemyElem.bgColor, color: enemyElem.color }}
                  >
                    {enemyElem.shortLabel}
                  </span>
                )}
                <span className="text-[10px] font-bold text-[#ff9b85]">
                  {AFFINITY_LABELS[enemy.affinity]}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex-1 h-2.5 bg-[#12100d] border border-[#5c5345]">
                <div
                  className="h-full"
                  style={{
                    width: `${enemyHpPct}%`,
                    backgroundColor:
                      enemyHpPct <= 25 ? '#ff6b6b' : enemyHpPct <= 50 ? '#f5b841' : '#79d679',
                  }}
                />
              </div>
              <span className="text-[11px] font-bold text-[#fffbf0] tabular-nums shrink-0">
                {shownEnemyHp}/{enemy.maxHp}
              </span>
            </div>
            <div className="text-[11px] text-[#cfc5b0] truncate">
              {enemy.title} · {PERSONALITY_META[enemy.personality].label}
            </div>
          </div>
        </div>

        {/* Memoized Battle Log & Result Box */}
        <BattleLogBox
          logs={displayedLogs}
          isEnded={isEnded}
          phase={battle.phase}
          mode={mode}
          legendStreakBefore={battle.legendStreakBefore ?? 0}
          prize={battle.prize}
          learnedSkillResult={battle.learnedSkillResult}
          playerName={player.name}
          encouragementLine={battle.encouragementLine}
          rivalPostLine={battle.rivalPostLine}
          bondBonus={battle.bondBonus}
          homeCheerBondBonus={battle.homeCheerBondBonus ?? 0}
          growthBonus={battle.growthBonus}
        />

        {/* Bottom 3-Tap Command Deck */}
        <div className="shrink-0 rpg-window p-2 space-y-1.5">
          {battle.phase === 'command' && skills.length > 1 && !skillBlocked && (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {skills.map((sk) => {
                const c = getSkillCompatibility(
                  sk.affinity,
                  enemy.affinity,
                  enemy.personality
                );
                const selected = sk.id === player.selectedSkillId;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={isAnimating}
                    onClick={() => {
                      retroSfx.select();
                      onSelectSkill(sk.id);
                    }}
                    className={`min-h-[28px] px-2 py-0.5 text-xs whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      selected ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    <span>{sk.name}</span>
                    <span style={{ color: c.color }}>{c.symbol}</span>
                    <span className="tabular-nums text-[#cfc5b0]">({sk.uses})</span>
                  </button>
                );
              })}
            </div>
          )}

          {battle.phase === 'intro' && (
            <div className="space-y-1.5">
              <div className="text-xs text-[#e0d6bf] text-center tabular-nums">
                勝利報酬 <strong className="text-[#ffd866]">{tournament.prize}G</strong> · 負けてもケガ＆絆低下なし
              </div>
              <button
                type="button"
                onClick={() => {
                  retroSfx.tournamentStart();
                  onStartBattle();
                }}
                className="w-full min-h-[46px] text-base rpg-btn-primary rpg-btn-guide"
              >
                バトル開始！
              </button>
            </div>
          )}

          {(battle.phase === 'command' || isAnimating) && battle.phase !== 'intro' && !isEnded && (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={isAnimating}
                onClick={() => onSelectCommand('attack')}
                className="min-h-[58px] px-1.5 py-1 rpg-btn flex flex-col items-center justify-center gap-0.5 text-center"
              >
                <div className="flex items-center gap-1">
                  <PixelIconCanvas icon="sword" pixelSize={2} />
                  <span className="text-sm font-bold whitespace-nowrap">こうげき</span>
                </div>
                <span className="text-[11px] text-[#e0d6bf] leading-tight">
                  突進・力速さ
                </span>
              </button>

              <button
                type="button"
                disabled={!canSkill}
                onClick={() => onSelectCommand('skill')}
                className={`min-h-[58px] px-1.5 py-1 flex flex-col items-center justify-center gap-0.5 text-center ${
                  canSkill && compat.level === 'great' ? 'rpg-btn-amber' : 'rpg-btn'
                }`}
              >
                <div className="flex items-center gap-1">
                  <PixelIconCanvas icon="sparkle" pixelSize={2} />
                  <span className="text-sm font-bold whitespace-nowrap">とくぎ</span>
                </div>
                <span
                  className="text-[11px] font-bold leading-tight whitespace-nowrap"
                  style={{ color: canSkill ? compat.color : '#a89f8d' }}
                >
                  {skillBlocked
                    ? '縛りで禁止'
                    : `${compat.symbol}${compat.label} (${player.skillUses}/${player.maxSkillUses})`}
                </span>
              </button>

              <button
                type="button"
                disabled={!canCheer}
                onClick={() => onSelectCommand('cheer')}
                className="min-h-[58px] px-1.5 py-1 rpg-btn-primary flex flex-col items-center justify-center gap-0.5 text-center"
              >
                <div className="flex items-center gap-1">
                  <PixelIconCanvas icon="heart" pixelSize={2} />
                  <span className="text-sm font-bold whitespace-nowrap">おうえん</span>
                </div>
                <span className="text-[11px] text-[#e8ffe8] leading-tight tabular-nums">
                  {cheerBlocked
                    ? '縛りで禁止'
                    : canCheer
                      ? `回復&踏ん張り(-${CHEER_BOND_COST})`
                      : 'きずなP不足'}
                </span>
              </button>
            </div>
          )}

          {isEnded && (
            <div className="space-y-1.5">
              {battle.phase === 'victory' && mode === 'ladder' && (
                <a
                  href={buildXShareUrl(
                    tournament.isGrandChampion
                      ? buildGrandPrixShareText(player.name)
                      : buildTournamentWinShareText(player.name, tournament.name)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => retroSfx.select()}
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs sm:text-sm font-bold bg-[#15181e] hover:bg-[#232934] border-2 border-[#a8b3c2] text-[#fffbf0] flex items-center justify-center gap-2 transition-colors"
                >
                  <span aria-hidden="true" className="font-pixel text-sm leading-none">
                    𝕏
                  </span>
                  <span>結果をXでシェア</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  onFinishBattle();
                }}
                className="w-full min-h-[44px] text-base rpg-btn-primary"
              >
                {mode === 'walk'
                  ? 'おさんぽ探索にもどる'
                  : mode === 'legend'
                    ? 'レジェンド結果を受け取る'
                    : battle.phase === 'victory'
                      ? '賞金を受け取って牧場へもどる'
                      : '牧場へもどって鍛え直す'}
              </button>
            </div>
          )}

          {battle.phase === 'command' && (
            <div className="text-[11px] text-[#cfc5b0] text-center truncate">
              {isAnimating
                ? '演出再生中…（試合場タップで早送りできます）'
                : `選択とくぎ：${player.skillName} · 絆 ${Math.round(partnerBond)} が踏ん張り率に反映`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
