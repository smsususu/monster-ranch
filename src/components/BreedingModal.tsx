import { useState } from 'react';
import {
  BREED_COST,
  breedMonsters,
  ELEMENT_LABELS,
  getTotalPower,
  PERSONALITY_META,
  resolveOffspringSpeciesCandidates,
  SPECIES_META,
  STAT_LIST,
  TRAIT_META,
  VISITOR_BREED_COST,
  type BreedingOutcome,
} from '../data/gameData';
import { SPECIES_SPRITES } from '../data/sprites';
import type { Monster, VisitorMonster } from '../types/game';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface BreedingModalProps {
  season: number;
  gold: number;
  bredThisSeason: boolean;
  visitorUnlocked: boolean;
  visitorBredThisSeason: boolean;
  seasonVisitor: VisitorMonster | null;
  monsters: Monster[];
  maxMonsters: number;
  onConfirmBreed: (
    fatherId: string,
    motherId: string,
    outcome: BreedingOutcome
  ) => void;
  onConfirmVisitorBreed: (
    ranchMonsterId: string,
    visitor: VisitorMonster,
    outcome: BreedingOutcome
  ) => void;
  onClose: () => void;
}

type BreedMode = 'ranch' | 'visitor';

export function BreedingModal({
  season,
  gold,
  bredThisSeason,
  visitorUnlocked,
  visitorBredThisSeason,
  seasonVisitor,
  monsters,
  maxMonsters,
  onConfirmBreed,
  onConfirmVisitorBreed,
  onClose,
}: BreedingModalProps) {
  const [mode, setMode] = useState<BreedMode>('ranch');
  const [fatherId, setFatherId] = useState<string>(monsters[0]?.id ?? '');
  const [motherId, setMotherId] = useState<string>(monsters[1]?.id ?? '');
  const [visitorPartnerId, setVisitorPartnerId] = useState<string>(
    monsters[0]?.id ?? ''
  );
  const [customName, setCustomName] = useState<string>('');
  const [birthOutcome, setBirthOutcome] = useState<BreedingOutcome | null>(null);

  const isFull = monsters.length >= maxMonsters;
  const notEnoughMonsters = monsters.length < 2;
  const notEnoughGoldRanch = gold < BREED_COST;
  const notEnoughGoldVisitor = gold < VISITOR_BREED_COST;

  const father = monsters.find((m) => m.id === fatherId) ?? null;
  const mother = monsters.find((m) => m.id === motherId) ?? null;
  const visitorPartner =
    monsters.find((m) => m.id === visitorPartnerId) ?? null;
  const sameParent = Boolean(father && mother && father.id === mother.id);

  const canBreedRanch =
    !isFull &&
    !bredThisSeason &&
    !notEnoughMonsters &&
    !notEnoughGoldRanch &&
    Boolean(father && mother) &&
    !sameParent;

  const canBreedVisitor =
    visitorUnlocked &&
    !isFull &&
    !visitorBredThisSeason &&
    !notEnoughGoldVisitor &&
    Boolean(visitorPartner && seasonVisitor);

  const ranchCandidates =
    father && mother && !sameParent
      ? resolveOffspringSpeciesCandidates(father.species, mother.species)
      : [];

  const visitorCandidates =
    visitorPartner && seasonVisitor
      ? resolveOffspringSpeciesCandidates(
          visitorPartner.species,
          seasonVisitor.species
        )
      : [];

  const handleSelectFather = (id: string) => {
    retroSfx.select();
    setFatherId(id);
    if (id === motherId) {
      const alt = monsters.find((m) => m.id !== id);
      setMotherId(alt?.id ?? '');
    }
  };

  const handleSelectMother = (id: string) => {
    retroSfx.select();
    setMotherId(id);
    if (id === fatherId) {
      const alt = monsters.find((m) => m.id !== id);
      setFatherId(alt?.id ?? '');
    }
  };

  const handleExecuteRanchBreed = () => {
    if (!canBreedRanch || !father || !mother) return;
    const outcome = breedMonsters(
      father,
      mother,
      customName,
      season,
      monsters.map((m) => m.name),
      false
    );
    retroSfx.trainDone();
    onConfirmBreed(father.id, mother.id, outcome);
    setBirthOutcome(outcome);
  };

  const handleExecuteVisitorBreed = () => {
    if (!canBreedVisitor || !visitorPartner || !seasonVisitor) return;
    const outcome = breedMonsters(
      visitorPartner,
      seasonVisitor,
      customName,
      season,
      monsters.map((m) => m.name),
      true
    );
    retroSfx.trainDone();
    onConfirmVisitorBreed(visitorPartner.id, seasonVisitor, outcome);
    setBirthOutcome(outcome);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="配合"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="egg" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866]">配合</h2>
              <p className="text-xs text-[#efe8d8] tabular-nums">
                牧場 {monsters.length}/{maxMonsters}体 · 牧場内 {BREED_COST}G
                {visitorUnlocked ? ` ／ 来訪者 ${VISITOR_BREED_COST}G` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        {/* Birth Celebration View */}
        {birthOutcome ? (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
            <div className="border-3 border-[#4a3826] bg-[#5c734c] py-5 px-4 flex flex-col items-center gap-3 text-center shadow-[inset_0_-8px_0_0_#4a5e3c]">
              <p className="text-sm sm:text-base font-bold text-[#1a140a] bg-[#fcfaf2] px-4 py-1 border-2 border-[#1a140a]">
                新しいモンスターが誕生しました！
              </p>
              <MonsterSpriteCanvas
                species={birthOutcome.child.species}
                isVariant={birthOutcome.child.isVariant}
                pose="train1"
                animate
                pixelSize={3}
              />
              <div className="bg-[#24211b] border-2 border-[#ffd866] px-4 py-1.5 space-y-1">
                <div className="font-pixel text-xl sm:text-2xl text-[#ffd866]">
                  {birthOutcome.child.name}
                </div>
                <div className="text-sm font-bold text-[#fffbf0] flex flex-wrap items-center justify-center gap-x-2">
                  <span>{SPECIES_META[birthOutcome.child.species].name}</span>
                  {birthOutcome.isHybridBorn && <span>· 混合種</span>}
                  {birthOutcome.child.isVariant && (
                    <span className="text-[#ffd866]">
                      · 色違い(
                      {SPECIES_SPRITES[birthOutcome.child.species].variantLabel})
                    </span>
                  )}
                  <span>· 第{birthOutcome.child.generation}世代</span>
                </div>
              </div>
            </div>

            {/* Special Inheritance Highlights */}
            {(birthOutcome.isColorMutation ||
              birthOutcome.mutatedTrait ||
              birthOutcome.standoutInheritedStats.length > 0) && (
              <div className="rpg-subbox p-3.5 space-y-1.5 text-sm sm:text-base border-[#ffd866]">
                {birthOutcome.isColorMutation && (
                  <p className="font-bold text-[#ffd866]">
                    ★ 珍しい色違い（パレット変異）が生まれました！
                  </p>
                )}
                {birthOutcome.mutatedTrait && (
                  <p className="font-bold text-[#9be880]">
                    ★ 突然変異！新しい特徴「
                    {TRAIT_META[birthOutcome.mutatedTrait].label}」を習得しました！
                  </p>
                )}
                {birthOutcome.standoutInheritedStats.length > 0 && (
                  <p className="text-[#fffbf0]">
                    親の得意な能力（
                    {birthOutcome.standoutInheritedStats
                      .map((k) => STAT_LIST.find((s) => s.key === k)?.label)
                      .join('・')}
                    ）を強く受け継ぎました。
                  </p>
                )}
              </div>
            )}

            {/* Newborn Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm sm:text-base">
              <div className="rpg-subbox p-3.5 space-y-2">
                <div className="font-bold text-[#ffd866] tabular-nums">
                  初期パラメータ（総合 {getTotalPower(birthOutcome.child.stats)}）
                </div>
                {STAT_LIST.map((s) => (
                  <div key={s.key} className="flex justify-between items-baseline">
                    <span className="text-[#efe8d8]">{s.label}</span>
                    <span className="text-base font-bold tabular-nums text-[#fffbf0]">
                      {birthOutcome.child.stats[s.key]}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rpg-subbox p-3.5 space-y-2.5">
                <div>
                  <div className="text-sm text-[#dcd3bc]">性格</div>
                  <div className="text-base font-bold text-[#fffbf0]">
                    {PERSONALITY_META[birthOutcome.child.personality].label}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[#dcd3bc]">現役期間</div>
                  <div className="text-base font-bold text-[#fffbf0] tabular-nums">
                    {birthOutcome.child.careerLength}シーズン
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[#dcd3bc]">特徴</div>
                  <ul className="space-y-1.5 mt-1">
                    {birthOutcome.child.traits.map((t) => (
                      <li key={t} className="font-bold text-[#ffd866]">
                        {TRAIT_META[t].label}
                        <span className="block text-sm font-normal text-[#efe8d8]">
                          {TRAIT_META[t].effectText}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[48px] px-8 py-2.5 text-base rpg-btn-primary"
              >
                牧場へ迎える
              </button>
            </div>
          </div>
        ) : (
          /* Breeding Setup View */
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 gap-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'ranch'}
                onClick={() => {
                  retroSfx.select();
                  setMode('ranch');
                }}
                className={`min-h-[44px] px-3 py-1.5 text-sm sm:text-base whitespace-nowrap ${
                  mode === 'ranch' ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                牧場内配合{bredThisSeason ? '(済)' : ''}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'visitor'}
                onClick={() => {
                  retroSfx.select();
                  setMode('visitor');
                }}
                className={`min-h-[44px] px-3 py-1.5 text-sm sm:text-base whitespace-nowrap ${
                  mode === 'visitor' ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                来訪者の配合
                {!visitorUnlocked
                  ? '（名声45）'
                  : visitorBredThisSeason
                    ? '(済)'
                    : ''}
              </button>
            </div>

            {isFull && (
              <div className="rpg-subbox p-3.5 border-[#e66c57] text-sm sm:text-base font-bold text-[#ff9482]">
                牧場が満杯（{monsters.length}/{maxMonsters}
                体）のため配合できません。引退などで空き枠ができると配合できます。
              </div>
            )}

            {mode === 'ranch' ? (
              <>
                {!isFull && bredThisSeason && (
                  <div className="rpg-subbox p-3.5 border-[#ffd866] text-sm sm:text-base font-bold text-[#ffd866]">
                    第{season}シーズンはすでに牧場内配合済みです。次のシーズンになると再び配合できます。
                  </div>
                )}
                {!isFull && !bredThisSeason && notEnoughMonsters && (
                  <div className="rpg-subbox p-3.5 border-[#ffd866] text-sm sm:text-base font-bold text-[#ffd866]">
                    牧場内配合には2体以上のモンスターが必要です。
                  </div>
                )}

                {!notEnoughMonsters && (
                  <div className="grid grid-cols-1 gap-2.5">
                    <ParentSelector
                      title="親1（父）"
                      monsters={monsters}
                      selectedId={fatherId}
                      disabledId={motherId}
                      onSelect={handleSelectFather}
                    />
                    <ParentSelector
                      title="親2（母）"
                      monsters={monsters}
                      selectedId={motherId}
                      disabledId={fatherId}
                      onSelect={handleSelectMother}
                    />
                  </div>
                )}

                {father && mother && !sameParent && (
                  <div className="rpg-subbox p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base">
                      <span className="font-bold text-[#efe8d8]">
                        生まれる子の予想
                      </span>
                      <span className="font-bold text-[#ffd866]">
                        {ranchCandidates
                          .map(
                            (c) => `${SPECIES_META[c.species].name}（${c.note}）`
                          )
                          .join(' または ')}
                      </span>
                    </div>
                    <div className="text-sm text-[#efe8d8] space-y-1 leading-relaxed">
                      <p>
                        能力は両親の平均から±20%の範囲で決まり、親の得意なパラメータは高確率で高めに出ます。
                      </p>
                      <p>
                        まれに色違いや、両親にない新しい特徴（突然変異）が現れることがあります。
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="breed-child-name"
                        className="block text-sm font-bold text-[#fffbf0]"
                      >
                        子の名前（任意・空欄なら自動で命名）
                      </label>
                      <input
                        id="breed-child-name"
                        type="text"
                        maxLength={12}
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        placeholder="例：モコドンJr（空欄でもOK）"
                        className="w-full min-h-[46px] px-3 py-2 bg-[#12100d] border-2 border-[#8a7e68] text-base text-[#fffbf0] placeholder-[#a89f8d] focus:outline-none focus:border-[#ffd866]"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-base font-bold tabular-nums">
                    <PixelIconCanvas icon="coin" pixelSize={2} />
                    <span
                      className={
                        notEnoughGoldRanch ? 'text-[#ff9482]' : 'text-[#ffd866]'
                      }
                    >
                      所持金 {gold}G ／ 費用 {BREED_COST}G
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canBreedRanch}
                    onClick={handleExecuteRanchBreed}
                    className="w-full sm:w-auto min-h-[50px] px-7 py-2.5 text-base rpg-btn-primary whitespace-nowrap"
                  >
                    {BREED_COST}Gで配合する
                  </button>
                </div>
              </>
            ) : !visitorUnlocked ? (
              <div className="rpg-subbox p-6 text-center space-y-2">
                <p className="text-base sm:text-lg font-bold text-[#ffd866]">
                  名声45で「来訪者の配合」が解放されます
                </p>
                <p className="text-sm sm:text-base text-[#efe8d8]">
                  大会で3位以内に入賞して名声を集めると、毎シーズン外部からやってくる強力なモンスターと配合できるようになります。
                </p>
              </div>
            ) : (
              <>
                {!isFull && visitorBredThisSeason && (
                  <div className="rpg-subbox p-3.5 border-[#ffd866] text-sm sm:text-base font-bold text-[#ffd866]">
                    第{season}シーズンはすでに来訪者との配合を終えています。次のシーズンに新たな来訪者が訪れます。
                  </div>
                )}

                {seasonVisitor && (
                  <div className="grid grid-cols-1 gap-2.5">
                    <ParentSelector
                      title="牧場の親（1体選択）"
                      monsters={monsters}
                      selectedId={visitorPartnerId}
                      disabledId=""
                      onSelect={(id) => {
                        retroSfx.select();
                        setVisitorPartnerId(id);
                      }}
                    />

                    {/* Visiting Strong Monster Card */}
                    <div className="rpg-subbox p-3.5 border-[#ffd866] space-y-3">
                      <div className="text-sm font-bold text-[#ffd866]">
                        今シーズンの来訪者（外部の強豪）
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-20 h-20 bg-[#4f6341] border-2 border-[#ffd866] flex items-center justify-center shrink-0">
                          <MonsterSpriteCanvas
                            species={seasonVisitor.species}
                            isVariant={seasonVisitor.isVariant}
                            pose="walk1"
                            animate
                            pixelSize={2}
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-base sm:text-lg font-bold text-[#fffbf0] truncate">
                            {seasonVisitor.name}
                          </div>
                          <div className="text-sm text-[#efe8d8]">
                            {SPECIES_META[seasonVisitor.species].name}（
                            {
                              ELEMENT_LABELS[
                                SPECIES_META[seasonVisitor.species].attribute
                              ]
                            }
                            ）
                            {seasonVisitor.isVariant ? ' · 色違い' : ''}
                          </div>
                          <div className="text-base font-bold text-[#ffd866] tabular-nums">
                            総合力 {getTotalPower(seasonVisitor.stats)}
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-5 gap-1 text-sm tabular-nums text-center bg-[#12100d] p-2 border border-[#524a3c]">
                        {STAT_LIST.map((s) => (
                          <div key={s.key}>
                            <div className="text-sm text-[#dcd3bc]">
                              {s.shortLabel}
                            </div>
                            <div className="text-base font-bold text-[#fffbf0]">
                              {seasonVisitor.stats[s.key]}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="text-sm text-[#efe8d8]">
                        特徴：
                        <strong className="text-[#ffd866]">
                          {seasonVisitor.traits
                            .map((t) => TRAIT_META[t].label)
                            .join('・')}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {visitorPartner && seasonVisitor && (
                  <div className="rpg-subbox p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base">
                      <span className="font-bold text-[#efe8d8]">
                        生まれる子の予想
                      </span>
                      <span className="font-bold text-[#ffd866]">
                        {visitorCandidates
                          .map(
                            (c) => `${SPECIES_META[c.species].name}（${c.note}）`
                          )
                          .join(' または ')}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="visitor-child-name"
                        className="block text-sm font-bold text-[#fffbf0]"
                      >
                        子の名前（任意・空欄なら自動で命名）
                      </label>
                      <input
                        id="visitor-child-name"
                        type="text"
                        maxLength={12}
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        placeholder="例：レジェンドJr（空欄でもOK）"
                        className="w-full min-h-[46px] px-3 py-2 bg-[#12100d] border-2 border-[#8a7e68] text-base text-[#fffbf0] placeholder-[#a89f8d] focus:outline-none focus:border-[#ffd866]"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-base font-bold tabular-nums">
                    <PixelIconCanvas icon="coin" pixelSize={2} />
                    <span
                      className={
                        notEnoughGoldVisitor
                          ? 'text-[#ff9482]'
                          : 'text-[#ffd866]'
                      }
                    >
                      所持金 {gold}G ／ 費用 {VISITOR_BREED_COST}G
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canBreedVisitor}
                    onClick={handleExecuteVisitorBreed}
                    className="w-full sm:w-auto min-h-[50px] px-7 py-2.5 text-base rpg-btn-primary whitespace-nowrap"
                  >
                    {VISITOR_BREED_COST}Gで来訪者と配合する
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

interface ParentSelectorProps {
  title: string;
  monsters: Monster[];
  selectedId: string;
  disabledId: string;
  onSelect: (id: string) => void;
}

function ParentSelector({
  title,
  monsters,
  selectedId,
  disabledId,
  onSelect,
}: ParentSelectorProps) {
  return (
    <div className="rpg-subbox p-3 space-y-2.5">
      <div className="text-sm font-bold text-[#ffd866]">{title}</div>
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {monsters.map((m) => {
          const isSelected = m.id === selectedId;
          const isOtherParent = m.id === disabledId;
          const sp = SPECIES_META[m.species];
          return (
            <button
              key={m.id}
              type="button"
              disabled={isOtherParent}
              onClick={() => onSelect(m.id)}
              className={`w-full min-h-[56px] px-2.5 py-2 flex items-center justify-between gap-2 text-left ${
                isSelected ? 'rpg-btn-active' : 'rpg-btn'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                  <MonsterSpriteCanvas
                    species={m.species}
                    isVariant={m.isVariant}
                    pixelSize={1}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold truncate">
                    {m.name}
                  </div>
                  <div
                    className={`text-sm font-normal truncate ${
                      isSelected ? 'text-[#241b0c]' : 'text-[#efe8d8]'
                    }`}
                  >
                    {sp.name}（{ELEMENT_LABELS[sp.attribute]}）· 総合
                    <strong className="font-bold ml-0.5 tabular-nums">
                      {getTotalPower(m.stats)}
                    </strong>
                  </div>
                </div>
              </div>
              {isOtherParent && (
                <span className="text-sm shrink-0">選択中</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
