import { UPKEEP_PER_MONSTER } from '../data/gameData';
import type { SeasonSettlementSummary } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface SettlementModalProps {
  summary: SeasonSettlementSummary;
  onContinue: () => void;
}

export function SettlementModal({ summary, onContinue }: SettlementModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`第${summary.season}シーズン 収支決算`}
    >
      <div className="w-full max-w-md rpg-window p-5 sm:p-6 my-auto flex flex-col gap-4">
        <div className="flex items-center gap-3 border-b-2 border-[#6e6450] pb-3">
          <PixelIconCanvas icon="coin" pixelSize={3} />
          <div>
            <h2 className="text-xl sm:text-2xl text-[#ffd866]">
              第{summary.season}シーズン 収支決算
            </h2>
            <p className="text-sm text-[#efe8d8]">
              大会賞金・補助金・維持費の精算
            </p>
          </div>
        </div>

        <div className="rpg-subbox p-4 space-y-2.5 text-sm sm:text-base">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#efe8d8]">決算前の所持金</span>
            <span className="text-base sm:text-lg font-bold tabular-nums text-[#fffbf0]">
              {summary.goldBefore}G
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#efe8d8]">通常大会 賞金</span>
            <span className="text-base sm:text-lg font-bold tabular-nums text-[#9be880]">
              +{summary.regularPrize}G
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#efe8d8]">テーマ大会 賞金</span>
            <span className="text-base sm:text-lg font-bold tabular-nums text-[#9be880]">
              +{summary.themePrize}G
            </span>
          </div>

          {summary.fameGained > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#ffd866]">獲得名声</span>
              <span className="text-base sm:text-lg font-bold tabular-nums text-[#ffd866]">
                +{summary.fameGained}
              </span>
            </div>
          )}

          {summary.subsidy > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#9be880]">
                運営補助金（1年目支援）
              </span>
              <span className="text-base sm:text-lg font-bold tabular-nums text-[#9be880]">
                +{summary.subsidy}G
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#fffbf0]">
              飼育維持費（{UPKEEP_PER_MONSTER}G × {summary.monsterCount}体）
            </span>
            <span className="text-base sm:text-lg font-bold tabular-nums text-[#ff9482]">
              -{summary.upkeepCost}G
            </span>
          </div>

          <div className="pt-2.5 border-t-2 border-[#6e6450] flex items-center justify-between gap-2">
            <span className="text-base font-bold text-[#ffd866]">
              精算後の所持金
            </span>
            <span className="text-xl font-bold tabular-nums text-[#ffd866]">
              {summary.goldAfter}G
            </span>
          </div>
        </div>

        {summary.fundsShortage && (
          <div className="rpg-subbox p-3.5 border-[#e66c57] text-sm text-[#ff9482] leading-relaxed">
            【資金不足】維持費を支払い切れず、所持金が0Gになりました（マイナスにはなりません）。大会賞金で資金を回復しましょう。
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            retroSfx.select();
            onContinue();
          }}
          className="w-full min-h-[50px] px-6 py-2.5 text-base rpg-btn-primary"
        >
          {summary.triggersGrandPrixClear
            ? '牧場グランプリ 達成記念へ'
            : summary.hasRetirees
              ? '引退イベントへ進む'
              : `第${summary.season + 1}シーズンへ進む`}
        </button>
      </div>
    </div>
  );
}
