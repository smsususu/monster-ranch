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
    <main className="h-full w-full bg-pixel-meadow-dark text-[#fffbf0] flex justify-center overflow-hidden p-1.5 sm:p-2">
      <div className="w-full max-w-[480px] h-full rpg-window p-2 sm:p-3 flex flex-col gap-1.5 overflow-hidden">
        {/* Compact Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-1.5">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg text-[#ffd866] truncate">
              最初のパートナーを選ぼう
            </h1>
            <p className="text-xs text-[#efe8d8] truncate">
              {mode === 'ng_plus'
                ? `${nextLoopNumber}周目・初期資金 ${INITIAL_GOLD + NG_PLUS_GOLD_BONUS}G（+${NG_PLUS_GOLD_BONUS}G）`
                : '基本種8種から1匹を選択（あとから仲間も増やせます）'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              onBack();
            }}
            className="min-h-[34px] px-2.5 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            戻る
          </button>
        </div>

        {/* 8 Base Species Grid: 2 cols x 4 rows fitting 100% inside viewport without page scroll */}
        <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-4 gap-1.5">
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
                className={`p-1.5 text-left flex items-center gap-2 min-h-0 overflow-hidden ${
                  isSelected ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                <div className="w-11 h-11 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                  <MonsterSpriteCanvas
                    species={cand.species}
                    isVariant={false}
                    pose={isSelected ? 'train1' : 'walk1'}
                    animate={isSelected}
                    pixelSize={1}
                  />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5 leading-tight">
                  <div className="text-xs sm:text-sm font-bold truncate">
                    {meta.name}
                  </div>
                  <div
                    className={`text-xs truncate ${
                      isSelected ? 'text-[#241b0c] font-bold' : 'text-[#ffd866]'
                    }`}
                  >
                    {ELEMENT_LABELS[meta.attribute]} · {pers.label}
                  </div>
                  <div
                    className={`text-xs truncate tabular-nums ${
                      isSelected ? 'text-[#1f180b]' : 'text-[#efe8d8]'
                    }`}
                  >
                    得意:{topStat.shortLabel} 計
                    <strong className="font-bold">
                      {getTotalPower(cand.stats)}
                    </strong>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Partner Detail, Naming & Start Confirmation */}
        <div className="shrink-0 rpg-subbox p-2 border-[#ffd866] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0 truncate">
              <span className="font-pixel text-sm text-[#ffd866] mr-1.5">
                {selectedMeta.name}
              </span>
              <span className="text-[#9be880] font-bold">
                {selected.traits.map((t) => TRAIT_META[t].label).join('・')}
              </span>
            </div>
            <span className="text-xs text-[#efe8d8] shrink-0">
              {selectedPersonality.label}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1 bg-[#12100d] border border-[#524a3c] px-1.5 py-1 text-center tabular-nums">
            {STAT_LIST.map((s) => (
              <div key={s.key} className="leading-tight">
                <div className="text-xs text-[#dcd3bc]">{s.shortLabel}</div>
                <div className="text-sm font-bold text-[#fffbf0]">
                  {selected.stats[s.key]}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="partner-name-input" className="sr-only">
              パートナーの名前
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
              placeholder={`名前（空欄→${selected.suggestedName}）`}
              className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 bg-[#12100d] border-2 border-[#8a7e68] text-sm text-[#fffbf0] placeholder-[#a89f8d] focus:outline-none focus:border-[#ffd866]"
            />
            <button
              type="button"
              onClick={handleConfirm}
              className="min-h-[38px] px-3.5 py-1 text-sm rpg-btn-primary whitespace-nowrap shrink-0"
            >
              はじめる
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
