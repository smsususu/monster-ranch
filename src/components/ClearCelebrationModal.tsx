import { GRAND_PRIX_SEASON, NG_PLUS_GOLD_BONUS } from '../data/gameData';
import type { Monster } from '../types/game';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface ClearCelebrationModalProps {
  season: number;
  monsters: Monster[];
  fame: number;
  totalTournamentWins: number;
  totalRetirements: number;
  dexPercent: number;
  playthroughCount: number;
  onContinuePlaying: () => void;
}

export function ClearCelebrationModal({
  season,
  monsters,
  fame,
  totalTournamentWins,
  totalRetirements,
  dexPercent,
  playthroughCount,
  onContinuePlaying,
}: ClearCelebrationModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="牧場グランプリ到達 仮クリア演出"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3.5 sm:p-5 flex flex-col items-center text-center gap-3 border-[#ffd866] overflow-hidden">
        <div className="shrink-0 space-y-1">
          <div className="flex items-center justify-center gap-2 text-[#ffd866]">
            <PixelIconCanvas icon="trophy" pixelSize={2} />
            <span className="text-xs sm:text-sm font-bold tracking-wider">
              第{GRAND_PRIX_SEASON}シーズン（10周年）達成
            </span>
            <PixelIconCanvas icon="star" pixelSize={2} />
          </div>
          <h2 className="text-xl sm:text-2xl text-[#fffbf0]">
            牧場グランプリ 到達！
          </h2>
          <p className="text-sm font-bold text-[#ffd866]">
            称号「牧場マスター」を獲得しました！
          </p>
        </div>

        <div className="flex-1 min-h-0 w-full overflow-y-auto space-y-2.5 pr-0.5">
          {/* Muted Celebratory Monster Showcase */}
          <div className="w-full border-3 border-[#4a3826] bg-[#5c734c] py-3.5 px-3 flex flex-wrap items-end justify-center gap-3 shadow-[inset_0_-8px_0_0_#4a5e3c]">
            {monsters.slice(0, 6).map((m) => (
              <div key={m.id} className="flex flex-col items-center gap-1">
                <MonsterSpriteCanvas
                  species={m.species}
                  isVariant={m.isVariant}
                  pose="train1"
                  animate
                  pixelSize={2}
                />
                <span className="text-xs font-bold text-[#fffbf0] bg-[#24211b] border-2 border-[#e8dfc8] px-2 py-0.5">
                  {m.name}
                </span>
              </div>
            ))}
          </div>

          {/* 10-Year Milestone Records */}
          <div className="w-full rpg-subbox p-3 text-left text-xs sm:text-sm space-y-2">
            <div className="text-sm font-bold text-[#ffd866] text-center pb-1.5 border-b border-[#524a3c]">
              10年間の牧場のあゆみ（{playthroughCount}周目・第{season}季）
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-0.5 tabular-nums">
              <div className="flex justify-between items-baseline">
                <span className="text-[#efe8d8]">名声</span>
                <span className="text-base font-bold text-[#9be880]">{fame}</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-[#efe8d8]">通算優勝</span>
                <span className="text-base font-bold text-[#ffd866]">
                  {totalTournamentWins}勝
                </span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-[#efe8d8]">見送った世代</span>
                <span className="text-base font-bold text-[#fffbf0]">
                  {totalRetirements}体
                </span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-[#efe8d8]">図鑑達成率</span>
                <span className="text-base font-bold text-[#8ce6ff]">
                  {dexPercent}%
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#efe8d8] leading-relaxed">
            このまま第{season + 1}シーズン以降も続けられます。タイトル画面から図鑑・実績・称号を引き継ぎ、初期資金+{NG_PLUS_GOLD_BONUS}G付きで「{playthroughCount + 1}周目」を始めることも可能です。
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            retroSfx.trainDone();
            onContinuePlaying();
          }}
          className="shrink-0 w-full min-h-[46px] px-6 py-2 text-base rpg-btn-primary whitespace-nowrap"
        >
          このまま牧場を続ける
        </button>
      </div>
    </div>
  );
}
