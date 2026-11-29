import { useEffect, useState } from 'react';
import { PARTNER_FORMS, STAGE_META } from '../data/gameData';
import type { Partner, PendingGrowthEvent } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface GrowthEventModalProps {
  partner: Partner;
  event: PendingGrowthEvent;
  onConfirm: () => void;
}

export function GrowthEventModal({
  partner,
  event,
  onConfirm,
}: GrowthEventModalProps) {
  const [sceneStep, setSceneStep] = useState<'glow' | 'reveal'>(
    event.isEvolution ? 'glow' : 'reveal'
  );
  const [pulseTick, setPulseTick] = useState(0);

  useEffect(() => {
    if (!event.isEvolution) return;
    setSceneStep('glow');
    const pulse = window.setInterval(() => setPulseTick((t) => (t + 1) % 2), 220);
    const done = window.setTimeout(() => {
      retroSfx.growthUp();
      setSceneStep('reveal');
    }, 1700);
    return () => {
      window.clearInterval(pulse);
      window.clearTimeout(done);
    };
  }, [event]);

  const fromMeta = STAGE_META[event.fromStage];
  const toMeta = STAGE_META[event.toStage];
  const toForm = PARTNER_FORMS[event.toForm] ?? PARTNER_FORMS.child;

  // Full-screen dramatic Evolution Scene for 1st & 2nd evolutions!
  if (event.isEvolution) {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#12100d] text-[#fffbf0] flex items-center justify-center p-3 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="パートナー進化シーン"
      >
        <div className="w-full max-w-[464px] max-h-[92dvh] rpg-window p-4 flex flex-col justify-between gap-3 overflow-hidden text-center">
          <div className="shrink-0 flex items-center justify-center gap-2 border-b-2 border-[#ffd866] pb-2">
            <PixelIconCanvas icon="star" pixelSize={2} />
            <h2 className="text-lg sm:text-xl text-[#ffd866]">
              {sceneStep === 'glow'
                ? `${partner.name}のようすが…！`
                : `進化！「${toForm.name}」誕生！`}
            </h2>
            <PixelIconCanvas icon="star" pixelSize={2} />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 overflow-y-auto">
            {sceneStep === 'glow' ? (
              <div className="flex flex-col items-center gap-4 py-6">
                <div
                  className={`p-6 border-4 transition-colors ${
                    pulseTick === 0
                      ? 'bg-[#384d30] border-[#ffd866]'
                      : 'bg-[#fff2b8] border-[#ffffff]'
                  }`}
                >
                  <PartnerSpriteCanvas
                    formId={pulseTick === 0 ? event.fromForm : event.toForm}
                    bodyColor={partner.bodyColor}
                    bodyShape={partner.bodyShape}
                    pattern={partner.pattern}
                    pose="happy1"
                    silhouette={pulseTick === 1}
                    pixelSize={4}
                  />
                </div>
                <p className="font-pixel text-base sm:text-lg text-[#ffd866]">
                  まばゆい光が {partner.name} を包みこむ…！
                </p>
              </div>
            ) : (
              <>
                <div className="bg-[#384d30] border-4 border-[#ffd866] p-4 shadow-[0_0_24px_rgba(255,216,102,0.4)]">
                  <PartnerSpriteCanvas
                    formId={event.toForm}
                    bodyColor={partner.bodyColor}
                    bodyShape={partner.bodyShape}
                    pattern={partner.pattern}
                    pose="happy1"
                    pixelSize={4}
                  />
                </div>

                <div className="space-y-1">
                  <div className="font-pixel text-xl text-[#ffd866]">
                    {toMeta.label}「{toForm.name}」
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#c5e8a2]">
                    {toForm.role}
                  </div>
                </div>

                <div className="w-full rpg-subbox p-3 space-y-1.5 text-xs sm:text-sm text-left">
                  <div className="flex justify-between tabular-nums">
                    <span className="text-[#cfc5b0]">パラメータ上限</span>
                    <span className="font-bold text-[#9be880]">
                      {event.oldCap} → {event.newCap}
                    </span>
                  </div>
                  {event.learnedSkillName && (
                    <div className="flex justify-between">
                      <span className="text-[#cfc5b0]">新しいとくぎ</span>
                      <span className="font-bold text-[#ffd866]">
                        {event.learnedSkillName}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#cfc5b0]">得意な大会</span>
                    <span className="font-bold text-[#8fd2ff]">
                      {toForm.tournamentStrength}
                    </span>
                  </div>
                  <div className="text-xs text-[#ffb8cb] font-bold pt-1 border-t border-[#423b30]">
                    進化ボーナス：きずな +15 · 機嫌 +20（思い出に記録されました：{event.memory.dateLabel}）
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={sceneStep === 'glow'}
            onClick={() => {
              retroSfx.select();
              onConfirm();
            }}
            className="w-full min-h-[46px] text-base rpg-btn-primary shrink-0"
          >
            {sceneStep === 'glow' ? '進化中…' : '新たな姿で牧場へもどる！'}
          </button>
        </div>
      </div>
    );
  }

  // Standard baby -> child growth modal
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2.5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="パートナー成長イベント"
    >
      <div className="w-full max-w-[420px] max-h-[88dvh] rpg-window p-4 flex flex-col gap-3 overflow-hidden text-center">
        <div className="shrink-0 flex items-center justify-center gap-2 border-b-2 border-[#6e6450] pb-2">
          <PixelIconCanvas icon="star" pixelSize={2} />
          <h2 className="text-lg sm:text-xl text-[#ffd866]">
            {partner.name}が成長した！
          </h2>
          <PixelIconCanvas icon="star" pixelSize={2} />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
          <div className="rpg-subbox p-3 flex items-center justify-center gap-4">
            <div className="flex flex-col items-center gap-1 opacity-80">
              <div className="bg-[#384d30] border border-[#6e6450] p-1.5">
                <PartnerSpriteCanvas
                  formId={event.fromForm}
                  bodyColor={partner.bodyColor}
                  bodyShape={partner.bodyShape}
                  pattern={partner.pattern}
                  pose="walk1"
                  pixelSize={2}
                />
              </div>
              <span className="text-xs text-[#cfc5b0]">{fromMeta.label}</span>
            </div>

            <span className="font-pixel text-2xl text-[#ffd866]">▶</span>

            <div className="flex flex-col items-center gap-1">
              <div className="bg-[#384d30] border-2 border-[#ffd866] p-2">
                <PartnerSpriteCanvas
                  formId={event.toForm}
                  bodyColor={partner.bodyColor}
                  bodyShape={partner.bodyShape}
                  pattern={partner.pattern}
                  pose="happy1"
                  pixelSize={3}
                />
              </div>
              <span className="text-sm font-bold text-[#ffd866]">
                {toMeta.label}
              </span>
            </div>
          </div>

          <div className="rpg-subbox p-3 space-y-1.5 text-sm">
            <div className="font-bold text-[#9be880] tabular-nums">
              パラメータ上限：{event.oldCap} → {event.newCap} にアップ！
            </div>
            <div className="text-xs text-[#ffd866] font-bold">
              「進化」画面で青年期への進化候補＆目標設定が解放されました！
            </div>
            <div className="text-xs text-[#cfc5b0] pt-1 border-t border-[#423b30]">
              思い出に記録されました（{event.memory.dateLabel}）
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            retroSfx.select();
            onConfirm();
          }}
          className="w-full min-h-[46px] text-base rpg-btn-primary shrink-0"
        >
          おめでとう！牧場にもどる
        </button>
      </div>
    </div>
  );
}
