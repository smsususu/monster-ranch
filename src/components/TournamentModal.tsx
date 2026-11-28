import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeLeagueBaseScore,
  ELEMENT_LABELS,
  generateNpcContestants,
  getFameGainForRank,
  getSeasonOfYear,
  getThemeDisplayLabel,
  getTournamentComment,
  getTournamentPrize,
  getUpheavalLabel,
  isMonsterBannedByUpheaval,
  isRetiringThisSeason,
  isSpecialistStats,
  runTournamentSimulation,
  SPECIES_META,
  speciesHasAttribute,
  THEME_TOPIC_META,
  TREND_META,
} from '../data/gameData';
import type {
  ActiveUpheaval,
  LeagueTier,
  LeagueType,
  Monster,
  PersistedTournamentState,
  ScheduledLeagueRun,
  ThemeTopicId,
  TrendId,
} from '../types/game';
import { retroSfx } from '../utils/sound';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

export interface LeagueOutcomeEntry {
  league: LeagueType;
  tier: LeagueTier;
  isGrandPrix: boolean;
  monsterId: string;
  rank: number;
  prizeGold: number;
  fameGained: number;
  wasUnderdog: boolean;
  isSpecialist: boolean;
}

export interface DualTournamentCompletion {
  entries: LeagueOutcomeEntry[];
}

interface TournamentModalProps {
  season: number;
  monsters: Monster[];
  currentTheme: ThemeTopicId;
  activeTrend: TrendId;
  activeUpheaval: ActiveUpheaval | null;
  upperLeagueUnlocked: boolean;
  isGrandPrix: boolean;
  initialState?: PersistedTournamentState | null;
  onStateChange?: (state: PersistedTournamentState) => void;
  onLeagueResultConfirmed?: (entry: LeagueOutcomeEntry) => void;
  onComplete: (result: DualTournamentCompletion) => void;
}

type ModalStage = 'SELECT' | 'COMPETING' | 'RESULTS';

