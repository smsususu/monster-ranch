import { useEffect, useState } from 'react';
import {
  ELEMENT_LABELS,
  FEED_LIST,
  getAdjustedFeedPrice,
  getFatigueLabel,
  getHungerLabel,
  getMoodLabel,
  getSeasonOfYear,
  getTotalPower,
  isMonsterBannedByUpheaval,
  isRetiringThisSeason,
  PERSONALITY_META,
  SPECIES_META,
  speciesHasAttribute,
  STAT_LIST,
  TRAIT_META,
} from '../data/gameData';
import { SPECIES_SPRITES } from '../data/sprites';
import type {
  ActiveUpheaval,
  FeedId,
  Monster,
  SpritePose,
  StatKey,
} from '../types/game';
import { PedigreeView } from './PedigreeView';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface MonsterDetailPanelProps {
  season: number;
  activeUpheaval: ActiveUpheaval | null;
  monsters: Monster[];
  maxMonsters: number;
  trainingFacilityUnlocked: boolean;
  selectedMonster: Monster;
  gold: number;
  onSelectMonster: (id: string) => void;
  onFeed: (monsterId: string, feedId: FeedId) => boolean;
  onTrain: (monsterId: string, stat: StatKey) => boolean;
  onRest: (monsterId: string) => boolean;
  onRename: (monsterId: string, newName: string) => boolean;
}

type ActionSubmenu = 'none' | 'feed' | 'train';
type DetailTab = 'care' | 'pedigree';

function getActivityLabel(monster: Monster): string {
  switch (monster.activity) {
    case 'eating':
      return '食事中';
    case 'training': {
      const stat = STAT_LIST.find((s) => s.key === monster.trainingStat);
      return stat ? `${stat.label}を訓練中` : '訓練中';
    }
    case 'resting':
      return '休養中';
    case 'walking':
      return 'さんぽ中';
    default:
      return 'のんびり中';
  }
}

function getPortraitPose(monster: Monster): SpritePose {
  if (monster.activity === 'eating') return 'eat1';
  if (monster.activity === 'training') return 'train1';
  if (monster.activity === 'resting') return 'sleep1';
  return 'walk1';
}

function getToneColorClass(tone: 'good' | 'mid' | 'bad'): string {
  if (tone === 'good') return 'text-[#9be880]';
  if (tone === 'mid') return 'text-[#ffd866]';
  return 'text-[#ff9482]';
}

function getBarFillColor(tone: 'good' | 'mid' | 'bad'): string {
  if (tone === 'good') return '#76cf5b';
  if (tone === 'mid') return '#e3b23c';
  return '#e66c57';
}

