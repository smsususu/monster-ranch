import { memo } from 'react';
import { BOND_DISPLAY_CAP } from '../data/gameData';
import type { GameSpeed, TrainingInterventionChoice } from '../types/game';
import { PixelIconCanvas } from './PixelSpriteCanvas';

export type GuideTarget =
  | 'feed'
  | 'train'
  | 'play'
  | 'pet'
  | 'care'
  | 'rest'
  | 'evolution'
  | 'tournament'
  | 'none';

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

interface TopStatusBarProps {
  season: number;
  day: number;
  coins: number;
  countdownSec: number;
  speed: GameSpeed;
  muted: boolean;
  isGrandChampion: boolean;
  hasUnreadRivalLetter: boolean;
  onEnterTournamentEarly: () => void;
  onOpenLadder: () => void;
  onCycleSpeed: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
}

export const TopStatusBar = memo(function TopStatusBar({
  season,
  day,
  coins,
  countdownSec,
  speed,
  muted,
  isGrandChampion,
  hasUnreadRivalLetter,
  onEnterTournamentEarly,
  onOpenLadder,
  onCycleSpeed,
  onToggleMute,
  onOpenSettings,
}: TopStatusBarProps) {
  return (
    <header className="rpg-window px-2 py-1 shrink-0 flex items-center justify-between gap-1.5">
      <div className="flex items-center gap-2 min-w-0 tabular-nums">
        <span className="font-pixel text-xs sm:text-sm text-[#ffd866] whitespace-nowrap">
          S{season}·{day}日
        </span>
        <span className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#fffbf0] whitespace-nowrap">
          <PixelIconCanvas icon="coin" pixelSize={2} />
          <span>{coins}G</span>
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {countdownSec <= 30 ? (
          <button
            type="button"
            onClick={onEnterTournamentEarly}
            className="min-h-[28px] px-2 py-0.5 text-xs rpg-btn-amber rpg-btn-guide flex items-center gap-1 whitespace-nowrap tabular-nums"
          >
            <PixelIconCanvas icon="trophy" pixelSize={2} />
            <span>大会へ！</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenLadder}
            className="min-h-[28px] px-2 py-0.5 bg-[#1a1814] border border-[#8c7f67] hover:bg-[#2b261e] text-xs font-bold text-[#e8dfca] flex items-center gap-1 whitespace-nowrap tabular-nums"
            aria-label="大会ラダーとレジェンドリーグを開く"
          >
            <PixelIconCanvas
              icon={hasUnreadRivalLetter ? 'mail' : isGrandChampion ? 'crown' : 'trophy'}
              pixelSize={2}
            />
            <span>{formatCountdown(countdownSec)}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCycleSpeed}
          className={`min-h-[28px] px-2 py-0.5 text-xs whitespace-nowrap tabular-nums ${
            speed > 1 ? 'rpg-btn-active' : 'rpg-btn'
          }`}
          aria-label={`再生速度 ${speed}倍速`}
        >
          {speed}x
        </button>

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

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[28px] px-1.5 py-0.5 text-xs rpg-btn flex items-center justify-center"
          aria-label="設定・データ管理"
        >
          <PixelIconCanvas icon="gear" pixelSize={2} />
        </button>
      </div>
    </header>
  );
});

interface QuickNavStripProps {
  isGrandChampion: boolean;
  onOpenAlbum: () => void;
  onOpenAchievements: () => void;
  onOpenShop: () => void;
  onOpenLadder: () => void;
}

export const QuickNavStrip = memo(function QuickNavStrip({
  isGrandChampion,
  onOpenAlbum,
  onOpenAchievements,
  onOpenShop,
  onOpenLadder,
}: QuickNavStripProps) {
  return (
    <nav className="shrink-0 grid grid-cols-4 gap-1" aria-label="牧場メニュー">
      <button
        type="button"
        onClick={onOpenAlbum}
        className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
      >
        <PixelIconCanvas icon="album" pixelSize={2} className="w-3.5 h-3.5" />
        <span>アルバム</span>
      </button>
      <button
        type="button"
        onClick={onOpenAchievements}
        className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
      >
        <PixelIconCanvas icon="medal" pixelSize={2} className="w-3.5 h-3.5" />
        <span>実績</span>
      </button>
      <button
        type="button"
        onClick={onOpenShop}
        className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
      >
        <PixelIconCanvas icon="shop" pixelSize={2} className="w-3.5 h-3.5" />
        <span>ショップ</span>
      </button>
      <button
        type="button"
        onClick={onOpenLadder}
        className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
      >
        <PixelIconCanvas
          icon={isGrandChampion ? 'crown' : 'trophy'}
          pixelSize={2}
          className="w-3.5 h-3.5"
        />
        <span>{isGrandChampion ? '防衛戦' : '大会'}</span>
      </button>
    </nav>
  );
});

