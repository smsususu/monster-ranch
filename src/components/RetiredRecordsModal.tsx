import { useState } from 'react';
import { getTotalPower, SPECIES_META, STAT_LIST } from '../data/gameData';
import { SPECIES_SPRITES } from '../data/sprites';
import type { RetiredMonster } from '../types/game';
import { retroSfx } from '../utils/sound';
import { formatBestRank, PedigreeView } from './PedigreeView';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface RetiredRecordsModalProps {
  retiredMonsters: RetiredMonster[];
  onClose: () => void;
}

export function RetiredRecordsModal({
  retiredMonsters,
  onClose,
}: RetiredRecordsModalProps) {
  const ordered = [...retiredMonsters].reverse();
  const [selectedId, setSelectedId] = useState<string>(ordered[0]?.id ?? '');

  const selected =
    ordered.find((r) => r.id === selectedId) ?? ordered[0] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="引退個体の記録"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="scroll" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
                引退個体の記録（{retiredMonsters.length}体）
              </h2>
              <p className="text-xs text-[#efe8d8] truncate">
                旅立ったモンスターの血統書と成績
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

        {ordered.length === 0 ? (
          <div className="rpg-subbox p-6 text-center text-sm text-[#efe8d8]">
            まだ引退したモンスターはいません。現役期間を終えたモンスターがここに記録されます。
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
            {/* Compact horizontal/grid selector of Retired Monsters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {ordered.map((r) => {
                const active = selected?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      setSelectedId(r.id);
                    }}
                    className={`min-h-[42px] px-2.5 py-1 flex items-center gap-1.5 text-left whitespace-nowrap shrink-0 ${
                      active ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    <MonsterSpriteCanvas
                      species={r.species}
                      isVariant={r.isVariant}
                      pixelSize={1}
                    />
                    <span className="text-xs font-bold">{r.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Retired Monster Detail & Pedigree */}
            {selected && (
              <div className="space-y-2.5">
                <div className="rpg-subbox p-3 flex items-center gap-3">
                  <div className="w-16 h-16 bg-[#4f6341] border-2 border-[#7c715b] flex items-center justify-center shrink-0">
                    <MonsterSpriteCanvas
                      species={selected.species}
                      isVariant={selected.isVariant}
                      pose="walk1"
                      animate
                      pixelSize={2}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg text-[#fffbf0] truncate">
                        {selected.name}
                      </h3>
                      <span className="text-sm font-bold text-[#ffd866] tabular-nums shrink-0">
                        総合 {getTotalPower(selected.stats)}
                      </span>
                    </div>
                    <div className="text-xs text-[#efe8d8]">
                      {SPECIES_META[selected.species].name} ·{' '}
                      {formatBestRank(selected.bestRank)}
                      {selected.isVariant
                        ? ` · 色違い(${SPECIES_SPRITES[selected.species].variantLabel})`
                        : ''}
                    </div>
                    <div className="pt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-[#fffbf0] tabular-nums">
                      {STAT_LIST.map((s) => (
                        <span key={s.key}>
                          <span className="text-[#dcd3bc]">{s.shortLabel}:</span>
                          <strong className="text-sm font-bold ml-0.5">
                            {selected.stats[s.key]}
                          </strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <PedigreeView record={selected} isRetired />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
