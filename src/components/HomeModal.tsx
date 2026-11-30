import { useState } from 'react';
import { PARTNER_FORMS, STAGE_META, getBondLevel } from '../data/gameData';
import type { Partner } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface HomeModalProps {
  partner: Partner;
  homePartners: Partner[];
  canSwitch: boolean;
  onArchiveAndHatchNew: () => void;
  onSwapWithHomePartner: (homePartnerId: string) => void;
  onOpenAlbum: () => void;
  onClose: () => void;
}

export function HomeModal({
  partner,
  homePartners,
  canSwitch,
  onArchiveAndHatchNew,
  onSwapWithHomePartner,
  onOpenAlbum,
  onClose,
}: HomeModalProps) {
  const [confirmArchive, setConfirmArchive] = useState(false);

  const isMature = partner.stage === 'mature';
  const curForm = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const curBondLv = getBondLevel(partner.bond);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="おうち（殿堂入り・入れ替え）"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="home" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              みんなのおうち（{homePartners.length}匹が待機中）
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onOpenAlbum();
              }}
              className="min-h-[34px] px-2.5 py-1 text-xs rpg-btn whitespace-nowrap"
            >
              集合写真
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[34px] px-3 py-1 text-xs rpg-btn whitespace-nowrap"
            >
              閉じる
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {/* Warm explanation (No goodbye / no retirement!) */}
          <div className="bg-[#253022] border border-[#729460] px-2.5 py-2 text-xs text-[#dff5d5] leading-relaxed">
            おうちの子はいつでも元気なまま待っています（状態は悪化しません）。牧場の奥を歩いたり、大会で応援に来てくれます。コストや回数制限なしでいつでもパートナーに戻せます。
          </div>

          {/* Current Partner Archive Box */}
          <div className="rpg-subbox p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#ffd866]">
                いま一緒にいるパートナー
              </span>
              <span className="text-xs text-[#c5e8a2] font-bold">
                {STAGE_META[partner.stage].label}·{curForm.name}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-[#384d30] border-2 border-[#8c7f67] p-1 shrink-0">
                <PartnerSpriteCanvas
                  formId={partner.formId}
                  bodyColor={partner.bodyColor}
                  bodyShape={partner.bodyShape}
                  pattern={partner.pattern}
                  accessoryId={partner.equippedAccessory}
                  pose="happy1"
                  pixelSize={2}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                <div className="font-pixel text-base text-[#fffbf0] truncate">
                  {partner.name}
                </div>
                <div className="text-[#ffb8cb] font-bold tabular-nums">
                  きずな {Math.round(partner.bond)}（絆Lv.{curBondLv.level}）
                </div>
                <div className="text-[#dcd2bc] tabular-nums">
                  思い出 {partner.memories.length}件 · 大会優勝{' '}
                  {partner.tournamentHistory.filter((h) => h.won).length}回
                </div>
              </div>
            </div>

            {isMature || homePartners.length > 0 ? (
              !confirmArchive ? (
                <button
                  type="button"
                  disabled={!canSwitch}
                  onClick={() => {
                    retroSfx.select();
                    setConfirmArchive(true);
                  }}
                  className="w-full min-h-[42px] text-sm rpg-btn-amber"
                >
                  {isMature
                    ? '殿堂入りしておうちへ迎え、新しいパートナーを作る'
                    : 'いまの子をおうちで待たせて、新しいパートナーを作る'}
                </button>
              ) : (
                <div className="bg-[#33271a] border-2 border-[#ffd866] p-2.5 space-y-2">
                  <p className="text-xs text-[#fff4d4] leading-relaxed">
                    <strong>{partner.name}</strong>の全記録（能力・絆・称号・思い出・大会履歴）をそのままおうちに保存して、新しいパートナーをカスタマイズして迎えます。いつでもまたパートナーに戻れます！
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmArchive(false)}
                      className="min-h-[38px] text-xs rpg-btn"
                    >
                      やめる
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isMature) retroSfx.growthUp();
                        else retroSfx.hatch();
                        setConfirmArchive(false);
                        onArchiveAndHatchNew();
                      }}
                      className="min-h-[38px] text-xs rpg-btn-primary"
                    >
                      {isMature ? '殿堂入りを確定する' : 'おうちへ迎えて作成へ'}
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="bg-[#1b1914] border border-[#5c5345] px-2.5 py-2 text-xs text-[#cfc5b0]">
                成熟段階まで育てると、この子を殿堂入りさせておうちへ迎え、新しいパートナーも育てられるようになります。
              </div>
            )}
          </div>

          {/* Archived / Home Partners List */}
          <div className="space-y-2">
            <h3 className="text-sm text-[#ffd866] px-0.5">
              おうちで待っている子たち（{homePartners.length}匹）
            </h3>

            {homePartners.length === 0 ? (
              <div className="rpg-subbox p-4 text-center text-xs text-[#cfc5b0] space-y-1">
                <p>まだおうちで待っている子はいません。</p>
                <p>パートナーが成熟期に到達すると、おうちへ迎えて新しい卵も育てられます。</p>
              </div>
            ) : (
              homePartners.map((hp) => {
                const form = PARTNER_FORMS[hp.formId] ?? PARTNER_FORMS.baby;
                const bondLv = getBondLevel(hp.bond);
                const wins = hp.tournamentHistory.filter((h) => h.won).length;
                return (
                  <div
                    key={hp.id}
                    className="rpg-subbox p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="bg-[#384d30] border border-[#8c7f67] p-1 shrink-0">
                        <PartnerSpriteCanvas
                          formId={hp.formId}
                          bodyColor={hp.bodyColor}
                          bodyShape={hp.bodyShape}
                          pattern={hp.pattern}
                          accessoryId={hp.equippedAccessory}
                          pose="walk1"
                          pixelSize={2}
                        />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-pixel text-sm text-[#fffbf0] truncate">
                            {hp.name}
                          </span>
                          <span className="text-xs font-bold text-[#ffd866]">
                            {STAGE_META[hp.stage].shortLabel}·{form.name}
                          </span>
                        </div>
                        <div className="text-xs text-[#c5e8a2] truncate">
                          {hp.isHallOfFame
                            ? hp.title ?? 'おうちの殿堂パートナー'
                            : 'おうちでお留守番中'}
                        </div>
                        <div className="text-xs text-[#dcd2bc] tabular-nums">
                          絆 {Math.round(hp.bond)}（Lv.{bondLv.level}） · 優勝 {wins}回 · 思い出{' '}
                          {hp.memories.length}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canSwitch}
                      onClick={() => {
                        retroSfx.select();
                        onSwapWithHomePartner(hp.id);
                      }}
                      className="min-h-[40px] px-2.5 py-1 text-xs rpg-btn-primary shrink-0 whitespace-nowrap"
                    >
                      パートナーに戻る
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