interface GuideAndForecastBarProps {
  interventionActive: boolean;
  interventionPrompt: string;
  guideText: string;
  guideTarget: GuideTarget;
  guideUrgent: boolean;
  nextTourRankLabel: string;
  nextTourStep: number;
  nextTourTopicHint: string;
  nextTourIsRival: boolean;
  hasUnreadRivalLetter: boolean;
  onTrainingIntervention: (choice: TrainingInterventionChoice) => void;
  onGuideTap: () => void;
  onOpenLadder: () => void;
}

export const GuideAndForecastBar = memo(function GuideAndForecastBar({
  interventionActive,
  interventionPrompt,
  guideText,
  guideTarget,
  guideUrgent,
  nextTourRankLabel,
  nextTourStep,
  nextTourTopicHint,
  nextTourIsRival,
  hasUnreadRivalLetter,
  onTrainingIntervention,
  onGuideTap,
  onOpenLadder,
}: GuideAndForecastBarProps) {
  return (
    <>
      {interventionActive ? (
        <div className="rpg-window px-2 py-1.5 shrink-0 bg-[#2e271a] border-[#ffd866] space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd866]">
            <PixelIconCanvas icon="sparkle" pixelSize={2} />
            <span className="truncate">{interventionPrompt}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onTrainingIntervention('push')}
              className="min-h-[32px] px-2 py-0.5 text-xs rpg-btn-amber whitespace-nowrap"
            >
              がんばれ！（伸びUP）
            </button>
            <button
              type="button"
              onClick={() => onTrainingIntervention('easy')}
              className="min-h-[32px] px-2 py-0.5 text-xs rpg-btn-primary whitespace-nowrap"
            >
              ゆっくり（疲労ひかえめ）
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onGuideTap}
          disabled={guideTarget === 'none'}
          className={`w-full shrink-0 px-2 py-1 text-left border-2 flex items-center justify-between gap-2 transition-colors ${
            guideUrgent
              ? 'bg-[#36271d] border-[#ffd866] text-[#fff8e0]'
              : 'bg-[#221f19] border-[#8c7f67] text-[#f2ead8]'
          }`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-xs font-bold text-[#ffd866] shrink-0">つぎ：</span>
            <span className="text-xs font-bold truncate">{guideText}</span>
          </div>
          {guideTarget !== 'none' && (
            <span className="text-xs font-bold text-[#ffd866] shrink-0 whitespace-nowrap">
              実行 ▶
            </span>
          )}
        </button>
      )}

      <button
        type="button"
        onClick={onOpenLadder}
        className="w-full shrink-0 px-2 py-0.5 bg-[#1e241b] border border-[#6e7d63] hover:bg-[#273024] flex items-center justify-between gap-2 text-xs text-left"
      >
        <div className="flex items-center gap-1 min-w-0">
          <PixelIconCanvas
            icon={nextTourIsRival ? 'mail' : 'trophy'}
            pixelSize={2}
            className="w-3.5 h-3.5"
          />
          <span className="text-[#ffd866] font-bold shrink-0">
            {nextTourRankLabel}
            {nextTourStep}/4：
          </span>
          <span className="text-[#e8dfca] truncate">{nextTourTopicHint}</span>
        </div>
        <span className="text-[#8fd2ff] font-bold shrink-0 whitespace-nowrap">
          {hasUnreadRivalLetter ? '手紙あり' : '詳細 ▶'}
        </span>
      </button>
    </>
  );
});

interface PartnerSummaryStripProps {
  name: string;
  stageShortLabel: string;
  formName: string;
  evoReady: boolean;
  isGrandChampion: boolean;
  onOpenEvolution: () => void;
  onOpenDetail: () => void;
}

