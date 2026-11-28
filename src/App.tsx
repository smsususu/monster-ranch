import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { BreedingModal } from './components/BreedingModal';
import { ClearCelebrationModal } from './components/ClearCelebrationModal';
import { DexModal } from './components/DexModal';
import { EggShopModal } from './components/EggShopModal';
import {
  EnvironmentBanner,
  type EnvironmentNotice,
} from './components/EnvironmentBanner';
import { FamilyTreeModal } from './components/FamilyTreeModal';
import { MonsterDetailPanel } from './components/MonsterDetailPanel';
import { PartnerSelectScreen } from './components/PartnerSelectScreen';
import { PixelIconCanvas } from './components/PixelSpriteCanvas';
import { RanchCanvas } from './components/RanchCanvas';
import { RetiredRecordsModal } from './components/RetiredRecordsModal';
import { RetirementModal } from './components/RetirementModal';
import { SettingsModal } from './components/SettingsModal';
import { SettlementModal } from './components/SettlementModal';
import { StartScreen } from './components/StartScreen';
import {
  TournamentModal,
  type DualTournamentCompletion,
  type LeagueOutcomeEntry,
} from './components/TournamentModal';
import {
  ACHIEVEMENT_META,
  BASE_SPECIES_LIST,
  BREED_COST,
  createEmptyDex,
  createInitialMonsters,
  createStarterMonster,
  FAME_UNLOCKS,
  generateSeasonVisitor,
  getAdjustedFeedPrice,
  getDexCompletion,
  getMaxRanchMonsters,
  getNextUpheavalSeason,
  getSeasonOfYear,
  getShopPrice,
  getUpheavalLabel,
  GRAND_PRIX_SEASON,
  INITIAL_GOLD,
  isFameUnlocked,
  isPositiveUpheaval,
  isRetiringThisSeason,
  NG_PLUS_GOLD_BONUS,
  pickRandomTheme,
  pickRandomTrend,
  pickSeasonEventText,
  registerMonstersInDex,
  rollUpheaval,
  SEASON_DURATION_SECONDS,
  SPECIES_META,
  SUBSIDY_AMOUNT,
  SUBSIDY_MAX_SEASON,
  toRetiredMonster,
  TREND_META,
  UPKEEP_PER_MONSTER,
  VISITOR_BREED_COST,
  type BreedingOutcome,
  type PartnerCandidate,
} from './data/gameData';
import type {
  AchievementId,
  ActiveOverlay,
  ActivePlayPhase,
  ActiveSessionSnapshot,
  ActiveUpheaval,
  DexRecord,
  FeedId,
  FloatingText,
  GamePhase,
  MetaProgress,
  Monster,
  PendingNextSeasonPlan,
  PersistedTournamentState,
  RanchParticle,
  RetiredMonster,
  SaveGamePayload,
  SeasonSettlementSummary,
  ShopTier,
  SpeciesId,
  SpeedMultiplier,
  StatKey,
  ThemeTopicId,
  TrendId,
  VisitorMonster,
} from './types/game';
import {
  advanceSimulation,
  startFeedAction,
  startRestAction,
  startTrainAction,
} from './utils/simulation';
import { retroSfx } from './utils/sound';
import {
  clearActiveSession,
  loadActiveSession,
  loadGameFromLocalStorage,
  loadMetaProgress,
  saveActiveSession,
  saveGameToLocalStorage,
} from './utils/storage';

let noticeSeq = 1;
function makeNotice(
  tone: EnvironmentNotice['tone'],
  title: string,
  body: string
): EnvironmentNotice {
  noticeSeq += 1;
  return { id: `notice-${noticeSeq}`, tone, title, body };
}

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface InitialBootstrapState {
  savedSnapshot: SaveGamePayload | null;
  metaProgress: MetaProgress;
  phase: GamePhase;
  overlay: ActiveOverlay;
  payload: SaveGamePayload | null;
  tournamentState: PersistedTournamentState | null;
  settlementSummary: SeasonSettlementSummary | null;
  pendingRetirees: RetiredMonster[];
  pendingContinuing: Monster[];
  retireeIndex: number;
  committedTournamentLeagues: string[];
  pendingNextSeasonPlan: PendingNextSeasonPlan | null;
  initialResumeToast: string | null;
}

function resolveInitialBootstrap(): InitialBootstrapState {
  const savedSnapshot = loadGameFromLocalStorage();
  const metaProgress = loadMetaProgress(savedSnapshot);
  const session = loadActiveSession();

  if (!session) {
    return {
      savedSnapshot,
      metaProgress,
      phase: 'START',
      overlay: 'none',
      payload: null,
      tournamentState: null,
      settlementSummary: null,
      pendingRetirees: [],
      pendingContinuing: [],
      retireeIndex: 0,
      committedTournamentLeagues: [],
      pendingNextSeasonPlan: null,
      initialResumeToast: null,
    };
  }

  let payload = session.livePayload;
  const syncedDex = registerMonstersInDex(payload.dex, [
    ...payload.monsters,
    ...payload.retiredMonsters,
  ]);
  const visitor =
    payload.seasonVisitor ??
    (isFameUnlocked(payload.fame, 'visitor_breeding')
      ? generateSeasonVisitor(payload.season)
      : null);
  payload = {
    ...payload,
    dex: syncedDex,
    seasonVisitor: visitor,
  };

  let initialResumeToast: string | null = null;
  const nowMs = Date.now();
  const realElapsedSec = Math.max(
    0,
    Math.min(3600, (nowMs - session.lastActiveAt) / 1000)
  );

  if (
    session.phase === 'RANCH' &&
    session.overlay === 'none' &&
    realElapsedSec >= 0.5
  ) {
    const rawGameDelta = realElapsedSec * payload.speed;
    const maxSafeGameDelta =
      payload.seasonTimeLeft > 1.5
        ? Math.max(0, payload.seasonTimeLeft - 1.5)
        : 0;
    const effectiveGameDelta = Math.min(rawGameDelta, maxSafeGameDelta);
    if (effectiveGameDelta > 0) {
      const trainingBoom = payload.activeUpheaval?.kind === 'training_boom';
      const heatwaveFatigue =
        payload.activeUpheaval?.kind === 'heatwave_fatigue';
      const trainingFacility = isFameUnlocked(
        payload.fame,
        'training_facility'
      );
      const sim = advanceSimulation(
        payload.monsters,
        payload.seasonTimeLeft,
        effectiveGameDelta,
        trainingBoom,
        trainingFacility,
        heatwaveFatigue
      );
      payload = {
        ...payload,
        savedAt: nowMs,
        monsters: sim.monsters,
        seasonTimeLeft: sim.seasonTimeLeft,
      };
      saveGameToLocalStorage(payload);
    }
    if (realElapsedSec >= 3) {
      initialResumeToast = '離れている間の時間が進みました';
    }
    saveActiveSession({
      ...session,
      lastActiveAt: nowMs,
      livePayload: payload,
    });
  } else {
    saveActiveSession({
      ...session,
      lastActiveAt: nowMs,
      livePayload: payload,
    });
  }

  return {
    savedSnapshot: savedSnapshot ?? payload,
    metaProgress: {
      dex: syncedDex,
      unlockedAchievements: payload.unlockedAchievements,
      titles: payload.titles,
      hasClearedOnce: payload.hasClearedOnce,
      playthroughCount: payload.playthroughCount,
    },
    phase: session.phase,
    overlay: session.overlay,
    payload,
    tournamentState: session.tournamentState ?? null,
    settlementSummary: session.settlementSummary ?? null,
    pendingRetirees: session.pendingRetirees ?? [],
    pendingContinuing: session.pendingContinuing ?? [],
    retireeIndex: session.retireeIndex ?? 0,
    committedTournamentLeagues: session.committedTournamentLeagues ?? [],
    pendingNextSeasonPlan: session.pendingNextSeasonPlan ?? null,
    initialResumeToast,
  };
}

