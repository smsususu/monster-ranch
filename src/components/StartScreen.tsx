import {
  getDexCompletion,
  NG_PLUS_GOLD_BONUS,
  SPECIES_META,
} from '../data/gameData';
import type { MetaProgress, SaveGamePayload, SpeciesId } from '../types/game';
import { MonsterSpriteCanvas } from './PixelSpriteCanvas';

interface StartScreenProps {
  savedData: SaveGamePayload | null;
  metaProgress: MetaProgress;
  onContinue: () => void;
  onStartNew: () => void;
  onStartNewGamePlus: () => void;
  onOpenImport: () => void;
}

const SHOWCASE_SPECIES: { species: SpeciesId; isVariant: boolean }[] = [
  { species: 'mocorin', isVariant: false },
  { species: 'gaodon', isVariant: false },
  { species: 'fukuron', isVariant: true },
  { species: 'kabutos', isVariant: false },
];

export function StartScreen({
  savedData,
  metaProgress,
  onContinue,
  onStartNew,
  onStartNewGamePlus,
  onOpenImport,
}: StartScreenProps) {
  const dexStats = getDexCompletion(metaProgress.dex);
  const canStartNewGamePlus =
    Boolean(savedData) ||
    metaProgress.hasClearedOnce ||
    dexStats.registered > 0 ||
    metaProgress.unlockedAchievements.length > 0;
  const nextLoopNumber = Math.max(2, metaProgress.playthroughCount + 1);

  return (
    <main className="h-full w-full bg-pixel-meadow-dark flex items-center justify-center p-2 overflow-hidden">
      <div className="w-full max-w-[480px] h-full rpg-window p-3.5 sm:p-5 flex flex-col justify-between items-center text-center gap-2.5 overflow-hidden">
        {/* Title Banner */}
        <div className="shrink-0 space-y-1 pt-1">
          <p className="text-xs sm:text-sm tracking-wider text-[#efe8d8] font-bold">
            ドット絵モンスター育成シミュレーション
          </p>
          <h1 className="text-2xl sm:text-3xl text-[#fffbf0] leading-snug">
            モンスター牧場 世代記
          </h1>
          {metaProgress.titles.length > 0 && (
            <p className="text-xs sm:text-sm font-bold text-[#ffd866] truncate max-w-full">
              ★ 獲得称号：{metaProgress.titles.join(' ／ ')}
            </p>
          )}
        </div>

        {/* Muted Pixel Meadow Preview Showcase (absorbs extra vertical height) */}
        <div className="w-full flex-1 min-h-0 border-3 border-[#4a3826] bg-[#5c734c] px-2.5 py-3 flex flex-col items-center justify-center gap-2 shadow-[inset_0_-10px_0_0_#4a5e3c] overflow-hidden">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3 w-full justify-items-center items-end">
            {SHOWCASE_SPECIES.map((item, idx) => (
              <div
                key={item.species}
                className="flex flex-col items-center gap-1.5 min-w-0 w-full"
              >
                <MonsterSpriteCanvas
                  species={item.species}
                  isVariant={item.isVariant}
                  pose="walk1"
                  animate
                  pixelSize={2}
                  flipX={idx >= 2}
                />
                <span className="text-xs font-bold text-[#fffbf0] bg-[#24211b] border-2 border-[#e8dfc8] px-1.5 py-0.5 truncate max-w-full">
                  {SPECIES_META[item.species].name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Subtitle / Meta Record Summary */}
        <div className="w-full shrink-0 rpg-subbox px-3 py-2 text-center text-xs sm:text-sm text-[#fffbf0] leading-snug space-y-1">
          <p>モンスターを眺め、育て、配合で世代をつなぐ牧場ライフ</p>
          {(dexStats.registered > 0 ||
            metaProgress.unlockedAchievements.length > 0) && (
            <p className="text-xs text-[#efe8d8] tabular-nums">
              図鑑{' '}
              <strong className="text-sm text-[#ffd866]">
                {dexStats.registered}/{dexStats.total}
              </strong>
              （{dexStats.percent}%） · 実績{' '}
              <strong className="text-sm text-[#9be880]">
                {metaProgress.unlockedAchievements.length}/10
              </strong>
              {metaProgress.hasClearedOnce ? ' · GP到達済' : ''}
            </p>
          )}
        </div>

        {/* Start / Continue / NG+ Actions */}
        <div className="w-full shrink-0 flex flex-col items-center gap-2">
          {savedData ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="w-full min-h-[48px] px-6 py-2.5 text-base sm:text-lg rpg-btn-primary whitespace-nowrap"
              >
                続きから再開する
              </button>
              <div className="w-full rpg-subbox px-2.5 py-1.5 text-xs text-[#efe8d8] tabular-nums">
                保存：{savedData.playthroughCount}周目・第
                <strong className="text-sm text-[#fffbf0]">
                  {savedData.season}
                </strong>
                季 ·{' '}
                <strong className="text-sm text-[#fffbf0]">
                  {savedData.monsters.length}
                </strong>
                体 · 名声{' '}
                <strong className="text-sm text-[#9be880]">
                  {savedData.fame}
                </strong>{' '}
                ·{' '}
                <strong className="text-sm text-[#ffd866]">
                  {savedData.gold}G
                </strong>
              </div>
              <button
                type="button"
                onClick={onStartNewGamePlus}
                className="w-full min-h-[42px] px-4 py-1.5 text-xs sm:text-sm rpg-btn-amber whitespace-nowrap"
              >
                {nextLoopNumber}周目をはじめる（図鑑引継／+{NG_PLUS_GOLD_BONUS}G）
              </button>
              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onStartNew}
                  className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm rpg-btn whitespace-nowrap"
                >
                  はじめから遊ぶ
                </button>
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm rpg-btn whitespace-nowrap"
                >
                  データ読み込み
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onStartNew}
                className="w-full min-h-[50px] px-6 py-2.5 text-base sm:text-lg rpg-btn-primary whitespace-nowrap"
              >
                牧場をはじめる
              </button>
              {canStartNewGamePlus && (
                <button
                  type="button"
                  onClick={onStartNewGamePlus}
                  className="w-full min-h-[42px] px-4 py-1.5 text-xs sm:text-sm rpg-btn-amber whitespace-nowrap"
                >
                  {nextLoopNumber}周目をはじめる（図鑑引継／+{NG_PLUS_GOLD_BONUS}G）
                </button>
              )}
              <button
                type="button"
                onClick={onOpenImport}
                className="w-full min-h-[40px] px-4 py-1.5 text-xs sm:text-sm rpg-btn whitespace-nowrap"
              >
                文字列からデータ読み込み
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