export const PartnerSummaryStrip = memo(function PartnerSummaryStrip({
  name,
  stageShortLabel,
  formName,
  evoReady,
  isGrandChampion,
  onOpenEvolution,
  onOpenDetail,
}: PartnerSummaryStripProps) {
  return (
    <div className="rpg-window px-2 py-1 shrink-0 flex items-center justify-between gap-1.5">
      <div className="flex items-center gap-1.5 min-w-0">
        {isGrandChampion && (
          <PixelIconCanvas icon="crown" pixelSize={2} className="w-3.5 h-3.5" />
        )}
        <span className="font-pixel text-sm text-[#fffbf0] truncate">{name}</span>
        <span className="text-xs font-bold text-[#ffd866] whitespace-nowrap shrink-0">
          {stageShortLabel}·{formName}
        </span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onOpenEvolution}
          className={`min-h-[28px] px-2 py-0.5 text-xs flex items-center gap-1 whitespace-nowrap ${
            evoReady ? 'rpg-btn-amber rpg-btn-guide' : 'rpg-btn'
          }`}
        >
          <PixelIconCanvas icon="evo" pixelSize={2} className="w-3.5 h-3.5" />
          <span>{evoReady ? '進化可！' : '進化'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenDetail}
          className="min-h-[28px] px-2 py-0.5 text-xs rpg-btn whitespace-nowrap"
        >
          くわしく
        </button>
      </div>
    </div>
  );
});

interface StateMetricCellProps {
  icon: 'hungry' | 'heart' | 'gloomy' | 'soap' | 'dirty' | 'tired' | 'star';
  label: string;
  value: number;
  barPct: number;
  barColor: string;
  warn: boolean;
}

const StateMetricCell = memo(function StateMetricCell({
  icon,
  label,
  value,
  barPct,
  barColor,
  warn,
}: StateMetricCellProps) {
  return (
    <div
      className={`px-1 py-0.5 border flex flex-col items-center gap-0.5 ${
        warn ? 'bg-[#36201c] border-[#ff8c75]' : 'bg-[#1a1814] border-[#6e6450]'
      }`}
    >
      <div className="flex items-center gap-0.5">
        <PixelIconCanvas icon={icon} pixelSize={2} className="w-3 h-3" />
        <span className="text-xs font-bold text-[#e8dfca] leading-none whitespace-nowrap">
          {label}
        </span>
      </div>
      <div className="text-sm font-extrabold text-[#fffbf0] leading-none tabular-nums">
        {value}
      </div>
      <div className="w-full h-1.5 bg-[#100f0b] border border-[#423b30]">
        <div
          className="h-full"
          style={{
            width: `${Math.max(0, Math.min(100, barPct))}%`,
            backgroundColor: barColor,
          }}
        />
      </div>
    </div>
  );
});

interface StateMetricsBarProps {
  hungerVal: number;
  moodVal: number;
  cleanVal: number;
  fatigueVal: number;
  bondVal: number;
}

export const StateMetricsBar = memo(function StateMetricsBar({
  hungerVal,
  moodVal,
  cleanVal,
  fatigueVal,
  bondVal,
}: StateMetricsBarProps) {
  return (
    <div className="grid grid-cols-5 gap-1">
      <StateMetricCell
        icon="hungry"
        label="空腹"
        value={hungerVal}
        barPct={hungerVal}
        barColor={hungerVal <= 35 ? '#ff6b6b' : hungerVal <= 55 ? '#f5b841' : '#79d679'}
        warn={hungerVal <= 38}
      />
      <StateMetricCell
        icon={moodVal <= 38 ? 'gloomy' : 'heart'}
        label="機嫌"
        value={moodVal}
        barPct={moodVal}
        barColor={moodVal <= 35 ? '#ff6b6b' : moodVal <= 55 ? '#f5b841' : '#ffb84d'}
        warn={moodVal <= 38}
      />
      <StateMetricCell
        icon={cleanVal <= 38 ? 'dirty' : 'soap'}
        label="清潔"
        value={cleanVal}
        barPct={cleanVal}
        barColor={cleanVal <= 35 ? '#ff6b6b' : cleanVal <= 55 ? '#f5b841' : '#6ecbff'}
        warn={cleanVal <= 38}
      />
      <StateMetricCell
        icon="tired"
        label="疲労"
        value={fatigueVal}
        barPct={fatigueVal}
        barColor={fatigueVal >= 70 ? '#ff6b6b' : fatigueVal >= 45 ? '#f5b841' : '#85db72'}
        warn={fatigueVal >= 65}
      />
      <StateMetricCell
        icon="star"
        label="絆"
        value={bondVal}
        barPct={Math.min(100, (bondVal / BOND_DISPLAY_CAP) * 100)}
        barColor="#ff8cb8"
        warn={false}
      />
    </div>
  );
});

