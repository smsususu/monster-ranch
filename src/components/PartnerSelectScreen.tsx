import { useState } from 'react';
import {
  createPartnerCandidates,
  ELEMENT_LABELS,
  getTotalPower,
  INITIAL_GOLD,
  NG_PLUS_GOLD_BONUS,
  PERSONALITY_META,
  SPECIES_META,
  STAT_LIST,
  TRAIT_META,
  type PartnerCandidate,
} from '../data/gameData';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas } from './PixelSpriteCanvas';

interface PartnerSelectScreenProps {
  mode: 'new' | 'ng_plus';
  nextLoopNumber: number;
  onConfirmPartner: (candidate: PartnerCandidate, customName: string) => void;
  onBack: () => void;
}

export function PartnerSelectScreen({
  mode,
  nextLoopNumber,
  onConfirmPartner,
  onBack,
}: PartnerSelectScreenProps) {
  const [candidates] = useState<PartnerCandidate[]>(() =>
    createPartnerCandidates()
  );
  const [selectedSpecies, setSelectedSpecies] = useState(
    candidates[0].species
  );
  const [customName, setCustomName] = useState<string>('');

  const selected =
    candidates.find((c) => c.species === selectedSpecies) ?? candidates[0];
  const selectedMeta = SPECIES_META[selected.species];
  const selectedPersonality = PERSONALITY_META[selected.personality];

  const handleConfirm = () => {
    retroSfx.trainDone();
    onConfirmPartner(selected, customName);
  };

  return (
    <main className="min-h-screen bg-pixel-meadow-dark text-[#fffbf0] flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl rpg-window p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#6e6450] pb-3.5">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl text-[#ffd866]">
              最初のパートナーを選ぼう
            </h1>
            <p className="text-sm sm:text-base text-[#efe8d8]">
              基本種8種の中から1匹を選んで、牧場ライフをスタートします（あとからショップや配合で仲間を増やせます）
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              onBack();
            }}
            className="min-h-[42px] px-4 py-1.5 text-sm rpg-btn whitespace-nowrap shrink-0"
          >
            タイトルへ戻る
          </button>
        </div>

        {mode === 'ng_plus' && (
          <div className="rpg-subbox p-3.5 border-[#ffd866] text-sm sm:text-base font-bold text-[#ffd866]">
            ★ {nextLoopNumber}周目スタート：図鑑・実績・称号を引き継ぎ、初期資金{' '}
            <span className="text-lg tabular-nums">
              {INITIAL_GOLD + NG_PLUS_GOLD_BONUS}G
            </span>
            （+{NG_PLUS_GOLD_BONUS}Gボーナス）で開始します！
          </div>
        )}

        {/* 8 Base Species Candidate Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {candidates.map((cand) => {
            const meta = SPECIES_META[cand.species];
            const pers = PERSONALITY_META[cand.personality];
            const isSelected = cand.species === selected.species;
            const topStat = STAT_LIST.reduce((best, cur) =>
              cand.stats[cur.key] > cand.stats[best.key] ? cur : best
            );

            return (
              <button
                key={cand.species}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  retroSfx.select();
                  setSelectedSpecies(cand.species);
                }}
                className={`p-3 text-left flex flex-col gap-2.5 ${
                  isSelected ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                {/* Sprite + Name + Attribute */}
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-[#4f6341] border-2 border-[#6e6450] flex items-center justify-center shrink-0">
                    <MonsterSpriteCanvas
                      species={cand.species}
                      isVariant={false}
                      pose={isSelected ? 'train1' : 'walk1'}
                      animate
                      pixelSize={2}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-base sm:text-lg font-bold truncate">
                      {meta.name}
                    </div>
                    <div
                      className={`text-sm font-bold ${
                        isSelected ? 'text-[#241b0c]' : 'text-[#ffd866]'
                      }`}
                    >
                      {ELEMENT_LABELS[meta.attribute]}属性
                    </div>
                    <div
                      className={`text-sm font-normal truncate ${
                        isSelected ? 'text-[#241b0c]' : 'text-[#efe8d8]'
                      }`}
                    >
                      性格：{pers.label}
                    </div>
                  </div>
                </div>

                {/* Stat Tendency Bars */}
                <div
                  className={`p-2 border space-y-1 text-sm ${
                    isSelected
                      ? 'bg-[#24211b] border-[#1a140a] text-[#fffbf0]'
                      : 'bg-[#171511] border-[#4d4538] text-[#efe8d8]'
                  }`}
                >
                  <div className="flex items-center justify-between text-sm pb-0.5 border-b border-[#423b30]">
                    <span className="text-[#dcd3bc]">
                      得意：{topStat.label}
                    </span>
                    <span className="font-bold text-[#ffd866] tabular-nums">
                      計{getTotalPower(cand.stats)}
                    </span>
                  </div>
                  {STAT_LIST.map((s) => {
                    const val = cand.stats[s.key];
                    const pct = Math.min(100, Math.round((val / 24) * 100));
                    return (
                      <div
                        key={s.key}
                        className="flex items-center gap-1.5 text-sm"
                      >
                        <span className="w-5 font-bold text-[#dcd3bc] shrink-0">
                          {s.shortLabel}
                        </span>
                        <div className="flex-1 h-2 bg-[#2e2a23] border border-[#595042]">
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.max(12, pct)}%`,
                              backgroundColor: s.color,
                            }}
                          />
                        </div>
                        <span className="w-6 text-right font-bold text-[#fffbf0] tabular-nums shrink-0">
                          {val}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <p
                  className={`text-sm font-normal leading-snug ${
                    isSelected ? 'text-[#1f180b]' : 'text-[#dcd3bc]'
                  }`}
                >
                  {pers.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Partner Confirmation & Naming Bar */}
        <div className="rpg-subbox p-4 border-[#ffd866] grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-center">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 min-w-0">
            <div className="w-20 h-20 bg-[#4f6341] border-2 border-[#ffd866] flex items-center justify-center shrink-0">
              <MonsterSpriteCanvas
                species={selected.species}
                isVariant={false}
                pose="train1"
                animate
                pixelSize={2}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="font-pixel text-xl text-[#ffd866]">
                  {selectedMeta.name}
                </span>
                <span className="text-sm font-bold text-[#fffbf0]">
                  {ELEMENT_LABELS[selectedMeta.attribute]}属性 · 性格：
                  {selectedPersonality.label}
                </span>
                <span className="text-sm text-[#9be880] font-bold">
                  特徴：
                  {selected.traits.map((t) => TRAIT_META[t].label).join('・')}
                </span>
              </div>
              <p className="text-sm text-[#efe8d8]">{selectedMeta.description}</p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label
                  htmlFor="partner-name-input"
                  className="text-sm font-bold text-[#fffbf0] whitespace-nowrap shrink-0"
                >
                  パートナーの名前：
                </label>
                <input
                  id="partner-name-input"
                  type="text"
                  maxLength={12}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirm();
                  }}
                  placeholder={`空欄なら「${selected.suggestedName}」`}
                  className="w-full sm:max-w-xs min-h-[44px] px-3 py-1.5 bg-[#12100d] border-2 border-[#8a7e68] text-base text-[#fffbf0] placeholder-[#a89f8d] focus:outline-none focus:border-[#ffd866]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full lg:w-auto min-h-[54px] px-7 py-3 text-base sm:text-lg rpg-btn-primary whitespace-nowrap shrink-0"
          >
            このパートナーで牧場をはじめる
          </button>
        </div>
      </div>
    </main>
  );
}
