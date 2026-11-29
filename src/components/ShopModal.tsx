import { useState } from 'react';
import { PARTNER_ACCESSORIES, RANCH_DECORATIONS } from '../data/customization';
import type { AccessoryId, DecorationId, Partner } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface ShopModalProps {
  partner: Partner;
  coins: number;
  ownedDecorations: DecorationId[];
  placedDecorations: DecorationId[];
  ownedAccessories: AccessoryId[];
  onBuyDecoration: (id: DecorationId) => void;
  onToggleDecoration: (id: DecorationId) => void;
  onBuyAccessory: (id: AccessoryId) => void;
  onEquipAccessory: (id: AccessoryId | null) => void;
  onClose: () => void;
}

export function ShopModal({
  partner,
  coins,
  ownedDecorations,
  placedDecorations,
  ownedAccessories,
  onBuyDecoration,
  onToggleDecoration,
  onBuyAccessory,
  onEquipAccessory,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<'accessory' | 'decoration'>('accessory');

  const ownedDecoSet = new Set(ownedDecorations);
  const placedDecoSet = new Set(placedDecorations);
  const ownedAccSet = new Set(ownedAccessories);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="飾り・おしゃれショップ"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="shop" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              飾り・おしゃれショップ
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-bold text-[#ffd866] tabular-nums">
              {coins}G
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap"
            >
              閉じる
            </button>
          </div>
        </div>

        {/* Cosmetic-only note */}
        <div className="shrink-0 bg-[#24211b] border border-[#6e6450] px-2.5 py-1.5 text-xs text-[#e8dfca]">
          飾りと装備品は<strong>見た目と機嫌アップ専用</strong>です（戦闘パラメータには影響しません）。おさんぽで見つかることもあります！
        </div>

        {/* Live Partner Preview when editing accessories */}
        {tab === 'accessory' && (
          <div className="shrink-0 rpg-subbox px-3 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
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
              <div className="min-w-0 text-xs">
                <div className="font-pixel text-sm text-[#fffbf0] truncate">
                  {partner.name}の装備中
                </div>
                <div className="text-[#ffd866] font-bold">
                  {partner.equippedAccessory
                    ? PARTNER_ACCESSORIES.find((a) => a.id === partner.equippedAccessory)?.name
                    : 'なし（すがお）'}
                </div>
              </div>
            </div>
            {partner.equippedAccessory && (
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  onEquipAccessory(null);
                }}
                className="min-h-[34px] px-2.5 text-xs rpg-btn whitespace-nowrap shrink-0"
              >
                はずす
              </button>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('accessory');
            }}
            className={`min-h-[38px] text-xs sm:text-sm ${
              tab === 'accessory' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            装備品（{ownedAccessories.length}/{PARTNER_ACCESSORIES.length}）
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('decoration');
            }}
            className={`min-h-[38px] text-xs sm:text-sm ${
              tab === 'decoration' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            牧場の飾り（{ownedDecorations.length}/{RANCH_DECORATIONS.length}）
          </button>
        </div>

        {/* Item List */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          {tab === 'accessory'
            ? PARTNER_ACCESSORIES.map((acc) => {
                const owned = ownedAccSet.has(acc.id);
                const equipped = partner.equippedAccessory === acc.id;
                const canAfford = coins >= acc.price;

                return (
                  <div
                    key={acc.id}
                    className={`p-2.5 border-2 flex items-center justify-between gap-2.5 ${
                      equipped
                        ? 'bg-[#362c1e] border-[#ffd866]'
                        : owned
                          ? 'bg-[#253022] border-[#799e63]'
                          : 'bg-[#221f1a] border-[#6e6450]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="bg-[#384d30] border border-[#6e6450] p-0.5 shrink-0">
                        <PartnerSpriteCanvas
                          formId={partner.formId}
                          bodyColor={partner.bodyColor}
                          bodyShape={partner.bodyShape}
                          pattern={partner.pattern}
                          accessoryId={acc.id}
                          pose="walk1"
                          pixelSize={2}
                          className="w-12 h-12"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#fffbf0] flex items-center gap-1.5 flex-wrap">
                          <span>{acc.name}</span>
                          {equipped && (
                            <span className="text-xs text-[#ffd866]">★装備中</span>
                          )}
                        </div>
                        <p className="text-xs text-[#dcd2bc] leading-snug mt-0.5">
                          {acc.description}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            retroSfx.select();
                            onEquipAccessory(equipped ? null : acc.id);
                          }}
                          className={`min-h-[38px] px-3 text-xs whitespace-nowrap ${
                            equipped ? 'rpg-btn' : 'rpg-btn-primary'
                          }`}
                        >
                          {equipped ? 'はずす' : 'つける'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            retroSfx.trainDone();
                            onBuyAccessory(acc.id);
                          }}
                          className={`min-h-[38px] px-3 text-xs whitespace-nowrap tabular-nums ${
                            canAfford ? 'rpg-btn-amber' : 'rpg-btn'
                          }`}
                        >
                          {acc.price}G
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            : RANCH_DECORATIONS.map((deco) => {
                const owned = ownedDecoSet.has(deco.id);
                const placed = placedDecoSet.has(deco.id);
                const canAfford = coins >= deco.price;

                return (
                  <div
                    key={deco.id}
                    className={`p-2.5 border-2 flex items-center justify-between gap-2.5 ${
                      placed
                        ? 'bg-[#253022] border-[#85db72]'
                        : owned
                          ? 'bg-[#2a261f] border-[#8c7f67]'
                          : 'bg-[#221f1a] border-[#6e6450]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-sm font-bold text-[#fffbf0] flex items-center gap-1.5 flex-wrap">
                        <span>{deco.name}</span>
                        {placed && (
                          <span className="text-xs text-[#9be880]">★牧場に配置中</span>
                        )}
                      </div>
                      <p className="text-xs text-[#dcd2bc] leading-snug">
                        {deco.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            retroSfx.select();
                            onToggleDecoration(deco.id);
                          }}
                          className={`min-h-[38px] px-3 text-xs whitespace-nowrap ${
                            placed ? 'rpg-btn' : 'rpg-btn-primary'
                          }`}
                        >
                          {placed ? 'しまっておく' : '牧場に置く'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            retroSfx.trainDone();
                            onBuyDecoration(deco.id);
                          }}
                          className={`min-h-[38px] px-3 text-xs whitespace-nowrap tabular-nums ${
                            canAfford ? 'rpg-btn-amber' : 'rpg-btn'
                          }`}
                        >
                          {deco.price}G
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}