interface ActionDeckButtonProps {
  icon:
    | 'feed_meat'
    | 'train'
    | 'play'
    | 'walk'
    | 'hand'
    | 'soap'
    | 'medicine'
    | 'sleep'
    | 'home';
  label: string;
  subLabel: string;
  disabled: boolean;
  highlighted: boolean;
  variant?: 'default' | 'amber';
  onClick: () => void;
}

const ActionDeckButton = memo(function ActionDeckButton({
  icon,
  label,
  subLabel,
  disabled,
  highlighted,
  variant = 'default',
  onClick,
}: ActionDeckButtonProps) {
  const baseClass = variant === 'amber' ? 'rpg-btn-amber' : 'rpg-btn';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[44px] px-1 py-1 flex flex-col items-center justify-center gap-0.5 ${baseClass} ${
        highlighted && !disabled ? 'rpg-btn-guide' : ''
      }`}
    >
      <div className="flex items-center gap-1">
        <PixelIconCanvas icon={icon} pixelSize={2} className="w-3.5 h-3.5" />
        <span className="text-xs sm:text-sm font-bold leading-none whitespace-nowrap">
          {label}
        </span>
      </div>
      <span className="text-xs text-[#e0d6bf] leading-none truncate max-w-full">
        {subLabel}
      </span>
    </button>
  );
});

interface ActionDeckGridProps {
  busy: boolean;
  isSick: boolean;
  fatigueZero: boolean;
  remainingPetBonuses: number;
  guideTarget: GuideTarget;
  homeCount: number;
  isMature: boolean;
  onOpenFeed: () => void;
  onOpenTrain: () => void;
  onOpenPlay: () => void;
  onOpenWalk: () => void;
  onPet: () => void;
  onCareOrCure: () => void;
  onRest: () => void;
  onOpenHome: () => void;
}

export const ActionDeckGrid = memo(function ActionDeckGrid({
  busy,
  isSick,
  fatigueZero,
  remainingPetBonuses,
  guideTarget,
  homeCount,
  isMature,
  onOpenFeed,
  onOpenTrain,
  onOpenPlay,
  onOpenWalk,
  onPet,
  onCareOrCure,
  onRest,
  onOpenHome,
}: ActionDeckGridProps) {
  return (
    <div className="grid grid-cols-4 gap-1">
      <ActionDeckButton
        icon="feed_meat"
        label="餌"
        subLabel={busy ? '行動中' : '4種類'}
        disabled={busy}
        highlighted={guideTarget === 'feed'}
        onClick={onOpenFeed}
      />

      <ActionDeckButton
        icon="train"
        label="訓練"
        subLabel={busy ? '行動中' : isSick ? '病気中' : '能力&器具'}
        disabled={busy || isSick}
        highlighted={guideTarget === 'train'}
        onClick={onOpenTrain}
      />

      <ActionDeckButton
        icon="play"
        label="遊び"
        subLabel={busy ? '行動中' : isSick ? '病気中' : '機嫌&絆'}
        disabled={busy || isSick}
        highlighted={guideTarget === 'play'}
        onClick={onOpenPlay}
      />

      <ActionDeckButton
        icon="walk"
        label="おさんぽ"
        subLabel={busy ? '行動中' : isSick ? '病気中' : '探索&技'}
        disabled={busy || isSick}
        highlighted={false}
        onClick={onOpenWalk}
      />

      <ActionDeckButton
        icon="hand"
        label="撫でる"
        subLabel={
          busy ? '行動中' : remainingPetBonuses > 0 ? `あと${remainingPetBonuses}回` : '今日済♪'
        }
        disabled={busy}
        highlighted={guideTarget === 'pet'}
        onClick={onPet}
      />

      <ActionDeckButton
        icon={isSick ? 'medicine' : 'soap'}
        label={isSick ? 'くすり' : 'お世話'}
        subLabel={busy ? '行動中' : isSick ? '治す' : 'あらう'}
        disabled={busy}
        highlighted={guideTarget === 'care'}
        variant={isSick ? 'amber' : 'default'}
        onClick={onCareOrCure}
      />

      <ActionDeckButton
        icon="sleep"
        label="休養"
        subLabel={busy ? '行動中' : fatigueZero ? '元気' : '回復'}
        disabled={busy || fatigueZero}
        highlighted={guideTarget === 'rest'}
        onClick={onRest}
      />

      <ActionDeckButton
        icon="home"
        label="おうち"
        subLabel={homeCount > 0 ? `${homeCount}匹待機` : isMature ? '殿堂可！' : '殿堂入り'}
        disabled={false}
        highlighted={false}
        onClick={onOpenHome}
      />
    </div>
  );
});
