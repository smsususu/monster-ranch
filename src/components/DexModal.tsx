import { useState } from 'react';
import {
  ALL_SPECIES_LIST,
  ELEMENT_LABELS,
  getDexCompletion,
  SPECIES_META,
  TRAIT_LIST,
} from '../data/gameData';
import { SPECIES_SPRITES } from '../data/sprites';
import type { DexRecord } from '../types/game';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface DexModalProps {
  dex: DexRecord;
  onClose: () => void;
}

type DexTab = 'species' | 'variants' | 'traits';

export function DexModal({ dex, onClose }: DexModalProps) {
  const [tab, setTab] = useState<DexTab>('species');
  const completion = getDexCompletion(dex);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="モンスター図鑑"
    >
      <div className="w-full max-w-4xl rpg-window p-4 sm:p-6 my-auto flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-3">
          <div className="flex items-center gap-2.5">
            <PixelIconCanvas icon="book" pixelSize={3} />
            <div>
              <h2 className="text-xl sm:text-2xl text-[#ffd866]">
                モンスター図鑑
              </h2>
              <p className="text-sm text-[#efe8d8] tabular-nums">
                達成率：
                <strong className="text-base text-[#ffd866]">
                  {completion.registered} / {completion.total}（
                  {completion.percent}%）
                </strong>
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

        {/* Completion Progress Bar */}
        <div className="rpg-subbox p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-bold text-[#fffbf0]">
              図鑑コンプリート状況
            </span>
            <span className="text-base font-bold text-[#ffd866] tabular-nums">
              種族 {dex.species.length}/{ALL_SPECIES_LIST.length} · 色違い{' '}
              {dex.variants.length}/{ALL_SPECIES_LIST.length} · 特徴{' '}
              {dex.traits.length}/{TRAIT_LIST.length}
            </span>
          </div>
          <div className="h-4 bg-[#2e2a23] border border-[#7c715b] p-[1px]">
            <div
              className="h-full bg-[#87c762]"
              style={{ width: `${Math.max(2, completion.percent)}%` }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2" role="tablist">
          {(
            [
              {
                id: 'species',
                label: `種族 (${dex.species.length}/${ALL_SPECIES_LIST.length})`,
              },
              {
                id: 'variants',
                label: `色違い (${dex.variants.length}/${ALL_SPECIES_LIST.length})`,
              },
              {
                id: 'traits',
                label: `特徴 (${dex.traits.length}/${TRAIT_LIST.length})`,
              },
            ] as { id: DexTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                retroSfx.select();
                setTab(item.id);
              }}
              className={`min-h-[44px] px-2 py-1.5 text-sm sm:text-base whitespace-nowrap ${
                tab === item.id ? 'rpg-btn-active' : 'rpg-btn'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Species Tab */}
        {tab === 'species' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ALL_SPECIES_LIST.map((spId) => {
              const found = dex.species.includes(spId);
              const meta = SPECIES_META[spId];
              const attrLabel = meta.secondaryAttribute
                ? `${ELEMENT_LABELS[meta.attribute]}×${ELEMENT_LABELS[meta.secondaryAttribute]}`
                : ELEMENT_LABELS[meta.attribute];

              if (!found) {
                return (
                  <div
                    key={spId}
                    className="bg-[#151310] border-2 border-[#4d4538] p-3 flex items-center gap-3"
                  >
                    <div className="w-16 h-16 bg-[#1e1b16] border-2 border-[#4d4538] flex items-center justify-center text-[#dcd3bc] text-2xl font-bold shrink-0">
                      ？
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="text-base font-bold text-[#dcd3bc]">
                        ？？？？？
                      </div>
                      <div className="text-sm text-[#c7beaa]">
                        {meta.isHybrid
                          ? `未発見の混合種（${attrLabel}属性）`
                          : '未発見の基本種'}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={spId}
                  className="rpg-subbox p-3 flex items-start gap-3"
                >
                  <div className="w-16 h-16 bg-[#4f6341] border-2 border-[#6e6450] flex items-center justify-center shrink-0">
                    <MonsterSpriteCanvas
                      species={spId}
                      isVariant={false}
                      pose="walk1"
                      animate
                      pixelSize={2}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-base sm:text-lg font-bold text-[#fffbf0] truncate">
                        {meta.name}
                      </span>
                      <span className="text-sm font-bold text-[#ffd866] shrink-0">
                        {meta.isHybrid ? '混合種' : '基本種'} · {attrLabel}
                      </span>
                    </div>
                    <p className="text-sm text-[#efe8d8] leading-snug">
                      {meta.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Variants Tab */}
        {tab === 'variants' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ALL_SPECIES_LIST.map((spId) => {
              const found = dex.variants.includes(spId);
              const meta = SPECIES_META[spId];
              const spriteDef = SPECIES_SPRITES[spId];

              if (!found) {
                return (
                  <div
                    key={spId}
                    className="bg-[#151310] border-2 border-[#4d4538] p-3 flex items-center gap-3"
                  >
                    <div className="w-16 h-16 bg-[#1e1b16] border-2 border-[#4d4538] flex items-center justify-center text-[#dcd3bc] text-2xl font-bold shrink-0">
                      ★
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="text-base font-bold text-[#dcd3bc]">
                        {dex.species.includes(spId)
                          ? `${meta.name}（色違い未発見）`
                          : '？？？（色違い）'}
                      </div>
                      <div className="text-sm text-[#c7beaa]">
                        配合や卵からまれに誕生します
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={spId}
                  className="rpg-subbox p-3 border-[#ffd866] flex items-center gap-3"
                >
                  <div className="w-16 h-16 bg-[#4f6341] border-2 border-[#ffd866] flex items-center justify-center shrink-0">
                    <MonsterSpriteCanvas
                      species={spId}
                      isVariant
                      pose="walk1"
                      animate
                      pixelSize={2}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-base sm:text-lg font-bold text-[#ffd866] truncate">
                      {meta.name}
                    </div>
                    <div className="text-sm text-[#fffbf0]">
                      色違い：{spriteDef.variantLabel}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Traits Tab */}
        {tab === 'traits' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TRAIT_LIST.map((trait) => {
              const found = dex.traits.includes(trait.id);
              if (!found) {
                return (
                  <div
                    key={trait.id}
                    className="bg-[#151310] border-2 border-[#4d4538] p-3.5"
                  >
                    <div className="text-base font-bold text-[#dcd3bc]">
                      ？？？
                    </div>
                    <div className="text-sm text-[#c7beaa] mt-1">
                      まだ出会っていない特徴です
                    </div>
                  </div>
                );
              }
              return (
                <div key={trait.id} className="rpg-subbox p-3.5">
                  <div className="text-base font-bold text-[#ffd866]">
                    {trait.label}
                  </div>
                  <div className="text-sm text-[#fffbf0] mt-1">
                    {trait.effectText}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
