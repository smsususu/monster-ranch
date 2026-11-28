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
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="引退個体の記録"
    >
      <div className="w-full max-w-4xl rpg-window p-4 sm:p-6 my-auto flex flex-col gap-4 max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <PixelIconCanvas icon="scroll" pixelSize={3} />
            <div>
              <h2 className="text-xl sm:text-2xl text-[#ffd866]">
                引退個体の記録（{retiredMonsters.length}体）
              </h2>
              <p className="text-sm text-[#efe8d8]">
                牧場を旅立った歴代モンスターの血統書と成績を見返せます
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-1.5 text-sm rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        {ordered.length === 0 ? (
          <div className="rpg-subbox p-8 text-center text-base text-[#efe8d8]">
            まだ引退したモンスターはいません。現役期間を終えたモンスターがここに記録されます。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-3.5 overflow-y-auto pr-1">
            {/* List of Retired Monsters */}
            <div className="space-y-2 max-h-64 md:max-h-[64vh] overflow-y-auto pr-1">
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
                    className={`w-full min-h-[58px] px-2.5 py-2 flex items-center gap-2.5 text-left ${
                      active ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    <div className="w-10 h-10 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                      <MonsterSpriteCanvas
                        species={r.species}
                        isVariant={r.isVariant}
                        pixelSize={1}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-base font-bold truncate">{r.name}</div>
                      <div
                        className={`text-sm truncate font-normal ${
                          active ? 'text-[#241b0c]' : 'text-[#efe8d8]'
                        }`}
                      >
                        {SPECIES_META[r.species].name} ·{' '}
                        {formatBestRank(r.bestRank)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Retired Monster Detail & Pedigree */}
            {selected && (
              <div className="space-y-3 overflow-y-auto md:max-h-[64vh] pr-1">
                <div className="rpg-subbox p-3.5 flex items-center gap-3.5">
                  <div className="w-20 h-20 bg-[#4f6341] border-2 border-[#7c715b] flex items-center justify-center shrink-0">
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
                      <h3 className="text-xl text-[#fffbf0] truncate">
                        {selected.name}
                      </h3>
                      <span className="text-base font-bold text-[#ffd866] tabular-nums shrink-0">
                        総合力 {getTotalPower(selected.stats)}
                      </span>
                    </div>
                    <div className="text-sm text-[#efe8d8]">
                      {SPECIES_META[selected.species].name}
                      {selected.isVariant
                        ? ` · 色違い(${SPECIES_SPRITES[selected.species].variantLabel})`
                        : ''}
                    </div>
                    <div className="pt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-sm text-[#fffbf0] tabular-nums">
                      {STAT_LIST.map((s) => (
                        <span key={s.key}>
                          <span className="text-[#dcd3bc]">{s.shortLabel}:</span>
                          <strong className="text-base font-bold ml-0.5">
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
