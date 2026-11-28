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
    <main className="min-h-screen bg-pixel-meadow-dark flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl rpg-window p-5 sm:p-8 flex flex-col items-center text-center gap-5">
        {/* Title Banner */}
        <div className="space-y-2">
          <p className="text-sm sm:text-base tracking-wider text-[#efe8d8] font-bold">
            ドット絵モンスター育成シミュレーション
          </p>
          <h1 className="text-2xl sm:text-4xl text-[#fffbf0] leading-snug">
            モンスター牧場 世代記
          </h1>
          {metaProgress.titles.length > 0 && (
            <p className="text-sm sm:text-base font-bold text-[#ffd866]">
              ★ 獲得称号：{metaProgress.titles.join(' ／ ')}
            </p>
          )}
        </div>

        {/* Muted Pixel Meadow Preview Showcase */}
        <div className="w-full border-3 border-[#4a3826] bg-[#5c734c] px-4 py-5 flex flex-col items-center gap-3 shadow-[inset_0_-10px_0_0_#4a5e3c]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 w-full justify-items-center">
            {SHOWCASE_SPECIES.map((item, idx) => (
              <div
                key={item.species}
                className="flex flex-col items-center gap-2"
              >
                <MonsterSpriteCanvas
                  species={item.species}
                  isVariant={item.isVariant}
                  pose="walk1"
                  animate
                  pixelSize={2}
                  flipX={idx >= 2}
                />
                <span className="text-sm font-bold text-[#fffbf0] bg-[#24211b] border-2 border-[#e8dfc8] px-2.5 py-0.5 whitespace-nowrap">
                  {SPECIES_META[item.species].name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Subtitle / Meta Record Summary */}
        <div className="w-full rpg-subbox p-4 text-center text-sm sm:text-base text-[#fffbf0] leading-relaxed space-y-1.5">
          <p>モンスターを眺め、育て、配合で世代をつなぐ牧場ライフ</p>
          {(dexStats.registered > 0 ||
            metaProgress.unlockedAchievements.length > 0) && (
            <p className="text-sm text-[#efe8d8] tabular-nums">
              図鑑{' '}
              <strong className="text-base text-[#ffd866]">
                {dexStats.registered}/{dexStats.total}
              </strong>
              （{dexStats.percent}%） · 実績{' '}
              <strong className="text-base text-[#9be880]">
                {metaProgress.unlockedAchievements.length}/10
              </strong>
              {metaProgress.hasClearedOnce ? ' · 牧場グランプリ到達済み' : ''}
            </p>
          )}
        </div>

        {/* Start / Continue / NG+ Actions */}
        <div className="w-full flex flex-col items-center gap-3">
          {savedData ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="w-full sm:w-auto min-w-[280px] min-h-[54px] px-8 py-3 text-lg rpg-btn-primary whitespace-nowrap"
              >
                続きから再開する
              </button>
              <div className="w-full rpg-subbox px-3.5 py-2 text-sm text-[#efe8d8] tabular-nums">
                保存データ：{savedData.playthroughCount}周目・第
                <strong className="text-base text-[#fffbf0]">
                  {savedData.season}
                </strong>
                シーズン · 牧場
                <strong className="text-base text-[#fffbf0]">
                  {savedData.monsters.length}
                </strong>
                体 · 名声{' '}
                <strong className="text-base text-[#9be880]">
                  {savedData.fame}
                </strong>{' '}
                ·{' '}
                <strong className="text-base text-[#ffd866]">
                  {savedData.gold}G
                </strong>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
                <button
                  type="button"
                  onClick={onStartNewGamePlus}
                  className="min-h-[46px] px-5 py-2 text-sm sm:text-base rpg-btn-amber whitespace-nowrap"
                >
                  {nextLoopNumber}周目をはじめる（+{NG_PLUS_GOLD_BONUS}G）
                </button>
                <button
                  type="button"
                  onClick={onStartNew}
                  className="min-h-[46px] px-4 py-2 text-sm sm:text-base rpg-btn whitespace-nowrap"
                >
                  はじめから遊ぶ
                </button>
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="min-h-[46px] px-4 py-2 text-sm sm:text-base rpg-btn whitespace-nowrap"
                >
                  データ読み込み
                </button>
              </div>
              <p className="text-sm text-[#dcd3bc]">
                ※ {nextLoopNumber}周目は図鑑・実績・称号を引き継ぎ、初期資金+
                {NG_PLUS_GOLD_BONUS}Gボーナスで開始します
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onStartNew}
                className="w-full sm:w-auto min-w-[260px] min-h-[54px] px-8 py-3 text-lg rpg-btn-primary whitespace-nowrap"
              >
                牧場をはじめる
              </button>
              {canStartNewGamePlus && (
                <button
                  type="button"
                  onClick={onStartNewGamePlus}
                  className="min-h-[46px] px-6 py-2 text-sm sm:text-base rpg-btn-amber whitespace-nowrap"
                >
                  {nextLoopNumber}周目をはじめる（図鑑・実績引継／+
                  {NG_PLUS_GOLD_BONUS}G）
                </button>
              )}
              <button
                type="button"
                onClick={onOpenImport}
                className="min-h-[44px] px-5 py-2 text-sm sm:text-base rpg-btn whitespace-nowrap"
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
