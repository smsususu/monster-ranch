import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_STATS_COUNTERS,
  evaluateUnlockedAchievements,
  isPartnerSpecialist,
} from './data/achievements';
import {
  ACCESSORY_MAP,
  DECORATION_MAP,
  PARTNER_ACCESSORIES,
  RANCH_DECORATIONS,
} from './data/customization';
import {
  DAY_DURATION_SECONDS,
  DEFAULT_EQUIPMENT,
  DEFAULT_RIVAL_STATE,
  EQUIPMENT_MAX_LEVEL,
  EQUIPMENT_UPGRADE_COSTS,
  FEED_OPTION_MAP,
  GRAND_CHAMPION_TITLE,
  INITIAL_COINS,
  MAX_BOND,
  MAX_PETS_PER_DAY,
  PARTNER_FORMS,
  SEASON_DURATION_SECONDS,
  STAGE_META,
  STAT_LABELS,
  canEvolveNow,
  formatTodayLabel,
  getNextEvolutionCandidates,
} from './data/gameData';
import {
  buildRivalLetter,
  getCurrentLadderTournament,
  getNextRivalRelationship,
} from './data/tournaments';
import {
  createLegendLeagueTournament,
  createWildWalkOpponent,
  getWalkAreaName,
} from './data/wildSkills';
import type {
  AccessoryId,
  ActiveOverlay,
  BattleCommand,
  BattleState,
  DecorationId,
  EquipmentLevels,
  FeedId,
  GameSpeed,
  GlobalStatsCounters,
  Partner,
  PartnerFormId,
  PendingGrowthEvent,
  PlayId,
  RivalState,
  SaveGamePayload,
  ScreenMode,
  StatKey,
  TrainingInterventionChoice,
  WalkSessionState,
} from './types/game';
import {
  createBattleState,
  resolveBattleTurn,
  selectPlayerBattleSkill,
} from './utils/battle';
import {
  applyTrainingIntervention,
  archivePartnerForHome,
  checkGrowthUpgrade,
  evolvePartnerToForm,
  isPartnerBusy,
  sanitizePartnerName,
  startCureAction,
  startFeedAction,
  startPetAction,
  startPlayAction,
  startRestAction,
  startTrainAction,
  startWashAction,
  stepPartnerTick,
} from './utils/simulation';
import { trackEvent } from './analytics';
import {
  loadSavedMutePreference,
  retroSfx,
  saveMutePreference,
} from './utils/sound';
import {
  clearSavedGame,
  hasSeenOnboarding,
  loadGame,
  markOnboardingSeen,
  resetOnboardingSeen,
  saveGame,
} from './utils/storage';
import { RanchCanvas, type LiveRanchSimState } from './components/RanchCanvas';
import {
  ActionDeckGrid,
  GuideAndForecastBar,
  PartnerSummaryStrip,
  QuickNavStrip,
  StateMetricsBar,
  TopStatusBar,
  type GuideTarget,
} from './components/RanchHud';
import { StartScreen } from './components/StartScreen';