export function MonsterDetailPanel({
  season,
  activeUpheaval,
  monsters,
  maxMonsters,
  trainingFacilityUnlocked,
  selectedMonster,
  gold,
  onSelectMonster,
  onFeed,
  onTrain,
  onRest,
  onRename,
}: MonsterDetailPanelProps) {
  const [submenu, setSubmenu] = useState<ActionSubmenu>('none');
  const [detailTab, setDetailTab] = useState<DetailTab>('care');
  const [isRenaming, setIsRenaming] = useState<boolean>(false);
  const [renameInput, setRenameInput] = useState<string>('');

  useEffect(() => {
    setSubmenu('none');
    setIsRenaming(false);
  }, [selectedMonster.id]);

  const isBusy =
    selectedMonster.activity === 'eating' ||
    selectedMonster.activity === 'training' ||
    selectedMonster.activity === 'resting';

  useEffect(() => {
    if (isBusy) {
      setSubmenu('none');
    }
  }, [isBusy]);

  const hasFatigue = selectedMonster.fatigue > 0.01;
  const fatigueDisplay = hasFatigue
    ? Math.max(1, Math.round(selectedMonster.fatigue))
    : 0;

  const retiringNow = isRetiringThisSeason(selectedMonster);
  const seasonMeta = getSeasonOfYear(season);
  const isFavoredSeasonAttr = speciesHasAttribute(
    selectedMonster.species,
    seasonMeta.favoredAttr
  );
  const isBannedThisSeason = isMonsterBannedByUpheaval(
    selectedMonster,
    activeUpheaval
  );
  const trainingBoom = activeUpheaval?.kind === 'training_boom';
  const harvestFestival = activeUpheaval?.kind === 'harvest_festival';
  const heatwaveFatigue = activeUpheaval?.kind === 'heatwave_fatigue';

  const moodInfo = getMoodLabel(selectedMonster.mood);
  const fatigueInfo = getFatigueLabel(selectedMonster.fatigue);
  const hungerInfo = getHungerLabel(selectedMonster.hunger);
  const speciesInfo = SPECIES_META[selectedMonster.species];
  const personalityInfo = PERSONALITY_META[selectedMonster.personality];
  const variantLabel = (
    SPECIES_SPRITES[selectedMonster.species] ?? SPECIES_SPRITES.mocorin
  ).variantLabel;
  const totalPower = getTotalPower(selectedMonster.stats);
  const progressPct =
    selectedMonster.actionDuration > 0
      ? Math.min(
          100,
          Math.round(
            (selectedMonster.actionProgress / selectedMonster.actionDuration) *
              100
          )
        )
      : 0;

  const attrText = speciesInfo.secondaryAttribute
    ? `${ELEMENT_LABELS[speciesInfo.attribute]}×${ELEMENT_LABELS[speciesInfo.secondaryAttribute]}属性`
    : `${ELEMENT_LABELS[speciesInfo.attribute]}属性`;

  const handleSelectTab = (id: string) => {
    setSubmenu('none');
    onSelectMonster(id);
  };

  const handleChooseFeed = (feedId: FeedId) => {
    if (onFeed(selectedMonster.id, feedId)) {
      setSubmenu('none');
    }
  };

  const handleChooseTrain = (stat: StatKey) => {
    if (onTrain(selectedMonster.id, stat)) {
      setSubmenu('none');
    }
  };

  const handleStartRest = () => {
    if (onRest(selectedMonster.id)) {
      setSubmenu('none');
    }
  };

  const handleOpenRename = () => {
    setRenameInput(selectedMonster.name);
    setIsRenaming(true);
  };

  const handleSubmitRename = () => {
    const trimmed = renameInput.trim();
    if (!trimmed) return;
    if (onRename(selectedMonster.id, trimmed)) {
      setIsRenaming(false);
    }
  };

  return (
    <section
      className="rpg-window p-3.5 sm:p-4 flex flex-col gap-3.5"
      aria-label="モンスター詳細と行動"
    >
      {/* Ranch count & Monster switcher tabs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-[#efe8d8]">
          <span className="font-bold">牧場のモンスター</span>
          <span className="text-base font-bold text-[#ffd866] tabular-nums">
            {monsters.length} / {maxMonsters}体
          </span>
        </div>
        <div
          className={`grid gap-1.5 ${
            monsters.length > 6
              ? 'grid-cols-2 sm:grid-cols-4'
              : 'grid-cols-2 sm:grid-cols-3'
          }`}
          role="tablist"
          aria-label="牧場のモンスター"
        >
          {monsters.map((m) => {
            const active = m.id === selectedMonster.id;
            const needsAttention = m.hunger >= 66 || m.fatigue >= 68;
            const retiring = isRetiringThisSeason(m);
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTab(m.id)}
                className={`min-h-[44px] px-2.5 py-1.5 text-left flex items-center justify-between gap-1 text-sm whitespace-nowrap overflow-hidden ${
                  active ? 'rpg-btn-active' : 'rpg-btn'
                }`}
              >
                <span className="truncate">{m.name}</span>
                <span className="flex items-center gap-1 shrink-0">
                  {retiring && (
                    <span
                      className={`text-sm font-bold ${
                        active ? 'text-[#7a1e12]' : 'text-[#ff9482]'
                      }`}
                    >
                      引
                    </span>
                  )}
                  {needsAttention && (
                    <PixelIconCanvas
                      icon={m.hunger >= 66 ? 'hungry' : 'tired'}
                      pixelSize={2}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Monster Profile Header */}
      <div className="rpg-subbox p-3 space-y-2.5">
        <div className="flex items-center gap-3.5">
          <div className="w-20 h-20 bg-[#4f6341] border-2 border-[#7c715b] flex items-center justify-center shrink-0">
            <MonsterSpriteCanvas
              species={selectedMonster.species}
              isVariant={selectedMonster.isVariant}
              pose={getPortraitPose(selectedMonster)}
              animate
              pixelSize={2}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-xl sm:text-2xl text-[#fffbf0] truncate">
                  {selectedMonster.name}
                </h2>
                {!isRenaming && (
                  <button
                    type="button"
                    onClick={handleOpenRename}
                    className="min-h-[34px] px-2.5 py-0.5 text-sm rpg-btn whitespace-nowrap shrink-0"
                    aria-label={`${selectedMonster.name}の名前を変更`}
                  >
                    名前変更
                  </button>
                )}
              </div>
              <span className="text-sm font-bold text-[#ffd866] whitespace-nowrap shrink-0">
                {getActivityLabel(selectedMonster)}
              </span>
            </div>
            <div className="text-sm text-[#efe8d8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{speciesInfo.name}</span>
              <span aria-hidden="true" className="text-[#8d8470]">
                ·
              </span>
              <span className={isFavoredSeasonAttr ? 'text-[#9be880] font-bold' : ''}>
                {attrText}
                {isFavoredSeasonAttr ? '(今期有利)' : ''}
              </span>
              {selectedMonster.isVariant && (
                <>
                  <span aria-hidden="true" className="text-[#8d8470]">
                    ·
                  </span>
                  <span className="text-[#ffd866] font-bold">
                    色違い({variantLabel})
                  </span>
                </>
              )}
            </div>
            <div className="text-sm text-[#dcd3bc] flex flex-wrap items-center gap-x-2">
              <span>性格：{personalityInfo.label}</span>
              <span aria-hidden="true" className="text-[#8d8470]">
                ·
              </span>
              <span className="tabular-nums font-bold text-[#fffbf0]">
                年齢 {selectedMonster.age}/{selectedMonster.careerLength}季
              </span>
            </div>
          </div>
        </div>

        {isRenaming && (
          <div className="pt-2 border-t border-[#4d4538] flex flex-wrap items-center gap-2">
            <label htmlFor="rename-monster-input" className="sr-only">
              新しい名前
            </label>
            <input
              id="rename-monster-input"
              type="text"
              maxLength={12}
              autoFocus
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmitRename();
                if (e.key === 'Escape') setIsRenaming(false);
              }}
              placeholder="新しい名前（12文字以内）"
              className="flex-1 min-w-[160px] min-h-[42px] px-3 py-1.5 bg-[#12100d] border-2 border-[#ffd866] text-base text-[#fffbf0] placeholder-[#a89f8d] focus:outline-none"
            />
            <button
              type="button"
              disabled={renameInput.trim().length === 0}
              onClick={handleSubmitRename}
              className="min-h-[42px] px-4 py-1.5 text-sm rpg-btn-primary whitespace-nowrap"
            >
              決定
            </button>
            <button
              type="button"
              onClick={() => setIsRenaming(false)}
              className="min-h-[42px] px-3.5 py-1.5 text-sm rpg-btn whitespace-nowrap"
            >
              キャンセル
            </button>
          </div>
        )}
      </div>

      {/* Notices: Retirement / Upheaval Ban */}
      {retiringNow && (
        <div className="rpg-subbox px-3.5 py-2.5 border-[#e66c57] text-sm font-bold text-[#ff9482]">
          ※ このシーズンで引退します（大会後に引退イベント）
        </div>
      )}
      {isBannedThisSeason && (
        <div className="rpg-subbox px-3.5 py-2.5 border-[#e66c57] text-sm font-bold text-[#ff9482]">
          ※ 大変動により今シーズンの大会には出場できません
        </div>
      )}

      {/* Detail View Switcher: Care vs Pedigree */}
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="表示切替">
        <button
          type="button"
          role="tab"
          aria-selected={detailTab === 'care'}
          onClick={() => setDetailTab('care')}
          className={`min-h-[42px] px-3 py-1.5 text-sm sm:text-base whitespace-nowrap ${
            detailTab === 'care' ? 'rpg-btn-active' : 'rpg-btn'
          }`}
        >
          育成・行動
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={detailTab === 'pedigree'}
          onClick={() => setDetailTab('pedigree')}
          className={`min-h-[42px] px-3 py-1.5 text-sm sm:text-base whitespace-nowrap ${
            detailTab === 'pedigree' ? 'rpg-btn-active' : 'rpg-btn'
          }`}
        >
          血統書
        </button>
      </div>

      {detailTab === 'pedigree' ? (
        <PedigreeView record={selectedMonster} />
      ) : (
        <>
          {/* Condition Bars */}
          <div className="rpg-subbox p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#efe8d8]">
              <span className="font-bold">コンディション</span>
              {selectedMonster.traits.length > 0 && (
                <span className="text-[#ffd866] font-bold">
                  特徴：
                  {selectedMonster.traits
                    .map((t) => TRAIT_META[t].label)
                    .join('・')}
                </span>
              )}
            </div>
            <ConditionRow
              icon={
                moodInfo.tone === 'good'
                  ? 'happy'
                  : moodInfo.tone === 'bad'
                    ? 'gloomy'
                    : 'heart'
              }
              label="機嫌"
              value={Math.round(selectedMonster.mood)}
              statusText={moodInfo.text}
              tone={moodInfo.tone}
            />
            <ConditionRow
              icon="tired"
              label="疲労"
              value={fatigueDisplay}
              statusText={
                hasFatigue
                  ? `${fatigueInfo.text}(${fatigueDisplay})`
                  : fatigueInfo.text
              }
              tone={fatigueInfo.tone}
            />
            <ConditionRow
              icon="hungry"
              label="空腹"
              value={Math.round(selectedMonster.hunger)}
              statusText={hungerInfo.text}
              tone={hungerInfo.tone}
            />
          </div>

          {/* 5 Parameters */}
          <div className="rpg-subbox p-3">
            <div className="flex items-baseline justify-between mb-2.5">
              <span className="text-sm font-bold text-[#efe8d8]">パラメータ</span>
              <span className="text-base sm:text-lg font-bold text-[#ffd866] tabular-nums">
                総合力 {totalPower}
              </span>
            </div>
            <div className="space-y-2">
              {STAT_LIST.map((stat) => {
                const val = selectedMonster.stats[stat.key];
                const barPct = Math.min(100, Math.round((val / 100) * 100));
                return (
                  <div
                    key={stat.key}
                    className="flex items-center gap-2.5 text-sm"
                  >
                    <span className="w-14 font-bold text-[#fffbf0] shrink-0">
                      {stat.label}
                    </span>
                    <div className="flex-1 h-3.5 bg-[#2e2a23] border border-[#6e6450] p-[1px]">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.max(4, barPct)}%`,
                          backgroundColor: stat.color,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right text-base font-bold text-[#fffbf0] tabular-nums shrink-0">
                      {val}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions Section */}
          <div className="space-y-2.5">
            {isBusy ? (
              <div className="rpg-subbox p-3.5 space-y-2">
                <div className="flex items-center justify-between text-base font-bold text-[#fffbf0]">
                  <span>{getActivityLabel(selectedMonster)}...</span>
                  <span className="tabular-nums text-base text-[#ffd866]">
                    {progressPct}%
                  </span>
                </div>
                <div className="h-4 bg-[#2e2a23] border border-[#7c715b] p-[1px]">
                  <div
                    className="h-full transition-none"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor:
                        selectedMonster.activity === 'training'
                          ? '#f0c441'
                          : selectedMonster.activity === 'eating'
                            ? '#eb7b4b'
                            : '#76cf87',
                    }}
                  />
                </div>
                <p className="text-sm text-[#efe8d8]">
                  {selectedMonster.activity === 'resting'
                    ? '眠って休養しています（完了まで移動・餌やり・訓練はできません）'
                    : '完了すると自動で結果が反映されます'}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSubmenu((prev) => (prev === 'feed' ? 'none' : 'feed'))
                    }
                    className={`min-h-[48px] px-2 py-2 text-sm sm:text-base whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      submenu === 'feed' ? 'rpg-btn-active' : 'rpg-btn-primary'
                    }`}
                  >
                    <PixelIconCanvas icon="eating" pixelSize={2} />
                    <span>餌やり</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSubmenu((prev) =>
                        prev === 'train' ? 'none' : 'train'
                      )
                    }
                    className={`min-h-[48px] px-2 py-2 text-sm sm:text-base whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      submenu === 'train' ? 'rpg-btn-active' : 'rpg-btn-amber'
                    }`}
                  >
                    <PixelIconCanvas icon="training" pixelSize={2} />
                    <span>訓練</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasFatigue}
                    onClick={handleStartRest}
                    className="min-h-[48px] px-2 py-2 text-sm sm:text-base whitespace-nowrap flex items-center justify-center gap-1.5 rpg-btn"
                  >
                    <PixelIconCanvas icon="sleeping" pixelSize={2} />
                    <span>休養</span>
                  </button>
                </div>

                {/* Submenu: Feed Selection with Seasonal & Upheaval Pricing */}
                {submenu === 'feed' && (
                  <div className="rpg-subbox p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-sm text-[#efe8d8]">
                      <span>
                        {seasonMeta.label}の餌相場（所持金{' '}
                        <strong className="text-base text-[#ffd866] tabular-nums">
                          {gold}G
                        </strong>
                        ）
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubmenu('none')}
                        className="text-sm font-bold text-[#fffbf0] hover:text-[#ffd866] px-2 py-1"
                      >
                        閉じる
                      </button>
                    </div>
                    {activeUpheaval?.kind === 'feed_surge' && (
                      <p className="text-sm font-bold text-[#ff9482]">
                        ※ 大変動「餌価格の高騰」により相場がさらに+50%上昇中
                      </p>
                    )}
                    {harvestFestival && (
                      <p className="text-sm font-bold text-[#9be880]">
                        ★ 大変動「大豊作フェア」により全品さらに40%引き！
                      </p>
                    )}
                    <div className="space-y-2">
                      {FEED_LIST.map((feed) => {
                        const pricing = getAdjustedFeedPrice(
                          feed.id,
                          season,
                          activeUpheaval
                        );
                        const canAfford = gold >= pricing.price;
                        const diffLabel =
                          pricing.diffPercent > 0
                            ? `+${pricing.diffPercent}%`
                            : pricing.diffPercent < 0
                              ? `${pricing.diffPercent}%`
                              : '標準';
                        const diffColor =
                          pricing.diffPercent < 0
                            ? 'text-[#9be880]'
                            : pricing.diffPercent > 0
                              ? 'text-[#ff9482]'
                              : 'text-[#dcd3bc]';
                        return (
                          <button
                            key={feed.id}
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleChooseFeed(feed.id)}
                            className="w-full min-h-[56px] px-3 py-2 rpg-btn flex items-center justify-between gap-2.5 text-left"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <PixelIconCanvas icon={feed.icon} pixelSize={2} />
                              <div className="min-w-0">
                                <div className="text-sm sm:text-base font-bold text-[#fffbf0] truncate">
                                  {feed.name}
                                </div>
                                <div className="text-sm text-[#dcd3bc] font-normal">
                                  {feed.description}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div
                                className={`text-base font-bold tabular-nums whitespace-nowrap ${
                                  canAfford ? 'text-[#ffd866]' : 'text-[#ff9482]'
                                }`}
                              >
                                {pricing.price}G
                              </div>
                              <div className={`text-sm tabular-nums ${diffColor}`}>
                                {diffLabel}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Submenu: Training Stat Selection */}
                {submenu === 'train' && (
                  <div className="rpg-subbox p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-sm text-[#efe8d8]">
                      <span>伸ばしたいパラメータを選択（疲労が溜まります）</span>
                      <button
                        type="button"
                        onClick={() => setSubmenu('none')}
                        className="text-sm font-bold text-[#fffbf0] hover:text-[#ffd866] px-2 py-1 shrink-0"
                      >
                        閉じる
                      </button>
                    </div>
                    {trainingFacilityUnlocked && (
                      <p className="text-sm font-bold text-[#ffd866]">
                        ★ 訓練施設強化済み：パラメータの伸びが常時+2！
                      </p>
                    )}
                    {trainingBoom && (
                      <p className="text-sm font-bold text-[#9be880]">
                        ★ 大変動「訓練ブーム」開催中：速度UP＆伸び+2！
                      </p>
                    )}
                    {heatwaveFatigue && (
                      <p className="text-sm font-bold text-[#ff9482]">
                        ※ 大変動「猛暑と熱気」：訓練疲労+25%（今期の大会入賞で名声+3）
                      </p>
                    )}
                    {selectedMonster.fatigue >= 80 && (
                      <p className="text-sm font-bold text-[#ff9482]">
                        ※ かなり疲れています。先に「休養」すると効果的です。
                      </p>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {STAT_LIST.map((stat) => (
                        <button
                          key={stat.key}
                          type="button"
                          onClick={() => handleChooseTrain(stat.key)}
                          className="min-h-[46px] px-3 py-2 rpg-btn text-sm whitespace-nowrap flex items-center justify-between gap-1.5"
                        >
                          <span>{stat.label}</span>
                          <span className="text-base font-bold text-[#ffd866] tabular-nums">
                            {selectedMonster.stats[stat.key]}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

interface ConditionRowProps {
  icon: 'happy' | 'gloomy' | 'heart' | 'tired' | 'hungry';
  label: string;
  value: number;
  statusText: string;
  tone: 'good' | 'mid' | 'bad';
}

function ConditionRow({
  icon,
  label,
  value,
  statusText,
  tone,
}: ConditionRowProps) {
  return (
    <div className="flex items-center gap-2.5 text-sm">
      <PixelIconCanvas icon={icon} pixelSize={2} />
      <span className="w-9 font-bold text-[#fffbf0] shrink-0">{label}</span>
      <div className="flex-1 h-3 bg-[#2e2a23] border border-[#6e6450] p-[1px]">
        <div
          className="h-full"
          style={{
            width: value <= 0 ? '0%' : `${Math.max(3, Math.min(100, value))}%`,
            backgroundColor: getBarFillColor(tone),
          }}
        />
      </div>
      <span
        className={`min-w-[6.25rem] text-right shrink-0 whitespace-nowrap tabular-nums text-sm font-bold ${getToneColorClass(tone)}`}
      >
        {statusText}
      </span>
    </div>
  );
}
