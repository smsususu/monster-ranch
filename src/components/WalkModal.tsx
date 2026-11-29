import { memo, useEffect, useState } from 'react';
import type { Partner, WalkSessionState } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface WalkModalProps {
  partner: Partner;
  session: WalkSessionState;
  walkBestDepth: number;
  muted: boolean;
  onToggleMute: () => void;
  onStepForward: () => void;
  onReturnHome: () => void;
}

const WalkPartnerAvatar = memo(function WalkPartnerAvatar({
  partner,
}: {
  partner: Partner;
}) {
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setAnimTick((t) => (t + 1) % 2), 480);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="bg-[#2c3d25] border-2 border-[#ffd866] p-1 shrink-0">
      <PartnerSpriteCanvas
        formId={partner.formId}
        bodyColor={partner.bodyColor}
        bodyShape={partner.bodyShape}
        pattern={partner.pattern}
        accessoryId={partner.equippedAccessory}
        pose={animTick === 0 ? 'walk1' : 'walk2'}
        pixelSize={2}
      />
    </div>
  );
});

export const WalkModal = memo(function WalkModal({
  partner,
  session,
  walkBestDepth,
  muted,
  onToggleMute,
  onStepForward,
  onReturnHome,
}: WalkModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="おさんぽ探索"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="walk" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
                おさんぽ探索 · {session.areaName}
              </h2>
              <div className="text-xs text-[#c5e8a2] tabular-nums">
                最深記録：エリア{Math.max(walkBestDepth, session.depth)} · 終わりなき冒険
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[36px] px-2 py-1 text-xs flex items-center justify-center ${
                muted ? 'rpg-btn opacity-80' : 'rpg-btn'
              }`}
              aria-label={muted ? '音声ミュートを解除' : '音声をミュート'}
              aria-pressed={muted}
              title={muted ? '音声：OFF（クリックでON）' : '音声：ON（クリックでミュート）'}
            >
              <PixelIconCanvas icon={muted ? 'sound_off' : 'sound_on'} pixelSize={2} />
            </button>
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onReturnHome();
              }}
              className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
            >
              牧場へ戻る
            </button>
          </div>
        </div>

        {/* Walking Scenic Strip */}
        <div className="shrink-0 bg-[#3a4f31] border-2 border-[#7b6f59] p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <WalkPartnerAvatar partner={partner} />
            <div className="min-w-0 space-y-1 text-xs">
              <div className="font-pixel text-sm text-[#fffbf0] truncate">
                {partner.name}と探索中！
              </div>
              <div className="text-[#ffd866] font-bold tabular-nums">
                現在地：エリア{session.depth}（進むほど奥へ！）
              </div>
              <div className="text-[#e8dfca] tabular-nums">
                収穫：{session.totalCoinsFound}G · 勝利 {session.totalWins}回 · 習得特技{' '}
                {partner.learnedSkills?.length ?? 0}個
              </div>
            </div>
          </div>
        </div>

        {/* Exploration Log */}
        <div className="flex-1 min-h-0 overflow-y-auto rpg-subbox p-2.5 space-y-1.5 text-xs sm:text-sm">
          {session.logs.map((entry, idx) => (
            <div
              key={entry.id}
              className={`border-b border-[#3a342a] pb-1.5 last:border-b-0 ${
                idx === 0 ? 'text-[#fffbf0] font-bold' : 'text-[#dcd2bc]'
              }`}
            >
              <span className="text-[#ffd866] tabular-nums mr-1.5">
                [A{entry.depth}]
              </span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>

        {/* Hint & Controls */}
        <div className="shrink-0 space-y-1.5">
          <p className="text-xs text-[#cfc5b0] text-center">
            野良モンスターを倒すと、低確率で相手の特技を「見て覚える」ことがあります！
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onReturnHome();
              }}
              className="min-h-[46px] text-sm rpg-btn"
            >
              おさんぽを切り上げる
            </button>
            <button
              type="button"
              onClick={onStepForward}
              className="min-h-[46px] text-sm rpg-btn-primary rpg-btn-guide"
            >
              奥へすすむ ▶
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