// Lazy-load secondary screens and all modals so they only load and mount when opened.
const PartnerCustomizeScreen = lazy(() =>
  import('./components/PartnerCustomizeScreen').then((m) => ({
    default: m.PartnerCustomizeScreen,
  }))
);
const FeedSheetModal = lazy(() =>
  import('./components/RanchActionSheets').then((m) => ({ default: m.FeedSheetModal }))
);
const TrainSheetModal = lazy(() =>
  import('./components/RanchActionSheets').then((m) => ({ default: m.TrainSheetModal }))
);
const PlaySheetModal = lazy(() =>
  import('./components/RanchActionSheets').then((m) => ({ default: m.PlaySheetModal }))
);
const CareSheetModal = lazy(() =>
  import('./components/RanchActionSheets').then((m) => ({ default: m.CareSheetModal }))
);
const EvolutionModal = lazy(() =>
  import('./components/EvolutionModal').then((m) => ({ default: m.EvolutionModal }))
);
const LadderModal = lazy(() =>
  import('./components/LadderModal').then((m) => ({ default: m.LadderModal }))
);
const HomeModal = lazy(() =>
  import('./components/HomeModal').then((m) => ({ default: m.HomeModal }))
);
const AlbumModal = lazy(() =>
  import('./components/AlbumModal').then((m) => ({ default: m.AlbumModal }))
);
const AchievementsModal = lazy(() =>
  import('./components/AchievementsModal').then((m) => ({ default: m.AchievementsModal }))
);
const ShopModal = lazy(() =>
  import('./components/ShopModal').then((m) => ({ default: m.ShopModal }))
);
const WalkModal = lazy(() =>
  import('./components/WalkModal').then((m) => ({ default: m.WalkModal }))
);
const MonsterDetailPanel = lazy(() =>
  import('./components/MonsterDetailPanel').then((m) => ({ default: m.MonsterDetailPanel }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const GrowthEventModal = lazy(() =>
  import('./components/GrowthEventModal').then((m) => ({ default: m.GrowthEventModal }))
);
const GrandChampionModal = lazy(() =>
  import('./components/GrandChampionModal').then((m) => ({ default: m.GrandChampionModal }))
);
const HallOfFameModal = lazy(() =>
  import('./components/HallOfFameModal').then((m) => ({ default: m.HallOfFameModal }))
);
const OnboardingModal = lazy(() =>
  import('./components/OnboardingModal').then((m) => ({ default: m.OnboardingModal }))
);
const TournamentModal = lazy(() =>
  import('./components/TournamentModal').then((m) => ({ default: m.TournamentModal }))
);

// ~25fps pixel-art canvas cadence (40ms) and >=1000ms passive React UI sync threshold
const CANVAS_FRAME_MS = 40;
const PASSIVE_UI_SYNC_MS = 1000;
const SAVE_DEBOUNCE_MS = 500;
const AUTOSAVE_INTERVAL_SEC = 15;

interface GuideRecommendation {
  text: string;
  target: GuideTarget;
  urgent: boolean;
}

function getGuideRecommendation(
  partner: Partner,
  countdownSec: number,
  currentDay: number,
  nextTourName: string
): GuideRecommendation {
  if (partner.isSick) {
    return {
      text: '体調をくずしたみたい！「くすり」をあげて治そう',
      target: 'care',
      urgent: true,
    };
  }

  if (isPartnerBusy(partner)) {
    const labelMap: Record<Partner['activity'], string> = {
      idle: 'のんびり',
      walking: 'おさんぽ',
      eating: 'ごはん',
      training: '訓練',
      playing: '遊び',
      petting: 'なでなで',
      washing: 'あらう',
      curing: 'くすり',
      resting: '休養',
    };
    return {
      text: `いまは「${labelMap[partner.activity]}」中… 見守ってあげよう`,
      target: 'none',
      urgent: false,
    };
  }

  if (canEvolveNow(partner)) {
    return {
      text: '進化できるよ！「進化」から新しい姿を選ぼう（見送りもOK）',
      target: 'evolution',
      urgent: true,
    };
  }

  if (countdownSec <= 30) {
    return {
      text: `もうすぐ「${nextTourName}」！タップして出場しよう`,
      target: 'tournament',
      urgent: true,
    };
  }

  if (partner.hunger <= 38) {
    return {
      text: 'おなかがすいてきた！「餌」をあげて回復しよう',
      target: 'feed',
      urgent: true,
    };
  }

  if (partner.cleanliness <= 38) {
    return {
      text: 'からだに汚れがついてきた！「お世話」であらおう',
      target: 'care',
      urgent: true,
    };
  }

  if (partner.fatigue >= 65) {
    return {
      text: 'だいぶ疲れてきたみたい！「休養」でゆっくり休ませよう',
      target: 'rest',
      urgent: true,
    };
  }

  if (partner.mood <= 42) {
    return {
      text: 'すこし退屈そう！「遊び」で機嫌ときずなを上げよう',
      target: 'play',
      urgent: false,
    };
  }

  if (partner.evolutionGoal && partner.stage !== 'mature') {
    const candidates = getNextEvolutionCandidates(partner);
    const goalCand = candidates.find((c) => c.form.id === partner.evolutionGoal);
    if (goalCand) {
      return {
        text: `進化目標「${goalCand.form.name}」：${goalCand.missingText}`,
        target: goalCand.unlocked ? 'evolution' : 'train',
        urgent: false,
      };
    }
  }

  const pettedToday = partner.lastPetDay === currentDay && partner.petCountToday > 0;
  if (!pettedToday) {
    return {
      text: '今日はまだ撫でていないよ！「撫でる」かきみをタップしよう',
      target: 'pet',
      urgent: false,
    };
  }

  return {
    text: '元気いっぱい！「訓練」や「おさんぽ」に出かけよう',
    target: 'train',
    urgent: false,
  };
}

export function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<SaveGamePayload | null>(() => loadGame());
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [hatchMode, setHatchMode] = useState<'fresh' | 'additional'>('fresh');
  const [titleImportOpen, setTitleImportOpen] = useState(false);

  // Core game state (synced to React only when displayed integer/discrete values change)
  const [partner, setPartner] = useState<Partner | null>(null);
  const [season, setSeason] = useState(1);
  const [day, setDay] = useState(1);
  const [countdownSec, setCountdownSec] = useState<number>(SEASON_DURATION_SECONDS);
  const [coins, setCoins] = useState(INITIAL_COINS);
  const [speed, setSpeed] = useState<GameSpeed>(1);
  const [muted, setMuted] = useState<boolean>(() =>
    loadSavedMutePreference(savedSnapshot?.muted ?? false)
  );
  const [equipment, setEquipment] = useState<EquipmentLevels>(DEFAULT_EQUIPMENT);
  const [ladderProgress, setLadderProgress] = useState(0);
  const [isGrandChampion, setIsGrandChampion] = useState(false);
  const [championClearedAt, setChampionClearedAt] = useState<string | null>(null);
  const [championTitle, setChampionTitle] = useState<string | null>(null);
  const [rival, setRival] = useState<RivalState>({ ...DEFAULT_RIVAL_STATE });
  const [activeBattle, setActiveBattle] = useState<BattleState | null>(null);
  const [pendingGrowthEvent, setPendingGrowthEvent] = useState<PendingGrowthEvent | null>(null);
  const [pendingChampionClear, setPendingChampionClear] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>('none');
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Phase D persistent states
  const [homePartners, setHomePartners] = useState<Partner[]>([]);
  const [discoveredForms, setDiscoveredForms] = useState<PartnerFormId[]>(['baby']);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  const [featuredAchievements, setFeaturedAchievements] = useState<string[]>([]);
  const [statsCounters, setStatsCounters] = useState<GlobalStatsCounters>({
    ...DEFAULT_STATS_COUNTERS,
  });
  const [ownedDecorations, setOwnedDecorations] = useState<DecorationId[]>([]);
  const [placedDecorations, setPlacedDecorations] = useState<DecorationId[]>([]);
  const [ownedAccessories, setOwnedAccessories] = useState<AccessoryId[]>([]);
  const [legendCurrentStreak, setLegendCurrentStreak] = useState(0);
  const [legendBestStreak, setLegendBestStreak] = useState(0);
  const [walkBestDepth, setWalkBestDepth] = useState(0);

  // Transient UI-only states
  const [walkSession, setWalkSession] = useState<WalkSessionState | null>(null);
  const [hallOfFamePartner, setHallOfFamePartner] = useState<Partner | null>(null);
  const [resumeNotice, setResumeNotice] = useState<string | null>(null);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);

  // Mutable live simulation refs (walking, bubbles, particles, floating texts, sub-second clock)
  const liveSimRef = useRef<LiveRanchSimState | null>(null);
  const ranchDrawRef = useRef<((nowMs: number) => void) | null>(null);
  const liveClockRef = useRef({
    day: 1,
    dayProgress: 0,
    seasonTimeLeft: SEASON_DURATION_SECONDS,
  });

  // Tracks last synced React UI integers to gate passive React re-renders to >= 1000ms & actual changes
  const uiSyncRef = useRef({
    lastPassiveSyncMs: 0,
    countdownSec: SEASON_DURATION_SECONDS,
    day: 1,
    hunger: 82,
    mood: 85,
    clean: 95,
    fatigue: 5,
    bond: 10,
    activity: 'idle' as Partner['activity'],
    isSick: false,
    evoReady: false,
    intervention: false,
  });

  // Save scheduler refs (500ms trailing debounce for routine changes vs immediate for critical events)
  const saveTimerRef = useRef<number | null>(null);
  const pendingSaveOverridesRef = useRef<Partial<SaveGamePayload> | null>(null);

  const stateRef = useRef({
    screen,
    partner,
    season,
    day,
    countdownSec,
    coins,
    speed,
    muted,
    equipment,
    ladderProgress,
    isGrandChampion,
    championClearedAt,
    championTitle,
    rival,
    activeBattle,
    pendingGrowthEvent,
    pendingChampionClear,
    activeOverlay,
    showOnboarding,
    homePartners,
    discoveredForms,
    unlockedAchievements,
    featuredAchievements,
    statsCounters,
    ownedDecorations,
    placedDecorations,
    ownedAccessories,
    legendCurrentStreak,
    legendBestStreak,
    walkBestDepth,
    walkSession,
    hallOfFamePartner,
  });

  stateRef.current = {
    screen,
    partner,
    season,
    day,
    countdownSec,
    coins,
    speed,
    muted,
    equipment,
    ladderProgress,
    isGrandChampion,
    championClearedAt,
    championTitle,
    rival,
    activeBattle,
    pendingGrowthEvent,
    pendingChampionClear,
    activeOverlay,
    showOnboarding,
    homePartners,
    discoveredForms,
    unlockedAchievements,
    featuredAchievements,
    statsCounters,
    ownedDecorations,
    placedDecorations,
    ownedAccessories,
    legendCurrentStreak,
    legendBestStreak,
    walkBestDepth,
    walkSession,
    hallOfFamePartner,
  };

  useEffect(() => {
    retroSfx.setMuted(muted);
  }, [muted]);

  // Browser autoplay compliance: unlock audio on first user tap/key press & pause BGM when tab hidden
  useEffect(() => {
    const handleFirstInteraction = () => {
      retroSfx.unlock();
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };
    window.addEventListener('pointerdown', handleFirstInteraction, true);
    window.addEventListener('keydown', handleFirstInteraction, true);

    const handleVisibility = () => {
      retroSfx.setVisibilityPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Switch BGM automatically between calm (Title / Customize / Ranch / Walk) and battle (Arena)
  const inBattleArena = Boolean(activeBattle);
  useEffect(() => {
    retroSfx.setBgmTrack(inBattleArena ? 'battle' : 'calm');
  }, [inBattleArena]);

  const showAchToast = useCallback((text: string) => {
    setAchievementToast(text);
    window.setTimeout(() => {
      setAchievementToast((prev) => (prev === text ? null : prev));
    }, 4400);
  }, []);

  const syncUiMarkers = useCallback((p: Partner, curDay: number, curSeasonLeft: number) => {
    uiSyncRef.current = {
      lastPassiveSyncMs: performance.now(),
      countdownSec: Math.max(0, Math.ceil(curSeasonLeft)),
      day: curDay,
      hunger: Math.round(p.hunger),
      mood: Math.round(p.mood),
      clean: Math.round(p.cleanliness),
      fatigue: Math.round(p.fatigue),
      bond: Math.round(p.bond),
      activity: p.activity,
      isSick: p.isSick,
      evoReady: canEvolveNow(p),
      intervention: Boolean(
        p.activity === 'training' &&
          p.trainingIntervention?.active &&
          !p.trainingIntervention.resolved
      ),
    };
  }, []);

  // Updates both the live Canvas simulation ref and React partner state synchronously for discrete actions
  const commitPartnerUpdate = useCallback(
    (nextPartner: Partner) => {
      if (liveSimRef.current) {
        liveSimRef.current.partner = nextPartner;
      } else {
        liveSimRef.current = {
          partner: nextPartner,
          floatingTexts: [],
          particles: [],
        };
      }
      setPartner(nextPartner);
      syncUiMarkers(
        nextPartner,
        liveClockRef.current.day,
        liveClockRef.current.seasonTimeLeft
      );
      ranchDrawRef.current?.(performance.now());
    },
    [syncUiMarkers]
  );

  const buildPayload = useCallback(
    (overrides?: Partial<SaveGamePayload>): SaveGamePayload | null => {
      const s = stateRef.current;
      const livePartner = liveSimRef.current?.partner ?? s.partner;
      const targetPartner = overrides?.partner ?? livePartner;
      if (!targetPartner) return null;

      const resolvedOverlay =
        overrides?.activeOverlay ??
        (s.activeOverlay === 'walk' ? 'none' : s.activeOverlay);

      return {
        version: 1,
        app: 'kizuna',
        savedAt: Date.now(),
        season: overrides?.season ?? s.season,
        day: overrides?.day ?? liveClockRef.current.day,
        dayProgress: overrides?.dayProgress ?? liveClockRef.current.dayProgress,
        seasonTimeLeft: overrides?.seasonTimeLeft ?? liveClockRef.current.seasonTimeLeft,
        coins: overrides?.coins ?? s.coins,
        speed: overrides?.speed ?? s.speed,
        muted: overrides?.muted ?? s.muted,
        partner: targetPartner,
        equipment: overrides?.equipment ?? s.equipment,
        ladderProgress: overrides?.ladderProgress ?? s.ladderProgress,
        isGrandChampion: overrides?.isGrandChampion ?? s.isGrandChampion,
        championClearedAt:
          overrides && 'championClearedAt' in overrides
            ? overrides.championClearedAt ?? null
            : s.championClearedAt,
        championTitle:
          overrides && 'championTitle' in overrides
            ? overrides.championTitle ?? null
            : s.championTitle,
        rival: overrides?.rival ?? s.rival,
        activeBattle:
          overrides && 'activeBattle' in overrides
            ? overrides.activeBattle ?? null
            : s.activeBattle,
        pendingGrowthEvent:
          overrides && 'pendingGrowthEvent' in overrides
            ? overrides.pendingGrowthEvent ?? null
            : s.pendingGrowthEvent,
        pendingChampionClear:
          overrides?.pendingChampionClear ?? s.pendingChampionClear,
        activeOverlay: resolvedOverlay,

        homePartners: overrides?.homePartners ?? s.homePartners,
        discoveredForms: overrides?.discoveredForms ?? s.discoveredForms,
        unlockedAchievements: overrides?.unlockedAchievements ?? s.unlockedAchievements,
        featuredAchievements: overrides?.featuredAchievements ?? s.featuredAchievements,
        statsCounters: overrides?.statsCounters ?? s.statsCounters,
        ownedDecorations: overrides?.ownedDecorations ?? s.ownedDecorations,
        placedDecorations: overrides?.placedDecorations ?? s.placedDecorations,
        ownedAccessories: overrides?.ownedAccessories ?? s.ownedAccessories,
        legendCurrentStreak: overrides?.legendCurrentStreak ?? s.legendCurrentStreak,
        legendBestStreak: overrides?.legendBestStreak ?? s.legendBestStreak,
        walkBestDepth: overrides?.walkBestDepth ?? s.walkBestDepth,
      };
    },
    []
  );

  const performSave = useCallback(
    (overrides?: Partial<SaveGamePayload>, syncTitleSnapshot = false) => {
      const payload = buildPayload(overrides);
      if (!payload) return;

      const evalRes = evaluateUnlockedAchievements(
        {
          partner: payload.partner,
          homePartners: payload.homePartners ?? [],
          discoveredForms: payload.discoveredForms ?? ['baby'],
          isGrandChampion: payload.isGrandChampion,
          ladderProgress: payload.ladderProgress,
          legendBestStreak: payload.legendBestStreak ?? 0,
          ownedDecorations: payload.ownedDecorations ?? [],
          ownedAccessories: payload.ownedAccessories ?? [],
          counters: payload.statsCounters ?? DEFAULT_STATS_COUNTERS,
        },
        payload.unlockedAchievements ?? []
      );

      let finalPayload = payload;
      if (evalRes.newlyUnlocked.length > 0) {
        const nextFeatured = [...(payload.featuredAchievements ?? [])];
        for (const def of evalRes.newlyUnlocked) {
          if (nextFeatured.length < 3 && !nextFeatured.includes(def.id)) {
            nextFeatured.push(def.id);
          }
        }
        finalPayload = {
          ...payload,
          unlockedAchievements: evalRes.unlocked,
          featuredAchievements: nextFeatured,
        };
        setUnlockedAchievements(evalRes.unlocked);
        setFeaturedAchievements(nextFeatured);
        retroSfx.growthUp();
        const names = evalRes.newlyUnlocked.map((a) => `「${a.name}」`).join(' ');
        showAchToast(`★ 実績達成！${names}`);
      }

      saveGame(finalPayload);
      if (syncTitleSnapshot) {
        setSavedSnapshot(finalPayload);
      }
    },
    [buildPayload, showAchToast]
  );

  // Critical events (evolution, tournament result, archive/swap, hatch, tab hide): save immediately
  const saveImmediate = useCallback(
    (overrides?: Partial<SaveGamePayload>, syncTitleSnapshot = false) => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      const merged = pendingSaveOverridesRef.current
        ? { ...pendingSaveOverridesRef.current, ...overrides }
        : overrides;
      pendingSaveOverridesRef.current = null;
      performSave(merged, syncTitleSnapshot);
    },
    [performSave]
  );

  // Routine state changes: debounce/coalesce writes to 500ms
  const scheduleSave = useCallback(
    (overrides?: Partial<SaveGamePayload>) => {
      if (overrides) {
        pendingSaveOverridesRef.current = {
          ...(pendingSaveOverridesRef.current ?? {}),
          ...overrides,
        };
      }
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        const merged = pendingSaveOverridesRef.current ?? undefined;
        pendingSaveOverridesRef.current = null;
        performSave(merged, false);
      }, SAVE_DEBOUNCE_MS);
    },
    [performSave]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const hydrateFromSave = useCallback(
    (payload: SaveGamePayload) => {
      liveSimRef.current = {
        partner: payload.partner,
        floatingTexts: [],
        particles: [],
      };
      liveClockRef.current = {
        day: payload.day,
        dayProgress: payload.dayProgress,
        seasonTimeLeft: payload.seasonTimeLeft,
      };
      syncUiMarkers(payload.partner, payload.day, payload.seasonTimeLeft);

      setPartner(payload.partner);
      setSeason(payload.season);
      setDay(payload.day);
      setCountdownSec(Math.max(0, Math.ceil(payload.seasonTimeLeft)));
      setCoins(payload.coins);
      setSpeed(payload.speed);
      setMuted(payload.muted);
      retroSfx.setMuted(payload.muted);
      saveMutePreference(payload.muted);
      setEquipment(payload.equipment);
      setLadderProgress(payload.ladderProgress);
      setIsGrandChampion(payload.isGrandChampion);
      setChampionClearedAt(payload.championClearedAt);
      setChampionTitle(payload.championTitle);
      setRival(payload.rival);
      setActiveBattle(payload.activeBattle);
      setPendingGrowthEvent(payload.pendingGrowthEvent);
      setPendingChampionClear(payload.pendingChampionClear);
      setActiveOverlay(
        payload.activeOverlay && payload.activeOverlay !== 'walk'
          ? payload.activeOverlay
          : 'none'
      );

      setHomePartners(payload.homePartners ?? []);
      setDiscoveredForms(payload.discoveredForms ?? ['baby']);
      setUnlockedAchievements(payload.unlockedAchievements ?? []);
      setFeaturedAchievements(payload.featuredAchievements ?? []);
      setStatsCounters(payload.statsCounters ?? { ...DEFAULT_STATS_COUNTERS });
      setOwnedDecorations(payload.ownedDecorations ?? []);
      setPlacedDecorations(payload.placedDecorations ?? []);
      setOwnedAccessories(payload.ownedAccessories ?? []);
      setLegendCurrentStreak(payload.legendCurrentStreak ?? 0);
      setLegendBestStreak(payload.legendBestStreak ?? 0);
      setWalkBestDepth(payload.walkBestDepth ?? 0);
      setWalkSession(null);

      setShowOnboarding(false);
      setScreen('RANCH');
    },
    [syncUiMarkers]
  );

  // Offline / background tab time catch-up (never jumps to title, floor 20 protection)
  const applyElapsedOfflineTime = useCallback(
    (elapsedRealSeconds: number) => {
      const s = stateRef.current;
      const sim = liveSimRef.current;
      if (s.screen !== 'RANCH' || !sim) return;
      if (
        s.activeBattle ||
        s.pendingGrowthEvent ||
        s.pendingChampionClear ||
        s.hallOfFamePartner ||
        s.showOnboarding ||
        s.walkSession
      ) {
        return;
      }
      if (elapsedRealSeconds < 5) return;

      const totalGameSeconds = Math.min(1200, elapsedRealSeconds * s.speed);
      const stepSize = 2.0;
      let remaining = totalGameSeconds;
      let p = sim.partner;
      const curSeason = s.season;
      let curDay = liveClockRef.current.day;
      let curDayProg = liveClockRef.current.dayProgress;
      let curSeasonLeft = liveClockRef.current.seasonTimeLeft;
      let triggeredGrowth: PendingGrowthEvent | null = null;
      const nextDiscovered = new Set<PartnerFormId>(s.discoveredForms);

      while (remaining > 0) {
        const dt = Math.min(stepSize, remaining);
        remaining -= dt;

        curDayProg += dt;
        while (curDayProg >= DAY_DURATION_SECONDS) {
          curDayProg -= DAY_DURATION_SECONDS;
          curDay += 1;
        }

        if (curSeasonLeft > 5) {
          curSeasonLeft = Math.max(5, curSeasonLeft - dt);
        }

        const res = stepPartnerTick(p, dt, s.equipment, curSeason, curDay, true);
        p = res.partner;
        nextDiscovered.add(p.formId);
        if (res.growthEvent && !triggeredGrowth) {
          triggeredGrowth = res.growthEvent;
        }
      }

      const discArr = Array.from(nextDiscovered);
      liveClockRef.current = {
        day: curDay,
        dayProgress: curDayProg,
        seasonTimeLeft: curSeasonLeft,
      };
      sim.partner = p;
      syncUiMarkers(p, curDay, curSeasonLeft);

      setPartner(p);
      setDay(curDay);
      setCountdownSec(Math.max(0, Math.ceil(curSeasonLeft)));
      setDiscoveredForms(discArr);
      if (triggeredGrowth) {
        setPendingGrowthEvent(triggeredGrowth);
      }
      ranchDrawRef.current?.(performance.now());

      saveImmediate({
        partner: p,
        day: curDay,
        dayProgress: curDayProg,
        seasonTimeLeft: curSeasonLeft,
        discoveredForms: discArr,
        pendingGrowthEvent: triggeredGrowth ?? s.pendingGrowthEvent,
      });

      setResumeNotice('離れている間の時間が進みました');
      window.setTimeout(() => {
        setResumeNotice((prev) =>
          prev === '離れている間の時間が進みました' ? null : prev
        );
      }, 4200);
    },
    [saveImmediate, syncUiMarkers]
  );

  const hiddenAtRef = useRef<number | null>(null);
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        saveImmediate();
      } else if (document.visibilityState === 'visible') {
        if (hiddenAtRef.current !== null) {
          const elapsedSec = (Date.now() - hiddenAtRef.current) / 1000;
          hiddenAtRef.current = null;
          applyElapsedOfflineTime(elapsedSec);
        }
      }
    };

    const onPageHide = () => {
      saveImmediate();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [applyElapsedOfflineTime, saveImmediate]);

  // SINGLE unified requestAnimationFrame loop (~25fps canvas cadence + >=1s gated React UI sync + 15s autosave)
  useEffect(() => {
    if (screen !== 'RANCH') return;

    let rafId = 0;
    let lastFrameMs = performance.now();
    let autosaveAccumSec = 0;

    const loop = (now: number) => {
      rafId = window.requestAnimationFrame(loop);

      const elapsedMs = now - lastFrameMs;
      if (elapsedMs < CANVAS_FRAME_MS) return;
      lastFrameMs = now;

      const s = stateRef.current;
      const sim = liveSimRef.current;
      if (!sim) return;

      // Pause simulation & skip canvas draws while blocking full-screen modals are open
      if (
        s.activeBattle ||
        s.pendingGrowthEvent ||
        s.pendingChampionClear ||
        s.hallOfFamePartner ||
        s.showOnboarding ||
        s.walkSession
      ) {
        return;
      }

      const realDt = Math.min(0.25, Math.max(0.016, elapsedMs / 1000));
      const dt = realDt * s.speed;

      const clock = liveClockRef.current;
      clock.dayProgress += dt;
      while (clock.dayProgress >= DAY_DURATION_SECONDS) {
        clock.dayProgress -= DAY_DURATION_SECONDS;
        clock.day += 1;
      }
      clock.seasonTimeLeft = Math.max(0, clock.seasonTimeLeft - dt);

      const tick = stepPartnerTick(
        sim.partner,
        dt,
        s.equipment,
        s.season,
        clock.day,
        false
      );

      let tickedPartner = tick.partner;
      if (s.placedDecorations.length > 0 && tickedPartner.mood < 100) {
        const decoMoodLift = Math.min(0.18, s.placedDecorations.length * 0.03) * dt;
        tickedPartner = {
          ...tickedPartner,
          mood: Math.min(100, tickedPartner.mood + decoMoodLift),
        };
      }

      sim.partner = tickedPartner;

      // Update floating toasts & particles strictly inside liveSimRef (zero React re-renders!)
      if (tick.floatingTexts.length > 0) {
        sim.floatingTexts = [...sim.floatingTexts.slice(-6), ...tick.floatingTexts];
      }
      if (tick.particles.length > 0) {
        sim.particles = [...sim.particles.slice(-24), ...tick.particles];
      }
      if (sim.floatingTexts.length > 0) {
        const nextFts = [];
        for (const ft of sim.floatingTexts) {
          const nextLife = ft.life + realDt;
          if (nextLife < ft.maxLife) {
            nextFts.push({ ...ft, y: ft.y - realDt * 14, life: nextLife });
          }
        }
        sim.floatingTexts = nextFts;
      }
      if (sim.particles.length > 0) {
        const nextPts = [];
        for (const pt of sim.particles) {
          const nextLife = pt.life + realDt;
          if (nextLife < pt.maxLife) {
            nextPts.push({
              ...pt,
              x: pt.x + pt.vx * realDt,
              y: pt.y + pt.vy * realDt,
              life: nextLife,
            });
          }
        }
        sim.particles = nextPts;
      }

      // Draw directly to the canvas at ~25fps without touching React
      ranchDrawRef.current?.(now);

      // Periodic autosave inside the same unified loop (no second setInterval)
      autosaveAccumSec += realDt;
      if (autosaveAccumSec >= AUTOSAVE_INTERVAL_SEC) {
        autosaveAccumSec = 0;
        scheduleSave();
      }

      // Handle discrete game events immediately
      const countdownInt = Math.max(0, Math.ceil(clock.seasonTimeLeft));
      const hungerInt = Math.round(tickedPartner.hunger);
      const moodInt = Math.round(tickedPartner.mood);
      const cleanInt = Math.round(tickedPartner.cleanliness);
      const fatigueInt = Math.round(tickedPartner.fatigue);
      const bondInt = Math.round(tickedPartner.bond);
      const evoReadyNow = canEvolveNow(tickedPartner);
      const interventionNow = Boolean(
        tickedPartner.activity === 'training' &&
          tickedPartner.trainingIntervention?.active &&
          !tickedPartner.trainingIntervention.resolved
      );

      const ui = uiSyncRef.current;
      const discreteChanged =
        Boolean(tick.completedAction) ||
        Boolean(tick.growthEvent) ||
        tick.interventionTriggered ||
        clock.seasonTimeLeft <= 0 ||
        tickedPartner.activity !== ui.activity ||
        tickedPartner.isSick !== ui.isSick ||
        evoReadyNow !== ui.evoReady ||
        interventionNow !== ui.intervention;

      if (discreteChanged) {
        ui.lastPassiveSyncMs = now;
        ui.countdownSec = countdownInt;
        ui.day = clock.day;
        ui.hunger = hungerInt;
        ui.mood = moodInt;
        ui.clean = cleanInt;
        ui.fatigue = fatigueInt;
        ui.bond = bondInt;
        ui.activity = tickedPartner.activity;
        ui.isSick = tickedPartner.isSick;
        ui.evoReady = evoReadyNow;
        ui.intervention = interventionNow;

        setPartner(tickedPartner);
        if (clock.day !== s.day) setDay(clock.day);
        if (countdownInt !== s.countdownSec) setCountdownSec(countdownInt);

        if (tick.completedAction) {
          if (tick.completedAction === 'training') retroSfx.trainDone();
          else if (tick.completedAction === 'eating') retroSfx.feed();
          else if (tick.completedAction === 'washing') retroSfx.wash();
          else if (tick.completedAction === 'curing') retroSfx.cure();
          else if (tick.completedAction === 'playing') retroSfx.pet();
          else if (tick.completedAction === 'resting') retroSfx.rest();

          let nextCounters = s.statsCounters;
          if (tick.completedFavFeed) {
            nextCounters = {
              ...nextCounters,
              totalFavFeeds: nextCounters.totalFavFeeds + 1,
            };
            setStatsCounters(nextCounters);
          }
          if (tick.completedAction === 'curing') {
            nextCounters = {
              ...nextCounters,
              totalCures: nextCounters.totalCures + 1,
            };
            setStatsCounters(nextCounters);
          }

          const nextDisc = s.discoveredForms.includes(tickedPartner.formId)
            ? s.discoveredForms
            : [...s.discoveredForms, tickedPartner.formId];
          if (nextDisc !== s.discoveredForms) {
            setDiscoveredForms(nextDisc);
          }

          const saveOverrides: Partial<SaveGamePayload> = {
            partner: tickedPartner,
            day: clock.day,
            dayProgress: clock.dayProgress,
            seasonTimeLeft: clock.seasonTimeLeft,
            statsCounters: nextCounters,
            discoveredForms: nextDisc,
            pendingGrowthEvent: tick.growthEvent ?? s.pendingGrowthEvent,
          };
          if (tick.growthEvent) {
            saveImmediate(saveOverrides);
          } else {
            scheduleSave(saveOverrides);
          }
        }

        if (tick.growthEvent) {
          retroSfx.growthUp();
          setPendingGrowthEvent(tick.growthEvent);
          setActiveOverlay('none');
        }

        if (tick.interventionTriggered) {
          retroSfx.select();
        }

        if (clock.seasonTimeLeft <= 0 && !tick.growthEvent) {
          const nextTour = getCurrentLadderTournament(s.ladderProgress);
          const battle = createBattleState(tickedPartner, nextTour, s.season, s.rival, {
            mode: 'ladder',
            homePartners: s.homePartners,
          });
          retroSfx.tournamentStart();
          setActiveBattle(battle);
          setActiveOverlay('none');
          saveImmediate({
            partner: tickedPartner,
            day: clock.day,
            dayProgress: clock.dayProgress,
            seasonTimeLeft: 0,
            activeBattle: battle,
            activeOverlay: 'none',
          });
        }
        return;
      }

      // Passive React UI sync: NEVER faster than 1000ms, and ONLY updates states whose displayed integer changed!
      if (now - ui.lastPassiveSyncMs >= PASSIVE_UI_SYNC_MS) {
        ui.lastPassiveSyncMs = now;

        if (countdownInt !== ui.countdownSec) {
          ui.countdownSec = countdownInt;
          setCountdownSec(countdownInt);
        }
        if (clock.day !== ui.day) {
          ui.day = clock.day;
          setDay(clock.day);
        }

        const statsChanged =
          hungerInt !== ui.hunger ||
          moodInt !== ui.mood ||
          cleanInt !== ui.clean ||
          fatigueInt !== ui.fatigue ||
          bondInt !== ui.bond;

        if (statsChanged) {
          ui.hunger = hungerInt;
          ui.mood = moodInt;
          ui.clean = cleanInt;
          ui.fatigue = fatigueInt;
          ui.bond = bondInt;
          setPartner(tickedPartner);
        }
      }
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [screen, scheduleSave, saveImmediate]);

  // Helper to open an overlay with the freshest partner snapshot from liveSimRef
  const openOverlayFresh = useCallback((overlay: ActiveOverlay) => {
    retroSfx.select();
    if (liveSimRef.current) {
      setPartner(liveSimRef.current.partner);
    }
    setActiveOverlay(overlay);
  }, []);

  const closeOverlay = useCallback(() => {
    setActiveOverlay('none');
  }, []);

  // --- Title & Hatching Handlers ---

  const handleContinue = useCallback(() => {
    const snap = loadGame() ?? savedSnapshot;
    if (!snap) return;
    retroSfx.select();
    hydrateFromSave(snap);
  }, [savedSnapshot, hydrateFromSave]);

  const handleStartNewFromTitle = useCallback(() => {
    retroSfx.select();
    clearSavedGame();
    resetOnboardingSeen();
    liveSimRef.current = null;
    setSavedSnapshot(null);
    setPartner(null);
    setHomePartners([]);
    setDiscoveredForms(['baby']);
    setUnlockedAchievements([]);
    setFeaturedAchievements([]);
    setStatsCounters({ ...DEFAULT_STATS_COUNTERS });
    setOwnedDecorations([]);
    setPlacedDecorations([]);
    setOwnedAccessories([]);
    setLegendCurrentStreak(0);
    setLegendBestStreak(0);
    setWalkBestDepth(0);
    setActiveBattle(null);
    setPendingGrowthEvent(null);
    setPendingChampionClear(false);
    setHatchMode('fresh');
    setScreen('HATCH');
  }, []);

  const handleHatchNextEggFromTitle = useCallback(() => {
    const snap = loadGame() ?? savedSnapshot;
    if (!snap) return;
    retroSfx.select();
    hydrateFromSave(snap);
    setHatchMode('additional');
    setActiveOverlay('none');
    setScreen('HATCH');
  }, [savedSnapshot, hydrateFromSave]);

  const handleHatchComplete = useCallback(
    (newPartner: Partner) => {
      const s = stateRef.current;
      if (hatchMode === 'additional') {
        let nextHome = s.homePartners;
        const currentPartner = liveSimRef.current?.partner ?? s.partner;
        if (currentPartner) {
          const inductingNow =
            currentPartner.stage === 'mature' && !currentPartner.isHallOfFame;
          const outgoing =
            currentPartner.stage === 'mature'
              ? archivePartnerForHome(
                  currentPartner,
                  s.season,
                  liveClockRef.current.day,
                  s.isGrandChampion
                )
              : {
                  ...currentPartner,
                  activity: 'idle' as const,
                  activeFeedId: null,
                  activeTrainStat: null,
                  activePlayId: null,
                  actionProgress: 0,
                  actionDuration: 0,
                  trainingIntervention: null,
                };
          if (inductingNow) {
            trackEvent('game_over', { monster_name: outgoing.name });
          }
          nextHome = [outgoing, ...s.homePartners.filter((hp) => hp.id !== outgoing.id)];
        }

        const nextDisc = s.discoveredForms.includes('baby')
          ? s.discoveredForms
          : [...s.discoveredForms, 'baby' as PartnerFormId];

        liveClockRef.current.seasonTimeLeft = SEASON_DURATION_SECONDS;
        liveSimRef.current = {
          partner: newPartner,
          floatingTexts: [],
          particles: [],
        };
        syncUiMarkers(newPartner, liveClockRef.current.day, SEASON_DURATION_SECONDS);

        setHomePartners(nextHome);
        setPartner(newPartner);
        setDiscoveredForms(nextDisc);
        setCountdownSec(SEASON_DURATION_SECONDS);
        setActiveBattle(null);
        setPendingGrowthEvent(null);
        setActiveOverlay('none');
        setWalkSession(null);
        setHatchMode('fresh');
        setScreen('RANCH');

        saveImmediate(
          {
            partner: newPartner,
            homePartners: nextHome,
            discoveredForms: nextDisc,
            seasonTimeLeft: SEASON_DURATION_SECONDS,
            activeBattle: null,
            pendingGrowthEvent: null,
            activeOverlay: 'none',
          },
          true
        );
        return;
      }

      const freshRival: RivalState = {
        ...DEFAULT_RIVAL_STATE,
        latestLetter: DEFAULT_RIVAL_STATE.latestLetter
          ? { ...DEFAULT_RIVAL_STATE.latestLetter }
          : null,
      };

      liveClockRef.current = {
        day: 1,
        dayProgress: 0,
        seasonTimeLeft: SEASON_DURATION_SECONDS,
      };
      liveSimRef.current = {
        partner: newPartner,
        floatingTexts: [],
        particles: [],
      };
      syncUiMarkers(newPartner, 1, SEASON_DURATION_SECONDS);

      setPartner(newPartner);
      setSeason(1);
      setDay(1);
      setCountdownSec(SEASON_DURATION_SECONDS);
      setCoins(INITIAL_COINS);
      setSpeed(1);
      setEquipment({ ...DEFAULT_EQUIPMENT });
      setLadderProgress(0);
      setIsGrandChampion(false);
      setChampionClearedAt(null);
      setChampionTitle(null);
      setRival(freshRival);
      setActiveBattle(null);
      setPendingGrowthEvent(null);
      setPendingChampionClear(false);
      setActiveOverlay('none');
      setHomePartners([]);
      setDiscoveredForms(['baby']);
      setUnlockedAchievements([]);
      setFeaturedAchievements([]);
      setStatsCounters({ ...DEFAULT_STATS_COUNTERS });
      setOwnedDecorations([]);
      setPlacedDecorations([]);
      setOwnedAccessories([]);
      setLegendCurrentStreak(0);
      setLegendBestStreak(0);
      setWalkBestDepth(0);
      setWalkSession(null);
      setScreen('RANCH');

      const freshPayload: SaveGamePayload = {
        version: 1,
        app: 'kizuna',
        savedAt: Date.now(),
        season: 1,
        day: 1,
        dayProgress: 0,
        seasonTimeLeft: SEASON_DURATION_SECONDS,
        coins: INITIAL_COINS,
        speed: 1,
        muted: s.muted,
        partner: newPartner,
        equipment: { ...DEFAULT_EQUIPMENT },
        ladderProgress: 0,
        isGrandChampion: false,
        championClearedAt: null,
        championTitle: null,
        rival: freshRival,
        activeBattle: null,
        pendingGrowthEvent: null,
        pendingChampionClear: false,
        activeOverlay: 'none',
        homePartners: [],
        discoveredForms: ['baby'],
        unlockedAchievements: [],
        featuredAchievements: [],
        statsCounters: { ...DEFAULT_STATS_COUNTERS },
        ownedDecorations: [],
        placedDecorations: [],
        ownedAccessories: [],
        legendCurrentStreak: 0,
        legendBestStreak: 0,
        walkBestDepth: 0,
      };
      saveGame(freshPayload);
      setSavedSnapshot(freshPayload);
      trackEvent('game_start', { monster_name: newPartner.name });

      if (!hasSeenOnboarding()) {
        setShowOnboarding(true);
      }
    },
    [hatchMode, saveImmediate, syncUiMarkers]
  );

  const handleFinishOnboarding = useCallback(() => {
    markOnboardingSeen();
    setShowOnboarding(false);
  }, []);

  // --- Home & Archive Handlers ---

  const handleArchiveAndHatchNew = useCallback(() => {
    const s = stateRef.current;
    const p = liveSimRef.current?.partner ?? s.partner;
    if (
      !p ||
      (p.stage !== 'mature' && s.homePartners.length === 0) ||
      s.activeBattle ||
      s.walkSession
    ) {
      return;
    }

    if (p.stage === 'mature') {
      const wasHallOfFame = Boolean(p.isHallOfFame);
      const curDay = liveClockRef.current.day;
      const archived = archivePartnerForHome(p, s.season, curDay, s.isGrandChampion);
      if (liveSimRef.current) {
        liveSimRef.current.partner = archived;
      }
      syncUiMarkers(archived, curDay, liveClockRef.current.seasonTimeLeft);
      setPartner(archived);
      setActiveOverlay('none');
      setHallOfFamePartner(archived);
      saveImmediate({ partner: archived, activeOverlay: 'none' }, true);
      if (!wasHallOfFame) {
        trackEvent('game_over', { monster_name: archived.name });
      }
      return;
    }

    setActiveOverlay('none');
    setHatchMode('additional');
    setScreen('HATCH');
  }, [saveImmediate, syncUiMarkers]);

  const handleProceedFromHallOfFameToHatch = useCallback(() => {
    setHallOfFamePartner(null);
    setHatchMode('additional');
    setScreen('HATCH');
  }, []);

  const handleStayAfterHallOfFame = useCallback(() => {
    setHallOfFamePartner(null);
  }, []);

  const handleSwapWithHomePartner = useCallback(
    (homePartnerId: string) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || s.activeBattle || s.walkSession) return;
      const target = s.homePartners.find((hp) => hp.id === homePartnerId);
      if (!target) return;

      const outgoing =
        p.stage === 'mature'
          ? archivePartnerForHome(p, s.season, liveClockRef.current.day, s.isGrandChampion)
          : {
              ...p,
              activity: 'idle' as const,
              activeFeedId: null,
              activeTrainStat: null,
              activePlayId: null,
              actionProgress: 0,
              actionDuration: 0,
              trainingIntervention: null,
            };

      const nextHome = s.homePartners
        .filter((hp) => hp.id !== outgoing.id)
        .map((hp) => (hp.id === homePartnerId ? outgoing : hp));
      const returning: Partner = {
        ...target,
        activity: 'idle',
        actionProgress: 0,
        actionDuration: 0,
        bubble: 'heart',
        bubbleText: 'また一緒に遊ぼうね♪',
        bubbleTimer: 4.5,
      };

      setHomePartners(nextHome);
      setActiveOverlay('none');
      commitPartnerUpdate(returning);
      saveImmediate(
        {
          partner: returning,
          homePartners: nextHome,
          activeOverlay: 'none',
        },
        true
      );
    },
    [commitPartnerUpdate, saveImmediate]
  );

  // --- Care & Training Handlers ---

  const handleFeed = useCallback(
    (feedId: FeedId) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || isPartnerBusy(p)) return;
      const feed = FEED_OPTION_MAP[feedId];
      if (s.coins < feed.cost) return;

      retroSfx.feed();
      const nextCoins = s.coins - feed.cost;
      const nextPartner = startFeedAction(p, feedId);
      setCoins(nextCoins);
      setActiveOverlay('none');
      commitPartnerUpdate(nextPartner);
      scheduleSave({ coins: nextCoins, partner: nextPartner, activeOverlay: 'none' });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleTrain = useCallback(
    (stat: StatKey) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || isPartnerBusy(p) || p.isSick) return;
      retroSfx.trainStart();
      const nextPartner = startTrainAction(p, stat);
      setActiveOverlay('none');
      commitPartnerUpdate(nextPartner);
      scheduleSave({ partner: nextPartner, activeOverlay: 'none' });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleTrainingIntervention = useCallback(
    (choice: TrainingInterventionChoice) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p) return;
      retroSfx.select();
      const { partner: updated, floatingText } = applyTrainingIntervention(p, choice);
      if (liveSimRef.current) {
        liveSimRef.current.floatingTexts = [
          ...liveSimRef.current.floatingTexts.slice(-6),
          floatingText,
        ];
      }
      commitPartnerUpdate(updated);
      scheduleSave({ partner: updated });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleUpgradeEquipment = useCallback(
    (stat: StatKey) => {
      const s = stateRef.current;
      const lv = s.equipment[stat] ?? 0;
      if (lv >= EQUIPMENT_MAX_LEVEL) return;
      const cost = EQUIPMENT_UPGRADE_COSTS[lv];
      if (s.coins < cost) return;

      retroSfx.trainDone();
      const nextCoins = s.coins - cost;
      const nextEquipment: EquipmentLevels = { ...s.equipment, [stat]: lv + 1 };
      setCoins(nextCoins);
      setEquipment(nextEquipment);
      const sim = liveSimRef.current;
      if (sim) {
        sim.floatingTexts = [
          ...sim.floatingTexts.slice(-6),
          {
            id: `eq_${Date.now()}`,
            x: sim.partner.x,
            y: sim.partner.y - 34,
            text: `${STAT_LABELS[stat]}器具 Lv${lv + 1}に強化！`,
            color: '#ffd866',
            life: 0,
            maxLife: 2.2,
          },
        ];
        ranchDrawRef.current?.(performance.now());
      }
      scheduleSave({ coins: nextCoins, equipment: nextEquipment });
    },
    [scheduleSave]
  );

  const handlePlay = useCallback(
    (playId: PlayId) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || isPartnerBusy(p) || p.isSick) return;
      retroSfx.playStart();
      const nextPartner = startPlayAction(p, playId);
      setActiveOverlay('none');
      commitPartnerUpdate(nextPartner);
      scheduleSave({ partner: nextPartner, activeOverlay: 'none' });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handlePet = useCallback(
    (approachX?: number, approachY?: number) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || isPartnerBusy(p)) return;
      retroSfx.pet();
      const curDay = liveClockRef.current.day;
      const res = startPetAction(p, curDay, approachX, approachY);
      const upgraded = checkGrowthUpgrade(res.partner, s.season, curDay);
      const nextCounters: GlobalStatsCounters = {
        ...s.statsCounters,
        totalPets: s.statsCounters.totalPets + 1,
      };
      const nextDisc = s.discoveredForms.includes(upgraded.partner.formId)
        ? s.discoveredForms
        : [...s.discoveredForms, upgraded.partner.formId];

      if (liveSimRef.current) {
        liveSimRef.current.floatingTexts = [
          ...liveSimRef.current.floatingTexts.slice(-6),
          res.floatingText,
        ];
        liveSimRef.current.particles = [
          ...liveSimRef.current.particles.slice(-24),
          ...res.particles,
        ];
      }

      setStatsCounters(nextCounters);
      if (nextDisc !== s.discoveredForms) setDiscoveredForms(nextDisc);
      commitPartnerUpdate(upgraded.partner);

      const saveOverrides: Partial<SaveGamePayload> = {
        partner: upgraded.partner,
        statsCounters: nextCounters,
        discoveredForms: nextDisc,
        pendingGrowthEvent: upgraded.growthEvent ?? s.pendingGrowthEvent,
      };
      if (upgraded.growthEvent) {
        retroSfx.growthUp();
        setPendingGrowthEvent(upgraded.growthEvent);
        saveImmediate(saveOverrides);
      } else {
        scheduleSave(saveOverrides);
      }
    },
    [commitPartnerUpdate, saveImmediate, scheduleSave]
  );

  const handleTapRanch = useCallback(
    (ranchX: number, ranchY: number, hitPartner: boolean) => {
      const p = liveSimRef.current?.partner;
      if (!p || isPartnerBusy(p)) return;
      handlePet(hitPartner ? p.x : ranchX, hitPartner ? p.y : ranchY);
    },
    [handlePet]
  );

  const handlePetButton = useCallback(() => {
    handlePet();
  }, [handlePet]);

  const handleWash = useCallback(() => {
    const p = liveSimRef.current?.partner ?? stateRef.current.partner;
    if (!p || isPartnerBusy(p)) return;
    retroSfx.wash();
    const nextPartner = startWashAction(p);
    setActiveOverlay('none');
    commitPartnerUpdate(nextPartner);
    scheduleSave({ partner: nextPartner, activeOverlay: 'none' });
  }, [commitPartnerUpdate, scheduleSave]);

  const handleCure = useCallback(() => {
    const p = liveSimRef.current?.partner ?? stateRef.current.partner;
    if (!p || isPartnerBusy(p) || !p.isSick) return;
    retroSfx.cure();
    const nextPartner = startCureAction(p);
    setActiveOverlay('none');
    commitPartnerUpdate(nextPartner);
    scheduleSave({ partner: nextPartner, activeOverlay: 'none' });
  }, [commitPartnerUpdate, scheduleSave]);

  const handleCareOrCureButton = useCallback(() => {
    retroSfx.select();
    const p = liveSimRef.current?.partner ?? stateRef.current.partner;
    if (p?.isSick) {
      handleCure();
    } else {
      openOverlayFresh('care');
    }
  }, [handleCure, openOverlayFresh]);

  const handleRest = useCallback(() => {
    const p = liveSimRef.current?.partner ?? stateRef.current.partner;
    if (!p || isPartnerBusy(p) || p.fatigue <= 0) return;
    retroSfx.rest();
    const nextPartner = startRestAction(p);
    setActiveOverlay('none');
    commitPartnerUpdate(nextPartner);
    scheduleSave({ partner: nextPartner, activeOverlay: 'none' });
  }, [commitPartnerUpdate, scheduleSave]);

  const handleRenamePartner = useCallback(
    (newName: string) => {
      const p = liveSimRef.current?.partner ?? stateRef.current.partner;
      if (!p) return;
      const clean = sanitizePartnerName(newName, p.name);
      const updated = { ...p, name: clean };
      commitPartnerUpdate(updated);
      scheduleSave({ partner: updated });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleSetEvolutionGoal = useCallback(
    (formId: PartnerFormId | null) => {
      const p = liveSimRef.current?.partner ?? stateRef.current.partner;
      if (!p) return;
      const updated: Partner = { ...p, evolutionGoal: formId };
      commitPartnerUpdate(updated);
      scheduleSave({ partner: updated });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleEvolvePartner = useCallback(
    (targetFormId: PartnerFormId) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p) return;
      retroSfx.hatch();
      const { partner: evolved, event } = evolvePartnerToForm(
        p,
        targetFormId,
        s.season,
        liveClockRef.current.day
      );
      const nextDisc = s.discoveredForms.includes(evolved.formId)
        ? s.discoveredForms
        : [...s.discoveredForms, evolved.formId];
      if (nextDisc !== s.discoveredForms) setDiscoveredForms(nextDisc);
      setPendingGrowthEvent(event);
      setActiveOverlay('none');
      commitPartnerUpdate(evolved);
      // Evolution is a critical event -> immediate save!
      saveImmediate({
        partner: evolved,
        discoveredForms: nextDisc,
        pendingGrowthEvent: event,
        activeOverlay: 'none',
      });
    },
    [commitPartnerUpdate, saveImmediate]
  );

  // --- Customization Shop Handlers (Cosmetic & Mood Only) ---

  const handleBuyDecoration = useCallback(
    (id: DecorationId) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p) return;
      const item = DECORATION_MAP[id];
      if (!item || s.ownedDecorations.includes(id) || s.coins < item.price) return;

      const nextCoins = s.coins - item.price;
      const nextOwned = [...s.ownedDecorations, id];
      const nextPlaced = [...s.placedDecorations, id];
      const nextPartner: Partner = {
        ...p,
        mood: Math.min(100, p.mood + item.moodBonusOnPlace),
      };
      setCoins(nextCoins);
      setOwnedDecorations(nextOwned);
      setPlacedDecorations(nextPlaced);
      commitPartnerUpdate(nextPartner);
      scheduleSave({
        coins: nextCoins,
        ownedDecorations: nextOwned,
        placedDecorations: nextPlaced,
        partner: nextPartner,
      });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleToggleDecoration = useCallback(
    (id: DecorationId) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || !s.ownedDecorations.includes(id)) return;
      const exists = s.placedDecorations.includes(id);
      const nextPlaced = exists
        ? s.placedDecorations.filter((d) => d !== id)
        : [...s.placedDecorations, id];
      const nextPartner: Partner = exists
        ? p
        : {
            ...p,
            mood: Math.min(100, p.mood + (DECORATION_MAP[id]?.moodBonusOnPlace ?? 3)),
          };
      setPlacedDecorations(nextPlaced);
      commitPartnerUpdate(nextPartner);
      scheduleSave({ placedDecorations: nextPlaced, partner: nextPartner });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleBuyAccessory = useCallback(
    (id: AccessoryId) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p) return;
      const item = ACCESSORY_MAP[id];
      if (!item || s.ownedAccessories.includes(id) || s.coins < item.price) return;

      const nextCoins = s.coins - item.price;
      const nextOwned = [...s.ownedAccessories, id];
      const nextPartner: Partner = {
        ...p,
        equippedAccessory: id,
        mood: Math.min(100, p.mood + item.moodBonusOnEquip),
      };
      setCoins(nextCoins);
      setOwnedAccessories(nextOwned);
      commitPartnerUpdate(nextPartner);
      scheduleSave({
        coins: nextCoins,
        ownedAccessories: nextOwned,
        partner: nextPartner,
      });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  const handleEquipAccessory = useCallback(
    (id: AccessoryId | null) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p) return;
      if (id !== null && !s.ownedAccessories.includes(id)) return;
      const moodUp = id ? ACCESSORY_MAP[id]?.moodBonusOnEquip ?? 4 : 0;
      const nextPartner: Partner = {
        ...p,
        equippedAccessory: id,
        mood: Math.min(100, p.mood + moodUp),
      };
      commitPartnerUpdate(nextPartner);
      scheduleSave({ partner: nextPartner });
    },
    [commitPartnerUpdate, scheduleSave]
  );

  // --- Achievements Featured Toggle ---

  const handleToggleFeaturedAchievement = useCallback(
    (achId: string) => {
      const s = stateRef.current;
      if (!s.unlockedAchievements.includes(achId)) return;
      const exists = s.featuredAchievements.includes(achId);
      const next = exists
        ? s.featuredAchievements.filter((id) => id !== achId)
        : s.featuredAchievements.length < 3
          ? [...s.featuredAchievements, achId]
          : s.featuredAchievements;
      setFeaturedAchievements(next);
      scheduleSave({ featuredAchievements: next });
    },
    [scheduleSave]
  );

  // --- Walk Exploration Handlers ---

  const handleOpenWalk = useCallback(() => {
    const p = liveSimRef.current?.partner ?? stateRef.current.partner;
    if (!p || isPartnerBusy(p) || p.isSick) return;
    retroSfx.playStart();
    setPartner(p);
    const initialSession: WalkSessionState = {
      depth: 1,
      areaName: getWalkAreaName(1),
      logs: [
        {
          id: `wk_start_${Date.now()}`,
          depth: 1,
          kind: 'scenery',
          text: `${p.name}とおさんぽに出発！「奥へすすむ」でどんどん探検しよう！`,
        },
      ],
      totalCoinsFound: 0,
      totalWins: 0,
      itemsFound: [],
    };
    setWalkSession(initialSession);
    setActiveOverlay('walk');
  }, []);

  const handleWalkStepForward = useCallback(() => {
    const s = stateRef.current;
    const p = liveSimRef.current?.partner ?? s.partner;
    if (!p || !s.walkSession || s.activeBattle) return;
    const nextDepth = s.walkSession.depth + 1;
    const nextAreaName = getWalkAreaName(nextDepth);
    const nextBestDepth = Math.max(s.walkBestDepth, nextDepth);
    const nextCounters: GlobalStatsCounters = {
      ...s.statsCounters,
      totalWalkSteps: s.statsCounters.totalWalkSteps + 1,
    };

    setWalkBestDepth(nextBestDepth);
    setStatsCounters(nextCounters);

    const roll = Math.random();

    if (roll < 0.38) {
      const { tournament, wildSkill } = createWildWalkOpponent(p, nextDepth);
      const battle = createBattleState(p, tournament, s.season, s.rival, {
        mode: 'walk',
        walkAreaDepth: nextDepth,
        wildSkillCandidate: wildSkill,
        homePartners: s.homePartners,
      });
      const updatedSession: WalkSessionState = {
        ...s.walkSession,
        depth: nextDepth,
        areaName: nextAreaName,
        logs: [
          {
            id: `wk_${Date.now()}`,
            depth: nextDepth,
            kind: 'battle' as const,
            text: `野良の「${tournament.opponentName}」と遭遇！バトル開始！`,
          },
          ...s.walkSession.logs,
        ].slice(0, 14),
      };
      retroSfx.tournamentStart();
      setWalkSession(updatedSession);
      setActiveBattle(battle);
      scheduleSave({
        walkBestDepth: nextBestDepth,
        statsCounters: nextCounters,
        activeBattle: battle,
      });
      return;
    }

    if (roll < 0.64) {
      retroSfx.select();
      const foundCoins = 16 + Math.floor(Math.random() * 24) + Math.min(45, nextDepth * 4);
      const nextCoins = s.coins + foundCoins;
      const updatedPartner: Partner = {
        ...p,
        bond: Math.min(MAX_BOND, p.bond + 1),
        growthPoints: p.growthPoints + 3,
      };
      setCoins(nextCoins);
      commitPartnerUpdate(updatedPartner);
      setWalkSession({
        ...s.walkSession,
        depth: nextDepth,
        areaName: nextAreaName,
        totalCoinsFound: s.walkSession.totalCoinsFound + foundCoins,
        logs: [
          {
            id: `wk_${Date.now()}`,
            depth: nextDepth,
            kind: 'coins' as const,
            text: `きらきら光るコインを拾った！（+${foundCoins}G・絆+1）`,
          },
          ...s.walkSession.logs,
        ].slice(0, 14),
      });
      scheduleSave({
        coins: nextCoins,
        partner: updatedPartner,
        walkBestDepth: nextBestDepth,
        statsCounters: nextCounters,
      });
      return;
    }

    if (roll < 0.84) {
      retroSfx.feed();
      const snackNames = ['木の実のおやつ', '新鮮な野草', 'あまい花蜜', 'ほくほく木の実'];
      const snack = snackNames[Math.floor(Math.random() * snackNames.length)];
      const updatedPartner: Partner = {
        ...p,
        hunger: Math.min(100, p.hunger + 16),
        mood: Math.min(100, p.mood + 6),
        bond: Math.min(MAX_BOND, p.bond + 2),
        growthPoints: p.growthPoints + 4,
      };
      commitPartnerUpdate(updatedPartner);
      setWalkSession({
        ...s.walkSession,
        depth: nextDepth,
        areaName: nextAreaName,
        logs: [
          {
            id: `wk_${Date.now()}`,
            depth: nextDepth,
            kind: 'feed' as const,
            text: `道ばたで「${snack}」を見つけてモグモグ！（空腹+16・機嫌+6・絆+2）`,
          },
          ...s.walkSession.logs,
        ].slice(0, 14),
      });
      scheduleSave({
        partner: updatedPartner,
        walkBestDepth: nextBestDepth,
        statsCounters: nextCounters,
      });
      return;
    }

    if (roll < 0.94) {
      const unownedDecos = RANCH_DECORATIONS.filter((d) => !s.ownedDecorations.includes(d.id));
      const unownedAccs = PARTNER_ACCESSORIES.filter((a) => !s.ownedAccessories.includes(a.id));

      if (unownedDecos.length > 0 || unownedAccs.length > 0) {
        retroSfx.trainDone();
        const pickAcc =
          unownedAccs.length > 0 && (unownedDecos.length === 0 || Math.random() < 0.5);
        if (pickAcc) {
          const found = unownedAccs[Math.floor(Math.random() * unownedAccs.length)];
          const nextAccs = [...s.ownedAccessories, found.id];
          setOwnedAccessories(nextAccs);
          setWalkSession({
            ...s.walkSession,
            depth: nextDepth,
            areaName: nextAreaName,
            itemsFound: [...s.walkSession.itemsFound, found.name],
            logs: [
              {
                id: `wk_${Date.now()}`,
                depth: nextDepth,
                kind: 'item' as const,
                text: `ラッキー！装備品「${found.name}」を見つけた！ショップから装着できるよ！`,
              },
              ...s.walkSession.logs,
            ].slice(0, 14),
          });
          scheduleSave({
            ownedAccessories: nextAccs,
            walkBestDepth: nextBestDepth,
            statsCounters: nextCounters,
          });
          return;
        } else {
          const found = unownedDecos[Math.floor(Math.random() * unownedDecos.length)];
          const nextDecos = [...s.ownedDecorations, found.id];
          setOwnedDecorations(nextDecos);
          setWalkSession({
            ...s.walkSession,
            depth: nextDepth,
            areaName: nextAreaName,
            itemsFound: [...s.walkSession.itemsFound, found.name],
            logs: [
              {
                id: `wk_${Date.now()}`,
                depth: nextDepth,
                kind: 'item' as const,
                text: `すてきな牧場の飾り「${found.name}」を見つけた！ショップから配置できるよ！`,
              },
              ...s.walkSession.logs,
            ].slice(0, 14),
          });
          scheduleSave({
            ownedDecorations: nextDecos,
            walkBestDepth: nextBestDepth,
            statsCounters: nextCounters,
          });
          return;
        }
      }
    }

    retroSfx.pet();
    const bonusCoins = 28;
    const nextCoins = s.coins + bonusCoins;
    const updatedPartner: Partner = {
      ...p,
      mood: Math.min(100, p.mood + 8),
      bond: Math.min(MAX_BOND, p.bond + 3),
      growthPoints: p.growthPoints + 5,
    };
    setCoins(nextCoins);
    commitPartnerUpdate(updatedPartner);
    setWalkSession({
      ...s.walkSession,
      depth: nextDepth,
      areaName: nextAreaName,
      totalCoinsFound: s.walkSession.totalCoinsFound + bonusCoins,
      logs: [
        {
          id: `wk_${Date.now()}`,
          depth: nextDepth,
          kind: 'scenery' as const,
          text: `${nextAreaName}のきれいな景色にうっとり♪（機嫌+8・絆+3・+${bonusCoins}G）`,
        },
        ...s.walkSession.logs,
      ].slice(0, 14),
    });
    scheduleSave({
      coins: nextCoins,
      partner: updatedPartner,
      walkBestDepth: nextBestDepth,
      statsCounters: nextCounters,
    });
  }, [commitPartnerUpdate, scheduleSave]);

  const handleCloseWalk = useCallback(() => {
    setWalkSession(null);
    setActiveOverlay('none');
    scheduleSave({ activeOverlay: 'none' });
  }, [scheduleSave]);

  // --- Battle, Ladder & Legend League Handlers ---

  const handleEnterTournamentEarly = useCallback(() => {
    const s = stateRef.current;
    const p = liveSimRef.current?.partner ?? s.partner;
    if (!p || s.activeBattle || liveClockRef.current.seasonTimeLeft > 30) return;
    const nextTour = getCurrentLadderTournament(s.ladderProgress);
    const battle = createBattleState(p, nextTour, s.season, s.rival, {
      mode: 'ladder',
      homePartners: s.homePartners,
    });
    retroSfx.tournamentStart();
    setPartner(p);
    setActiveBattle(battle);
    setActiveOverlay('none');
    saveImmediate({ activeBattle: battle, activeOverlay: 'none' });
  }, [saveImmediate]);

  const handleStartLegendBattle = useCallback(() => {
    const s = stateRef.current;
    const p = liveSimRef.current?.partner ?? s.partner;
    if (!p || s.activeBattle || !s.isGrandChampion) return;
    const { tournament, restriction, restrictionLabel } =
      createLegendLeagueTournament(s.legendCurrentStreak);
    const battle = createBattleState(p, tournament, s.season, s.rival, {
      mode: 'legend',
      restriction,
      restrictionLabel,
      legendStreakBefore: s.legendCurrentStreak,
      homePartners: s.homePartners,
    });
    retroSfx.tournamentStart();
    setPartner(p);
    setActiveBattle(battle);
    setActiveOverlay('none');
    saveImmediate({ activeBattle: battle, activeOverlay: 'none' });
  }, [saveImmediate]);

  const handleStartBattleCommandPhase = useCallback(() => {
    const b = stateRef.current.activeBattle;
    if (!b) return;
    const next: BattleState = { ...b, phase: 'command' };
    setActiveBattle(next);
    scheduleSave({ activeBattle: next });
  }, [scheduleSave]);

  const handleSelectBattleSkill = useCallback(
    (skillId: string) => {
      const b = stateRef.current.activeBattle;
      if (!b || b.phase !== 'command') return;
      const next = selectPlayerBattleSkill(b, skillId);
      setActiveBattle(next);
      scheduleSave({ activeBattle: next });
    },
    [scheduleSave]
  );

  const handleBattleCommand = useCallback(
    (command: BattleCommand) => {
      const s = stateRef.current;
      const p = liveSimRef.current?.partner ?? s.partner;
      if (!p || !s.activeBattle || s.activeBattle.phase !== 'command') return;

      const next = resolveBattleTurn(s.activeBattle, command, p, s.rival);

      // Battle VFX, HP interpolation, and synced SFX run locally inside TournamentModal
      setActiveBattle(next);
      scheduleSave({ activeBattle: next });
    },
    [scheduleSave]
  );

  const handleFinishBattle = useCallback(() => {
    const s = stateRef.current;
    const p = liveSimRef.current?.partner ?? s.partner;
    const b = s.activeBattle;
    if (!p || !b) return;

    const mode = b.mode ?? 'ladder';
    const won = b.phase === 'victory';
    const today = formatTodayLabel();
    const curDay = liveClockRef.current.day;

    const nextSkillMastery: Record<string, number> = { ...(p.skillMastery ?? {}) };
    let totalSkillsDelta = 0;
    for (const [skName, count] of Object.entries(b.usedSkillsInBattle ?? {})) {
      nextSkillMastery[skName] = (nextSkillMastery[skName] ?? 0) + count;
      totalSkillsDelta += count;
    }

    // --- Case A: Walk Exploration Wild Battle ---
    if (mode === 'walk') {
      const nextCoins = s.coins + b.prize;
      const nextLearnedSkills = [...(p.learnedSkills ?? [])];
      const addedMemories = [...p.memories];

      if (
        b.learnedSkillResult &&
        !nextLearnedSkills.some((sk) => sk.id === b.learnedSkillResult?.id)
      ) {
        nextLearnedSkills.push(b.learnedSkillResult);
        addedMemories.push({
          id: `mem_skill_${Date.now().toString(36)}`,
          dateLabel: today,
          season: s.season,
          day: curDay,
          title: `特技「${b.learnedSkillResult.name}」を見て覚えた！`,
          detail: `おさんぽ探索のバトルで${p.name}が野良モンスターの特技を習得した！`,
          category: 'skill',
          partnerName: p.name,
        });
      }

      const afterWalkBattle: Partner = {
        ...p,
        bond: Math.min(MAX_BOND, p.bond + b.bondBonus),
        growthPoints: p.growthPoints + b.growthBonus,
        mood: Math.min(100, p.mood + (won ? 8 : 2)),
        learnedSkills: nextLearnedSkills,
        skillMastery: nextSkillMastery,
        memories: addedMemories,
      };
      const upgraded = checkGrowthUpgrade(afterWalkBattle, s.season, curDay);
      const nextCounters: GlobalStatsCounters = {
        ...s.statsCounters,
        totalWalkWins: s.statsCounters.totalWalkWins + (won ? 1 : 0),
        totalSkillsUsed: s.statsCounters.totalSkillsUsed + totalSkillsDelta,
      };
      const nextDisc = s.discoveredForms.includes(upgraded.partner.formId)
        ? s.discoveredForms
        : [...s.discoveredForms, upgraded.partner.formId];

      setCoins(nextCoins);
      setStatsCounters(nextCounters);
      if (nextDisc !== s.discoveredForms) setDiscoveredForms(nextDisc);
      setActiveBattle(null);
      commitPartnerUpdate(upgraded.partner);

      if (s.walkSession) {
        const resultMsg = won
          ? `野良の${b.enemy.name}に勝利！（+${b.prize}G${
              b.learnedSkillResult ? `・特技「${b.learnedSkillResult.name}」習得！` : ''
            }）`
          : `${b.enemy.name}に惜敗（ペナルティなし・絆+${b.bondBonus}）`;
        setWalkSession({
          ...s.walkSession,
          totalCoinsFound: s.walkSession.totalCoinsFound + b.prize,
          totalWins: s.walkSession.totalWins + (won ? 1 : 0),
          logs: [
            {
              id: `wk_bat_${Date.now()}`,
              depth: s.walkSession.depth,
              kind: 'battle' as const,
              text: resultMsg,
            },
            ...s.walkSession.logs,
          ].slice(0, 14),
        });
        setActiveOverlay('walk');
      }

      if (upgraded.growthEvent) {
        retroSfx.growthUp();
        setPendingGrowthEvent(upgraded.growthEvent);
      }

      // Battle result -> immediate save!
      saveImmediate({
        coins: nextCoins,
        partner: upgraded.partner,
        statsCounters: nextCounters,
        discoveredForms: nextDisc,
        activeBattle: null,
        pendingGrowthEvent: upgraded.growthEvent ?? null,
      });
      return;
    }

    // --- Case B: Legend League Endless Defense ---
    if (mode === 'legend') {
      const nextCoins = s.coins + b.prize;
      const nextLegendStreak = won ? s.legendCurrentStreak + 1 : 0;
      const nextLegendBest = Math.max(s.legendBestStreak, nextLegendStreak);
      const nextWinStreak = won ? s.statsCounters.currentWinStreak + 1 : 0;
      const nextBestWinStreak = Math.max(s.statsCounters.bestWinStreak, nextWinStreak);
      const specialistWin = won && isPartnerSpecialist(p);

      const nextMemories = [...p.memories];
      if (won && nextLegendStreak > 0 && nextLegendStreak % 10 === 0) {
        nextMemories.push({
          id: `mem_leg_${nextLegendStreak}_${Date.now().toString(36)}`,
          dateLabel: today,
          season: s.season,
          day: curDay,
          title: `レジェンド${nextLegendStreak}連勝達成！`,
          detail: `${p.name}が縛り戦を制して無限防衛戦${nextLegendStreak}連勝を記録した！`,
          category: 'legend',
          partnerName: p.name,
        });
      }

      const afterLegend: Partner = {
        ...p,
        bond: Math.min(MAX_BOND, p.bond + b.bondBonus),
        growthPoints: p.growthPoints + b.growthBonus,
        mood: Math.min(100, p.mood + (won ? 10 : 3)),
        skillMastery: nextSkillMastery,
        memories: nextMemories,
        bubble: won ? 'sparkle' : 'heart',
        bubbleText: b.encouragementLine,
        bubbleTimer: 5,
      };
      const nextCounters: GlobalStatsCounters = {
        ...s.statsCounters,
        currentWinStreak: nextWinStreak,
        bestWinStreak: nextBestWinStreak,
        totalSkillsUsed: s.statsCounters.totalSkillsUsed + totalSkillsDelta,
        wonSpecialistMatch: s.statsCounters.wonSpecialistMatch || specialistWin,
      };

      setCoins(nextCoins);
      setLegendCurrentStreak(nextLegendStreak);
      setLegendBestStreak(nextLegendBest);
      setStatsCounters(nextCounters);
      setActiveBattle(null);
      setActiveOverlay('ladder');
      commitPartnerUpdate(afterLegend);

      // Legend result -> immediate save!
      saveImmediate({
        coins: nextCoins,
        legendCurrentStreak: nextLegendStreak,
        legendBestStreak: nextLegendBest,
        statsCounters: nextCounters,
        partner: afterLegend,
        activeBattle: null,
        activeOverlay: 'ladder',
      });
      return;
    }

    // --- Case C: Official Ladder Tournament ---
    const nextCoins = s.coins + b.prize;
    const nextSeason = s.season + 1;
    const nextLadder =
      won && b.tournament.index === s.ladderProgress
        ? Math.min(20, s.ladderProgress + 1)
        : s.ladderProgress;

    const nextWinStreak = won ? s.statsCounters.currentWinStreak + 1 : 0;
    const nextBestWinStreak = Math.max(s.statsCounters.bestWinStreak, nextWinStreak);
    const specialistWin = won && isPartnerSpecialist(p);

    let nextRival: RivalState = { ...s.rival };
    if (b.tournament.isRivalMatch) {
      const encounters = s.rival.encounters + 1;
      const playerWins = s.rival.playerWins + (won ? 1 : 0);
      const rivalWins = s.rival.rivalWins + (won ? 0 : 1);
      nextRival = {
        ...s.rival,
        encounters,
        playerWins,
        rivalWins,
        relationship: getNextRivalRelationship(encounters, playerWins),
        latestLetter: {
          id: `rival_post_${nextSeason}_${Date.now().toString(36)}`,
          title: won ? 'レンからのメッセージ（再戦の約束）' : 'レンからの激励メッセージ',
          body: b.rivalPostLine ?? '「また最高の勝負をしよう！」',
          season: nextSeason,
          unread: true,
        },
      };
    }

    const upcomingTour = getCurrentLadderTournament(nextLadder);
    const challengeLetter = buildRivalLetter(upcomingTour, nextRival, p, nextSeason);
    if (challengeLetter && !b.tournament.isRivalMatch) {
      nextRival = {
        ...nextRival,
        latestLetter: {
          id: `rival_pre_${nextSeason}_${upcomingTour.index}`,
          title: challengeLetter.title,
          body: challengeLetter.body,
          season: nextSeason,
          unread: true,
        },
      };
    }

    const achievedGrandChampionNow =
      won && b.tournament.isGrandChampion && !s.isGrandChampion;
    const nextIsChamp = s.isGrandChampion || achievedGrandChampionNow;
    const nextChampAt = achievedGrandChampionNow ? today : s.championClearedAt;
    const nextChampTitle = achievedGrandChampionNow
      ? GRAND_CHAMPION_TITLE
      : s.championTitle;

    const hadWonBefore = p.tournamentHistory.some((h) => h.won);
    const nextHistory = [
      ...p.tournamentHistory,
      {
        id: `th_${b.season}_${Date.now().toString(36)}`,
        season: b.season,
        ladderIndex: b.tournament.index,
        tournamentName: b.tournament.name,
        rankLabel: b.tournament.rankLabel,
        won,
        opponentName: b.enemy.name,
        isRivalMatch: b.tournament.isRivalMatch,
        prize: b.prize,
        dateLabel: today,
      },
    ];

    const nextMemories = [...p.memories];
    if (won && !hadWonBefore) {
      nextMemories.push({
        id: `mem_firstwin_${Date.now().toString(36)}`,
        dateLabel: today,
        season: b.season,
        day: curDay,
        title: '大会初優勝！',
        detail: `${p.name}が「${b.tournament.name}」で念願の初優勝を飾った！`,
        category: 'first_win',
        partnerName: p.name,
      });
    }
    if (
      won &&
      b.tournament.stepInRank === 4 &&
      !b.tournament.isGrandChampion &&
      b.tournament.index === s.ladderProgress
    ) {
      nextMemories.push({
        id: `mem_rankup_${b.tournament.rankId}_${Date.now().toString(36)}`,
        dateLabel: today,
        season: b.season,
        day: curDay,
        title: `${b.tournament.rankLabel}階級を制覇・昇格！`,
        detail: `${p.name}が決勝戦で勝利し、つぎの階級へ昇格した！`,
        category: 'rank_up',
        partnerName: p.name,
      });
    }
    if (achievedGrandChampionNow) {
      trackEvent('game_clear', { monster_name: p.name });
      nextMemories.push({
        id: `mem_champ_${Date.now().toString(36)}`,
        dateLabel: today,
        season: b.season,
        day: curDay,
        title: 'グランドチャンピオン制覇！',
        detail: `${p.name}と共にライバル・レンのアッシュに勝利し、「${GRAND_CHAMPION_TITLE}」の称号を得た！`,
        category: 'champion',
        partnerName: p.name,
      });
    }

    const afterBattle: Partner = {
      ...p,
      bond: Math.min(MAX_BOND, p.bond + b.bondBonus),
      growthPoints: p.growthPoints + b.growthBonus,
      mood: Math.min(100, p.mood + (won ? 12 : 4)),
      title: achievedGrandChampionNow ? GRAND_CHAMPION_TITLE : p.title,
      skillMastery: nextSkillMastery,
      tournamentHistory: nextHistory,
      memories: nextMemories,
      bubble: won ? 'sparkle' : 'heart',
      bubbleText: b.encouragementLine,
      bubbleTimer: 5.5,
    };

    const upgraded = checkGrowthUpgrade(afterBattle, nextSeason, curDay);
    const nextDisc = s.discoveredForms.includes(upgraded.partner.formId)
      ? s.discoveredForms
      : [...s.discoveredForms, upgraded.partner.formId];
    const nextCounters: GlobalStatsCounters = {
      ...s.statsCounters,
      currentWinStreak: nextWinStreak,
      bestWinStreak: nextBestWinStreak,
      totalSkillsUsed: s.statsCounters.totalSkillsUsed + totalSkillsDelta,
      wonSpecialistMatch: s.statsCounters.wonSpecialistMatch || specialistWin,
    };

    liveClockRef.current.seasonTimeLeft = SEASON_DURATION_SECONDS;

    setCoins(nextCoins);
    setSeason(nextSeason);
    setCountdownSec(SEASON_DURATION_SECONDS);
    setLadderProgress(nextLadder);
    setRival(nextRival);
    setIsGrandChampion(nextIsChamp);
    setChampionClearedAt(nextChampAt);
    setChampionTitle(nextChampTitle);
    if (nextDisc !== s.discoveredForms) setDiscoveredForms(nextDisc);
    setStatsCounters(nextCounters);
    setActiveBattle(null);
    commitPartnerUpdate(upgraded.partner);

    if (achievedGrandChampionNow) {
      retroSfx.growthUp();
      setPendingChampionClear(true);
    } else if (upgraded.growthEvent) {
      retroSfx.growthUp();
      setPendingGrowthEvent(upgraded.growthEvent);
    }

    // Tournament result -> immediate save!
    saveImmediate({
      coins: nextCoins,
      season: nextSeason,
      seasonTimeLeft: SEASON_DURATION_SECONDS,
      ladderProgress: nextLadder,
      rival: nextRival,
      isGrandChampion: nextIsChamp,
      championClearedAt: nextChampAt,
      championTitle: nextChampTitle,
      discoveredForms: nextDisc,
      statsCounters: nextCounters,
      partner: upgraded.partner,
      activeBattle: null,
      pendingGrowthEvent: upgraded.growthEvent ?? null,
      pendingChampionClear: achievedGrandChampionNow,
    });
  }, [commitPartnerUpdate, saveImmediate]);

  const handleMarkRivalLetterRead = useCallback(() => {
    const curRival = stateRef.current.rival;
    if (!curRival.latestLetter) return;
    const nextRival: RivalState = {
      ...curRival,
      latestLetter: { ...curRival.latestLetter, unread: false },
    };
    setRival(nextRival);
    scheduleSave({ rival: nextRival });
  }, [scheduleSave]);

  const handleConfirmGrowthEvent = useCallback(() => {
    setPendingGrowthEvent(null);
    scheduleSave({ pendingGrowthEvent: null });
  }, [scheduleSave]);

  const handleConfirmChampionClear = useCallback(() => {
    setPendingChampionClear(false);
    scheduleSave({ pendingChampionClear: false });
  }, [scheduleSave]);

  const handleCycleSpeed = useCallback(() => {
    retroSfx.select();
    const cur = stateRef.current.speed;
    const next: GameSpeed = cur === 1 ? 2 : cur === 2 ? 3 : 1;
    setSpeed(next);
    scheduleSave({ speed: next });
  }, [scheduleSave]);

  const handleToggleMute = useCallback(() => {
    const next = !stateRef.current.muted;
    setMuted(next);
    retroSfx.setMuted(next);
    saveMutePreference(next);
    if (!next) {
      retroSfx.unlock();
      retroSfx.select();
    }
    if (stateRef.current.screen === 'RANCH') {
      scheduleSave({ muted: next });
    }
  }, [scheduleSave]);

  const handleImportSave = useCallback(
    (payload: SaveGamePayload) => {
      saveGame(payload);
      setSavedSnapshot(payload);
      setTitleImportOpen(false);
      hydrateFromSave(payload);
    },
    [hydrateFromSave]
  );

  const handleReturnToTitle = useCallback(() => {
    saveImmediate(undefined, true);
    setWalkSession(null);
    setActiveOverlay('none');
    setScreen('TITLE');
  }, [saveImmediate]);

  // Stable overlay-opening callbacks so React.memo HUD sections never re-render needlessly
  const handleOpenLadder = useCallback(() => openOverlayFresh('ladder'), [openOverlayFresh]);
  const handleOpenSettings = useCallback(() => openOverlayFresh('settings'), [openOverlayFresh]);
  const handleOpenAlbum = useCallback(() => openOverlayFresh('album'), [openOverlayFresh]);
  const handleOpenAchievements = useCallback(
    () => openOverlayFresh('achievements'),
    [openOverlayFresh]
  );
  const handleOpenShop = useCallback(() => openOverlayFresh('shop'), [openOverlayFresh]);
  const handleOpenEvolution = useCallback(
    () => openOverlayFresh('evolution'),
    [openOverlayFresh]
  );
  const handleOpenDetail = useCallback(() => openOverlayFresh('detail'), [openOverlayFresh]);
  const handleOpenFeed = useCallback(() => openOverlayFresh('feed'), [openOverlayFresh]);
  const handleOpenTrain = useCallback(() => openOverlayFresh('train'), [openOverlayFresh]);
  const handleOpenPlay = useCallback(() => openOverlayFresh('play'), [openOverlayFresh]);
  const handleOpenHome = useCallback(() => openOverlayFresh('home'), [openOverlayFresh]);

  const nextTournament = useMemo(
    () => getCurrentLadderTournament(ladderProgress),
    [ladderProgress]
  );

  const tournamentUrgentFlag = countdownSec <= 30;
  const guide = useMemo<GuideRecommendation | null>(() => {
    if (!partner) return null;
    return getGuideRecommendation(
      partner,
      tournamentUrgentFlag ? 30 : 60,
      day,
      nextTournament.name
    );
  }, [partner, tournamentUrgentFlag, day, nextTournament.name]);

  const guideTargetRef = useRef<GuideTarget>('none');
  guideTargetRef.current = guide?.target ?? 'none';

  const handleGuideTap = useCallback(() => {
    const target = guideTargetRef.current;
    const p = liveSimRef.current?.partner ?? stateRef.current.partner;
    if (target === 'none' || !p) return;
    retroSfx.select();
    if (target === 'feed') openOverlayFresh('feed');
    else if (target === 'train') openOverlayFresh('train');
    else if (target === 'play') openOverlayFresh('play');
    else if (target === 'pet') handlePet();
    else if (target === 'care') {
      if (p.isSick) handleCure();
      else openOverlayFresh('care');
    } else if (target === 'rest') handleRest();
    else if (target === 'evolution') openOverlayFresh('evolution');
    else if (target === 'tournament') handleEnterTournamentEarly();
  }, [openOverlayFresh, handlePet, handleCure, handleRest, handleEnterTournamentEarly]);

  // --- Screen 1: Title ---
  if (screen === 'TITLE') {
    return (
      <>
        <StartScreen
          savedGame={savedSnapshot}
          muted={muted}
          onToggleMute={handleToggleMute}
          onContinue={handleContinue}
          onHatchNextEggFromTitle={handleHatchNextEggFromTitle}
          onStartNew={handleStartNewFromTitle}
          onOpenImport={() => {
            retroSfx.select();
            setTitleImportOpen(true);
          }}
        />
        {titleImportOpen && (
          <Suspense fallback={null}>
            <SettingsModal
              currentSave={savedSnapshot}
              muted={muted}
              onToggleMute={handleToggleMute}
              onImportSave={handleImportSave}
              onClose={() => setTitleImportOpen(false)}
            />
          </Suspense>
        )}
      </>
    );
  }

  // --- Screen 2: Partner Customization ---
  if (screen === 'HATCH' || !partner) {
    return (
      <Suspense fallback={null}>
        <PartnerCustomizeScreen
          muted={muted}
          onToggleMute={handleToggleMute}
          onBack={() => {
            if (hatchMode === 'additional' && partner) {
              setHatchMode('fresh');
              setScreen('RANCH');
            } else {
              setScreen('TITLE');
            }
          }}
          onComplete={handleHatchComplete}
        />
      </Suspense>
    );
  }

  // --- Screen 3: Main 1-Screen Ranch (100dvh, zero page scroll) ---
  const busy = isPartnerBusy(partner);
  const stageMeta = STAGE_META[partner.stage];
  const formMeta = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const evoReady = canEvolveNow(partner);
  const petsToday = partner.lastPetDay === day ? partner.petCountToday : 0;
  const remainingPetBonuses = Math.max(0, MAX_PETS_PER_DAY - petsToday);
  const interventionActive = Boolean(
    partner.activity === 'training' &&
      partner.trainingIntervention?.active &&
      !partner.trainingIntervention.resolved
  );
  const hasUnreadRivalLetter = Boolean(rival.latestLetter?.unread);

  const hungerVal = Math.round(partner.hunger);
  const moodVal = Math.round(partner.mood);
  const cleanVal = Math.round(partner.cleanliness);
  const fatigueVal = Math.round(partner.fatigue);
  const bondVal = Math.round(partner.bond);

  return (
    <div className="h-full w-full bg-pixel-meadow-dark text-[#fffbf0] flex justify-center overflow-hidden">
      <div className="w-full max-w-[480px] h-full flex flex-col p-1.5 sm:p-2 gap-1 overflow-hidden">
        {/* 1. Top Status Bar (React.memo) */}
        <TopStatusBar
          season={season}
          day={day}
          coins={coins}
          countdownSec={countdownSec}
          speed={speed}
          muted={muted}
          isGrandChampion={isGrandChampion}
          hasUnreadRivalLetter={hasUnreadRivalLetter}
          onEnterTournamentEarly={handleEnterTournamentEarly}
          onOpenLadder={handleOpenLadder}
          onCycleSpeed={handleCycleSpeed}
          onToggleMute={handleToggleMute}
          onOpenSettings={handleOpenSettings}
        />

        {/* 1b. Quick Feature Strip (React.memo) */}
        <QuickNavStrip
          isGrandChampion={isGrandChampion}
          onOpenAlbum={handleOpenAlbum}
          onOpenAchievements={handleOpenAchievements}
          onOpenShop={handleOpenShop}
          onOpenLadder={handleOpenLadder}
        />

        {/* Achievement Unlock Banner / Resume Notice */}
        {achievementToast && (
          <div className="shrink-0 bg-[#3b2d14] border-2 border-[#ffd866] px-2.5 py-1 text-xs font-bold text-[#fff4c2] text-center truncate">
            {achievementToast}
          </div>
        )}
        {!achievementToast && resumeNotice && (
          <div className="shrink-0 bg-[#253624] border border-[#85db72] px-2.5 py-1 text-xs font-bold text-[#c9f5bd] text-center">
            {resumeNotice}
          </div>
        )}

        {/* 2. Guide Bar & Next Tournament Forecast (React.memo) */}
        <GuideAndForecastBar
          interventionActive={interventionActive}
          interventionPrompt={partner.trainingIntervention?.promptText ?? ''}
          guideText={guide?.text ?? ''}
          guideTarget={guide?.target ?? 'none'}
          guideUrgent={guide?.urgent ?? false}
          nextTourRankLabel={nextTournament.rankLabel}
          nextTourStep={nextTournament.stepInRank}
          nextTourTopicHint={nextTournament.topicStatHint}
          nextTourIsRival={nextTournament.isRivalMatch}
          hasUnreadRivalLetter={hasUnreadRivalLetter}
          onTrainingIntervention={handleTrainingIntervention}
          onGuideTap={handleGuideTap}
          onOpenLadder={handleOpenLadder}
        />

        {/* 3. Center Flexible Ranch Canvas (ref-driven 25fps) + Memoized Partner Strip */}
        <main className="flex-1 min-h-0 flex flex-col gap-1 overflow-hidden">
          <RanchCanvas
            liveSimRef={liveSimRef}
            drawFnRef={ranchDrawRef}
            homePartners={homePartners}
            placedDecorations={placedDecorations}
            onTapRanch={handleTapRanch}
          />

          <PartnerSummaryStrip
            name={partner.name}
            stageShortLabel={stageMeta.shortLabel}
            formName={formMeta.name}
            evoReady={evoReady}
            isGrandChampion={isGrandChampion}
            onOpenEvolution={handleOpenEvolution}
            onOpenDetail={handleOpenDetail}
          />
        </main>

        {/* 4. Bottom Panel: Memoized 5 State Icons + Memoized 4x2 Action Deck */}
        <section
          className="rpg-window p-1.5 shrink-0 space-y-1.5"
          aria-label="状態と行動メニュー"
        >
          <StateMetricsBar
            hungerVal={hungerVal}
            moodVal={moodVal}
            cleanVal={cleanVal}
            fatigueVal={fatigueVal}
            bondVal={bondVal}
          />

          <ActionDeckGrid
            busy={busy}
            isSick={partner.isSick}
            fatigueZero={partner.fatigue <= 0}
            remainingPetBonuses={remainingPetBonuses}
            guideTarget={guide?.target ?? 'none'}
            homeCount={homePartners.length}
            isMature={partner.stage === 'mature'}
            onOpenFeed={handleOpenFeed}
            onOpenTrain={handleOpenTrain}
            onOpenPlay={handleOpenPlay}
            onOpenWalk={handleOpenWalk}
            onPet={handlePetButton}
            onCareOrCure={handleCareOrCureButton}
            onRest={handleRest}
            onOpenHome={handleOpenHome}
          />
        </section>
      </div>

      {/* --- Lazy-Mounted Modals & Overlays (only loaded & mounted when opened) --- */}
      <Suspense fallback={null}>
        {showOnboarding && (
          <OnboardingModal
            partnerName={partner.name}
            onFinish={handleFinishOnboarding}
          />
        )}

        {activeOverlay === 'feed' && (
          <FeedSheetModal
            partner={partner}
            coins={coins}
            onFeed={handleFeed}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'train' && (
          <TrainSheetModal
            partner={partner}
            coins={coins}
            equipment={equipment}
            onTrain={handleTrain}
            onUpgradeEquipment={handleUpgradeEquipment}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'play' && (
          <PlaySheetModal
            partner={partner}
            onPlay={handlePlay}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'care' && (
          <CareSheetModal
            partner={partner}
            onWash={handleWash}
            onCure={handleCure}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'evolution' && (
          <EvolutionModal
            partner={partner}
            onSetGoal={handleSetEvolutionGoal}
            onEvolve={handleEvolvePartner}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'ladder' && (
          <LadderModal
            ladderProgress={ladderProgress}
            seasonTimeLeft={countdownSec}
            rival={rival}
            isGrandChampion={isGrandChampion}
            legendCurrentStreak={legendCurrentStreak}
            legendBestStreak={legendBestStreak}
            onEnterTournamentNow={handleEnterTournamentEarly}
            onStartLegendBattle={handleStartLegendBattle}
            onMarkLetterRead={handleMarkRivalLetterRead}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'home' && (
          <HomeModal
            partner={partner}
            homePartners={homePartners}
            canSwitch={!activeBattle && !walkSession}
            onArchiveAndHatchNew={handleArchiveAndHatchNew}
            onSwapWithHomePartner={handleSwapWithHomePartner}
            onOpenAlbum={handleOpenAlbum}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'album' && (
          <AlbumModal
            partner={partner}
            homePartners={homePartners}
            discoveredForms={discoveredForms}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'achievements' && (
          <AchievementsModal
            unlockedIds={unlockedAchievements}
            featuredIds={featuredAchievements}
            counters={statsCounters}
            onToggleFeatured={handleToggleFeaturedAchievement}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'shop' && (
          <ShopModal
            partner={partner}
            coins={coins}
            ownedDecorations={ownedDecorations}
            placedDecorations={placedDecorations}
            ownedAccessories={ownedAccessories}
            onBuyDecoration={handleBuyDecoration}
            onToggleDecoration={handleToggleDecoration}
            onBuyAccessory={handleBuyAccessory}
            onEquipAccessory={handleEquipAccessory}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'walk' && walkSession && !activeBattle && (
          <WalkModal
            partner={partner}
            session={walkSession}
            walkBestDepth={walkBestDepth}
            muted={muted}
            onToggleMute={handleToggleMute}
            onStepForward={handleWalkStepForward}
            onReturnHome={handleCloseWalk}
          />
        )}

        {activeOverlay === 'detail' && (
          <MonsterDetailPanel
            partner={partner}
            currentDay={day}
            ladderProgress={ladderProgress}
            isGrandChampion={isGrandChampion}
            championTitle={championTitle}
            championClearedAt={championClearedAt}
            rival={rival}
            featuredAchievements={featuredAchievements}
            legendBestStreak={legendBestStreak}
            onRename={handleRenamePartner}
            onOpenEvolution={handleOpenEvolution}
            onOpenAchievements={handleOpenAchievements}
            onOpenAlbum={handleOpenAlbum}
            onClose={closeOverlay}
          />
        )}

        {activeOverlay === 'settings' && (
          <SettingsModal
            currentSave={buildPayload()}
            muted={muted}
            onToggleMute={handleToggleMute}
            onImportSave={handleImportSave}
            onReturnToTitle={handleReturnToTitle}
            onClose={closeOverlay}
          />
        )}

        {pendingGrowthEvent && !activeBattle && !pendingChampionClear && (
          <GrowthEventModal
            partner={partner}
            event={pendingGrowthEvent}
            onConfirm={handleConfirmGrowthEvent}
          />
        )}

        {pendingChampionClear && !activeBattle && (
          <GrandChampionModal
            partner={partner}
            clearedAt={championClearedAt ?? formatTodayLabel()}
            onContinuePlaying={handleConfirmChampionClear}
          />
        )}

        {hallOfFamePartner && !activeBattle && (
          <HallOfFameModal
            partner={hallOfFamePartner}
            onStartNewPartner={handleProceedFromHallOfFameToHatch}
            onStayInRanch={handleStayAfterHallOfFame}
          />
        )}

        {activeBattle && (
          <TournamentModal
            battle={activeBattle}
            partnerBond={partner.bond}
            muted={muted}
            onToggleMute={handleToggleMute}
            onStartBattle={handleStartBattleCommandPhase}
            onSelectCommand={handleBattleCommand}
            onSelectSkill={handleSelectBattleSkill}
            onFinishBattle={handleFinishBattle}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