export default function App() {
  const [initialBoot] = useState<InitialBootstrapState>(() =>
    resolveInitialBootstrap()
  );
  const bootPayload = initialBoot.payload;

  const [savedSnapshot, setSavedSnapshot] = useState<SaveGamePayload | null>(
    () => initialBoot.savedSnapshot
  );
  const [metaProgress, setMetaProgress] = useState<MetaProgress>(
    () => initialBoot.metaProgress
  );
  const [phase, setPhase] = useState<GamePhase>(() => initialBoot.phase);
  const [pendingStartMode, setPendingStartMode] = useState<'new' | 'ng_plus'>(
    'new'
  );
  const [season, setSeason] = useState<number>(() => bootPayload?.season ?? 1);
  const [seasonTimeLeft, setSeasonTimeLeft] = useState<number>(
    () => bootPayload?.seasonTimeLeft ?? SEASON_DURATION_SECONDS
  );
  const [speed, setSpeed] = useState<SpeedMultiplier>(
    () => bootPayload?.speed ?? 1
  );
  const [gold, setGold] = useState<number>(
    () => bootPayload?.gold ?? INITIAL_GOLD
  );
  const [bredThisSeason, setBredThisSeason] = useState<boolean>(
    () => bootPayload?.bredThisSeason ?? false
  );
  const [monsters, setMonsters] = useState<Monster[]>(
    () => bootPayload?.monsters ?? createInitialMonsters()
  );
  const [retiredMonsters, setRetiredMonsters] = useState<RetiredMonster[]>(
    () => bootPayload?.retiredMonsters ?? []
  );
  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(
    () => bootPayload?.selectedMonsterId ?? 'm-1'
  );

  // Environment & Dual-League State
  const [currentTheme, setCurrentTheme] = useState<ThemeTopicId>(
    () => bootPayload?.currentTheme ?? pickRandomTheme()
  );
  const [nextTheme, setNextTheme] = useState<ThemeTopicId>(
    () => bootPayload?.nextTheme ?? pickRandomTheme()
  );
  const [activeTrend, setActiveTrend] = useState<TrendId>(
    () => bootPayload?.activeTrend ?? pickRandomTrend()
  );
  const [trendStartSeason, setTrendStartSeason] = useState<number>(
    () => bootPayload?.trendStartSeason ?? 1
  );
  const [activeUpheaval, setActiveUpheaval] = useState<ActiveUpheaval | null>(
    () => bootPayload?.activeUpheaval ?? null
  );
  const [nextUpheavalSeason, setNextUpheavalSeason] = useState<number>(
    () => bootPayload?.nextUpheavalSeason ?? getNextUpheavalSeason(1)
  );
  const [notices, setNotices] = useState<EnvironmentNotice[]>([]);

  // Phase 4: Fame, Visitor, Dex, Achievements, Titles, Clear & NG+
  const [fame, setFame] = useState<number>(() => bootPayload?.fame ?? 0);
  const [visitorBredThisSeason, setVisitorBredThisSeason] = useState<boolean>(
    () => bootPayload?.visitorBredThisSeason ?? false
  );
  const [seasonVisitor, setSeasonVisitor] = useState<VisitorMonster | null>(
    () => bootPayload?.seasonVisitor ?? null
  );
  const [dex, setDex] = useState<DexRecord>(
    () => bootPayload?.dex ?? createEmptyDex()
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<
    AchievementId[]
  >(() => bootPayload?.unlockedAchievements ?? []);
  const [titles, setTitles] = useState<string[]>(
    () => bootPayload?.titles ?? []
  );
  const [hasClearedOnce, setHasClearedOnce] = useState<boolean>(
    () => bootPayload?.hasClearedOnce ?? false
  );
  const [playthroughCount, setPlaythroughCount] = useState<number>(
    () => bootPayload?.playthroughCount ?? 1
  );
  const [totalTournamentWins, setTotalTournamentWins] = useState<number>(
    () => bootPayload?.totalTournamentWins ?? 0
  );
  const [totalRetirements, setTotalRetirements] = useState<number>(
    () => bootPayload?.totalRetirements ?? 0
  );

  // Transient Visual & Transition States
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [particles, setParticles] = useState<RanchParticle[]>([]);
  const [settlementSummary, setSettlementSummary] =
    useState<SeasonSettlementSummary | null>(
      () => initialBoot.settlementSummary
    );
  const [pendingRetirees, setPendingRetirees] = useState<RetiredMonster[]>(
    () => initialBoot.pendingRetirees
  );
  const [pendingContinuing, setPendingContinuing] = useState<Monster[]>(
    () => initialBoot.pendingContinuing
  );
  const [retireeIndex, setRetireeIndex] = useState<number>(
    () => initialBoot.retireeIndex
  );
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(
    () => initialBoot.overlay
  );
  const [restoredTournamentState, setRestoredTournamentState] =
    useState<PersistedTournamentState | null>(
      () => initialBoot.tournamentState
    );
  const [resumeToast, setResumeToast] = useState<string | null>(
    () => initialBoot.initialResumeToast
  );
  const [muted, setMuted] = useState<boolean>(false);

  // Refs for accurate real-time simulation, catch-up, and auto-save
  const monstersRef = useRef<Monster[]>(monsters);
  const retiredRef = useRef<RetiredMonster[]>(retiredMonsters);
  const seasonTimeRef = useRef<number>(seasonTimeLeft);
  const seasonRef = useRef<number>(season);
  const speedRef = useRef<SpeedMultiplier>(speed);
  const goldRef = useRef<number>(gold);
  const bredRef = useRef<boolean>(bredThisSeason);
  const selectedIdRef = useRef<string>(selectedMonsterId);
  const currentThemeRef = useRef<ThemeTopicId>(currentTheme);
  const nextThemeRef = useRef<ThemeTopicId>(nextTheme);
  const activeTrendRef = useRef<TrendId>(activeTrend);
  const trendStartRef = useRef<number>(trendStartSeason);
  const activeUpheavalRef = useRef<ActiveUpheaval | null>(activeUpheaval);
  const nextUpheavalRef = useRef<number>(nextUpheavalSeason);
  const fameRef = useRef<number>(fame);
  const visitorBredRef = useRef<boolean>(visitorBredThisSeason);
  const seasonVisitorRef = useRef<VisitorMonster | null>(seasonVisitor);
  const dexRef = useRef<DexRecord>(dex);
  const achievementsRef = useRef<AchievementId[]>(unlockedAchievements);
  const titlesRef = useRef<string[]>(titles);
  const hasClearedRef = useRef<boolean>(hasClearedOnce);
  const playthroughRef = useRef<number>(playthroughCount);
  const totalWinsRef = useRef<number>(totalTournamentWins);
  const totalRetirementsRef = useRef<number>(totalRetirements);
  const queuedSeasonNoticesRef = useRef<EnvironmentNotice[]>([]);
  const committedTournamentLeaguesRef = useRef<Set<string>>(
    new Set(initialBoot.committedTournamentLeagues)
  );
  const pendingNextSeasonPlanRef = useRef<PendingNextSeasonPlan | null>(
    initialBoot.pendingNextSeasonPlan
  );
  const tournamentStateRef = useRef<PersistedTournamentState | null>(
    initialBoot.tournamentState
  );
  const settlementSummaryRef = useRef<SeasonSettlementSummary | null>(
    initialBoot.settlementSummary
  );
  const pendingRetireesRef = useRef<RetiredMonster[]>(
    initialBoot.pendingRetirees
  );
  const pendingContinuingRef = useRef<Monster[]>(initialBoot.pendingContinuing);
  const retireeIndexRef = useRef<number>(initialBoot.retireeIndex);
  const resumeToastTimerRef = useRef<number | null>(null);

  const phaseRef = useRef<GamePhase>(phase);
  const overlayRef = useRef<ActiveOverlay>(activeOverlay);
  const floatingRef = useRef<FloatingText[]>(floatingTexts);
  const particlesRef = useRef<RanchParticle[]>(particles);
  const lastTimestampRef = useRef<number>(Date.now());
  const lastUiCommitRef = useRef<number>(Date.now());

  const showResumeToast = useCallback(
    (message = '離れている間の時間が進みました') => {
      if (resumeToastTimerRef.current !== null) {
        window.clearTimeout(resumeToastTimerRef.current);
      }
      setResumeToast(message);
      resumeToastTimerRef.current = window.setTimeout(() => {
        setResumeToast(null);
        resumeToastTimerRef.current = null;
      }, 4500);
    },
    []
  );

  useEffect(() => {
    if (initialBoot.initialResumeToast) {
      resumeToastTimerRef.current = window.setTimeout(() => {
        setResumeToast(null);
        resumeToastTimerRef.current = null;
      }, 4500);
    }
    return () => {
      if (resumeToastTimerRef.current !== null) {
        window.clearTimeout(resumeToastTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildSavePayload = useCallback((): SaveGamePayload => {
    return {
      version: 1,
      savedAt: Date.now(),
      season: seasonRef.current,
      seasonTimeLeft: seasonTimeRef.current,
      speed: speedRef.current,
      gold: goldRef.current,
      bredThisSeason: bredRef.current,
      selectedMonsterId: selectedIdRef.current,
      monsters: monstersRef.current,
      retiredMonsters: retiredRef.current,
      currentTheme: currentThemeRef.current,
      nextTheme: nextThemeRef.current,
      activeTrend: activeTrendRef.current,
      trendStartSeason: trendStartRef.current,
      activeUpheaval: activeUpheavalRef.current,
      nextUpheavalSeason: nextUpheavalRef.current,
      fame: fameRef.current,
      visitorBredThisSeason: visitorBredRef.current,
      seasonVisitor: seasonVisitorRef.current,
      dex: dexRef.current,
      unlockedAchievements: achievementsRef.current,
      titles: titlesRef.current,
      hasClearedOnce: hasClearedRef.current,
      playthroughCount: playthroughRef.current,
      totalTournamentWins: totalWinsRef.current,
      totalRetirements: totalRetirementsRef.current,
    };
  }, []);

  const persistActiveSession = useCallback(() => {
    const currentPhase = phaseRef.current;
    if (currentPhase === 'START' || currentPhase === 'PARTNER_SELECT') return;
    if (monstersRef.current.length === 0) return;

    const snapshot: ActiveSessionSnapshot = {
      version: 1,
      active: true,
      phase: currentPhase as ActivePlayPhase,
      lastActiveAt: Date.now(),
      overlay: overlayRef.current,
      livePayload: buildSavePayload(),
      tournamentState:
        currentPhase === 'TOURNAMENT' ? tournamentStateRef.current : null,
      settlementSummary:
        currentPhase === 'SETTLEMENT' ||
        currentPhase === 'CLEAR' ||
        currentPhase === 'RETIREMENT'
          ? settlementSummaryRef.current
          : null,
      pendingRetirees:
        currentPhase === 'SETTLEMENT' ||
        currentPhase === 'CLEAR' ||
        currentPhase === 'RETIREMENT'
          ? pendingRetireesRef.current
          : [],
      pendingContinuing:
        currentPhase === 'SETTLEMENT' ||
        currentPhase === 'CLEAR' ||
        currentPhase === 'RETIREMENT'
          ? pendingContinuingRef.current
          : [],
      retireeIndex: currentPhase === 'RETIREMENT' ? retireeIndexRef.current : 0,
      committedTournamentLeagues: Array.from(
        committedTournamentLeaguesRef.current
      ),
      pendingNextSeasonPlan:
        currentPhase === 'SETTLEMENT' ||
        currentPhase === 'CLEAR' ||
        currentPhase === 'RETIREMENT'
          ? pendingNextSeasonPlanRef.current
          : null,
    };
    saveActiveSession(snapshot);
  }, [buildSavePayload]);

  const persistCurrentState = useCallback(
    (overridePayload?: SaveGamePayload) => {
      if (!overridePayload) {
        if (
          phaseRef.current === 'START' ||
          phaseRef.current === 'PARTNER_SELECT'
        ) {
          return;
        }
        if (monstersRef.current.length === 0) return;
      }
      const payload = overridePayload ?? buildSavePayload();
      saveGameToLocalStorage(payload);
      if (!overridePayload) {
        persistActiveSession();
      }
    },
    [buildSavePayload, persistActiveSession]
  );

  const handleTournamentStateChange = useCallback(
    (nextState: PersistedTournamentState) => {
      tournamentStateRef.current = nextState;
      persistActiveSession();
    },
    [persistActiveSession]
  );

  const pushNotices = useCallback((items: EnvironmentNotice[]) => {
    if (items.length === 0) return;
    if (phaseRef.current === 'RANCH') {
      setNotices((prev) => [...prev, ...items]);
    } else {
      queuedSeasonNoticesRef.current = [
        ...queuedSeasonNoticesRef.current,
        ...items,
      ];
    }
  }, []);

  const unlockAchievements = useCallback(
    (candidates: AchievementId[]) => {
      const newlyUnlocked = candidates.filter(
        (id) => !achievementsRef.current.includes(id)
      );
      if (newlyUnlocked.length === 0) return;
      const nextList = [...achievementsRef.current, ...newlyUnlocked];
      achievementsRef.current = nextList;
      setUnlockedAchievements(nextList);
      retroSfx.trainDone();

      const newNotices = newlyUnlocked.map((id) => {
        const def = ACHIEVEMENT_META[id];
        return makeNotice(
          'boom',
          '実績達成',
          `「${def.title}」を達成しました！（${def.description}）`
        );
      });
      pushNotices(newNotices);
    },
    [pushNotices]
  );

  const syncDexAndCheckAchievements = useCallback(
    (newMonsters: Monster[]) => {
      const nextDex = registerMonstersInDex(dexRef.current, newMonsters);
      dexRef.current = nextDex;
      setDex(nextDex);

      const candidateAchievements: AchievementId[] = [];
      if (newMonsters.some((m) => m.isVariant)) {
        candidateAchievements.push('shiny_born');
      }
      if (newMonsters.some((m) => SPECIES_META[m.species].isHybrid)) {
        candidateAchievements.push('hybrid_born');
      }
      if (newMonsters.some((m) => m.generation >= 3)) {
        candidateAchievements.push('gen_3');
      }
      if (getDexCompletion(nextDex).percent >= 50) {
        candidateAchievements.push('dex_half');
      }
      unlockAchievements(candidateAchievements);
    },
    [unlockAchievements]
  );

  const awardFame = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      const prevFame = fameRef.current;
      const nextFame = prevFame + amount;
      fameRef.current = nextFame;
      setFame(nextFame);

      const newlyCrossed = FAME_UNLOCKS.filter(
        (u) => prevFame < u.threshold && nextFame >= u.threshold
      );
      if (newlyCrossed.length > 0) {
        const unlockNotices = newlyCrossed.map((u) =>
          makeNotice(
            'boom',
            '名声解放',
            `名声${u.threshold}到達！「${u.title}」が解放されました（${u.description}）`
          )
        );
        pushNotices(unlockNotices);

        if (
          newlyCrossed.some((u) => u.id === 'visitor_breeding') &&
          !seasonVisitorRef.current
        ) {
          const visitor = generateSeasonVisitor(seasonRef.current);
          seasonVisitorRef.current = visitor;
          setSeasonVisitor(visitor);
        }
      }
    },
    [pushNotices]
  );

  // Auto-save whenever core state changes during active ranch play
  useEffect(() => {
    if (phase !== 'RANCH') return;
    persistCurrentState();
  }, [
    phase,
    season,
    gold,
    bredThisSeason,
    visitorBredThisSeason,
    speed,
    monsters.length,
    retiredMonsters.length,
    selectedMonsterId,
    currentTheme,
    nextTheme,
    activeTrend,
    activeUpheaval,
    fame,
    unlockedAchievements.length,
    titles.length,
    hasClearedOnce,
    persistCurrentState,
  ]);

  // Periodic auto-save every 3 seconds + save on page hide/freeze/unload for ALL active phases
  useEffect(() => {
    if (phase === 'START' || phase === 'PARTNER_SELECT') return;

    const persistForCurrentPhase = () => {
      if (phaseRef.current === 'RANCH') {
        persistCurrentState();
      } else {
        persistActiveSession();
      }
    };

    persistForCurrentPhase();

    const intervalId = window.setInterval(persistForCurrentPhase, 3000);
    const handleUnload = () => persistForCurrentPhase();
    const handleVisibilitySave = () => {
      if (document.visibilityState === 'hidden') {
        persistForCurrentPhase();
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    document.addEventListener('visibilitychange', handleVisibilitySave);
    document.addEventListener('freeze', handleUnload);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      document.removeEventListener('visibilitychange', handleVisibilitySave);
      document.removeEventListener('freeze', handleUnload);
    };
  }, [phase, persistCurrentState, persistActiveSession]);

  const processElapsedRealTime = useCallback(
    (nowMs: number, fromTabResume = false) => {
      if (phaseRef.current !== 'RANCH' || overlayRef.current !== 'none') {
        lastTimestampRef.current = nowMs;
        return;
      }

      const realDeltaSec = Math.max(
        0,
        Math.min(3600, (nowMs - lastTimestampRef.current) / 1000)
      );
      lastTimestampRef.current = nowMs;
      if (realDeltaSec <= 0) return;

      const isResumeCatchUp = fromTabResume || realDeltaSec >= 3;
      const rawGameDeltaSec = realDeltaSec * speedRef.current;
      // On tab resume catch-up, advance training/rest/needs accurately without forcing
      // an immediate modal/screen transition on the return frame.
      const gameDeltaSec =
        isResumeCatchUp && realDeltaSec >= 1
          ? Math.min(
              rawGameDeltaSec,
              seasonTimeRef.current > 1.5
                ? Math.max(0, seasonTimeRef.current - 1.5)
                : 0
            )
          : rawGameDeltaSec;

      const trainingBoom = activeUpheavalRef.current?.kind === 'training_boom';
      const heatwaveFatigue =
        activeUpheavalRef.current?.kind === 'heatwave_fatigue';
      const trainingFacility = isFameUnlocked(
        fameRef.current,
        'training_facility'
      );

      const sim = advanceSimulation(
        monstersRef.current,
        seasonTimeRef.current,
        gameDeltaSec,
        trainingBoom,
        trainingFacility,
        heatwaveFatigue
      );

      monstersRef.current = sim.monsters;
      seasonTimeRef.current = sim.seasonTimeLeft;

      const fxDt = Math.min(realDeltaSec, 0.2);
      const nextTexts = [...floatingRef.current, ...sim.newFloatingTexts]
        .map((ft) => ({
          ...ft,
          y: ft.y - 12 * fxDt,
          life: ft.life - fxDt,
        }))
        .filter((ft) => ft.life > 0);

      const nextParticles = [...particlesRef.current, ...sim.newParticles]
        .map((p) => ({
          ...p,
          x: p.x + p.vx * fxDt,
          y: p.y + p.vy * fxDt,
          vy:
            p.kind === 'crumb' || p.kind === 'sweat'
              ? p.vy + 26 * fxDt
              : p.vy,
          life: p.life - fxDt,
        }))
        .filter((p) => p.life > 0);

      floatingRef.current = nextTexts;
      particlesRef.current = nextParticles;

      const actionCompleted =
        sim.completedTraining || sim.completedEating || sim.completedResting;
      const shouldCommitUi =
        isResumeCatchUp ||
        actionCompleted ||
        sim.seasonEnded ||
        nowMs - lastUiCommitRef.current >= 33;

      if (shouldCommitUi) {
        lastUiCommitRef.current = nowMs;
        setMonsters(sim.monsters);
        setSeasonTimeLeft(sim.seasonTimeLeft);
        setFloatingTexts(nextTexts);
        setParticles(nextParticles);
      }

      if (isResumeCatchUp && realDeltaSec >= 3) {
        showResumeToast('離れている間の時間が進みました');
        persistCurrentState();
      }

      if (actionCompleted) {
        if (sim.completedTraining) retroSfx.trainDone();
        else if (sim.completedEating) retroSfx.feed();
        else retroSfx.select();
        persistCurrentState();
      }

      if (sim.seasonEnded && !isResumeCatchUp) {
        committedTournamentLeaguesRef.current = new Set();
        pendingNextSeasonPlanRef.current = null;
        tournamentStateRef.current = null;
        setRestoredTournamentState(null);
        phaseRef.current = 'TOURNAMENT';
        setPhase('TOURNAMENT');
        persistActiveSession();
        retroSfx.tournamentStart();
      }
    },
    [persistActiveSession, persistCurrentState, showResumeToast]
  );

  // Main requestAnimationFrame loop + visibilitychange / focus / pageshow catch-up
  useEffect(() => {
    if (phase !== 'RANCH') return;
    lastTimestampRef.current = Date.now();

    let rafId = 0;
    const loop = () => {
      processElapsedRealTime(Date.now(), false);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        processElapsedRealTime(Date.now(), true);
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pageshow', handleResume);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pageshow', handleResume);
    };
  }, [phase, processElapsedRealTime]);

  const applySavePayload = (
    payload: SaveGamePayload,
    initialNotices: EnvironmentNotice[] = []
  ) => {
    const syncedDex = registerMonstersInDex(payload.dex, [
      ...payload.monsters,
      ...payload.retiredMonsters,
    ]);
    const visitor =
      payload.seasonVisitor ??
      (isFameUnlocked(payload.fame, 'visitor_breeding')
        ? generateSeasonVisitor(payload.season)
        : null);

    monstersRef.current = payload.monsters;
    retiredRef.current = payload.retiredMonsters;
    seasonTimeRef.current =
      payload.seasonTimeLeft > 0
        ? payload.seasonTimeLeft
        : SEASON_DURATION_SECONDS;
    seasonRef.current = payload.season;
    speedRef.current = payload.speed;
    goldRef.current = payload.gold;
    bredRef.current = payload.bredThisSeason;
    selectedIdRef.current = payload.selectedMonsterId;
    currentThemeRef.current = payload.currentTheme;
    nextThemeRef.current = payload.nextTheme;
    activeTrendRef.current = payload.activeTrend;
    trendStartRef.current = payload.trendStartSeason;
    activeUpheavalRef.current = payload.activeUpheaval;
    nextUpheavalRef.current = payload.nextUpheavalSeason;
    fameRef.current = payload.fame;
    visitorBredRef.current = payload.visitorBredThisSeason;
    seasonVisitorRef.current = visitor;
    dexRef.current = syncedDex;
    achievementsRef.current = payload.unlockedAchievements;
    titlesRef.current = payload.titles;
    hasClearedRef.current = payload.hasClearedOnce;
    playthroughRef.current = payload.playthroughCount;
    totalWinsRef.current = payload.totalTournamentWins;
    totalRetirementsRef.current = payload.totalRetirements;
    queuedSeasonNoticesRef.current = [];
    committedTournamentLeaguesRef.current = new Set();
    pendingNextSeasonPlanRef.current = null;
    tournamentStateRef.current = null;
    settlementSummaryRef.current = null;
    pendingRetireesRef.current = [];
    pendingContinuingRef.current = [];
    retireeIndexRef.current = 0;
    floatingRef.current = [];
    particlesRef.current = [];
    overlayRef.current = 'none';
    phaseRef.current = 'RANCH';
    lastTimestampRef.current = Date.now();
    lastUiCommitRef.current = Date.now();

    setMonsters(payload.monsters);
    setRetiredMonsters(payload.retiredMonsters);
    setSeason(payload.season);
    setSeasonTimeLeft(seasonTimeRef.current);
    setSpeed(payload.speed);
    setGold(payload.gold);
    setBredThisSeason(payload.bredThisSeason);
    setSelectedMonsterId(payload.selectedMonsterId);
    setCurrentTheme(payload.currentTheme);
    setNextTheme(payload.nextTheme);
    setActiveTrend(payload.activeTrend);
    setTrendStartSeason(payload.trendStartSeason);
    setActiveUpheaval(payload.activeUpheaval);
    setNextUpheavalSeason(payload.nextUpheavalSeason);
    setFame(payload.fame);
    setVisitorBredThisSeason(payload.visitorBredThisSeason);
    setSeasonVisitor(visitor);
    setDex(syncedDex);
    setUnlockedAchievements(payload.unlockedAchievements);
    setTitles(payload.titles);
    setHasClearedOnce(payload.hasClearedOnce);
    setPlaythroughCount(payload.playthroughCount);
    setTotalTournamentWins(payload.totalTournamentWins);
    setTotalRetirements(payload.totalRetirements);

    setNotices(initialNotices);
    setFloatingTexts([]);
    setParticles([]);
    setRestoredTournamentState(null);
    setSettlementSummary(null);
    setPendingRetirees([]);
    setPendingContinuing([]);
    setRetireeIndex(0);
    setActiveOverlay('none');
    setPhase('RANCH');

    const normalizedPayload: SaveGamePayload = {
      ...payload,
      dex: syncedDex,
      seasonVisitor: visitor,
    };
    saveGameToLocalStorage(normalizedPayload);
    persistActiveSession();
    setSavedSnapshot(normalizedPayload);
    setMetaProgress({
      dex: syncedDex,
      unlockedAchievements: payload.unlockedAchievements,
      titles: payload.titles,
      hasClearedOnce: payload.hasClearedOnce,
      playthroughCount: payload.playthroughCount,
    });
  };

  const handleStartNewGame = () => {
    retroSfx.select();
    setPendingStartMode('new');
    overlayRef.current = 'none';
    setActiveOverlay('none');
    phaseRef.current = 'PARTNER_SELECT';
    setPhase('PARTNER_SELECT');
  };

  const handleStartNewGamePlus = () => {
    retroSfx.select();
    setPendingStartMode('ng_plus');
    overlayRef.current = 'none';
    setActiveOverlay('none');
    phaseRef.current = 'PARTNER_SELECT';
    setPhase('PARTNER_SELECT');
  };

  const handleConfirmPartner = (
    candidate: PartnerCandidate,
    customName: string
  ) => {
    const partnerBase = createStarterMonster(candidate.species, {
      customName,
      isVariant: false,
      personality: candidate.personality,
      stats: candidate.stats,
      traits: candidate.traits,
      spot: { x: 160, y: 120 },
    });
    const partner: Monster = {
      ...partnerBase,
      id: 'm-1',
      facing: 'right',
    };
    const starters = [partner];
    const firstTheme = pickRandomTheme();
    const secondTheme = pickRandomTheme(firstTheme);
    const firstTrend = pickRandomTrend();

    if (pendingStartMode === 'ng_plus') {
      const carriedDex = registerMonstersInDex(metaProgress.dex, starters);
      const carriedAchievements = [...metaProgress.unlockedAchievements];
      if (
        getDexCompletion(carriedDex).percent >= 50 &&
        !carriedAchievements.includes('dex_half')
      ) {
        carriedAchievements.push('dex_half');
      }
      const nextPlaythrough = Math.max(2, metaProgress.playthroughCount + 1);
      const startGold = INITIAL_GOLD + NG_PLUS_GOLD_BONUS;

      const freshNgPlus: SaveGamePayload = {
        version: 1,
        savedAt: Date.now(),
        season: 1,
        seasonTimeLeft: SEASON_DURATION_SECONDS,
        speed: 1,
        gold: startGold,
        bredThisSeason: false,
        selectedMonsterId: partner.id,
        monsters: starters,
        retiredMonsters: [],
        currentTheme: firstTheme,
        nextTheme: secondTheme,
        activeTrend: firstTrend,
        trendStartSeason: 1,
        activeUpheaval: null,
        nextUpheavalSeason: getNextUpheavalSeason(1),
        fame: 0,
        visitorBredThisSeason: false,
        seasonVisitor: null,
        dex: carriedDex,
        unlockedAchievements: carriedAchievements,
        titles: [...metaProgress.titles],
        hasClearedOnce: metaProgress.hasClearedOnce,
        playthroughCount: nextPlaythrough,
        totalTournamentWins: 0,
        totalRetirements: 0,
      };
      setActiveOverlay('none');
      applySavePayload(freshNgPlus, [
        makeNotice(
          'boom',
          `${nextPlaythrough}周目開始`,
          `${partner.name}と共に${nextPlaythrough}周目を開始！図鑑・実績・称号を引き継ぎ、初期資金+${NG_PLUS_GOLD_BONUS}Gボーナス（計${startGold}G）でスタートします。`
        ),
        makeNotice(
          'info',
          '流行発生',
          `「${TREND_META[firstTrend].label}」が到来！（${TREND_META[firstTrend].description}）`
        ),
      ]);
      return;
    }

    const initialDex = registerMonstersInDex(createEmptyDex(), starters);
    const fresh: SaveGamePayload = {
      version: 1,
      savedAt: Date.now(),
      season: 1,
      seasonTimeLeft: SEASON_DURATION_SECONDS,
      speed: 1,
      gold: INITIAL_GOLD,
      bredThisSeason: false,
      selectedMonsterId: partner.id,
      monsters: starters,
      retiredMonsters: [],
      currentTheme: firstTheme,
      nextTheme: secondTheme,
      activeTrend: firstTrend,
      trendStartSeason: 1,
      activeUpheaval: null,
      nextUpheavalSeason: getNextUpheavalSeason(1),
      fame: 0,
      visitorBredThisSeason: false,
      seasonVisitor: null,
      dex: initialDex,
      unlockedAchievements: [],
      titles: [],
      hasClearedOnce: false,
      playthroughCount: 1,
      totalTournamentWins: 0,
      totalRetirements: 0,
    };
    setActiveOverlay('none');
    applySavePayload(fresh, [
      makeNotice(
        'info',
        '牧場スタート',
        `パートナー「${partner.name}」と牧場生活が始まりました！資金が貯まったらショップで新しい仲間も迎えられます。`
      ),
      makeNotice('info', '春の便り', pickSeasonEventText(1)),
      makeNotice(
        'info',
        '流行発生',
        `「${TREND_META[firstTrend].label}」が到来！（${TREND_META[firstTrend].description}）`
      ),
    ]);
  };

  const handleContinueGame = () => {
    if (!savedSnapshot) return;
    retroSfx.select();
    setActiveOverlay('none');
    applySavePayload(savedSnapshot);
  };

  const handleSelectMonster = useCallback((id: string) => {
    retroSfx.select();
    selectedIdRef.current = id;
    setSelectedMonsterId(id);
  }, []);

  const handleFeed = (monsterId: string, feedId: FeedId): boolean => {
    const pricing = getAdjustedFeedPrice(
      feedId,
      seasonRef.current,
      activeUpheavalRef.current
    );
    if (goldRef.current < pricing.price) return false;
    const target = monstersRef.current.find((m) => m.id === monsterId);
    if (
      !target ||
      target.activity === 'eating' ||
      target.activity === 'training' ||
      target.activity === 'resting'
    ) {
      return false;
    }
    retroSfx.feed();
    const nextGold = goldRef.current - pricing.price;
    goldRef.current = nextGold;
    const updated = monstersRef.current.map((m) =>
      m.id === monsterId ? startFeedAction(m, feedId) : m
    );
    monstersRef.current = updated;
    lastUiCommitRef.current = Date.now();
    setGold(nextGold);
    setMonsters(updated);
    persistCurrentState();
    return true;
  };

  const handleTrain = (monsterId: string, stat: StatKey): boolean => {
    const target = monstersRef.current.find((m) => m.id === monsterId);
    if (
      !target ||
      target.activity === 'eating' ||
      target.activity === 'training' ||
      target.activity === 'resting'
    ) {
      return false;
    }
    retroSfx.trainStart();
    const updated = monstersRef.current.map((m) =>
      m.id === monsterId ? startTrainAction(m, stat) : m
    );
    monstersRef.current = updated;
    lastUiCommitRef.current = Date.now();
    setMonsters(updated);
    persistCurrentState();
    return true;
  };

  const handleRest = (monsterId: string): boolean => {
    const target = monstersRef.current.find((m) => m.id === monsterId);
    if (
      !target ||
      target.activity === 'eating' ||
      target.activity === 'training' ||
      target.activity === 'resting' ||
      target.fatigue <= 0.01
    ) {
      return false;
    }
    retroSfx.rest();
    const updated = monstersRef.current.map((m) =>
      m.id === monsterId ? startRestAction(m) : m
    );
    monstersRef.current = updated;
    const zzzParticle: RanchParticle = {
      id: `pt-rest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'zzz',
      x: target.x + 12,
      y: target.y - 34,
      vx: 4,
      vy: -13,
      color: '#fff8de',
      size: 4,
      life: 1.5,
      maxLife: 1.5,
    };
    const nextParticles = [...particlesRef.current, zzzParticle];
    particlesRef.current = nextParticles;
    lastUiCommitRef.current = Date.now();
    setMonsters(updated);
    setParticles(nextParticles);
    persistCurrentState();
    return true;
  };

  const handleBuyShopMonster = (
    species: SpeciesId,
    tier: ShopTier,
    customName: string
  ): Monster | null => {
    const maxCap = getMaxRanchMonsters(fameRef.current);
    const price = getShopPrice(species, tier);
    if (
      (tier !== 'basic' && !isFameUnlocked(fameRef.current, 'egg_shop')) ||
      goldRef.current < price ||
      monstersRef.current.length >= maxCap
    ) {
      return null;
    }

    const bought = createStarterMonster(species, {
      customName,
      isVariant: tier === 'basic' ? false : undefined,
      shinyChance:
        tier === 'shiny_egg' ? 0.35 : tier === 'rare_hybrid' ? 0.25 : 0,
      statBonus: tier === 'shiny_egg' ? 2 : 0,
      existingNames: monstersRef.current.map((m) => m.name),
    });
    const nextMonsters = [...monstersRef.current, bought];
    const nextGold = goldRef.current - price;

    monstersRef.current = nextMonsters;
    goldRef.current = nextGold;
    selectedIdRef.current = bought.id;

    setMonsters(nextMonsters);
    setGold(nextGold);
    setSelectedMonsterId(bought.id);
    syncDexAndCheckAchievements([bought]);
    persistCurrentState();
    return bought;
  };

  const handleRenameMonster = (monsterId: string, newName: string): boolean => {
    const trimmed = newName.trim().slice(0, 12);
    if (!trimmed) return false;

    const target = monstersRef.current.find((m) => m.id === monsterId);
    if (!target) return false;
    if (target.name === trimmed) return true;

    const oldName = target.name;
    const targetSpecies = target.species;

    const childrenOfTarget = new Set<string>();
    const allCurrentRecords: Array<Monster | RetiredMonster> = [
      ...monstersRef.current,
      ...retiredRef.current,
    ];
    for (const rec of allCurrentRecords) {
      if (
        rec.parents &&
        (rec.parents.fatherId === monsterId ||
          rec.parents.motherId === monsterId)
      ) {
        childrenOfTarget.add(rec.id);
      }
    }

    const applyRenameToRecord = <T extends Monster | RetiredMonster>(
      rec: T
    ): T => {
      let changed = false;
      let nextName = rec.name;
      if (rec.id === monsterId) {
        nextName = trimmed;
        changed = true;
      }

      let nextParents = rec.parents;
      if (rec.parents) {
        const matchFather =
          rec.parents.fatherId === monsterId ||
          (!rec.parents.fatherId &&
            rec.parents.fatherName === oldName &&
            rec.parents.fatherSpecies === targetSpecies);
        const matchMother =
          rec.parents.motherId === monsterId ||
          (!rec.parents.motherId &&
            !rec.parents.isVisitorMother &&
            rec.parents.motherName === oldName &&
            rec.parents.motherSpecies === targetSpecies);
        if (matchFather || matchMother) {
          nextParents = {
            ...rec.parents,
            fatherName: matchFather ? trimmed : rec.parents.fatherName,
            motherName: matchMother ? trimmed : rec.parents.motherName,
          };
          changed = true;
        }
      }

      let nextChildren = rec.children;
      if (rec.children.length > 0) {
        let childChanged = false;
        const mappedChildren = rec.children.map((c) => {
          const matchChild =
            c.childId === monsterId ||
            (!c.childId &&
              c.childName === oldName &&
              c.childSpecies === targetSpecies);
          const matchPartner =
            rec.id !== monsterId &&
            ((c.childId !== undefined && childrenOfTarget.has(c.childId)) ||
              (!c.childId &&
                c.partnerName === oldName &&
                c.partnerSpecies === targetSpecies));
          if (matchChild || matchPartner) {
            childChanged = true;
            return {
              ...c,
              childName: matchChild ? trimmed : c.childName,
              partnerName: matchPartner ? trimmed : c.partnerName,
            };
          }
          return c;
        });
        if (childChanged) {
          nextChildren = mappedChildren;
          changed = true;
        }
      }

      if (!changed) return rec;
      return {
        ...rec,
        name: nextName,
        parents: nextParents,
        children: nextChildren,
      };
    };

    const nextMonsters = monstersRef.current.map(applyRenameToRecord);
    const nextRetired = retiredRef.current.map(applyRenameToRecord);

    retroSfx.select();
    monstersRef.current = nextMonsters;
    retiredRef.current = nextRetired;
    lastUiCommitRef.current = Date.now();
    setMonsters(nextMonsters);
    setRetiredMonsters(nextRetired);
    persistCurrentState();
    return true;
  };

  const handleConfirmBreed = (
    fatherId: string,
    motherId: string,
    outcome: BreedingOutcome
  ) => {
    const maxCap = getMaxRanchMonsters(fameRef.current);
    if (
      goldRef.current < BREED_COST ||
      bredRef.current ||
      monstersRef.current.length >= maxCap
    ) {
      return;
    }

    const father = monstersRef.current.find((m) => m.id === fatherId);
    const mother = monstersRef.current.find((m) => m.id === motherId);
    if (!father || !mother) return;

    const child = outcome.child;

    const updatedParents = monstersRef.current.map((m) => {
      if (m.id === father.id) {
        return {
          ...m,
          children: [
            ...m.children,
            {
              childId: child.id,
              childName: child.name,
              childSpecies: child.species,
              partnerName: mother.name,
              partnerSpecies: mother.species,
              bornSeason: seasonRef.current,
            },
          ],
        };
      }
      if (m.id === mother.id) {
        return {
          ...m,
          children: [
            ...m.children,
            {
              childId: child.id,
              childName: child.name,
              childSpecies: child.species,
              partnerName: father.name,
              partnerSpecies: father.species,
              bornSeason: seasonRef.current,
            },
          ],
        };
      }
      return m;
    });

    const nextMonsters = [...updatedParents, child];
    const nextGold = goldRef.current - BREED_COST;

    monstersRef.current = nextMonsters;
    goldRef.current = nextGold;
    bredRef.current = true;
    selectedIdRef.current = child.id;

    setMonsters(nextMonsters);
    setGold(nextGold);
    setBredThisSeason(true);
    setSelectedMonsterId(child.id);
    syncDexAndCheckAchievements([child]);
    persistCurrentState();
  };

  const handleConfirmVisitorBreed = (
    ranchMonsterId: string,
    visitor: VisitorMonster,
    outcome: BreedingOutcome
  ) => {
    const maxCap = getMaxRanchMonsters(fameRef.current);
    if (
      !isFameUnlocked(fameRef.current, 'visitor_breeding') ||
      goldRef.current < VISITOR_BREED_COST ||
      visitorBredRef.current ||
      monstersRef.current.length >= maxCap
    ) {
      return;
    }

    const ranchParent = monstersRef.current.find(
      (m) => m.id === ranchMonsterId
    );
    if (!ranchParent) return;

    const child = outcome.child;
    const updatedParents = monstersRef.current.map((m) =>
      m.id === ranchParent.id
        ? {
            ...m,
            children: [
              ...m.children,
              {
                childId: child.id,
                childName: child.name,
                childSpecies: child.species,
                partnerName: visitor.name,
                partnerSpecies: visitor.species,
                bornSeason: seasonRef.current,
              },
            ],
          }
        : m
    );

    const nextMonsters = [...updatedParents, child];
    const nextGold = goldRef.current - VISITOR_BREED_COST;

    monstersRef.current = nextMonsters;
    goldRef.current = nextGold;
    visitorBredRef.current = true;
    selectedIdRef.current = child.id;

    setMonsters(nextMonsters);
    setGold(nextGold);
    setVisitorBredThisSeason(true);
    setSelectedMonsterId(child.id);
    syncDexAndCheckAchievements([child]);
    persistCurrentState();
  };

  const advanceToNextSeason = (
    activeRoster: Monster[],
    shortageOccurred = false
  ) => {
    const nextSeasonNum = seasonRef.current + 1;
    const plan =
      pendingNextSeasonPlanRef.current &&
      pendingNextSeasonPlanRef.current.nextSeasonNum === nextSeasonNum
        ? pendingNextSeasonPlanRef.current
        : null;
    pendingNextSeasonPlanRef.current = null;

    let finalRoster = activeRoster;
    const newlyCreated: Monster[] = [];

    if (finalRoster.length === 0) {
      const rescue =
        plan?.rescueMonster ??
        createStarterMonster(
          BASE_SPECIES_LIST[
            Math.floor(Math.random() * BASE_SPECIES_LIST.length)
          ]
        );
      finalRoster = [rescue];
      newlyCreated.push(rescue);
    }

    const nextSeasonMeta = getSeasonOfYear(nextSeasonNum);
    const newNotices: EnvironmentNotice[] = [...queuedSeasonNoticesRef.current];
    queuedSeasonNoticesRef.current = [];

    newNotices.push(
      makeNotice(
        'info',
        `${nextSeasonMeta.label}の便り`,
        pickSeasonEventText(nextSeasonNum)
      )
    );

    if (shortageOccurred) {
      newNotices.push(
        makeNotice(
          'warn',
          '資金不足',
          '前期の維持費で所持金が0Gになりました。大会賞金で資金を立て直しましょう。'
        )
      );
    }

    if (nextSeasonNum === GRAND_PRIX_SEASON) {
      newNotices.push(
        makeNotice(
          'boom',
          '特別大会予告',
          `今シーズン（第${GRAND_PRIX_SEASON}シーズン・10周年）は特別大会「牧場グランプリ」が開催されます！`
        )
      );
    }

    // 1. Advance Theme League forecast
    const promotedTheme = plan ? plan.promotedTheme : nextThemeRef.current;
    const rolledNextTheme = plan
      ? plan.rolledNextTheme
      : pickRandomTheme(promotedTheme);

    // 2. Rotate Trend every 4 seasons
    let nextTrend = activeTrendRef.current;
    let nextTrendStart = trendStartRef.current;
    const trendChanged = plan
      ? plan.trendChanged
      : (nextSeasonNum - 1) % 4 === 0;
    if (plan) {
      nextTrend = plan.nextTrend;
      nextTrendStart = plan.nextTrendStart;
    } else if (trendChanged) {
      nextTrend = pickRandomTrend(activeTrendRef.current);
      nextTrendStart = nextSeasonNum;
    }
    if (trendChanged) {
      newNotices.push(
        makeNotice(
          'info',
          '流行発生',
          `新たに「${TREND_META[nextTrend].label}」が流行！（${TREND_META[nextTrend].description}）`
        )
      );
    }

    // 3. End previous Great Upheaval and check for next Great Upheaval
    const prevUpheaval = activeUpheavalRef.current;
    if (prevUpheaval) {
      const prevInfo = getUpheavalLabel(prevUpheaval);
      newNotices.push(
        makeNotice(
          'info',
          '大変動終了',
          `「${prevInfo.title}」は収束し、牧場に平穏が戻りました。`
        )
      );
    }

    let nextUpheaval: ActiveUpheaval | null = null;
    let scheduledUpheavalSeason = nextUpheavalRef.current;
    if (plan) {
      nextUpheaval = plan.nextUpheaval;
      scheduledUpheavalSeason = plan.scheduledUpheavalSeason;
    } else if (nextSeasonNum >= scheduledUpheavalSeason) {
      nextUpheaval = rollUpheaval(nextSeasonNum);
      scheduledUpheavalSeason = getNextUpheavalSeason(nextSeasonNum);
    }
    if (nextUpheaval) {
      const info = getUpheavalLabel(nextUpheaval);
      newNotices.push(
        makeNotice(
          isPositiveUpheaval(nextUpheaval) ? 'boom' : 'warn',
          '大変動発生',
          `「${info.title}」が発生！${info.detail}`
        )
      );
    }

    // 4. Refresh Season Visitor if unlocked
    const nextVisitor = plan
      ? plan.nextVisitor
      : isFameUnlocked(fameRef.current, 'visitor_breeding')
        ? generateSeasonVisitor(nextSeasonNum)
        : null;

    monstersRef.current = finalRoster;
    seasonRef.current = nextSeasonNum;
    seasonTimeRef.current = SEASON_DURATION_SECONDS;
    bredRef.current = false;
    visitorBredRef.current = false;
    seasonVisitorRef.current = nextVisitor;
    currentThemeRef.current = promotedTheme;
    nextThemeRef.current = rolledNextTheme;
    activeTrendRef.current = nextTrend;
    trendStartRef.current = nextTrendStart;
    activeUpheavalRef.current = nextUpheaval;
    nextUpheavalRef.current = scheduledUpheavalSeason;
    selectedIdRef.current = finalRoster.some(
      (m) => m.id === selectedIdRef.current
    )
      ? selectedIdRef.current
      : finalRoster[0].id;
    phaseRef.current = 'RANCH';
    tournamentStateRef.current = null;
    settlementSummaryRef.current = null;
    pendingRetireesRef.current = [];
    pendingContinuingRef.current = [];
    retireeIndexRef.current = 0;
    lastTimestampRef.current = Date.now();
    lastUiCommitRef.current = Date.now();

    setMonsters(finalRoster);
    setSelectedMonsterId(selectedIdRef.current);
    setSeason(nextSeasonNum);
    setSeasonTimeLeft(SEASON_DURATION_SECONDS);
    setBredThisSeason(false);
    setVisitorBredThisSeason(false);
    setSeasonVisitor(nextVisitor);
    setCurrentTheme(promotedTheme);
    setNextTheme(rolledNextTheme);
    setActiveTrend(nextTrend);
    setTrendStartSeason(nextTrendStart);
    setActiveUpheaval(nextUpheaval);
    setNextUpheavalSeason(scheduledUpheavalSeason);
    setNotices(newNotices);
    setRestoredTournamentState(null);
    setSettlementSummary(null);
    setPendingRetirees([]);
    setPendingContinuing([]);
    setRetireeIndex(0);
    setPhase('RANCH');
    if (newlyCreated.length > 0) {
      syncDexAndCheckAchievements(newlyCreated);
    }
    persistCurrentState();
  };

  const commitLeagueOutcome = useCallback(
    (entry: LeagueOutcomeEntry, persistImmediately: boolean) => {
      const leagueKey = `${seasonRef.current}-${entry.league}`;
      if (committedTournamentLeaguesRef.current.has(leagueKey)) return;
      committedTournamentLeaguesRef.current.add(leagueKey);

      if (entry.prizeGold > 0) {
        const nextGold = goldRef.current + entry.prizeGold;
        goldRef.current = nextGold;
        setGold(nextGold);
      }

      awardFame(entry.fameGained);

      if (entry.rank === 1) {
        const nextTotalWins = totalWinsRef.current + 1;
        totalWinsRef.current = nextTotalWins;
        setTotalTournamentWins(nextTotalWins);
      }

      const achCandidates: AchievementId[] = [];
      if (totalWinsRef.current >= 1) achCandidates.push('first_win');
      if (totalWinsRef.current >= 10) achCandidates.push('ten_wins');
      if (entry.rank === 1 && entry.isSpecialist) {
        achCandidates.push('specialist_win');
      }
      if (entry.rank <= 3 && entry.wasUnderdog) {
        achCandidates.push('underdog_podium');
      }
      unlockAchievements(achCandidates);

      const afterRankUpdate = monstersRef.current.map((m) => {
        if (m.id !== entry.monsterId) return m;
        const nextBest =
          m.bestRank === null ? entry.rank : Math.min(m.bestRank, entry.rank);
        return { ...m, bestRank: nextBest };
      });
      monstersRef.current = afterRankUpdate;
      setMonsters(afterRankUpdate);

      if (persistImmediately) {
        persistCurrentState();
      }
    },
    [awardFame, persistCurrentState, unlockAchievements]
  );

  const handleLeagueResultConfirmed = useCallback(
    (entry: LeagueOutcomeEntry) => {
      commitLeagueOutcome(entry, true);
    },
    [commitLeagueOutcome]
  );

  const handleTournamentComplete = (result: DualTournamentCompletion) => {
    // Ensure every league outcome is committed exactly once
    for (const entry of result.entries) {
      commitLeagueOutcome(entry, false);
    }

    const regularPrize = result.entries
      .filter((e) => e.league === 'regular')
      .reduce((sum, e) => sum + e.prizeGold, 0);
    const themePrize = result.entries
      .filter((e) => e.league === 'theme')
      .reduce((sum, e) => sum + e.prizeGold, 0);
    const fameGained = result.entries.reduce((sum, e) => sum + e.fameGained, 0);

    const afterRankUpdate = monstersRef.current;

    // Calculate Season Economy Settlement (goldRef already includes committed league prizes)
    const goldBefore = Math.max(
      0,
      goldRef.current - regularPrize - themePrize
    );
    const subsidy =
      seasonRef.current <= SUBSIDY_MAX_SEASON ? SUBSIDY_AMOUNT : 0;
    const monsterCount = afterRankUpdate.length;
    const upkeepCost = monsterCount * UPKEEP_PER_MONSTER;
    const rawGoldAfter = goldRef.current + subsidy - upkeepCost;
    const fundsShortage = rawGoldAfter < 0;
    const goldAfter = Math.max(0, rawGoldAfter);

    goldRef.current = goldAfter;
    setGold(goldAfter);

    // Partition retiring vs continuing monsters
    const retiringNow = afterRankUpdate.filter(isRetiringThisSeason);
    const continuing = afterRankUpdate
      .filter((m) => !isRetiringThisSeason(m))
      .map((m) => ({
        ...m,
        age: m.age + 1,
      }));
    const newRetiredRecords = retiringNow.map((m) =>
      toRetiredMonster(m, seasonRef.current)
    );

    const triggersGrandPrixClear = seasonRef.current === GRAND_PRIX_SEASON;

    // Precompute next-season state so an immediate save right after tournament completion
    // survives page reloads cleanly without replaying the season or losing results.
    const nextSeasonNum = seasonRef.current + 1;
    const rescueMonster =
      continuing.length === 0
        ? createStarterMonster(
            BASE_SPECIES_LIST[
              Math.floor(Math.random() * BASE_SPECIES_LIST.length)
            ]
          )
        : null;
    const settledRoster = rescueMonster ? [rescueMonster] : continuing;
    const promotedTheme = nextThemeRef.current;
    const rolledNextTheme = pickRandomTheme(promotedTheme);
    const trendChanged = (nextSeasonNum - 1) % 4 === 0;
    const nextTrend = trendChanged
      ? pickRandomTrend(activeTrendRef.current)
      : activeTrendRef.current;
    const nextTrendStart = trendChanged ? nextSeasonNum : trendStartRef.current;
    const nextUpheaval =
      nextSeasonNum >= nextUpheavalRef.current
        ? rollUpheaval(nextSeasonNum)
        : null;
    const scheduledUpheavalSeason = nextUpheaval
      ? getNextUpheavalSeason(nextSeasonNum)
      : nextUpheavalRef.current;
    const nextVisitor = isFameUnlocked(fameRef.current, 'visitor_breeding')
      ? generateSeasonVisitor(nextSeasonNum)
      : null;

    pendingNextSeasonPlanRef.current = {
      nextSeasonNum,
      rescueMonster,
      promotedTheme,
      rolledNextTheme,
      nextTrend,
      nextTrendStart,
      trendChanged,
      nextUpheaval,
      scheduledUpheavalSeason,
      nextVisitor,
    };

    const settledRetiredAll = [...retiredRef.current, ...newRetiredRecords];
    const settledTotalRet =
      totalRetirementsRef.current + newRetiredRecords.length;
    const settledDex = rescueMonster
      ? registerMonstersInDex(dexRef.current, [rescueMonster])
      : dexRef.current;
    const settledAchievements = [...achievementsRef.current];
    if (
      triggersGrandPrixClear &&
      !settledAchievements.includes('grand_prix_clear')
    ) {
      settledAchievements.push('grand_prix_clear');
    }
    if (
      settledTotalRet >= 10 &&
      !settledAchievements.includes('ten_retirees')
    ) {
      settledAchievements.push('ten_retirees');
    }
    if (
      rescueMonster?.isVariant &&
      !settledAchievements.includes('shiny_born')
    ) {
      settledAchievements.push('shiny_born');
    }
    if (
      getDexCompletion(settledDex).percent >= 50 &&
      !settledAchievements.includes('dex_half')
    ) {
      settledAchievements.push('dex_half');
    }
    const settledTitles =
      triggersGrandPrixClear && !titlesRef.current.includes('牧場マスター')
        ? [...titlesRef.current, '牧場マスター']
        : titlesRef.current;
    const settledSelectedId = settledRoster.some(
      (m) => m.id === selectedIdRef.current
    )
      ? selectedIdRef.current
      : settledRoster[0].id;

    const settledPayload: SaveGamePayload = {
      ...buildSavePayload(),
      savedAt: Date.now(),
      season: nextSeasonNum,
      seasonTimeLeft: SEASON_DURATION_SECONDS,
      gold: goldAfter,
      bredThisSeason: false,
      visitorBredThisSeason: false,
      selectedMonsterId: settledSelectedId,
      monsters: settledRoster,
      retiredMonsters: settledRetiredAll,
      currentTheme: promotedTheme,
      nextTheme: rolledNextTheme,
      activeTrend: nextTrend,
      trendStartSeason: nextTrendStart,
      activeUpheaval: nextUpheaval,
      nextUpheavalSeason: scheduledUpheavalSeason,
      seasonVisitor: nextVisitor,
      dex: settledDex,
      unlockedAchievements: settledAchievements,
      titles: settledTitles,
      hasClearedOnce: hasClearedRef.current || triggersGrandPrixClear,
      totalRetirements: settledTotalRet,
    };
    persistCurrentState(settledPayload);

    const summary: SeasonSettlementSummary = {
      season: seasonRef.current,
      regularPrize,
      themePrize,
      fameGained,
      subsidy,
      monsterCount,
      upkeepCost,
      goldBefore,
      goldAfter,
      fundsShortage,
      hasRetirees: newRetiredRecords.length > 0,
      triggersGrandPrixClear,
    };
    tournamentStateRef.current = null;
    setRestoredTournamentState(null);
    pendingRetireesRef.current = newRetiredRecords;
    pendingContinuingRef.current = continuing;
    settlementSummaryRef.current = summary;
    retireeIndexRef.current = 0;
    setPendingRetirees(newRetiredRecords);
    setPendingContinuing(continuing);
    setSettlementSummary(summary);
    phaseRef.current = 'SETTLEMENT';
    setPhase('SETTLEMENT');
    persistActiveSession();
  };

  const proceedToRetirementOrNextSeason = () => {
    const shortage = settlementSummary?.fundsShortage ?? false;
    if (pendingRetirees.length > 0) {
      const nextRetiredAll = [...retiredRef.current, ...pendingRetirees];
      const nextTotalRet = totalRetirementsRef.current + pendingRetirees.length;
      retiredRef.current = nextRetiredAll;
      totalRetirementsRef.current = nextTotalRet;
      monstersRef.current = pendingContinuing;

      setRetiredMonsters(nextRetiredAll);
      setTotalRetirements(nextTotalRet);
      setMonsters(pendingContinuing);
      if (nextTotalRet >= 10) {
        unlockAchievements(['ten_retirees']);
      }
      retireeIndexRef.current = 0;
      setRetireeIndex(0);
      phaseRef.current = 'RETIREMENT';
      setPhase('RETIREMENT');
      persistActiveSession();
    } else {
      advanceToNextSeason(pendingContinuing, shortage);
    }
  };

  const handleSettlementContinue = () => {
    if (settlementSummary?.triggersGrandPrixClear) {
      // Award Title & Clear Achievement
      if (!titlesRef.current.includes('牧場マスター')) {
        const nextTitles = [...titlesRef.current, '牧場マスター'];
        titlesRef.current = nextTitles;
        setTitles(nextTitles);
      }
      hasClearedRef.current = true;
      setHasClearedOnce(true);
      unlockAchievements(['grand_prix_clear']);
      retroSfx.trainDone();
      phaseRef.current = 'CLEAR';
      setPhase('CLEAR');
      persistActiveSession();
      return;
    }
    proceedToRetirementOrNextSeason();
  };

  const handleClearContinue = () => {
    proceedToRetirementOrNextSeason();
  };

  const handleNextRetiree = () => {
    if (retireeIndex < pendingRetirees.length - 1) {
      const nextIdx = retireeIndex + 1;
      retireeIndexRef.current = nextIdx;
      setRetireeIndex(nextIdx);
      persistActiveSession();
    } else {
      advanceToNextSeason(
        pendingContinuing,
        settlementSummary?.fundsShortage ?? false
      );
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    retroSfx.muted = next;
    setMuted(next);
  };

  const handleOpenOverlay = (overlay: ActiveOverlay) => {
    retroSfx.select();
    overlayRef.current = overlay;
    setActiveOverlay(overlay);
    persistActiveSession();
  };

  const handleCloseOverlay = () => {
    lastTimestampRef.current = Date.now();
    overlayRef.current = 'none';
    setActiveOverlay('none');
    persistActiveSession();
  };

  const handleReturnToTitle = () => {
    persistCurrentState();
    clearActiveSession();
    const latest = loadGameFromLocalStorage();
    setSavedSnapshot(latest);
    setMetaProgress(loadMetaProgress(latest));
    overlayRef.current = 'none';
    phaseRef.current = 'START';
    setActiveOverlay('none');
    setPhase('START');
  };

  const handleDismissNotice = (id: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
  };

  if (phase === 'START') {
    return (
      <>
        <StartScreen
          savedData={savedSnapshot}
          metaProgress={metaProgress}
          onContinue={handleContinueGame}
          onStartNew={handleStartNewGame}
          onStartNewGamePlus={handleStartNewGamePlus}
          onOpenImport={() => handleOpenOverlay('settings')}
        />
        {activeOverlay === 'settings' && (
          <SettingsModal
            currentSave={savedSnapshot ?? buildSavePayload()}
            muted={muted}
            onToggleMute={handleToggleMute}
            onImportSave={(payload) => {
              setActiveOverlay('none');
              applySavePayload(payload);
            }}
            onClose={handleCloseOverlay}
          />
        )}
      </>
    );
  }

  if (phase === 'PARTNER_SELECT') {
    return (
      <PartnerSelectScreen
        mode={pendingStartMode}
        nextLoopNumber={Math.max(2, metaProgress.playthroughCount + 1)}
        onConfirmPartner={handleConfirmPartner}
        onBack={() => {
          retroSfx.select();
          phaseRef.current = 'START';
          setPhase('START');
        }}
      />
    );
  }

  const selectedMonster =
    monsters.find((m) => m.id === selectedMonsterId) ?? monsters[0];
  const seasonProgressPct = Math.round(
    ((SEASON_DURATION_SECONDS - seasonTimeLeft) / SEASON_DURATION_SECONDS) * 100
  );
  const seasonMeta = getSeasonOfYear(season);
  const maxMonsters = getMaxRanchMonsters(fame);
  const eggShopUnlocked = isFameUnlocked(fame, 'egg_shop');
  const trainingFacilityUnlocked = isFameUnlocked(fame, 'training_facility');
  const visitorUnlocked = isFameUnlocked(fame, 'visitor_breeding');
  const upperLeagueUnlocked = isFameUnlocked(fame, 'upper_league');
  const dexStats = getDexCompletion(dex);

  return (
    <div className="min-h-screen bg-pixel-meadow-dark text-[#fffbf0] flex flex-col overflow-x-hidden">
      {/* Retro RPG HUD Header */}
      <header className="w-full max-w-[1380px] mx-auto px-2.5 sm:px-4 pt-2.5 sm:pt-4">
        <div className="rpg-window px-3 sm:px-4 py-2.5 flex flex-col gap-2.5">
          {/* Row 1: Season, Countdown, Funds, Fame, Speed */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 min-w-0">
              <span className="font-pixel text-base sm:text-lg text-[#ffd866] whitespace-nowrap shrink-0">
                {playthroughCount > 1 ? `${playthroughCount}周・` : ''}第
                {season}シーズン（
                <span style={{ color: seasonMeta.color }}>
                  {seasonMeta.label}
                </span>
                ）
              </span>
              <div className="flex items-center gap-2 bg-[#1a1814] border-2 border-[#6e6450] px-2.5 py-1">
                <span className="text-sm text-[#efe8d8] whitespace-nowrap shrink-0">
                  {season === GRAND_PRIX_SEASON ? 'GPまで' : '大会まで'}
                </span>
                <span className="text-base sm:text-lg font-bold text-[#fffbf0] tabular-nums whitespace-nowrap shrink-0">
                  {formatCountdown(seasonTimeLeft)}
                </span>
                <div
                  className="hidden md:block w-24 h-3 bg-[#12100d] border border-[#7c715b] p-[1px]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-[#87c762]"
                    style={{
                      width: `${Math.min(100, Math.max(0, seasonProgressPct))}%`,
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-[#1a1814] border-2 border-[#7c715b] px-2.5 py-1">
                <PixelIconCanvas icon="coin" pixelSize={2} />
                <span className="text-base sm:text-lg font-bold text-[#ffd866] tabular-nums whitespace-nowrap">
                  {gold}G
                </span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#1a1814] border-2 border-[#7c715b] px-2.5 py-1">
                <PixelIconCanvas icon="star" pixelSize={2} />
                <span className="text-sm text-[#dcd3bc] whitespace-nowrap">
                  名声
                </span>
                <span className="text-base sm:text-lg font-bold text-[#9be880] tabular-nums whitespace-nowrap">
                  {fame}
                </span>
              </div>
            </div>

            <div
              className="flex items-center gap-1.5 ml-auto"
              role="group"
              aria-label="時間進行速度"
            >
              {([1, 2, 4] as SpeedMultiplier[]).map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => {
                    retroSfx.select();
                    speedRef.current = mult;
                    setSpeed(mult);
                  }}
                  aria-pressed={speed === mult}
                  className={`min-h-[42px] min-w-[48px] px-2.5 py-1 text-sm sm:text-base font-bold tabular-nums whitespace-nowrap ${
                    speed === mult ? 'rpg-btn-active' : 'rpg-btn'
                  }`}
                >
                  {mult}倍
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Ranch Feature Navigation */}
          <div className="pt-2 border-t border-[#4d4538] flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={monsters.length < 2}
              onClick={() => handleOpenOverlay('breeding')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PixelIconCanvas icon="egg" pixelSize={2} />
              <span>
                {monsters.length < 2
                  ? 'モンスターが2匹必要です'
                  : `配合${bredThisSeason ? '(済)' : ''}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenOverlay('egg_shop')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn-amber flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PixelIconCanvas icon="coin" pixelSize={2} />
              <span>{eggShopUnlocked ? 'ショップ★' : 'ショップ'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenOverlay('dex')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PixelIconCanvas icon="book" pixelSize={2} />
              <span className="tabular-nums">図鑑({dexStats.percent}%)</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenOverlay('family_tree')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PixelIconCanvas icon="tree" pixelSize={2} />
              <span>血統図</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenOverlay('achievements')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PixelIconCanvas icon="star" pixelSize={2} />
              <span className="tabular-nums">
                実績({unlockedAchievements.length}/10)
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenOverlay('retired')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PixelIconCanvas icon="scroll" pixelSize={2} />
              <span>
                引退記録
                {retiredMonsters.length > 0
                  ? `(${retiredMonsters.length})`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenOverlay('settings')}
              className="min-h-[42px] px-3 py-1.5 text-sm rpg-btn flex items-center gap-1.5 whitespace-nowrap shrink-0 ml-auto"
              aria-label="設定とデータ管理"
            >
              <PixelIconCanvas icon="gear" pixelSize={2} />
              <span>設定</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Play Workspace */}
      <main className="w-full max-w-[1380px] mx-auto px-2.5 sm:px-4 py-2.5 sm:py-3.5 flex-1 space-y-3">
        {/* Persistent Season / Favored Attribute / Theme Forecast / Trend / Upheaval Banner */}
        <EnvironmentBanner
          season={season}
          currentTheme={currentTheme}
          nextTheme={nextTheme}
          activeTrend={activeTrend}
          activeUpheaval={activeUpheaval}
          notices={notices}
          onDismissNotice={handleDismissNotice}
        />

        {selectedMonster && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.58fr)_minmax(380px,1fr)] gap-3.5 sm:gap-4 items-start">
            <RanchCanvas
              monsters={monsters}
              selectedMonsterId={selectedMonster.id}
              floatingTexts={floatingTexts}
              particles={particles}
              onSelectMonster={handleSelectMonster}
            />

            <MonsterDetailPanel
              season={season}
              activeUpheaval={activeUpheaval}
              monsters={monsters}
              maxMonsters={maxMonsters}
              trainingFacilityUnlocked={trainingFacilityUnlocked}
              selectedMonster={selectedMonster}
              gold={gold}
              onSelectMonster={handleSelectMonster}
              onFeed={handleFeed}
              onTrain={handleTrain}
              onRest={handleRest}
              onRename={handleRenameMonster}
            />
          </div>
        )}
      </main>

      {/* Breeding Modal (Ranch + Visitor) */}
      {activeOverlay === 'breeding' && (
        <BreedingModal
          season={season}
          gold={gold}
          bredThisSeason={bredThisSeason}
          visitorUnlocked={visitorUnlocked}
          visitorBredThisSeason={visitorBredThisSeason}
          seasonVisitor={seasonVisitor}
          monsters={monsters}
          maxMonsters={maxMonsters}
          onConfirmBreed={handleConfirmBreed}
          onConfirmVisitorBreed={handleConfirmVisitorBreed}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Unified Monster & Egg Shop Modal */}
      {activeOverlay === 'egg_shop' && (
        <EggShopModal
          gold={gold}
          fame={fame}
          eggShopUnlocked={eggShopUnlocked}
          monsters={monsters}
          maxMonsters={maxMonsters}
          onBuyMonster={handleBuyShopMonster}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Monster Dex Modal */}
      {activeOverlay === 'dex' && (
        <DexModal dex={dex} onClose={handleCloseOverlay} />
      )}

      {/* Family Tree Modal */}
      {activeOverlay === 'family_tree' && (
        <FamilyTreeModal
          monsters={monsters}
          retiredMonsters={retiredMonsters}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Achievements & Fame Unlocks Modal */}
      {activeOverlay === 'achievements' && (
        <AchievementsModal
          unlockedAchievements={unlockedAchievements}
          fame={fame}
          titles={titles}
          totalTournamentWins={totalTournamentWins}
          totalRetirements={totalRetirements}
          dexPercent={dexStats.percent}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Retired Records Modal */}
      {activeOverlay === 'retired' && (
        <RetiredRecordsModal
          retiredMonsters={retiredMonsters}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Settings & Save Data Export/Import Modal */}
      {activeOverlay === 'settings' && (
        <SettingsModal
          currentSave={buildSavePayload()}
          muted={muted}
          onToggleMute={handleToggleMute}
          onImportSave={(payload) => {
            setActiveOverlay('none');
            applySavePayload(payload);
          }}
          onReturnToTitle={handleReturnToTitle}
          onClose={handleCloseOverlay}
        />
      )}

      {/* End-of-Season Dual-League Tournament Modal */}
      {phase === 'TOURNAMENT' && (
        <TournamentModal
          season={season}
          monsters={monsters}
          currentTheme={currentTheme}
          activeTrend={activeTrend}
          activeUpheaval={activeUpheaval}
          upperLeagueUnlocked={upperLeagueUnlocked}
          isGrandPrix={season === GRAND_PRIX_SEASON}
          initialState={restoredTournamentState}
          onStateChange={handleTournamentStateChange}
          onLeagueResultConfirmed={handleLeagueResultConfirmed}
          onComplete={handleTournamentComplete}
        />
      )}

      {/* Season Economy Settlement Modal */}
      {phase === 'SETTLEMENT' && settlementSummary && (
        <SettlementModal
          summary={settlementSummary}
          onContinue={handleSettlementContinue}
        />
      )}

      {/* Season 40 Grand Prix Provisional Clear Celebration Modal */}
      {phase === 'CLEAR' && (
        <ClearCelebrationModal
          season={season}
          monsters={monsters}
          fame={fame}
          totalTournamentWins={totalTournamentWins}
          totalRetirements={totalRetirements}
          dexPercent={dexStats.percent}
          playthroughCount={playthroughCount}
          onContinuePlaying={handleClearContinue}
        />
      )}

      {/* Retirement Ceremony Modal */}
      {phase === 'RETIREMENT' && (
        <RetirementModal
          retirees={pendingRetirees}
          currentIndex={retireeIndex}
          onNext={handleNextRetiree}
        />
      )}

      {/* Non-intrusive Compact Time Catch-Up Toast */}
      {resumeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 rpg-window px-3.5 py-2.5 flex items-center gap-2.5 max-w-[calc(100vw-2rem)]"
        >
          <PixelIconCanvas icon="star" pixelSize={2} />
          <span className="text-sm font-bold text-[#fffbf0] whitespace-nowrap">
            {resumeToast}
          </span>
          <button
            type="button"
            onClick={() => setResumeToast(null)}
            className="min-h-[30px] px-2 text-sm font-bold text-[#ffd866] hover:text-[#fffbf0]"
            aria-label="通知を閉じる"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
