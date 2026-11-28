import { useState } from 'react';
import {
  BASE_SPECIES_LIST,
  BASIC_SHOP_PRICES,
  EGG_SHOP_PRICE,
  ELEMENT_LABELS,
  getShopPrice,
  HYBRID_SPECIES_LIST,
  RARE_HYBRID_SHOP_PRICE,
  SPECIES_META,
  STAT_LIST,
} from '../data/gameData';
import { SPECIES_SPRITES } from '../data/sprites';
import type { Monster, ShopTier, SpeciesId } from '../types/game';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface EggShopModalProps {
  gold: number;
  fame: number;
  eggShopUnlocked: boolean;
  monsters: Monster[];
  maxMonsters: number;
  onBuyMonster: (
    species: SpeciesId,
    tier: ShopTier,
    customName: string
  ) => Monster | null;
  onClose: () => void;
}

type ShopMainTab = 'basic' | 'upper';
type UpperSubTab = 'shiny_egg' | 'rare_hybrid';

export function EggShopModal({
  gold,
  fame,
  eggShopUnlocked,
  monsters,
  maxMonsters,
  onBuyMonster,
  onClose,
}: EggShopModalProps) {
  const [mainTab, setMainTab] = useState<ShopMainTab>('basic');
  const [upperSubTab, setUpperSubTab] = useState<UpperSubTab>('shiny_egg');
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesId>(
    BASE_SPECIES_LIST[0]
  );
  const [customName, setCustomName] = useState<string>('');
  const [purchasedMonster, setPurchasedMonster] = useState<Monster | null>(
    null
  );
  const [purchasedTier, setPurchasedTier] = useState<ShopTier>('basic');

  const activeTier: ShopTier = mainTab === 'basic' ? 'basic' : upperSubTab;
  const visibleSpecies: SpeciesId[] =
    activeTier === 'rare_hybrid' ? HYBRID_SPECIES_LIST : BASE_SPECIES_LIST;

  const effectiveSelectedSpecies: SpeciesId = visibleSpecies.includes(
    selectedSpecies
  )
    ? selectedSpecies
    : visibleSpecies[0];

  const currentPrice = getShopPrice(effectiveSelectedSpecies, activeTier);
  const isFull = monsters.length >= maxMonsters;
  const isUpperLocked = mainTab === 'upper' && !eggShopUnlocked;
  const canAfford = gold >= currentPrice;
  const canBuy = !isFull && !isUpperLocked && canAfford;

  const handleSwitchMainTab = (tab: ShopMainTab) => {
    retroSfx.select();
    setMainTab(tab);
    if (tab === 'basic') {
      setSelectedSpecies(BASE_SPECIES_LIST[0]);
    } else if (upperSubTab === 'rare_hybrid') {
      setSelectedSpecies(HYBRID_SPECIES_LIST[0]);
    } else {
      setSelectedSpecies(BASE_SPECIES_LIST[0]);
    }
  };

  const handleSwitchUpperSubTab = (sub: UpperSubTab) => {
    retroSfx.select();
    setUpperSubTab(sub);
    setSelectedSpecies(
      sub === 'rare_hybrid' ? HYBRID_SPECIES_LIST[0] : BASE_SPECIES_LIST[0]
    );
  };

  const handleBuy = () => {
    if (!canBuy) return;
    const bought = onBuyMonster(
      effectiveSelectedSpecies,
      activeTier,
      customName
    );
    if (bought) {
      retroSfx.trainDone();
      setPurchasedTier(activeTier);
      setPurchasedMonster(bought);
      setCustomName('');
    }
  };

  const lowestPrice = Math.min(...Object.values(BASIC_SHOP_PRICES));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="モンスターショップ"
    >
      <div className="w-full max-w-4xl rpg-window p-4 sm:p-6 my-auto flex flex-col gap-4 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PixelIconCanvas icon={mainTab === 'upper' ? 'egg' : 'coin'} pixelSize={3} />
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl text-[#ffd866]">
                モンスターショップ
              </h2>
              <p className="text-sm text-[#efe8d8]">
                資金で新しいモンスターを牧場に迎えられます（現在{' '}
                <strong className="text-base text-[#ffd866] tabular-nums">
                  {monsters.length}/{maxMonsters}体
                </strong>{' '}
                · 所持金{' '}
                <strong className="text-base text-[#ffd866] tabular-nums">
                  {gold}G
                </strong>
                ）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-1.5 text-sm rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        {purchasedMonster ? (
          <div className="space-y-4">
            <div className="border-3 border-[#4a3826] bg-[#5c734c] py-5 px-4 flex flex-col items-center gap-3 text-center shadow-[inset_0_-8px_0_0_#4a5e3c]">
              <p className="text-sm sm:text-base font-bold text-[#1a140a] bg-[#fcfaf2] px-4 py-1 border-2 border-[#1a140a]">
                {purchasedTier === 'shiny_egg'
                  ? '特別たまごから新しいモンスターがかえりました！'
                  : purchasedTier === 'rare_hybrid'
                    ? 'レアな混合種が牧場の仲間に加わりました！'
                    : '新しいモンスターが牧場の仲間に加わりました！'}
              </p>
              <MonsterSpriteCanvas
                species={purchasedMonster.species}
                isVariant={purchasedMonster.isVariant}
                pose="train1"
                animate
                pixelSize={3}
              />
              <div className="bg-[#24211b] border-2 border-[#ffd866] px-4 py-2 space-y-1">
                <div className="font-pixel text-xl sm:text-2xl text-[#ffd866]">
                  {purchasedMonster.name}
                </div>
                <div className="text-sm font-bold text-[#fffbf0] flex flex-wrap items-center justify-center gap-x-2">
                  <span>{SPECIES_META[purchasedMonster.species].name}</span>
                  {SPECIES_META[purchasedMonster.species].isHybrid && (
                    <span className="text-[#8ce6ff]">· 混合種</span>
                  )}
                  {purchasedMonster.isVariant && (
                    <span className="text-[#ffd866]">
                      · 色違い(
                      {SPECIES_SPRITES[purchasedMonster.species].variantLabel})
                    </span>
                  )}
                  <span>· 現役期間 {purchasedMonster.careerLength}季</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {monsters.length < maxMonsters && gold >= lowestPrice && (
                <button
                  type="button"
                  onClick={() => {
                    retroSfx.select();
                    setPurchasedMonster(null);
                  }}
                  className="min-h-[46px] px-5 py-2 text-sm sm:text-base rpg-btn whitespace-nowrap"
                >
                  続けて購入する
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-7 py-2 text-base rpg-btn-primary whitespace-nowrap"
              >
                牧場へ戻る
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Main Shop Tabs */}
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="ショップカテゴリ">
              <button
                type="button"
                role="tab"
                aria-selected={mainTab === 'basic'}
                onClick={() => handleSwitchMainTab('basic')}
                className={`min-h-[46px] px-3 py-2 text-sm sm:text-base font-bold flex items-center justify-center gap-2 whitespace-nowrap ${
                  mainTab === 'basic' ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                <PixelIconCanvas icon="coin" pixelSize={2} />
                <span>基本種モンスター</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mainTab === 'upper'}
                onClick={() => handleSwitchMainTab('upper')}
                className={`min-h-[46px] px-3 py-2 text-sm sm:text-base font-bold flex items-center justify-center gap-2 whitespace-nowrap ${
                  mainTab === 'upper' ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                <PixelIconCanvas icon="egg" pixelSize={2} />
                <span>
                  {eggShopUnlocked
                    ? '卵ショップ・レア種 ★'
                    : '卵ショップ（名声10）'}
                </span>
              </button>
            </div>

            {isFull && (
              <div className="rpg-subbox p-3.5 border-[#e66c57] text-sm sm:text-base font-bold text-[#ff9482]">
                飼育上限（{monsters.length}/{maxMonsters}
                体）に達しているため、これ以上モンスターを購入できません。
              </div>
            )}

            {isUpperLocked ? (
              <div className="rpg-subbox p-5 space-y-3 text-center">
                <div className="flex justify-center">
                  <PixelIconCanvas icon="egg" pixelSize={4} />
                </div>
                <h3 className="text-lg sm:text-xl text-[#ffd866]">
                  上位商品「卵ショップ」は名声10で解放されます
                </h3>
                <p className="text-sm sm:text-base text-[#efe8d8] max-w-xl mx-auto leading-relaxed">
                  大会で3位以内に入賞して名声を貯めると、色違いが生まれやすい「特別たまご」や、通常は配合でしか出会えない「レア混合種」がショップに並びます。
                </p>
                <p className="text-base font-bold text-[#9be880] tabular-nums">
                  現在の名声：{fame} / 10
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchMainTab('basic')}
                    className="min-h-[44px] px-5 py-2 text-sm sm:text-base rpg-btn-primary"
                  >
                    基本種モンスターを見る
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Upper Tier Sub-Selector */}
                {mainTab === 'upper' && (
                  <div className="rpg-subbox p-3 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSwitchUpperSubTab('shiny_egg')}
                        className={`min-h-[46px] px-3 py-2 text-left text-sm font-bold flex items-center justify-between gap-2 ${
                          upperSubTab === 'shiny_egg'
                            ? 'rpg-btn-active'
                            : 'rpg-btn'
                        }`}
                      >
                        <span>特別たまご（色違い確率UP・能力+2）</span>
                        <span className="text-base tabular-nums shrink-0">
                          {EGG_SHOP_PRICE}G
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchUpperSubTab('rare_hybrid')}
                        className={`min-h-[46px] px-3 py-2 text-left text-sm font-bold flex items-center justify-between gap-2 ${
                          upperSubTab === 'rare_hybrid'
                            ? 'rpg-btn-active'
                            : 'rpg-btn'
                        }`}
                      >
                        <span>レア混合種（二属性・色違いチャンス）</span>
                        <span className="text-base tabular-nums shrink-0">
                          {RARE_HYBRID_SHOP_PRICE}G
                        </span>
                      </button>
                    </div>
                    <p className="text-sm text-[#efe8d8]">
                      {upperSubTab === 'shiny_egg'
                        ? '★ 基本種8種の特別なたまごです。色違いが生まれる確率が大きく上がり、初期能力も少し高めです。'
                        : '★ 2つの属性をあわせ持つレアな混合種10種から直接選べます。まれに色違いも誕生します。'}
                    </p>
                  </div>
                )}

                {/* Species Selector Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[42vh] overflow-y-auto pr-1">
                  {visibleSpecies.map((spId) => {
                    const meta = SPECIES_META[spId];
                    const selected = effectiveSelectedSpecies === spId;
                    const price = getShopPrice(spId, activeTier);
                    const attrText = meta.secondaryAttribute
                      ? `${ELEMENT_LABELS[meta.attribute]}×${ELEMENT_LABELS[meta.secondaryAttribute]}属性`
                      : `${ELEMENT_LABELS[meta.attribute]}属性`;
                    const affordableItem = gold >= price;
                    return (
                      <button
                        key={spId}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setSelectedSpecies(spId);
                        }}
                        className={`p-3 text-left flex items-start gap-3 ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        <div className="w-16 h-16 bg-[#4f6341] border-2 border-[#6e6450] flex items-center justify-center shrink-0">
                          <MonsterSpriteCanvas
                            species={spId}
                            isVariant={false}
                            pose="walk1"
                            animate={selected}
                            pixelSize={2}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-base font-bold truncate">
                              {meta.name}
                            </span>
                            <span
                              className={`text-base font-bold tabular-nums shrink-0 ${
                                selected
                                  ? 'text-[#1f180b]'
                                  : affordableItem
                                    ? 'text-[#ffd866]'
                                    : 'text-[#ff9482]'
                              }`}
                            >
                              {price}G
                            </span>
                          </div>
                          <div
                            className={`text-sm font-bold ${
                              selected ? 'text-[#241b0c]' : 'text-[#8ce6ff]'
                            }`}
                          >
                            {attrText}
                          </div>
                          <p
                            className={`text-sm font-normal leading-snug ${
                              selected ? 'text-[#1f180b]' : 'text-[#efe8d8]'
                            }`}
                          >
                            {meta.description}
                          </p>
                          <div
                            className={`flex flex-wrap gap-x-2.5 gap-y-0.5 text-sm font-normal tabular-nums ${
                              selected ? 'text-[#241b0c]' : 'text-[#dcd3bc]'
                            }`}
                          >
                            {STAT_LIST.map((s) => (
                              <span key={s.key}>
                                {s.shortLabel}:
                                <strong className="font-bold">
                                  {meta.baseStats[s.key]}
                                </strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Naming */}
                <div className="rpg-subbox p-3.5 space-y-1.5">
                  <label
                    htmlFor="shop-monster-name"
                    className="block text-sm font-bold text-[#fffbf0]"
                  >
                    迎えるモンスターの名前（任意・空欄なら自動で名前が付きます）
                  </label>
                  <input
                    id="shop-monster-name"
                    type="text"
                    maxLength={12}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={`例：${SPECIES_META[effectiveSelectedSpecies].name}まる（空欄でもOK）`}
                    className="w-full min-h-[46px] px-3 py-2 bg-[#12100d] border-2 border-[#8a7e68] text-base text-[#fffbf0] placeholder-[#a89f8d] focus:outline-none focus:border-[#ffd866]"
                  />
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-base font-bold tabular-nums">
                    <PixelIconCanvas icon="coin" pixelSize={2} />
                    <span
                      className={
                        !canAfford || isFull
                          ? 'text-[#ff9482]'
                          : 'text-[#ffd866]'
                      }
                    >
                      所持金 {gold}G ／ 価格 {currentPrice}G（牧場{' '}
                      {monsters.length}/{maxMonsters}体）
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={handleBuy}
                    className="w-full sm:w-auto min-h-[50px] px-7 py-2.5 text-base rpg-btn-primary whitespace-nowrap"
                  >
                    {isFull
                      ? '牧場が満杯のため購入不可'
                      : activeTier === 'shiny_egg'
                        ? `${SPECIES_META[effectiveSelectedSpecies].name}の特別たまごを購入（${currentPrice}G）`
                        : `${SPECIES_META[effectiveSelectedSpecies].name}を購入（${currentPrice}G）`}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
