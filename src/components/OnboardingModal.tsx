import { useState } from 'react';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';
import type { PixelIconKey } from '../data/sprites';

interface OnboardingModalProps {
  partnerName: string;
  onFinish: () => void;
}

interface GuideStep {
  icon: PixelIconKey;
  title: string;
  body: string;
  tip: string;
}

export function OnboardingModal({ partnerName, onFinish }: OnboardingModalProps) {
  const [step, setStep] = useState(0);

  const steps: GuideStep[] = [
    {
      icon: 'feed_meat',
      title: '① 餌をあげる',
      body: `まずは下の「餌」ボタンから、${partnerName}にごはんをあげてみよう！餌は4種類あり、種類ごとに伸びる能力が変わります。`,
      tip: '好きな餌をあげると、機嫌ときずなが大きくアップします。',
    },
    {
      icon: 'heart',
      title: '② 様子を見る・撫でる',
      body: '画面下の5つの状態（空腹・機嫌・清潔・疲労・絆）と吹き出しで様子が分かります。牧場を歩くパートナーをタップすると寄ってきて撫でられます！',
      tip: '毎日撫でたり「お世話」であらってあげると、病気も防げてきずなが深まります。',
    },
    {
      icon: 'train',
      title: '③ 訓練して大会へ',
      body: '元気なときは「訓練」で5つの能力を伸ばそう！訓練中に「がんばれ／ゆっくり」の声かけが出ることもあります。',
      tip: '疲れたら「休養」で回復！シーズン終わりの大会で賞金をもらって訓練器具も揃えよう。',
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="はじめての育成ガイド"
    >
      <div className="w-full max-w-[420px] max-h-[88dvh] rpg-window p-4 flex flex-col gap-3 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2">
            <PixelIconCanvas icon="star" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866]">
              はじめての育成ガイド
            </h2>
          </div>
          <span className="text-xs font-bold text-[#dcd2bc] tabular-nums">
            {step + 1} / {steps.length}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
          <div className="rpg-subbox p-3.5 flex flex-col items-center text-center gap-2.5">
            <div className="w-12 h-12 bg-[#2b261e] border-2 border-[#968a73] flex items-center justify-center">
              <PixelIconCanvas icon={current.icon} pixelSize={4} />
            </div>
            <h3 className="text-lg text-[#ffd866]">{current.title}</h3>
            <p className="text-sm text-[#fffbf0] leading-relaxed text-left">
              {current.body}
            </p>
            <div className="w-full bg-[#24211b] border border-[#6e6450] px-2.5 py-2 text-xs text-[#c5e8a2] text-left">
              ヒント：{current.tip}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            {steps.map((s, idx) => (
              <div
                key={s.title}
                className={`h-2 transition-all ${
                  idx === step ? 'w-8 bg-[#ffd866]' : 'w-2.5 bg-[#5c5345]'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="shrink-0 flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              onFinish();
            }}
            className="min-h-[42px] px-3 py-1.5 text-xs sm:text-sm rpg-btn whitespace-nowrap"
          >
            スキップ
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              if (isLast) {
                onFinish();
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="min-h-[42px] flex-1 px-4 py-1.5 text-sm sm:text-base rpg-btn-primary"
          >
            {isLast ? '牧場をはじめる！' : 'つぎへ'}
          </button>
        </div>
      </div>
    </div>
  );
}
