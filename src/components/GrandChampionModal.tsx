import { GRAND_CHAMPION_TITLE, PARTNER_FORMS } from '../data/gameData';
import type { Partner } from '../types/game';
import { buildGrandPrixShareText, buildXShareUrl } from '../utils/share';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface GrandChampionModalProps {
  partner: Partner;
  clearedAt: string;
  onContinuePlaying: () => void;
}

export function GrandChampionModal({
  partner,
  clearedAt,
  onContinuePlaying,
}: GrandChampionModalProps) {
  const form = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const shareUrl = buildXShareUrl(buildGrandPrixShareText(partner.name));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#120f0b]/95 flex items-center justify-center p-3 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="グランドチャンピオン制覇"
    >
      <div className="w-full max-w-[440px] max-h-[90dvh] rpg-window p-4 flex flex-col gap-3 overflow-hidden text-center border-[#ffd866]">
        <div className="shrink-0 flex items-center justify-center gap-2 border-b-2 border-[#ffd866] pb-2">
          <PixelIconCanvas icon="crown" pixelSize={3} />
          <h2 className="text-lg sm:text-xl text-[#ffd866]">
            グランドチャンピオン制覇！
          </h2>
          <PixelIconCanvas icon="crown" pixelSize={3} />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3">
          <div className="flex justify-center">
            <div className="bg-[#384d30] border-4 border-[#ffd866] p-4">
              <PartnerSpriteCanvas
                formId={partner.formId}
                bodyColor={partner.bodyColor}
                bodyShape={partner.bodyShape}
                pattern={partner.pattern}
                pose="happy1"
                pixelSize={4}
              />
            </div>
          </div>

          <div className="rpg-subbox p-3 space-y-1.5 border-[#ffd866]">
            <div className="text-xs font-bold text-[#ffd866]">特別な称号を獲得！</div>
            <div className="font-pixel text-lg text-[#fffbf0]">
              『{GRAND_CHAMPION_TITLE}』
            </div>
            <p className="text-xs sm:text-sm text-[#e8dfca] leading-relaxed">
              {partner.name}（{form.name}）との深い絆で、全20大会の頂点に立ちました！
            </p>
            <div className="text-xs text-[#ffb8cb] font-bold tabular-nums">
              達成日：{clearedAt} · 現在のきずな：{Math.round(partner.bond)}
            </div>
          </div>

          <p className="text-xs text-[#cfc5b0]">
            ※ タイトル画面とパートナー詳細画面にクリア済み称号が表示されます。これからもずっと{partner.name}との牧場生活を楽しめます！
          </p>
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
              retroSfx.growthUp();
              onContinuePlaying();
            }}
            className="w-full min-h-[48px] text-base rpg-btn-primary rpg-btn-guide"
          >
            これからも牧場をつづける！
          </button>
        </div>
      </div>
    </div>
  );
}
