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
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="引退イベント"
    >
      <div className="w-full max-w-lg rpg-window p-5 sm:p-6 my-auto flex flex-col gap-4 text-center">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#efe8d8]">
            現役引退のお別れ
            {retirees.length > 1
              ? `（${currentIndex + 1} / ${retirees.length}体目）`
              : ''}
          </p>
          <h2 className="text-2xl sm:text-3xl text-[#ffd866]">
            {retiree.name}の引退
          </h2>
        </div>

        {/* Muted Dusk Meadow Portrait */}
        <div className="border-3 border-[#4a3826] bg-[#5c734c] py-5 px-4 flex flex-col items-center gap-3 shadow-[inset_0_-8px_0_0_#4a5e3c]">
          <MonsterSpriteCanvas
            species={retiree.species}
            isVariant={retiree.isVariant}
            pose="walk1"
            animate
            pixelSize={3}
          />
          <div className="text-sm font-bold text-[#fffbf0] bg-[#24211b] border-2 border-[#e8dfc8] px-3.5 py-1.5">
            {speciesMeta.name} · 第{retiree.generation}世代 · 現役
            {retiree.careerLength}シーズン完走
          </div>
        </div>

        {/* Career Highlights */}
        <div className="grid grid-cols-2 gap-3 text-left">
          <div className="rpg-subbox p-3.5">
            <div className="text-sm text-[#dcd3bc]">大会最高成績</div>
            <div className="text-lg sm:text-xl font-bold text-[#ffd866] mt-0.5">
              {formatBestRank(retiree.bestRank)}
            </div>
          </div>
          <div className="rpg-subbox p-3.5">
            <div className="text-sm text-[#dcd3bc]">配合で残した子</div>
            <div className="text-lg sm:text-xl font-bold text-[#9be880] tabular-nums mt-0.5">
              {childrenCount}体
            </div>
          </div>
        </div>

        {/* Farewell Narration */}
        <div className="rpg-subbox p-4 text-left text-sm sm:text-base text-[#fffbf0] leading-relaxed space-y-2">
          <p>
            {retiree.name}は現役{retiree.careerLength}
            シーズンを立派に駆け抜けました（最終総合力{' '}
            <strong className="text-base sm:text-lg text-[#ffd866] tabular-nums">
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
          <p className="text-sm text-[#dcd3bc]">
            ※ {retiree.name}は牧場から旅立ち、「引退記録」に血統書とともに刻まれます。
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            retroSfx.select();
            onNext();
          }}
          className="w-full min-h-[50px] px-6 py-2.5 text-base rpg-btn-primary"
        >
          {isLast ? 'ありがとう、またね（次へ進む）' : '次の引退モンスターへ'}
        </button>
      </div>
    </div>
  );
}
