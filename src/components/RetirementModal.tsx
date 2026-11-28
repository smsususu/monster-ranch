import { getTotalPower, SPECIES_META } from '../data/gameData';
import type { RetiredMonster } from '../types/game';
import { retroSfx } from '../utils/sound';
import { formatBestRank } from './PedigreeView';
import { MonsterSpriteCanvas } from './PixelSpriteCanvas';

interface RetirementModalProps {
  retirees: RetiredMonster[];
  currentIndex: number;
  onNext: () => void;
}

export function RetirementModal({
  retirees,
  currentIndex,
  onNext,
}: RetirementModalProps) {
  const retiree = retirees[currentIndex];
  if (!retiree) return null;

  const isLast = currentIndex >= retirees.length - 1;
  const speciesMeta = SPECIES_META[retiree.species];
  const childrenCount = retiree.children.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="引退イベント"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3.5 sm:p-5 flex flex-col gap-3 text-center overflow-hidden">
        <div className="shrink-0 space-y-0.5">
          <p className="text-xs font-bold text-[#efe8d8]">
            現役引退のお別れ
            {retirees.length > 1
              ? `（${currentIndex + 1} / ${retirees.length}体目）`
              : ''}
          </p>
          <h2 className="text-xl sm:text-2xl text-[#ffd866]">
            {retiree.name}の引退
          </h2>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {/* Muted Dusk Meadow Portrait */}
          <div className="border-3 border-[#4a3826] bg-[#5c734c] py-3.5 px-3 flex flex-col items-center gap-2 shadow-[inset_0_-8px_0_0_#4a5e3c]">
            <MonsterSpriteCanvas
              species={retiree.species}
              isVariant={retiree.isVariant}
              pose="walk1"
              animate
              pixelSize={2}
            />
            <div className="text-xs font-bold text-[#fffbf0] bg-[#24211b] border-2 border-[#e8dfc8] px-3 py-1">
              {speciesMeta.name} · 第{retiree.generation}世代 · 現役
              {retiree.careerLength}季完走
            </div>
          </div>

          {/* Career Highlights */}
          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="rpg-subbox p-2.5">
              <div className="text-xs text-[#dcd3bc]">大会最高成績</div>
              <div className="text-base font-bold text-[#ffd866] mt-0.5">
                {formatBestRank(retiree.bestRank)}
              </div>
            </div>
            <div className="rpg-subbox p-2.5">
              <div className="text-xs text-[#dcd3bc]">配合で残した子</div>
              <div className="text-base font-bold text-[#9be880] tabular-nums mt-0.5">
                {childrenCount}体
              </div>
            </div>
          </div>

          {/* Farewell Narration */}
          <div className="rpg-subbox p-3 text-left text-xs sm:text-sm text-[#fffbf0] leading-relaxed space-y-1.5">
            <p>
              {retiree.name}は現役{retiree.careerLength}
              シーズンを立派に駆け抜けました（最終総合力{' '}
              <strong className="text-sm sm:text-base text-[#ffd866] tabular-nums">
                {getTotalPower(retiree.stats)}
              </strong>
              ）。
            </p>
            <p>
              大会での最高成績は「{formatBestRank(retiree.bestRank)}」、配合で残した子は
              {childrenCount > 0
                ? `${childrenCount}体。その血統は牧場の次の世代へと受け継がれています。`
                : '0体。牧場での日々を穏やかに過ごしきりました。'}
            </p>
            <p className="text-xs text-[#dcd3bc]">
              ※ {retiree.name}は「引退記録」に血統書とともに刻まれます。
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            retroSfx.select();
            onNext();
          }}
          className="shrink-0 w-full min-h-[46px] px-5 py-2 text-base rpg-btn-primary"
        >
          {isLast ? 'ありがとう、またね（次へ進む）' : '次の引退モンスターへ'}
        </button>
      </div>
    </div>
  );
}
