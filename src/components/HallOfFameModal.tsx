import { PARTNER_FORMS, STAGE_META, getBondLevel } from '../data/gameData';
import type { Partner } from '../types/game';
import { buildHallOfFameShareText, buildXShareUrl } from '../utils/share';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface HallOfFameModalProps {
  partner: Partner;
  onStartNewPartner: () => void;
  onStayInRanch: () => void;
}

export function HallOfFameModal({
  partner,
  onStartNewPartner,
  onStayInRanch,
}: HallOfFameModalProps) {
  const form = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const bondLv = getBondLevel(partner.bond);
  const wins = partner.tournamentHistory.filter((h) => h.won).length;
  const shareUrl = buildXShareUrl(buildHallOfFameShareText(partner.name));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#120f0b]/95 flex items-center justify-center p-3 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="殿堂入り完了"
    >
      <div className="w-full max-w-[440px] max-h-[90dvh] rpg-window p-4 flex flex-col gap-3 overflow-hidden text-center border-[#ffd866]">
        <div className="shrink-0 flex items-center justify-center gap-2 border-b-2 border-[#ffd866] pb-2">
          <PixelIconCanvas icon="home" pixelSize={3} />
          <h2 className="text-lg sm:text-xl text-[#ffd866]">殿堂入りおめでとう！</h2>
          <PixelIconCanvas icon="star" pixelSize={3} />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
          <div className="flex justify-center">
            <div className="bg-[#384d30] border-4 border-[#ffd866] p-4">
              <PartnerSpriteCanvas
                formId={partner.formId}
                bodyColor={partner.bodyColor}
                bodyShape={partner.bodyShape}
                pattern={partner.pattern}
                accessoryId={partner.equippedAccessory}
                pose="happy1"
                pixelSize={4}
              />
            </div>
          </div>

          <div className="rpg-subbox p-3 space-y-1.5 border-[#ffd866]">
            <div className="text-xs font-bold text-[#ffd866]">
              おうちへの引き継ぎが完了しました！
            </div>
            <div className="font-pixel text-lg text-[#fffbf0]">
              {partner.name}（{STAGE_META[partner.stage].shortLabel}·{form.name}）
            </div>
            <div className="text-xs font-bold text-[#c5e8a2]">
              称号：『{partner.title ?? 'おうちの殿堂パートナー'}』
            </div>
            <div className="text-xs text-[#ffb8cb] font-bold tabular-nums">
              きずな {Math.round(partner.bond)}（絆Lv.{bondLv.level}） · 大会優勝 {wins}回 · 思い出{' '}
              {partner.memories.length}件
            </div>
            <p className="text-xs text-[#e8dfca] leading-relaxed pt-1">
              {partner.name}の記録はすべておうちに刻まれました。これからも牧場の奥で元気に見守り、大会でも応援してくれます。
            </p>
          </div>
        </div>

        <div className="shrink-0 space-y-2">
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => retroSfx.select()}
            className="w-full min-h-[42px] px-3 py-2 text-sm font-bold bg-[#15181e] hover:bg-[#232934] border-2 border-[#a8b3c2] text-[#fffbf0] flex items-center justify-center gap-2 transition-colors"
          >
            <span aria-hidden="true" className="font-pixel text-base leading-none">
              𝕏
            </span>
            <span>結果をXでシェア</span>
          </a>

          <button
            type="button"
            onClick={() => {
              retroSfx.hatch();
              onStartNewPartner();
            }}
            className="w-full min-h-[46px] text-base rpg-btn-primary rpg-btn-guide"
          >
            新しいパートナーを作る
          </button>

          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              onStayInRanch();
            }}
            className="w-full min-h-[38px] text-xs rpg-btn"
          >
            もう少し{partner.name}と牧場にいる
          </button>
        </div>
      </div>
    </div>
  );
}
