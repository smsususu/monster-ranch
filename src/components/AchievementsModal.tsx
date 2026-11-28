import { useState } from 'react';
import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES } from '../data/achievements';
import type { AchievementCategory, GlobalStatsCounters } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface AchievementsModalProps {
  unlockedIds: string[];
  featuredIds: string[];
  counters: GlobalStatsCounters;
  onToggleFeatured: (achievementId: string) => void;
  onClose: () => void;
}

export function AchievementsModal({
  unlockedIds,
  featuredIds,
  counters,
  onToggleFeatured,
  onClose,
}: AchievementsModalProps) {
  const [category, setCategory] = useState<AchievementCategory>('raising');
  const unlockedSet = new Set(unlockedIds);
  const featuredSet = new Set(featuredIds);

  const list = ACHIEVEMENTS.filter((a) => a.category === category);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="実績一覧"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="medal" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              きずな実績（{unlockedIds.length}/{ACHIEVEMENTS.length}）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        {/* Summary & Featured indicator */}
        <div className="shrink-0 rpg-subbox px-2.5 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#e8dfca]">
            詳細画面の代表実績：<strong className="text-[#ffd866] tabular-nums">{featuredIds.length} / 3</strong>
          </span>
          <span className="text-[#cfc5b0] tabular-nums">
            撫で {counters.totalPets} · 好物 {counters.totalFavFeeds} · 歩数 {counters.totalWalkSteps}
          </span>
        </div>

        {/* 4 Category Tabs */}
        <div className="shrink-0 grid grid-cols-4 gap-1">
          {ACHIEVEMENT_CATEGORIES.map((cat) => {
            const catCount = ACHIEVEMENTS.filter(
              (a) => a.category === cat.id && unlockedSet.has(a.id)
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  retroSfx.select();
                  setCategory(cat.id);
                }}
                className={`min-h-[36px] px-1 text-xs whitespace-nowrap ${
                  category === cat.id ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                {cat.label}({catCount}/4)
              </button>
            );
          })}
        </div>

        {/* Achievement Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          {list.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            const isFeatured = featuredSet.has(ach.id);
            const canAddFeatured = !isFeatured && featuredIds.length < 3;

            return (
              <div
                key={ach.id}
                className={`p-2.5 border-2 flex items-center justify-between gap-2.5 ${
                  unlocked
                    ? 'bg-[#2a3324] border-[#ffd866]'
                    : 'bg-[#1c1a16] border-[#4d463b] opacity-75'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <PixelIconCanvas
                      icon={unlocked ? 'medal' : 'star'}
                      pixelSize={2}
                      className="w-3.5 h-3.5"
                    />
                    <span className="text-sm font-bold text-[#fffbf0]">
                      {ach.name}
                    </span>
                    {ach.isUnique && (
                      <span className="text-xs font-bold text-[#ff96c5]">
                        ★ユニーク
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#dcd2bc]">{ach.description}</p>
                </div>

                <div className="shrink-0">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={!isFeatured && !canAddFeatured}
                      onClick={() => {
                        retroSfx.select();
                        onToggleFeatured(ach.id);
                      }}
                      className={`min-h-[34px] px-2.5 py-1 text-xs whitespace-nowrap ${
                        isFeatured ? 'rpg-btn-amber' : 'rpg-btn'
                      }`}
                    >
                      {isFeatured ? '★代表中' : canAddFeatured ? '代表に選ぶ' : '代表3/3'}
                    </button>
                  ) : (
                    <span className="text-xs text-[#9e9482] font-bold whitespace-nowrap">
                      未達成
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