export function TournamentModal({
  season,
  monsters,
  currentTheme,
  activeTrend,
  activeUpheaval,
  upperLeagueUnlocked,
  isGrandPrix,
  initialState,
  onStateChange,
  onLeagueResultConfirmed,
  onComplete,
}: TournamentModalProps) {
  const seasonMeta = getSeasonOfYear(season);
  const themeMeta = THEME_TOPIC_META[currentTheme];
  const themeDisplayLabel = getThemeDisplayLabel(currentTheme, season);
  const trendMeta = TREND_META[activeTrend];
  const isRegularTrendBoosted = Boolean(trendMeta.regularPrizeBonus);
  const isThemeTrendBoosted =
    trendMeta.boostedTheme === currentTheme || Boolean(trendMeta.themePrizeBonus);
  const isPrizeFestival = activeUpheaval?.kind === 'prize_festival';
  const isHeatwave = activeUpheaval?.kind === 'heatwave_fatigue';
  const retiringList = monsters.filter(isRetiringThisSeason);

  const isEligibleForRegular = (m: Monster) =>
    !isMonsterBannedByUpheaval(m, activeUpheaval);

  const isEligibleForTheme = (m: Monster) => {
    if (isMonsterBannedByUpheaval(m, activeUpheaval)) return false;
    if (currentTheme === 'attribute') {
      return speciesHasAttribute(m.species, seasonMeta.favoredAttr);
    }
    return true;
  };

  const initialSelections = useMemo(() => {
    const themeEligible = monsters
      .filter(isEligibleForTheme)
      .sort(
        (a, b) =>
          computeLeagueBaseScore(
            b.stats,
            b.species,
            'theme',
            currentTheme,
            season
          ) -
          computeLeagueBaseScore(
            a.stats,
            a.species,
            'theme',
            currentTheme,
            season
          )
      );
    const defaultThemeId = themeEligible[0]?.id ?? '';

    const regularEligible = monsters
      .filter((m) => isEligibleForRegular(m) && m.id !== defaultThemeId)
      .sort(
        (a, b) =>
          computeLeagueBaseScore(
            b.stats,
            b.species,
            'regular',
            currentTheme,
            season
          ) -
          computeLeagueBaseScore(
            a.stats,
            a.species,
            'regular',
            currentTheme,
            season
          )
      );
    const defaultRegularId = regularEligible[0]?.id ?? '';
    return { defaultRegularId, defaultThemeId };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validInitial =
    initialState && initialState.season === season ? initialState : null;

  const [stage, setStage] = useState<ModalStage>(
    validInitial &&
      (validInitial.stage === 'SELECT' || validInitial.runs.length > 0)
      ? validInitial.stage
      : 'SELECT'
  );
  const [regularId, setRegularId] = useState<string>(
    validInitial ? validInitial.regularId : initialSelections.defaultRegularId
  );
  const [themeId, setThemeId] = useState<string>(
    validInitial ? validInitial.themeId : initialSelections.defaultThemeId
  );
  const [regularTier, setRegularTier] = useState<LeagueTier>(
    validInitial ? validInitial.regularTier : 'standard'
  );
  const [themeTier, setThemeTier] = useState<LeagueTier>(
    validInitial ? validInitial.themeTier : 'standard'
  );
  const [runs, setRuns] = useState<ScheduledLeagueRun[]>(
    validInitial ? validInitial.runs : []
  );
  const [runIndex, setRunIndex] = useState<number>(
    validInitial && validInitial.runs.length > 0
      ? Math.min(validInitial.runIndex, validInitial.runs.length - 1)
      : 0
  );
  const [revealedCount, setRevealedCount] = useState<number>(
    validInitial ? validInitial.revealedCount : 0
  );
  const committedRunIndicesRef = useRef<Set<number>>(
    new Set(validInitial ? validInitial.committedRunIndices : [])
  );

  const currentRun = runs[runIndex] ?? null;

  useEffect(() => {
    onStateChange?.({
      season,
      stage,
      regularId,
      themeId,
      regularTier,
      themeTier,
      runs,
      runIndex,
      revealedCount,
      committedRunIndices: Array.from(committedRunIndicesRef.current),
    });
  }, [
    onStateChange,
    season,
    stage,
    regularId,
    themeId,
    regularTier,
    themeTier,
    runs,
    runIndex,
    revealedCount,
  ]);

  const toOutcomeEntry = (r: ScheduledLeagueRun): LeagueOutcomeEntry => ({
    league: r.league,
    tier: r.tier,
    isGrandPrix: r.isGrandPrix,
    monsterId: r.monster.id,
    rank: r.rankings.find((c) => c.isPlayer)?.rank ?? 5,
    prizeGold: r.prizeGold,
    fameGained: r.fameGained,
    wasUnderdog: r.wasUnderdog,
    isSpecialist: r.isSpecialist,
  });

  const commitRunIfNeeded = (idx: number, runList: ScheduledLeagueRun[]) => {
    const run = runList[idx];
    if (!run || committedRunIndicesRef.current.has(idx)) return;
    committedRunIndicesRef.current.add(idx);
    onLeagueResultConfirmed?.(toOutcomeEntry(run));
    onStateChange?.({
      season,
      stage,
      regularId,
      themeId,
      regularTier,
      themeTier,
      runs: runList,
      runIndex: idx,
      revealedCount,
      committedRunIndices: Array.from(committedRunIndicesRef.current),
    });
  };

  useEffect(() => {
    if (stage !== 'COMPETING') return;
    const timer = window.setTimeout(() => {
      setStage('RESULTS');
      setRevealedCount(1);
      retroSfx.reveal(1);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [stage, runIndex]);

  useEffect(() => {
    if (stage !== 'RESULTS' || !currentRun) return;
    if (revealedCount >= currentRun.rankings.length) {
      commitRunIfNeeded(runIndex, runs);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = revealedCount + 1;
      setRevealedCount(next);
      retroSfx.reveal(next);
    }, 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, revealedCount, currentRun, runIndex, runs]);

  const handleChooseRegular = (id: string) => {
    retroSfx.select();
    setRegularId(id);
    if (id && id === themeId) {
      setThemeId('');
    }
  };

  const handleChooseTheme = (id: string) => {
    retroSfx.select();
    setThemeId(id);
    if (id && id === regularId) {
      setRegularId('');
    }
  };

  const handleStartTournaments = () => {
    retroSfx.select();
    const scheduled: ScheduledLeagueRun[] = [];

    const usedRegularNpcNames: string[] = [];

    const regMonster = monsters.find((m) => m.id === regularId);
    if (regMonster && isEligibleForRegular(regMonster)) {
      const effTier: LeagueTier = isGrandPrix
        ? 'upper'
        : upperLeagueUnlocked
          ? regularTier
          : 'standard';
      const npcs = generateNpcContestants(season, {
        league: 'regular',
        tier: effTier,
        isGrandPrix,
        theme: currentTheme,
        activeTrend,
        activeUpheaval,
      });
      usedRegularNpcNames.push(...npcs.map((n) => n.name));
      const { rankings, wasUnderdog } = runTournamentSimulation(
        regMonster,
        npcs,
        {
          season,
          league: 'regular',
          theme: currentTheme,
        }
      );
      const playerRank = rankings.find((r) => r.isPlayer)?.rank ?? 5;
      const prize = getTournamentPrize(
        'regular',
        playerRank,
        currentTheme,
        activeTrend,
        effTier,
        isGrandPrix,
        activeUpheaval
      );
      const fameGained = getFameGainForRank(
        playerRank,
        effTier,
        isGrandPrix,
        activeUpheaval
      );
      scheduled.push({
        league: 'regular',
        tier: effTier,
        isGrandPrix,
        monster: regMonster,
        rankings,
        prizeGold: prize.amount,
        fameGained,
        trendBoosted: prize.trendBoosted,
        festivalBoosted: prize.festivalBoosted,
        wasUnderdog,
        isSpecialist: isSpecialistStats(regMonster.stats),
      });
    }

    const thmMonster = monsters.find((m) => m.id === themeId);
    if (
      thmMonster &&
      thmMonster.id !== regularId &&
      isEligibleForTheme(thmMonster)
    ) {
      const effTier: LeagueTier = upperLeagueUnlocked ? themeTier : 'standard';
      const npcs = generateNpcContestants(season, {
        league: 'theme',
        tier: effTier,
        isGrandPrix: false,
        theme: currentTheme,
        activeTrend,
        activeUpheaval,
        excludeNames: usedRegularNpcNames,
      });
      const { rankings, wasUnderdog } = runTournamentSimulation(
        thmMonster,
        npcs,
        {
          season,
          league: 'theme',
          theme: currentTheme,
        }
      );
      const playerRank = rankings.find((r) => r.isPlayer)?.rank ?? 5;
      const prize = getTournamentPrize(
        'theme',
        playerRank,
        currentTheme,
        activeTrend,
        effTier,
        false,
        activeUpheaval
      );
      const fameGained = getFameGainForRank(
        playerRank,
        effTier,
        false,
        activeUpheaval
      );
      scheduled.push({
        league: 'theme',
        tier: effTier,
        isGrandPrix: false,
        monster: thmMonster,
        rankings,
        prizeGold: prize.amount,
        fameGained,
        trendBoosted: prize.trendBoosted,
        festivalBoosted: prize.festivalBoosted,
        wasUnderdog,
        isSpecialist: isSpecialistStats(thmMonster.stats),
      });
    }

    if (scheduled.length === 0) {
      onComplete({ entries: [] });
      return;
    }

    committedRunIndicesRef.current = new Set();
    setRuns(scheduled);
    setRunIndex(0);
    setRevealedCount(0);
    setStage('COMPETING');
  };

  const handleNextAfterResult = () => {
    retroSfx.select();
    commitRunIfNeeded(runIndex, runs);
    if (runIndex < runs.length - 1) {
      setRunIndex((i) => i + 1);
      setRevealedCount(0);
      setStage('COMPETING');
    } else {
      const entries: LeagueOutcomeEntry[] = runs.map(toOutcomeEntry);
      onComplete({ entries });
    }
  };

  const effRegTier: LeagueTier = isGrandPrix
    ? 'upper'
    : upperLeagueUnlocked
      ? regularTier
      : 'standard';
  const effThemeTier: LeagueTier = upperLeagueUnlocked ? themeTier : 'standard';

  const regularFirstPrize = getTournamentPrize(
    'regular',
    1,
    currentTheme,
    activeTrend,
    effRegTier,
    isGrandPrix,
    activeUpheaval
  ).amount;
  const themeFirstPrize = getTournamentPrize(
    'theme',
    1,
    currentTheme,
    activeTrend,
    effThemeTier,
    false,
    activeUpheaval
  );

  const allRevealed =
    stage === 'RESULTS' &&
    currentRun !== null &&
    revealedCount >= currentRun.rankings.length;
  const playerResult = currentRun?.rankings.find((r) => r.isPlayer) ?? null;

  const hasAnyRegularEligible = monsters.some(isEligibleForRegular);
  const hasAnyThemeEligible = monsters.some(isEligibleForTheme);

  const getRunStageLabel = (run: ScheduledLeagueRun): string => {
    if (run.isGrandPrix) return '特別大会「牧場グランプリ」';
    const tierPrefix = run.tier === 'upper' ? '【上位】' : '';
    return run.league === 'regular'
      ? `${tierPrefix}通常大会`
      : `${tierPrefix}テーマ大会：${themeDisplayLabel}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`第${season}シーズン 大会`}
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Sticky Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="trophy" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
                {isGrandPrix
                  ? `第${season}季 牧場グランプリ`
                  : `第${season}季 牧場大会（${seasonMeta.label}）`}
              </h2>
              <p className="text-xs text-[#efe8d8] truncate">
                有利：{ELEMENT_LABELS[seasonMeta.favoredAttr]} · 流行：{trendMeta.label}
              </p>
            </div>
          </div>
          {stage !== 'SELECT' && currentRun && (
            <span className="text-xs font-bold text-[#ffd866] bg-[#1a1814] border border-[#7c715b] px-2 py-0.5 whitespace-nowrap shrink-0">
              {currentRun.league === 'regular'
                ? currentRun.isGrandPrix
                  ? 'グランプリ'
                  : '通常大会'
                : 'テーマ大会'}
            </span>
          )}
        </div>

        {/* STAGE 1: Dual League Entrant Selection */}
        {stage === 'SELECT' && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
              {isGrandPrix && (
                <div className="rpg-subbox p-2.5 border-[#ffd866] text-xs font-bold text-[#ffd866]">
                  ★ 10周年記念「牧場グランプリ」開催！第1枠がグランプリ特別戦です。
                </div>
              )}

              {retiringList.length > 0 && (
                <div className="rpg-subbox p-2.5 border-[#e66c57] text-xs font-bold text-[#ff9482]">
                  引退予告：{retiringList.map((m) => m.name).join('・')}は今期で引退します。
                </div>
              )}

              {activeUpheaval?.kind === 'attr_ban' && (
                <div className="rpg-subbox p-2.5 border-[#e66c57] text-xs font-bold text-[#ff9482]">
                  【大変動】{getUpheavalLabel(activeUpheaval).detail}
                </div>
              )}

              {isPrizeFestival && (
                <div className="rpg-subbox p-2.5 border-[#76cf5b] text-xs font-bold text-[#9be880]">
                  ★ 【大変動】大感謝祭：全大会賞金+40%増額中！
                </div>
              )}

              {isHeatwave && (
                <div className="rpg-subbox p-2.5 border-[#ffd866] text-xs font-bold text-[#ffd866]">
                  ★ 【大変動】猛暑ボーナス：3位以内入賞で名声+3！
                </div>
              )}

              <p className="text-xs text-[#efe8d8]">
                各大会に1体ずつ出場できます（同じモンスターは両方に出られません）。
              </p>

              {/* Regular / Grand Prix Section */}
              <div
                className={`rpg-subbox p-2.5 space-y-2 ${
                  isGrandPrix ? 'border-[#ffd866]' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-[#524a3c] pb-1.5">
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base text-[#fffbf0]">
                      {isGrandPrix ? '1. 牧場グランプリ' : '1. 通常大会'}
                    </h3>
                    <p className="text-xs text-[#dcd3bc]">
                      {isGrandPrix ? '10年の集大成・特別戦' : '5パラメータの総合力勝負'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-[#ffd866] tabular-nums">
                      優勝 {regularFirstPrize}G
                    </div>
                    {isRegularTrendBoosted && !isGrandPrix && (
                      <div className="text-xs font-bold text-[#9be880]">流行+25%</div>
                    )}
                    {isPrizeFestival && (
                      <div className="text-xs font-bold text-[#9be880]">感謝祭+40%</div>
                    )}
                  </div>
                </div>

                {upperLeagueUnlocked && !isGrandPrix && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        retroSfx.select();
                        setRegularTier('standard');
                      }}
                      className={`min-h-[34px] px-2 py-1 text-xs ${
                        regularTier === 'standard' ? 'rpg-btn-active' : 'rpg-btn'
                      }`}
                    >
                      通常級
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroSfx.select();
                        setRegularTier('upper');
                      }}
                      className={`min-h-[34px] px-2 py-1 text-xs ${
                        regularTier === 'upper' ? 'rpg-btn-active' : 'rpg-btn'
                      }`}
                    >
                      上位級（高賞金）
                    </button>
                  </div>
                )}

                {!hasAnyRegularEligible && (
                  <p className="text-xs font-bold text-[#ff9482]">
                    出場できるモンスターがいません
                  </p>
                )}

                <div className="space-y-1.5">
                  {monsters.map((m) => {
                    const banned = !isEligibleForRegular(m);
                    const takenByOther = themeId === m.id;
                    const selected = regularId === m.id;
                    const est = computeLeagueBaseScore(
                      m.stats,
                      m.species,
                      'regular',
                      currentTheme,
                      season
                    );
                    const favored = speciesHasAttribute(
                      m.species,
                      seasonMeta.favoredAttr
                    );
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={banned}
                        onClick={() => handleChooseRegular(m.id)}
                        className={`w-full min-h-[48px] px-2 py-1.5 flex items-center justify-between gap-2 text-left ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-9 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                            <MonsterSpriteCanvas
                              species={m.species}
                              isVariant={m.isVariant}
                              pixelSize={1}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">
                              {m.name}
                              {isRetiringThisSeason(m) && (
                                <span
                                  className={`ml-1 text-xs ${
                                    selected ? 'text-[#7a1e12]' : 'text-[#ff9482]'
                                  }`}
                                >
                                  (引退)
                                </span>
                              )}
                            </div>
                            <div
                              className={`text-xs font-normal truncate ${
                                selected ? 'text-[#241b0c]' : 'text-[#efe8d8]'
                              }`}
                            >
                              {SPECIES_META[m.species].name}
                              {favored ? ' · 有利' : ''}
                              {banned
                                ? ' · 出場不可'
                                : takenByOther
                                  ? ' · テーマ出場中'
                                  : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold tabular-nums">
                            評価 {est}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleChooseRegular('')}
                    className={`w-full min-h-[36px] px-2.5 py-1 text-xs text-center ${
                      regularId === '' ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    {isGrandPrix ? 'グランプリは出場しない' : '通常大会は出場しない'}
                  </button>
                </div>
              </div>

              {/* Theme League Section */}
              <div className="rpg-subbox p-2.5 space-y-2 border-[#b5975a]">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#524a3c] pb-1.5">
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base text-[#ffd866]">
                      2. テーマ：{themeDisplayLabel}
                    </h3>
                    <p className="text-xs text-[#efe8d8]">{themeMeta.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-[#ffd866] tabular-nums">
                      優勝 {themeFirstPrize.amount}G
                    </div>
                    {isThemeTrendBoosted && (
                      <div className="text-xs font-bold text-[#9be880]">流行Bonus</div>
                    )}
                    {isPrizeFestival && (
                      <div className="text-xs font-bold text-[#9be880]">感謝祭+40%</div>
                    )}
                  </div>
                </div>

                {upperLeagueUnlocked && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        retroSfx.select();
                        setThemeTier('standard');
                      }}
                      className={`min-h-[34px] px-2 py-1 text-xs ${
                        themeTier === 'standard' ? 'rpg-btn-active' : 'rpg-btn'
                      }`}
                    >
                      通常級
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroSfx.select();
                        setThemeTier('upper');
                      }}
                      className={`min-h-[34px] px-2 py-1 text-xs ${
                        themeTier === 'upper' ? 'rpg-btn-active' : 'rpg-btn'
                      }`}
                    >
                      上位級（高賞金）
                    </button>
                  </div>
                )}

                {!hasAnyThemeEligible && (
                  <p className="text-xs font-bold text-[#ff9482]">
                    {currentTheme === 'attribute'
                      ? `${ELEMENT_LABELS[seasonMeta.favoredAttr]}属性がいないため出場不可`
                      : '出場できるモンスターがいません'}
                  </p>
                )}

                <div className="space-y-1.5">
                  {monsters.map((m) => {
                    const eligible = isEligibleForTheme(m);
                    const takenByOther = regularId === m.id;
                    const selected = themeId === m.id;
                    const est = computeLeagueBaseScore(
                      m.stats,
                      m.species,
                      'theme',
                      currentTheme,
                      season
                    );
                    const favored = speciesHasAttribute(
                      m.species,
                      seasonMeta.favoredAttr
                    );
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!eligible}
                        onClick={() => handleChooseTheme(m.id)}
                        className={`w-full min-h-[48px] px-2 py-1.5 flex items-center justify-between gap-2 text-left ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-9 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                            <MonsterSpriteCanvas
                              species={m.species}
                              isVariant={m.isVariant}
                              pixelSize={1}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">
                              {m.name}
                              {isRetiringThisSeason(m) && (
                                <span
                                  className={`ml-1 text-xs ${
                                    selected ? 'text-[#7a1e12]' : 'text-[#ff9482]'
                                  }`}
                                >
                                  (引退)
                                </span>
                              )}
                            </div>
                            <div
                              className={`text-xs font-normal truncate ${
                                selected ? 'text-[#241b0c]' : 'text-[#efe8d8]'
                              }`}
                            >
                              {SPECIES_META[m.species].name}
                              {favored ? ' · 有利' : ''}
                              {!eligible
                                ? ' · 条件外'
                                : takenByOther
                                  ? ' · 第1枠出場中'
                                  : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold tabular-nums">
                            評価 {est}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleChooseTheme('')}
                    className={`w-full min-h-[36px] px-2.5 py-1 text-xs text-center ${
                      themeId === '' ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    テーマ大会は出場しない
                  </button>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 pt-2 border-t border-[#524a3c] space-y-1.5">
              <div className="text-xs text-[#efe8d8] truncate">
                出場：
                <strong className="text-[#fffbf0]">
                  {regularId
                    ? `${isGrandPrix ? 'GP' : '通常'}(${monsters.find((m) => m.id === regularId)?.name})`
                    : `${isGrandPrix ? 'GP' : '通常'}なし`}
                </strong>
                {' ／ '}
                <strong className="text-[#ffd866]">
                  {themeId
                    ? `テーマ(${monsters.find((m) => m.id === themeId)?.name})`
                    : 'テーマなし'}
                </strong>
              </div>
              <button
                type="button"
                onClick={handleStartTournaments}
                className="w-full min-h-[46px] px-6 py-2 text-base rpg-btn-primary whitespace-nowrap"
              >
                {regularId || themeId ? '大会を開始する' : '出場を見送り決算へ'}
              </button>
            </div>
          </>
        )}

        {/* STAGE 2: Competing */}
        {stage === 'COMPETING' && currentRun && (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 py-3 text-center overflow-hidden">
            <p className="text-base sm:text-lg font-bold text-[#fffbf0]">
              {getRunStageLabel(currentRun)} 競技中！
            </p>
            <div className="w-full border-3 border-[#4a3826] bg-[#5c734c] py-4 px-2 grid grid-cols-3 gap-2.5 justify-items-center shadow-[inset_0_-8px_0_0_#4a5e3c]">
              {currentRun.rankings.map((c) => (
                <div key={c.id} className="flex flex-col items-center gap-1 min-w-0 w-full">
                  <MonsterSpriteCanvas
                    species={c.species}
                    isVariant={c.isVariant}
                    pose="train1"
                    animate
                    pixelSize={2}
                  />
                  <span
                    className={`text-xs font-bold px-1.5 py-0.5 max-w-full truncate border ${
                      c.isPlayer
                        ? 'bg-[#ffd866] text-[#1a140a] border-[#1a140a]'
                        : 'bg-[#24211b] text-[#fffbf0] border-[#e8dfc8]'
                    }`}
                  >
                    {c.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STAGE 3: Results */}
        {stage === 'RESULTS' && currentRun && (
          <>
            <div className="shrink-0 flex items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-bold text-[#ffd866] truncate">
                {getRunStageLabel(currentRun)} 順位発表
              </p>
              {!allRevealed && (
                <button
                  type="button"
                  onClick={() => setRevealedCount(currentRun.rankings.length)}
                  className="min-h-[32px] text-xs px-2.5 py-1 rpg-btn whitespace-nowrap shrink-0"
                >
                  すべて表示
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
              <ol className="space-y-1.5">
                {currentRun.rankings.slice(0, revealedCount).map((entry) => {
                  const rankColors: Record<number, string> = {
                    1: 'text-[#ffd866]',
                    2: 'text-[#f2efe6]',
                    3: 'text-[#f0a868]',
                    4: 'text-[#dcd3bc]',
                    5: 'text-[#dcd3bc]',
                  };
                  return (
                    <li
                      key={entry.id}
                      className={`p-2 border-2 flex items-center justify-between gap-2 ${
                        entry.isPlayer
                          ? 'bg-[#38301c] border-[#ffd866]'
                          : 'bg-[#1a1814] border-[#665c4b]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-9 text-base font-bold tabular-nums shrink-0 ${
                            rankColors[entry.rank] ?? 'text-[#efe8d8]'
                          }`}
                        >
                          {entry.rank}位
                        </span>
                        <div className="w-10 h-10 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                          <MonsterSpriteCanvas
                            species={entry.species}
                            isVariant={entry.isVariant}
                            pose={entry.rank === 1 ? 'train1' : 'walk1'}
                            animate={entry.rank === 1 || entry.isPlayer}
                            pixelSize={1}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-sm font-bold text-[#fffbf0]">
                            <span className="truncate">{entry.name}</span>
                            {entry.isPlayer && (
                              <span className="text-xs font-bold text-[#ffd866] shrink-0">
                                (自)
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#efe8d8] truncate">
                            {SPECIES_META[entry.species].name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-bold text-[#fffbf0] tabular-nums">
                          {entry.finalScore}pt
                        </div>
                        <div className="text-xs text-[#dcd3bc] tabular-nums">
                          基礎 {entry.baseTotal}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {allRevealed && playerResult && (
                <div className="rpg-subbox p-2.5 space-y-1.5 border-[#ffd866]">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-base font-bold text-[#fffbf0]">
                      結果：
                      <span className="text-[#ffd866] tabular-nums">
                        {playerResult.rank}位
                      </span>
                    </span>
                    <div className="flex items-center gap-2.5 text-sm font-bold tabular-nums">
                      <span className="text-[#ffd866]">
                        賞金 +{currentRun.prizeGold}G
                      </span>
                      {currentRun.fameGained > 0 && (
                        <span className="text-[#9be880]">
                          名声 +{currentRun.fameGained}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#fffbf0] leading-relaxed">
                    {getTournamentComment(
                      currentRun.monster,
                      playerResult.rank,
                      currentRun.league,
                      themeDisplayLabel,
                      currentRun.isGrandPrix
                    )}
                  </p>
                </div>
              )}
            </div>

            {allRevealed && playerResult && (
              <div className="shrink-0 pt-1">
                <button
                  type="button"
                  onClick={handleNextAfterResult}
                  className="w-full min-h-[46px] px-6 py-2 text-sm sm:text-base rpg-btn-primary whitespace-nowrap"
                >
                  {runIndex < runs.length - 1
                    ? `テーマ大会「${themeDisplayLabel}」へ進む`
                    : 'シーズン収支決算へ'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
