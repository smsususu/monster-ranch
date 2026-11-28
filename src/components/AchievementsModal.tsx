import {
  ACHIEVEMENT_LIST,
  FAME_UNLOCKS,
  isFameUnlocked,
} from '../data/gameData';
import type { AchievementId } from '../types/game';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface AchievementsModalProps {
  unlockedAchievements: AchievementId[];
  fame: number;
  titles: string[];
  totalTournamentWins: number;
  totalRetirements: number;
  dexPercent: number;
  onClose: () => void;
}

export function AchievementsModal({
  unlockedAchievements,
  fame,
  titles,
  totalTournamentWins,
  totalRetirements,
  dexPercent,
  onClose,
}: AchievementsModalProps) {
  const unlockedCount = unlockedAchievements.length;
  const totalCount = ACHIEVEMENT_LIST.length;
  const pct = Math.round((unlockedCount / totalCount) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="実績と名声"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="star" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866]">実績・名声</h2>
              <p className="text-xs text-[#efe8d8] tabular-nums">
                実績{' '}
                <strong className="text-sm text-[#ffd866]">
                  {unlockedCount}/{totalCount}
                </strong>
                （{pct}%） · 名声{' '}
                <strong className="text-sm text-[#9be880]">{fame}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
        {/* Summary Strip */}
        <div className="rpg-subbox p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[#efe8d8] tabular-nums">
            <span>
              通算優勝：
              <strong className="text-base text-[#ffd866]">
                {totalTournamentWins}勝
              </strong>
            </span>
            <span>
              見送った引退：
              <strong className="text-base text-[#fffbf0]">
                {totalRetirements}体
              </strong>
            </span>
            <span>
              図鑑達成率：
              <strong className="text-base text-[#8ce6ff]">
                {dexPercent}%
              </strong>
            </span>
          </div>
          {titles.length > 0 && (
            <div className="font-bold text-[#ffd866]">
              獲得称号：{titles.join(' ／ ')}
            </div>
          )}
        </div>

        {/* 10 Achievements Grid */}
        <div className="space-y-2.5">
          <h3 className="text-base text-[#fffbf0]">
            実績一覧（全{totalCount}種）
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {ACHIEVEMENT_LIST.map((ach) => {
              const unlocked = unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`p-3.5 border-2 flex items-start gap-3 ${
                    unlocked
                      ? 'bg-[#2a2518] border-[#ffd866]'
                      : 'bg-[#151310] border-[#4d4538]'
                  }`}
                >
                  <div className="pt-0.5 shrink-0">
                    {unlocked ? (
                      <PixelIconCanvas icon="star" pixelSize={2} />
                    ) : (
                      <span className="inline-flex items-center justify-center w-5 h-5 text-sm font-bold text-[#dcd3bc] border border-[#6e6450]">
                        -
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-base font-bold ${
                          unlocked ? 'text-[#ffd866]' : 'text-[#efe8d8]'
                        }`}
                      >
                        {ach.title}
                      </span>
                      <span
                        className={`text-sm font-bold shrink-0 ${
                          unlocked ? 'text-[#9be880]' : 'text-[#dcd3bc]'
                        }`}
                      >
                        {unlocked ? '達成' : '未達成'}
                      </span>
                    </div>
                    <p className="text-sm text-[#efe8d8] mt-1 leading-snug">
                      {ach.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fame Unlock Roadmap */}
        <div className="space-y-2.5 border-t-2 border-[#6e6450] pt-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base text-[#fffbf0]">名声アンロック段階</h3>
            <span className="text-sm sm:text-base font-bold text-[#ffd866] tabular-nums">
              現在名声：{fame}（大会3位以内で上昇）
            </span>
          </div>
          <div className="space-y-2">
            {FAME_UNLOCKS.map((u, idx) => {
              const unlocked = isFameUnlocked(fame, u.id);
              return (
                <div
                  key={u.id}
                  className={`px-3.5 py-2.5 border-2 flex flex-wrap items-center justify-between gap-2 text-sm ${
                    unlocked
                      ? 'bg-[#1f291c] border-[#76cf5b]'
                      : 'bg-[#151310] border-[#4d4538]'
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`font-bold mr-2 ${
                        unlocked ? 'text-[#9be880]' : 'text-[#fffbf0]'
                      }`}
                    >
                      {idx + 1}. {u.title}
                    </span>
                    <span className="text-[#efe8d8]">{u.description}</span>
                  </div>
                  <span
                    className={`text-base font-bold tabular-nums shrink-0 ${
                      unlocked ? 'text-[#9be880]' : 'text-[#ffd866]'
                    }`}
                  >
                    {unlocked ? '解放済み' : `名声 ${u.threshold} で解放`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
