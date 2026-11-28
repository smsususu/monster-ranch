import { useEffect, useState } from 'react';
import {
  BODY_COLORS,
  EGG_OPTION_MAP,
  EGG_OPTIONS,
  FEED_OPTION_MAP,
  MAX_NAME_LENGTH,
  PATTERN_META,
  PERSONALITY_META,
  PLAY_OPTION_MAP,
  STAT_LABELS,
  pickRandomName,
} from '../data/gameData';
import type { EggColor, Partner } from '../types/game';
import {
  createPartnerFromTraits,
  generatePartnerTraitsFromEgg,
  type GeneratedPartnerTraits,
} from '../utils/simulation';
import { retroSfx } from '../utils/sound';
import {
  EggSpriteCanvas,
  PartnerSpriteCanvas,
  PixelIconCanvas,
} from './PixelSpriteCanvas';

interface EggHatchScreenProps {
  onBack: () => void;
  onComplete: (partner: Partner) => void;
}

type HatchPhase = 'select' | 'hatching' | 'naming';

export function EggHatchScreen({ onBack, onComplete }: EggHatchScreenProps) {
  const [selectedEgg, setSelectedEgg] = useState<EggColor>('red');
  const [phase, setPhase] = useState<HatchPhase>('select');
  const [hatchStep, setHatchStep] = useState<0 | 1 | 2>(0);
  const [traits, setTraits] = useState<GeneratedPartnerTraits | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [suggestedName, setSuggestedName] = useState('');
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setAnimTick((t) => (t + 1) % 2), 450);
    return () => window.clearInterval(id);
  }, []);

  // Hatching animation sequence
  useEffect(() => {
    if (phase !== 'hatching') return;
    setHatchStep(0);
    retroSfx.eggWobble();

    const t1 = window.setTimeout(() => {
      setHatchStep(1);
      retroSfx.eggWobble();
    }, 650);

    const t2 = window.setTimeout(() => {
      setHatchStep(2);
      retroSfx.hatch();
    }, 1250);

    const t3 = window.setTimeout(() => {
      const generated = generatePartnerTraitsFromEgg(selectedEgg);
      setTraits(generated);
      setSuggestedName(generated.suggestedName);
      setNameInput('');
      setPhase('naming');
    }, 1850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [phase, selectedEgg]);

  const handleStartHatch = () => {
    retroSfx.select();
    setPhase('hatching');
  };

  const handleRerollName = () => {
    retroSfx.select();
    const next = pickRandomName(suggestedName);
    setSuggestedName(next);
    if (nameInput.trim().length > 0) {
      setNameInput(next);
    }
  };

  const handleConfirmPartner = () => {
    if (!traits) return;
    retroSfx.hatch();
    const partner = createPartnerFromTraits(traits, nameInput || suggestedName);
    onComplete(partner);
  };

  const currentEggMeta = EGG_OPTION_MAP[selectedEgg];

  return (
    <div className="h-full w-full bg-pixel-meadow-dark text-[#fffbf0] flex justify-center overflow-hidden">
      <div className="w-full max-w-[480px] h-full flex flex-col p-2.5 sm:p-3 gap-2 overflow-hidden">
        {/* Top Header */}
        <div className="rpg-window px-3 py-2 shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="egg" pixelSize={2} />
            <h1 className="text-base sm:text-lg text-[#ffd866] truncate">
              {phase === 'select'
                ? 'たまごを選ぼう'
                : phase === 'hatching'
                  ? 'たまごが孵化しそう！'
                  : 'パートナー誕生！'}
            </h1>
          </div>
          {phase === 'select' && (
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onBack();
              }}
              className="min-h-[34px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
            >
              戻る
            </button>
          )}
        </div>

        {/* Phase 1: 4 Eggs Grid (2x2, fits cleanly in 100dvh without scroll) */}
        {phase === 'select' && (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            <div className="grid grid-cols-2 grid-rows-2 gap-2 flex-1 min-h-0">
              {EGG_OPTIONS.map((egg) => {
                const active = egg.color === selectedEgg;
                return (
                  <button
                    key={egg.color}
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      setSelectedEgg(egg.color);
                    }}
                    className={`p-2.5 flex flex-col items-center justify-between text-center border-2 transition-colors overflow-hidden ${
                      active
                        ? 'bg-[#3d3322] border-[#ffd866] shadow-[0_0_0_2px_#ffd866]'
                        : 'bg-[#221f19] border-[#786e5c] hover:bg-[#2d2921]'
                    }`}
                  >
                    <div className="font-pixel text-sm sm:text-base text-[#fffbf0]">
                      {egg.name}
                    </div>
                    <div className="flex items-center justify-center my-0.5">
                      <EggSpriteCanvas
                        eggColor={egg.color}
                        phase={active && animTick === 1 ? 'wobble' : 'idle'}
                        pixelSize={2}
                      />
                    </div>
                    <div className="space-y-0.5 w-full">
                      <div className="text-xs font-bold text-[#ffd866] truncate">
                        {egg.elementTendency}
                      </div>
                      <div className="text-xs text-[#dcd2bc] truncate">
                        {egg.feedHint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rpg-window p-2.5 shrink-0 space-y-2">
              <div className="text-xs sm:text-sm text-[#f2ead8] text-center">
                選択中：<strong className="text-[#ffd866]">{currentEggMeta.name}</strong>
                <span className="text-[#a89e8a] mx-1.5">·</span>
                <span>{currentEggMeta.feedHint}</span>
              </div>
              <button
                type="button"
                onClick={handleStartHatch}
                className="w-full min-h-[46px] px-4 py-2 text-base rpg-btn-primary rpg-btn-guide"
              >
                このたまごをあたためる
              </button>
            </div>
          </div>
        )}

        {/* Phase 2: Hatching Animation */}
        {phase === 'hatching' && (
          <div className="rpg-window flex-1 min-h-0 p-4 flex flex-col items-center justify-center gap-4">
            <div className="bg-[#384d30] border-2 border-[#f5eed9] p-6 flex items-center justify-center">
              <EggSpriteCanvas
                eggColor={selectedEgg}
                phase={hatchStep === 0 ? 'wobble' : hatchStep === 1 ? 'crack' : 'crack'}
                pixelSize={4}
              />
            </div>
            <p className="font-pixel text-lg sm:text-xl text-[#ffd866] text-center">
              {hatchStep === 0
                ? 'たまごが ぷるぷる揺れている…'
                : hatchStep === 1
                  ? 'ピキッ！ヒビが入ったよ！'
                  : 'ぽんっ！生まれた！！'}
            </p>
          </div>
        )}

        {/* Phase 3: Baby Reveal & Naming */}
        {phase === 'naming' && traits && (
          <div className="rpg-window flex-1 min-h-0 p-3 flex flex-col justify-between gap-2 overflow-hidden">
            {/* Baby Portrait & Pattern */}
            <div className="flex items-center gap-3 rpg-subbox p-2.5 shrink-0">
              <div className="bg-[#384d30] border-2 border-[#8c7f67] p-1.5 shrink-0">
                <PartnerSpriteCanvas
                  formId="baby"
                  bodyColor={traits.bodyColor}
                  pattern={traits.pattern}
                  pose={animTick === 0 ? 'happy1' : 'happy2'}
                  pixelSize={3}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-bold text-[#9be880]">
                  元気な幼体が生まれました！
                </div>
                <div className="text-sm font-bold text-[#fffbf0]">
                  からだ色：{BODY_COLORS[traits.bodyColor].label}
                </div>
                <div className="text-xs font-bold text-[#ffd866] flex items-center gap-1 flex-wrap">
                  <span>もよう：{PATTERN_META[traits.pattern].label}</span>
                  {traits.isRarePattern && (
                    <span className="text-[#ff96c5]">★レア模様！</span>
                  )}
                </div>
              </div>
            </div>

            {/* Individuality Summary Grid */}
            <div className="rpg-subbox p-2.5 space-y-1.5 shrink-0 text-xs sm:text-sm">
              <div className="flex justify-between gap-2 border-b border-[#403a30] pb-1">
                <span className="text-[#cfc5b0]">性格</span>
                <span className="font-bold text-[#fffbf0]">
                  {PERSONALITY_META[traits.personality].label}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#403a30] pb-1">
                <span className="text-[#cfc5b0]">好きな餌</span>
                <span className="font-bold text-[#9be880]">
                  {FEED_OPTION_MAP[traits.favoriteFeed].name}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#403a30] pb-1">
                <span className="text-[#cfc5b0]">好きな遊び</span>
                <span className="font-bold text-[#ffd866]">
                  {PLAY_OPTION_MAP[traits.favoritePlay].name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#cfc5b0]">苦手な訓練</span>
                <span className="font-bold text-[#ff9b85]">
                  {STAT_LABELS[traits.dislikedTraining]}
                </span>
              </div>
            </div>

            {/* Naming Box */}
            <div className="rpg-subbox p-2.5 space-y-1.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="partner-name-input"
                  className="text-xs sm:text-sm font-bold text-[#ffd866]"
                >
                  名前をつけよう（10文字まで）
                </label>
                <button
                  type="button"
                  onClick={handleRerollName}
                  className="min-h-[32px] px-2.5 py-0.5 text-xs rpg-btn whitespace-nowrap"
                >
                  提案をかえる
                </button>
              </div>
              <input
                id="partner-name-input"
                type="text"
                maxLength={MAX_NAME_LENGTH}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={`未入力なら「${suggestedName}」になります`}
                className="w-full min-h-[42px] px-3 py-1.5 bg-[#12100d] border-2 border-[#8c7f67] text-base text-[#fffbf0] placeholder-[#a89e8a] focus:outline-none focus:border-[#ffd866]"
              />
            </div>

            {/* Confirm CTA */}
            <button
              type="button"
              onClick={handleConfirmPartner}
              className="w-full min-h-[48px] px-4 py-2 text-base rpg-btn-primary rpg-btn-guide shrink-0"
            >
              「{nameInput.trim() || suggestedName}」と牧場をはじめる
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
