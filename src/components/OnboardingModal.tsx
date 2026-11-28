import { useState } from 'react';
import type { SpeciesId } from '../types/game';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface OnboardingModalProps {
  partnerName: string;
  partnerSpecies: SpeciesId;
  onFinish: () => void;
}

const STEPS = [
  {
    stepNum: 1,
    title: 'モンスターをタップしよう',
    body: '牧場を歩くモンスターや下部の「詳細」を押すと、パラメータ・性格・血統書を確認できます。',
    tip: '名前変更も詳細画面からいつでも行えます。',
    icon: 'heart' as const,
    pose: 'walk1' as const,
  },
  {
    stepNum: 2,
    title: '餌やりと訓練で育てよう',
    body: '「餌やり」でおなかを満たし、「訓練」で能力を伸ばしましょう。疲れたら「休養」で回復します。',
    tip: '画面上の「つぎのやること」も参考にしてください。',
    icon: 'training' as const,
    pose: 'train1' as const,
  },
  {
    stepNum: 3,
    title: 'シーズンの終わりに大会がある',
    body: '残り時間が00:00になると大会が開かれます。入賞すると賞金や名声が手に入り、牧場が広がります！',
    tip: '資金が貯まったら「ショップ」や「配合」で仲間を増やせます。',
    icon: 'trophy' as const,
    pose: 'train1' as const,
  },
];

export function OnboardingModal({
  partnerName,
  partnerSpecies,
  onFinish,
}: OnboardingModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = STEPS[stepIndex];
  const isLast = stepIndex >= STEPS.length - 1;

  const handleNext = () => {
    retroSfx.select();
    if (isLast) {
      onFinish();
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  const handleSkip = () => {
    retroSfx.select();
    onFinish();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="牧場のあそびかたガイド"
    >
      <div className="w-full max-w-[420px] max-h-[88dvh] rpg-window p-3.5 sm:p-4 flex flex-col gap-3 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon={current.icon} pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              牧場ガイド（{current.stepNum} / {STEPS.length}）
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="min-h-[34px] px-2.5 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            スキップ
          </button>
        </div>

        {/* Visual Box */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
          <div className="border-2 border-[#4a3826] bg-[#5c734c] py-3.5 px-3 flex flex-col items-center gap-2 shadow-[inset_0_-6px_0_0_#4a5e3c]">
            <MonsterSpriteCanvas
              species={partnerSpecies}
              isVariant={false}
              pose={current.pose}
              animate
              pixelSize={2}
            />
            <span className="text-xs font-bold text-[#fffbf0] bg-[#24211b] border-2 border-[#e8dfc8] px-2.5 py-0.5">
              {partnerName}
            </span>
          </div>

          <div className="rpg-subbox p-3 space-y-1.5">
            <h3 className="text-base text-[#ffd866]">
              {current.stepNum}. {current.title}
            </h3>
            <p className="text-sm text-[#fffbf0] leading-relaxed">
              {current.body}
            </p>
            <p className="text-xs text-[#9be880] font-bold">
              ★ {current.tip}
            </p>
          </div>
        </div>

        {/* Step Indicator + Controls */}
        <div className="shrink-0 space-y-2.5 pt-1">
          <div className="flex items-center justify-center gap-2" aria-hidden="true">
            {STEPS.map((s, idx) => (
              <span
                key={s.stepNum}
                className={`h-2.5 transition-none border border-[#f5eed9] ${
                  idx === stepIndex
                    ? 'w-7 bg-[#ffd866]'
                    : 'w-2.5 bg-[#3d372d]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
                className="min-h-[44px] px-4 py-2 text-sm rpg-btn whitespace-nowrap"
              >
                もどる
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 min-h-[44px] px-5 py-2 text-sm sm:text-base rpg-btn-primary whitespace-nowrap"
            >
              {isLast ? '牧場をはじめる' : 'つぎへ'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
