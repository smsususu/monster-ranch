import { useState } from 'react';
import {
  EQUIPMENT_MAX_LEVEL,
  EQUIPMENT_UPGRADE_COSTS,
  FEED_OPTIONS,
  PLAY_OPTIONS,
  STAGE_META,
  STAT_COLORS,
  STAT_LABELS,
  TRAINING_MENUS,
} from '../data/gameData';
import type {
  EquipmentLevels,
  FeedId,
  Partner,
  PlayId,
  StatKey,
} from '../types/game';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface FeedSheetModalProps {
  partner: Partner;
  coins: number;
  onFeed: (feedId: FeedId) => void;
  onClose: () => void;
}

export function FeedSheetModal({
  partner,
  coins,
  onFeed,
  onClose,
}: FeedSheetModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="餌をえらぶ"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="feed_meat" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              餌をえらぶ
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

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          <div className="text-xs text-[#e0d6bf] flex items-center justify-between px-1">
            <span>
              現在の空腹（満腹度）：<strong className="text-[#fffbf0] tabular-nums">{Math.round(partner.hunger)} / 100</strong>
            </span>
            <span className="text-[#ff96c5] font-bold">
              ★好き：{FEED_OPTIONS.find((f) => f.id === partner.favoriteFeed)?.shortName}
            </span>
          </div>

          {FEED_OPTIONS.map((feed) => {
            const isFav = partner.favoriteFeed === feed.id;
            const canAfford = coins >= feed.cost;
            const statParts = (
              Object.entries(feed.statBoost) as [StatKey, number][]
            ).map(([k, v]) => `${STAT_LABELS[k]}+${v}`);

            return (
              <button
                key={feed.id}
                type="button"
                disabled={!canAfford}
                onClick={() => onFeed(feed.id)}
                className={`w-full text-left p-2.5 flex items-center justify-between gap-2.5 border-2 transition-colors ${
                  !canAfford
                    ? 'bg-[#211e1a] border-[#524b3f] opacity-65'
                    : isFav
                      ? 'bg-[#362c1e] border-[#ffd866] hover:bg-[#453826]'
                      : 'bg-[#2a261f] border-[#8c7f67] hover:bg-[#38332a]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 bg-[#1a1814] border border-[#6e6450] flex items-center justify-center shrink-0">
                    <PixelIconCanvas icon={feed.icon} pixelSize={3} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm sm:text-base font-bold text-[#fffbf0]">
                        {feed.name}
                      </span>
                      {isFav && (
                        <span className="text-xs font-bold text-[#ff96c5]">
                          ★だいすき！
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#dcd2bc] mt-0.5">
                      おなか+{feed.hungerGain} · {statParts.join(' ')}
                      {isFav ? ' · 機嫌&絆ボーナス' : ''}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm sm:text-base font-bold text-[#ffd866] tabular-nums">
                    {feed.cost === 0 ? '無料' : `${feed.cost}G`}
                  </div>
                  {!canAfford && (
                    <div className="text-xs text-[#ff9482]">資金不足</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface TrainSheetModalProps {
  partner: Partner;
  coins: number;
  equipment: EquipmentLevels;
  onTrain: (stat: StatKey) => void;
  onUpgradeEquipment: (stat: StatKey) => void;
  onClose: () => void;
}

export function TrainSheetModal({
  partner,
  coins,
  equipment,
  onTrain,
  onUpgradeEquipment,
  onClose,
}: TrainSheetModalProps) {
  const [tab, setTab] = useState<'menu' | 'gear'>('menu');
  const stageMeta = STAGE_META[partner.stage];
  const cap = stageMeta.statCap;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="訓練メニューと訓練器具"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="train" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              訓練・訓練器具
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

        {/* Interactive Tabs */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('menu');
            }}
            className={`min-h-[38px] text-xs sm:text-sm ${
              tab === 'menu' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            訓練をはじめる
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('gear');
            }}
            className={`min-h-[38px] text-xs sm:text-sm ${
              tab === 'gear' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            訓練器具をそろえる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          {tab === 'menu' ? (
            <>
              <div className="text-xs text-[#e0d6bf] flex items-center justify-between px-1">
                <span>
                  {stageMeta.label}の上限：<strong className="text-[#ffd866] tabular-nums">{cap}</strong>
                </span>
                <span>
                  疲労：<strong className="text-[#fffbf0] tabular-nums">{Math.round(partner.fatigue)} / 100</strong>
                </span>
              </div>

              {TRAINING_MENUS.map((menu) => {
                const currentVal = Math.round(partner.stats[menu.stat]);
                const isMaxed = currentVal >= cap;
                const isDisliked = partner.dislikedTraining === menu.stat;
                const gearLv = equipment[menu.stat] ?? 0;
                const expectedGain = Math.max(
                  1,
                  Math.round((menu.baseGain + gearLv * 2) * (isDisliked ? 0.7 : 1))
                );

                return (
                  <button
                    key={menu.stat}
                    type="button"
                    onClick={() => onTrain(menu.stat)}
                    className={`w-full text-left p-2.5 flex items-center justify-between gap-2 border-2 transition-colors ${
                      isDisliked
                        ? 'bg-[#2e2321] border-[#a86b5e] hover:bg-[#3d2d2a]'
                        : 'bg-[#2a261f] border-[#8c7f67] hover:bg-[#38332a]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-sm sm:text-base font-bold"
                          style={{ color: STAT_COLORS[menu.stat] }}
                        >
                          {STAT_LABELS[menu.stat]}
                        </span>
                        <span className="text-xs text-[#f2ead8]">{menu.name}</span>
                        {gearLv > 0 && (
                          <span className="text-xs font-bold text-[#ffd866]">
                            器具Lv{gearLv}
                          </span>
                        )}
                        {isDisliked && (
                          <span className="text-xs font-bold text-[#ff9b85]">
                            ※苦手
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#dcd2bc] mt-0.5 tabular-nums">
                        {isMaxed
                          ? `現在上限（成長ポイント+12は獲得）`
                          : `目安 +${expectedGain} · 疲労+${menu.fatigueCost}`}
                        {isDisliked ? ' · 機嫌少しダウン' : ''}
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <div className="text-base font-bold text-[#fffbf0]">
                        {currentVal}
                        <span className="text-xs text-[#b5aa94]">/{cap}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <p className="text-xs text-[#e0d6bf] px-1">
                コインで訓練器具を強化すると、対応する訓練の伸び（+2/Lv）がずっと増えます。
              </p>
              {TRAINING_MENUS.map((menu) => {
                const lv = equipment[menu.stat] ?? 0;
                const isMax = lv >= EQUIPMENT_MAX_LEVEL;
                const cost = isMax ? 0 : EQUIPMENT_UPGRADE_COSTS[lv];
                const canBuy = !isMax && coins >= cost;

                return (
                  <div
                    key={menu.stat}
                    className="rpg-subbox p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-sm font-bold"
                          style={{ color: STAT_COLORS[menu.stat] }}
                        >
                          {menu.gearName}
                        </span>
                        <span className="text-xs font-bold text-[#ffd866] tabular-nums">
                          Lv{lv} / {EQUIPMENT_MAX_LEVEL}
                        </span>
                      </div>
                      <div className="text-xs text-[#dcd2bc] mt-0.5">
                        {STAT_LABELS[menu.stat]}訓練の伸び：現在 +{lv * 2}
                        {!isMax ? ` → 次 +${(lv + 1) * 2}` : '（最大強化！）'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onUpgradeEquipment(menu.stat)}
                      className={`min-h-[40px] px-3 py-1 text-xs sm:text-sm shrink-0 whitespace-nowrap tabular-nums ${
                        isMax
                          ? 'rpg-btn'
                          : canBuy
                            ? 'rpg-btn-amber'
                            : 'rpg-btn'
                      }`}
                    >
                      {isMax ? '最大' : `${cost}Gで強化`}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface PlaySheetModalProps {
  partner: Partner;
  onPlay: (playId: PlayId) => void;
  onClose: () => void;
}

export function PlaySheetModal({ partner, onPlay, onClose }: PlaySheetModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="遊びをえらぶ"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2">
            <PixelIconCanvas icon="play" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866]">遊びをえらぶ</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap"
          >
            閉じる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          <div className="text-xs text-[#e0d6bf] flex items-center justify-between px-1">
            <span>
              現在の機嫌：<strong className="text-[#fffbf0] tabular-nums">{Math.round(partner.mood)} / 100</strong>
            </span>
            <span className="text-[#ffd866] font-bold">
              ★好き：{PLAY_OPTIONS.find((p) => p.id === partner.favoritePlay)?.name}
            </span>
          </div>

          {PLAY_OPTIONS.map((play) => {
            const isFav = partner.favoritePlay === play.id;
            const statParts = (
              Object.entries(play.statBoost) as [StatKey, number][]
            ).map(([k, v]) => `${STAT_LABELS[k]}+${v}`);

            return (
              <button
                key={play.id}
                type="button"
                onClick={() => onPlay(play.id)}
                className={`w-full text-left p-3 flex items-center justify-between gap-2 border-2 transition-colors ${
                  isFav
                    ? 'bg-[#362c1e] border-[#ffd866] hover:bg-[#453826]'
                    : 'bg-[#2a261f] border-[#8c7f67] hover:bg-[#38332a]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-bold text-[#fffbf0]">
                      {play.name}
                    </span>
                    {isFav && (
                      <span className="text-xs font-bold text-[#ff96c5]">
                        ★お気に入り！絆ボーナス
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#dcd2bc] mt-0.5">
                    {play.description}
                  </p>
                  <div className="text-xs text-[#c5e8a2] mt-1 tabular-nums">
                    機嫌+{play.moodGain + (isFav ? 10 : 0)} · 絆+
                    {play.bondGain + (isFav ? 7 : 0)} · {statParts.join(' ')}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#ffd866]">
                  あそぶ ▶
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface CareSheetModalProps {
  partner: Partner;
  onWash: () => void;
  onCure: () => void;
  onClose: () => void;
}

export function CareSheetModal({
  partner,
  onWash,
  onCure,
  onClose,
}: CareSheetModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="お世話メニュー"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2">
            <PixelIconCanvas icon={partner.isSick ? 'medicine' : 'soap'} pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866]">お世話</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap"
          >
            閉じる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5">
          {/* Medicine Action (highlighted if sick) */}
          <button
            type="button"
            disabled={!partner.isSick}
            onClick={onCure}
            className={`w-full text-left p-3 flex items-center justify-between gap-3 border-2 ${
              partner.isSick
                ? 'bg-[#2a3b2a] border-[#ffd866] rpg-btn-guide'
                : 'bg-[#211e1a] border-[#524b3f] opacity-70'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 bg-[#1a1814] border border-[#6e6450] flex items-center justify-center shrink-0">
                <PixelIconCanvas icon="medicine" pixelSize={3} />
              </div>
              <div className="min-w-0">
                <div className="text-base font-bold text-[#fffbf0]">
                  くすりをあげる
                </div>
                <div className="text-xs text-[#dcd2bc]">
                  {partner.isSick
                    ? '病気を必ず治します（常備薬・無料）'
                    : 'いまは元気なので必要ありません'}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-[#9be880] shrink-0">
              {partner.isSick ? '治す ▶' : '元気'}
            </span>
          </button>

          {/* Wash Action */}
          <button
            type="button"
            onClick={onWash}
            className="w-full text-left p-3 flex items-center justify-between gap-3 border-2 bg-[#2a261f] border-[#8c7f67] hover:bg-[#38332a]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 bg-[#1a1814] border border-[#6e6450] flex items-center justify-center shrink-0">
                <PixelIconCanvas icon="soap" pixelSize={3} />
              </div>
              <div className="min-w-0">
                <div className="text-base font-bold text-[#fffbf0]">
                  からだをあらう
                </div>
                <div className="text-xs text-[#dcd2bc] tabular-nums">
                  清潔を大きく回復（現在 {Math.round(partner.cleanliness)} / 100）· 絆+3
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-[#8ee8ff] shrink-0">
              あらう ▶
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
