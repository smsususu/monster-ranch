import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  BOND_DISPLAY_CAP,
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
  FloatingText,
  GameSpeed,
  GlobalStatsCounters,
  Partner,
  PartnerFormId,
  PendingGrowthEvent,
  PlayId,
  RanchParticle,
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
import { retroSfx } from './utils/sound';
import {
  clearSavedGame,
  hasSeenOnboarding,
  loadGame,
  markOnboardingSeen,
  resetOnboardingSeen,
  saveGame,
} from './utils/storage';
import { AchievementsModal } from './components/AchievementsModal';
import { AlbumModal } from './components/AlbumModal';
import { EggHatchScreen } from './components/EggHatchScreen';
import { EvolutionModal } from './components/EvolutionModal';
import { GrandChampionModal } from './components/GrandChampionModal';
import { GrowthEventModal } from './components/GrowthEventModal';
import { HomeModal } from './components/HomeModal';
import { LadderModal } from './components/LadderModal';
import { MonsterDetailPanel } from './components/MonsterDetailPanel';
import { OnboardingModal } from './components/OnboardingModal';
import { PixelIconCanvas } from './components/PixelSpriteCanvas';
import {
  CareSheetModal,
  FeedSheetModal,
  PlaySheetModal,
  TrainSheetModal,
} from './components/RanchActionSheets';
import { RanchCanvas } from './components/RanchCanvas';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StartScreen } from './components/StartScreen';
import { TournamentModal } from './components/TournamentModal';
import { WalkModal } from './components/WalkModal';

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

type GuideTarget =
  | 'feed'
  | 'train'
  | 'play'
  | 'pet'
  | 'care'
  | 'rest'
  | 'evolution'
  | 'tournament'
  | 'none';

interface GuideRecommendation {
  text: string;
  target: GuideTarget;
  urgent: boolean;
}

function getGuideRecommendation(
  partner: Partner,
  seasonTimeLeft: number,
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

  const busy = isPartnerBusy(partner);
  if (busy) {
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

  if (seasonTimeLeft <= 30) {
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

  // Core game state
  const [partner, setPartner] = useState<Partner | null>(null);
  const [season, setSeason] = useState(1);
  const [day, setDay] = useState(1);
  const [dayProgress, setDayProgress] = useState(0);
  const [seasonTimeLeft, setSeasonTimeLeft] = useState(SEASON_DURATION_SECONDS);
  const [coins, setCoins] = useState(INITIAL_COINS);
  const [speed, setSpeed] = useState<GameSpeed>(1);
  const [muted, setMuted] = useState<boolean>(() => savedSnapshot?.muted ?? false);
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

  // Transient states
  const [walkSession, setWalkSession] = useState<WalkSessionState | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [particles, setParticles] = useState<RanchParticle[]>([]);
  const [resumeNotice, setResumeNotice] = useState<string | null>(null);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);

  const stateRef = useRef({
    screen,
    partner,
    season,
    day,
    dayProgress,
    seasonTimeLeft,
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
  });

  stateRef.current = {
    screen,
    partner,
    season,
    day,
    dayProgress,
    seasonTimeLeft,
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
  };

  useEffect(() => {
    retroSfx.muted = muted;
  }, [muted]);

  const showAchToast = useCallback((text: string) => {
    setAchievementToast(text);
    window.setTimeout(() => {
      setAchievementToast((prev) => (prev === text ? null : prev));
    }, 4400);
  }, []);

  const buildPayload = useCallback(
    (overrides?: Partial<SaveGamePayload>): SaveGamePayload | null => {
      const s = stateRef.current;
      const targetPartner = overrides?.partner ?? s.partner;
      if (!targetPartner) return null;

      const resolvedOverlay =
        overrides?.activeOverlay ??
        (s.activeOverlay === 'walk' ? 'none' : s.activeOverlay);

      return {
        version: 1,
        app: 'kizuna',
        savedAt: Date.now(),
        season: overrides?.season ?? s.season,
        day: overrides?.day ?? s.day,
        dayProgress: overrides?.dayProgress ?? s.dayProgress,
        seasonTimeLeft: overrides?.seasonTimeLeft ?? s.seasonTimeLeft,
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

  const persistNow = useCallback(
    (overrides?: Partial<SaveGamePayload>) => {
      const payload = buildPayload(overrides);
      if (!payload) return;

      // Always evaluate achievements cleanly on state changes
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
      setSavedSnapshot(finalPayload);
    },
    [buildPayload, showAchToast]
  );

  const hydrateFromSave = useCallback((payload: SaveGamePayload) => {
    setPartner(payload.partner);
    setSeason(payload.season);
    setDay(payload.day);
    setDayProgress(payload.dayProgress);
    setSeasonTimeLeft(payload.seasonTimeLeft);
    setCoins(payload.coins);
    setSpeed(payload.speed);
    setMuted(payload.muted);
    retroSfx.muted = payload.muted;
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

    setFloatingTexts([]);
    setParticles([]);
    setShowOnboarding(false);
    setScreen('RANCH');
  }, []);

  // Offline / background tab time catch-up (never jumps to title, floor 20 protection)
  const applyElapsedOfflineTime = useCallback(
    (elapsedRealSeconds: number) => {
      const s = stateRef.current;
      if (s.screen !== 'RANCH' || !s.partner) return;
      if (
        s.activeBattle ||
        s.pendingGrowthEvent ||
        s.pendingChampionClear ||
        s.showOnboarding ||
        s.walkSession
      ) {
        return;
      }
      if (elapsedRealSeconds < 5) return;

      const totalGameSeconds = Math.min(1200, elapsedRealSeconds * s.speed);
      const stepSize = 2.0;
      let remaining = totalGameSeconds;
      let p = s.partner;
      const curSeason = s.season;
      let curDay = s.day;
      let curDayProg = s.dayProgress;
      let curSeasonLeft = s.seasonTimeLeft;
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
      setPartner(p);
      setDay(curDay);
      setDayProgress(curDayProg);
      setSeasonTimeLeft(curSeasonLeft);
      setDiscoveredForms(discArr);
      if (triggeredGrowth) {
        setPendingGrowthEvent(triggeredGrowth);
      }
      persistNow({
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
    [persistNow]
  );

  const hiddenAtRef = useRef<number | null>(null);
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        persistNow();
      } else if (document.visibilityState === 'visible') {
        if (hiddenAtRef.current !== null) {
          const elapsedSec = (Date.now() - hiddenAtRef.current) / 1000;
          hiddenAtRef.current = null;
          applyElapsedOfflineTime(elapsedSec);
        }
      }
    };

    const onPageHide = () => {
      persistNow();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [applyElapsedOfflineTime, persistNow]);

  useEffect(() => {
    if (screen !== 'RANCH') return;
    const id = window.setInterval(() => {
      persistNow();
    }, 15000);
    return () => window.clearInterval(id);
  }, [screen, persistNow]);

  // Main real-time simulation loop
  useEffect(() => {
    if (screen !== 'RANCH') return;

    let lastTime = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const realDt = Math.min(0.25, Math.max(0.02, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      if (!s.partner) return;
      if (
        s.activeBattle ||
        s.pendingGrowthEvent ||
        s.pendingChampionClear ||
        s.showOnboarding ||
        s.walkSession
      ) {
        return;
      }

      const dt = realDt * s.speed;

      let nextDay = s.day;
      let nextDayProg = s.dayProgress + dt;
      while (nextDayProg >= DAY_DURATION_SECONDS) {
        nextDayProg -= DAY_DURATION_SECONDS;
        nextDay += 1;
      }

      const nextSeasonLeft = Math.max(0, s.seasonTimeLeft - dt);

      const tick = stepPartnerTick(
        s.partner,
        dt,
        s.equipment,
        s.season,
        nextDay,
        false
      );

      // Gentle cosmetic mood perk when decorations are placed in the ranch (no combat effect)
      let tickedPartner = tick.partner;
      if (s.placedDecorations.length > 0 && tickedPartner.mood < 100) {
        const decoMoodLift = Math.min(0.18, s.placedDecorations.length * 0.03) * dt;
        tickedPartner = {
          ...tickedPartner,
          mood: Math.min(100, tickedPartner.mood + decoMoodLift),
        };
      }

      setPartner(tickedPartner);
      setDay(nextDay);
      setDayProgress(nextDayProg);
      setSeasonTimeLeft(nextSeasonLeft);

      if (tick.floatingTexts.length > 0) {
        setFloatingTexts((prev) => [...prev.slice(-6), ...tick.floatingTexts]);
      }
      if (tick.particles.length > 0) {
        setParticles((prev) => [...prev.slice(-24), ...tick.particles]);
      }

      setFloatingTexts((prev) =>
        prev
          .map((ft) => ({ ...ft, y: ft.y - realDt * 14, life: ft.life + realDt }))
          .filter((ft) => ft.life < ft.maxLife)
      );
      setParticles((prev) =>
        prev
          .map((pt) => ({
            ...pt,
            x: pt.x + pt.vx * realDt,
            y: pt.y + pt.vy * realDt,
            life: pt.life + realDt,
          }))
          .filter((pt) => pt.life < pt.maxLife)
      );

      if (tick.completedAction) {
        if (tick.completedAction === 'training') retroSfx.trainDone();
        else if (tick.completedAction === 'eating') retroSfx.feed();
        else if (tick.completedAction === 'washing') retroSfx.wash();
        else if (tick.completedAction === 'curing') retroSfx.cure();
        else if (tick.completedAction === 'playing') retroSfx.pet();
        else if (tick.completedAction === 'resting') retroSfx.select();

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

        persistNow({
          partner: tickedPartner,
          day: nextDay,
          dayProgress: nextDayProg,
          seasonTimeLeft: nextSeasonLeft,
          statsCounters: nextCounters,
          discoveredForms: nextDisc,
          pendingGrowthEvent: tick.growthEvent ?? s.pendingGrowthEvent,
        });
      }

      if (tick.growthEvent) {
        retroSfx.growthUp();
        setPendingGrowthEvent(tick.growthEvent);
        setActiveOverlay('none');
      }

      if (tick.interventionTriggered) {
        retroSfx.select();
      }

      // Season ended -> Launch 3-command battle for the current ladder tournament!
      if (nextSeasonLeft <= 0 && !tick.growthEvent) {
        const nextTour = getCurrentLadderTournament(s.ladderProgress);
        const battle = createBattleState(tickedPartner, nextTour, s.season, s.rival, {
          mode: 'ladder',
          homePartners: s.homePartners,
        });
        retroSfx.tournamentStart();
        setActiveBattle(battle);
        setActiveOverlay('none');
        persistNow({
          partner: tickedPartner,
          day: nextDay,
          dayProgress: nextDayProg,
          seasonTimeLeft: 0,
          activeBattle: battle,
          activeOverlay: 'none',
        });
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [screen, persistNow]);

  // --- Title & Hatching Handlers ---

  const handleContinue = () => {
    if (!savedSnapshot) return;
    retroSfx.select();
    hydrateFromSave(savedSnapshot);
  };

  const handleStartNewFromTitle = () => {
    retroSfx.select();
    clearSavedGame();
    resetOnboardingSeen();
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
  };

  const handleHatchNextEggFromTitle = () => {
    if (!savedSnapshot) return;
    retroSfx.select();
    hydrateFromSave(savedSnapshot);
    setHatchMode('additional');
    setActiveOverlay('none');
    setScreen('HATCH');
  };

  const handleHatchComplete = (newPartner: Partner) => {
    if (hatchMode === 'additional') {
      let nextHome = homePartners;
      if (partner) {
        const outgoing =
          partner.stage === 'mature'
            ? archivePartnerForHome(partner, season, day, isGrandChampion)
            : {
                ...partner,
                activity: 'idle' as const,
                activeFeedId: null,
                activeTrainStat: null,
                activePlayId: null,
                actionProgress: 0,
                actionDuration: 0,
                trainingIntervention: null,
              };
        nextHome = [outgoing, ...homePartners.filter((hp) => hp.id !== outgoing.id)];
      }

      const nextDisc = discoveredForms.includes('baby')
        ? discoveredForms
        : [...discoveredForms, 'baby' as PartnerFormId];
      setHomePartners(nextHome);
      setPartner(newPartner);
      setDiscoveredForms(nextDisc);
      setSeasonTimeLeft(SEASON_DURATION_SECONDS);
      setActiveBattle(null);
      setPendingGrowthEvent(null);
      setActiveOverlay('none');
      setWalkSession(null);
      setFloatingTexts([]);
      setParticles([]);
      setHatchMode('fresh');
      setScreen('RANCH');

      persistNow({
        partner: newPartner,
        homePartners: nextHome,
        discoveredForms: nextDisc,
        seasonTimeLeft: SEASON_DURATION_SECONDS,
        activeBattle: null,
        pendingGrowthEvent: null,
        activeOverlay: 'none',
      });
      return;
    }

    const freshRival: RivalState = {
      ...DEFAULT_RIVAL_STATE,
      latestLetter: DEFAULT_RIVAL_STATE.latestLetter
        ? { ...DEFAULT_RIVAL_STATE.latestLetter }
        : null,
    };

    setPartner(newPartner);
    setSeason(1);
    setDay(1);
    setDayProgress(0);
    setSeasonTimeLeft(SEASON_DURATION_SECONDS);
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
    setFloatingTexts([]);
    setParticles([]);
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
      muted,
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

    if (!hasSeenOnboarding()) {
      setShowOnboarding(true);
    }
  };

  const handleFinishOnboarding = () => {
    markOnboardingSeen();
    setShowOnboarding(false);
  };

  // --- Home & Archive Handlers ---

  const handleArchiveAndHatchNew = () => {
    if (
      !partner ||
      (partner.stage !== 'mature' && homePartners.length === 0) ||
      activeBattle ||
      walkSession
    ) {
      return;
    }
    setActiveOverlay('none');
    setHatchMode('additional');
    setScreen('HATCH');
  };

  const handleSwapWithHomePartner = (homePartnerId: string) => {
    if (!partner || activeBattle || walkSession) return;
    const target = homePartners.find((hp) => hp.id === homePartnerId);
    if (!target) return;

    const outgoing =
      partner.stage === 'mature'
        ? archivePartnerForHome(partner, season, day, isGrandChampion)
        : {
            ...partner,
            activity: 'idle' as const,
            activeFeedId: null,
            activeTrainStat: null,
            activePlayId: null,
            actionProgress: 0,
            actionDuration: 0,
            trainingIntervention: null,
          };

    const nextHome = homePartners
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

    setPartner(returning);
    setHomePartners(nextHome);
    setActiveOverlay('none');
    persistNow({
      partner: returning,
      homePartners: nextHome,
      activeOverlay: 'none',
    });
  };

  // --- Care & Training Handlers ---

  const handleFeed = (feedId: FeedId) => {
    if (!partner || isPartnerBusy(partner)) return;
    const feed = FEED_OPTION_MAP[feedId];
    if (coins < feed.cost) return;

    retroSfx.feed();
    const nextCoins = coins - feed.cost;
    const nextPartner = startFeedAction(partner, feedId);
    setCoins(nextCoins);
    setPartner(nextPartner);
    setActiveOverlay('none');
    persistNow({ coins: nextCoins, partner: nextPartner, activeOverlay: 'none' });
  };

  const handleTrain = (stat: StatKey) => {
    if (!partner || isPartnerBusy(partner) || partner.isSick) return;
    retroSfx.trainStart();
    const nextPartner = startTrainAction(partner, stat);
    setPartner(nextPartner);
    setActiveOverlay('none');
    persistNow({ partner: nextPartner, activeOverlay: 'none' });
  };

  const handleTrainingIntervention = (choice: TrainingInterventionChoice) => {
    if (!partner) return;
    retroSfx.select();
    const { partner: updated, floatingText } = applyTrainingIntervention(partner, choice);
    setPartner(updated);
    setFloatingTexts((prev) => [...prev.slice(-6), floatingText]);
    persistNow({ partner: updated });
  };

  const handleUpgradeEquipment = (stat: StatKey) => {
    const lv = equipment[stat] ?? 0;
    if (lv >= EQUIPMENT_MAX_LEVEL) return;
    const cost = EQUIPMENT_UPGRADE_COSTS[lv];
    if (coins < cost) return;

    retroSfx.trainDone();
    const nextCoins = coins - cost;
    const nextEquipment: EquipmentLevels = { ...equipment, [stat]: lv + 1 };
    setCoins(nextCoins);
    setEquipment(nextEquipment);
    if (partner) {
      setFloatingTexts((prev) => [
        ...prev.slice(-6),
        {
          id: `eq_${Date.now()}`,
          x: partner.x,
          y: partner.y - 34,
          text: `${STAT_LABELS[stat]}器具 Lv${lv + 1}に強化！`,
          color: '#ffd866',
          life: 0,
          maxLife: 2.2,
        },
      ]);
    }
    persistNow({ coins: nextCoins, equipment: nextEquipment });
  };

  const handlePlay = (playId: PlayId) => {
    if (!partner || isPartnerBusy(partner) || partner.isSick) return;
    retroSfx.playStart();
    const nextPartner = startPlayAction(partner, playId);
    setPartner(nextPartner);
    setActiveOverlay('none');
    persistNow({ partner: nextPartner, activeOverlay: 'none' });
  };

  const handlePet = (approachX?: number, approachY?: number) => {
    if (!partner || isPartnerBusy(partner)) return;
    retroSfx.pet();
    const res = startPetAction(partner, day, approachX, approachY);
    const upgraded = checkGrowthUpgrade(res.partner, season, day);
    const nextCounters: GlobalStatsCounters = {
      ...statsCounters,
      totalPets: statsCounters.totalPets + 1,
    };
    const nextDisc = discoveredForms.includes(upgraded.partner.formId)
      ? discoveredForms
      : [...discoveredForms, upgraded.partner.formId];

    setPartner(upgraded.partner);
    setStatsCounters(nextCounters);
    setDiscoveredForms(nextDisc);
    setFloatingTexts((prev) => [...prev.slice(-6), res.floatingText]);
    setParticles((prev) => [...prev.slice(-24), ...res.particles]);
    if (upgraded.growthEvent) {
      retroSfx.growthUp();
      setPendingGrowthEvent(upgraded.growthEvent);
    }
    persistNow({
      partner: upgraded.partner,
      statsCounters: nextCounters,
      discoveredForms: nextDisc,
      pendingGrowthEvent: upgraded.growthEvent ?? pendingGrowthEvent,
    });
  };

  const handleTapRanch = (ranchX: number, ranchY: number, hitPartner: boolean) => {
    if (!partner || isPartnerBusy(partner)) return;
    handlePet(hitPartner ? partner.x : ranchX, hitPartner ? partner.y : ranchY);
  };

  const handleWash = () => {
    if (!partner || isPartnerBusy(partner)) return;
    retroSfx.wash();
    const nextPartner = startWashAction(partner);
    setPartner(nextPartner);
    setActiveOverlay('none');
    persistNow({ partner: nextPartner, activeOverlay: 'none' });
  };

  const handleCure = () => {
    if (!partner || isPartnerBusy(partner) || !partner.isSick) return;
    retroSfx.cure();
    const nextPartner = startCureAction(partner);
    setPartner(nextPartner);
    setActiveOverlay('none');
    persistNow({ partner: nextPartner, activeOverlay: 'none' });
  };

  const handleRest = () => {
    if (!partner || isPartnerBusy(partner) || partner.fatigue <= 0) return;
    retroSfx.rest();
    const nextPartner = startRestAction(partner);
    setPartner(nextPartner);
    setActiveOverlay('none');
    persistNow({ partner: nextPartner, activeOverlay: 'none' });
  };

  const handleRenamePartner = (newName: string) => {
    if (!partner) return;
    const clean = sanitizePartnerName(newName, partner.name);
    const updated = { ...partner, name: clean };
    setPartner(updated);
    persistNow({ partner: updated });
  };

  const handleSetEvolutionGoal = (formId: PartnerFormId | null) => {
    if (!partner) return;
    const updated: Partner = { ...partner, evolutionGoal: formId };
    setPartner(updated);
    persistNow({ partner: updated });
  };

  const handleEvolvePartner = (targetFormId: PartnerFormId) => {
    if (!partner) return;
    retroSfx.hatch();
    const { partner: evolved, event } = evolvePartnerToForm(
      partner,
      targetFormId,
      season,
      day
    );
    const nextDisc = discoveredForms.includes(evolved.formId)
      ? discoveredForms
      : [...discoveredForms, evolved.formId];
    setPartner(evolved);
    setDiscoveredForms(nextDisc);
    setPendingGrowthEvent(event);
    setActiveOverlay('none');
    persistNow({
      partner: evolved,
      discoveredForms: nextDisc,
      pendingGrowthEvent: event,
      activeOverlay: 'none',
    });
  };

  // --- Customization Shop Handlers (Cosmetic & Mood Only) ---

  const handleBuyDecoration = (id: DecorationId) => {
    if (!partner) return;
    const item = DECORATION_MAP[id];
    if (!item || ownedDecorations.includes(id) || coins < item.price) return;

    const nextCoins = coins - item.price;
    const nextOwned = [...ownedDecorations, id];
    const nextPlaced = [...placedDecorations, id];
    const nextPartner: Partner = {
      ...partner,
      mood: Math.min(100, partner.mood + item.moodBonusOnPlace),
    };
    setCoins(nextCoins);
    setOwnedDecorations(nextOwned);
    setPlacedDecorations(nextPlaced);
    setPartner(nextPartner);
    persistNow({
      coins: nextCoins,
      ownedDecorations: nextOwned,
      placedDecorations: nextPlaced,
      partner: nextPartner,
    });
  };

  const handleToggleDecoration = (id: DecorationId) => {
    if (!partner || !ownedDecorations.includes(id)) return;
    const exists = placedDecorations.includes(id);
    const nextPlaced = exists
      ? placedDecorations.filter((d) => d !== id)
      : [...placedDecorations, id];
    const nextPartner: Partner = exists
      ? partner
      : {
          ...partner,
          mood: Math.min(100, partner.mood + (DECORATION_MAP[id]?.moodBonusOnPlace ?? 3)),
        };
    setPlacedDecorations(nextPlaced);
    setPartner(nextPartner);
    persistNow({ placedDecorations: nextPlaced, partner: nextPartner });
  };

  const handleBuyAccessory = (id: AccessoryId) => {
    if (!partner) return;
    const item = ACCESSORY_MAP[id];
    if (!item || ownedAccessories.includes(id) || coins < item.price) return;

    const nextCoins = coins - item.price;
    const nextOwned = [...ownedAccessories, id];
    const nextPartner: Partner = {
      ...partner,
      equippedAccessory: id,
      mood: Math.min(100, partner.mood + item.moodBonusOnEquip),
    };
    setCoins(nextCoins);
    setOwnedAccessories(nextOwned);
    setPartner(nextPartner);
    persistNow({
      coins: nextCoins,
      ownedAccessories: nextOwned,
      partner: nextPartner,
    });
  };

  const handleEquipAccessory = (id: AccessoryId | null) => {
    if (!partner) return;
    if (id !== null && !ownedAccessories.includes(id)) return;
    const moodUp = id ? ACCESSORY_MAP[id]?.moodBonusOnEquip ?? 4 : 0;
    const nextPartner: Partner = {
      ...partner,
      equippedAccessory: id,
      mood: Math.min(100, partner.mood + moodUp),
    };
    setPartner(nextPartner);
    persistNow({ partner: nextPartner });
  };

  // --- Achievements Featured Toggle ---

  const handleToggleFeaturedAchievement = (achId: string) => {
    if (!unlockedAchievements.includes(achId)) return;
    const exists = featuredAchievements.includes(achId);
    const next = exists
      ? featuredAchievements.filter((id) => id !== achId)
      : featuredAchievements.length < 3
        ? [...featuredAchievements, achId]
        : featuredAchievements;
    setFeaturedAchievements(next);
    persistNow({ featuredAchievements: next });
  };

  // --- Walk Exploration Handlers ---

  const handleOpenWalk = () => {
    if (!partner || isPartnerBusy(partner) || partner.isSick) return;
    retroSfx.playStart();
    const initialSession: WalkSessionState = {
      depth: 1,
      areaName: getWalkAreaName(1),
      logs: [
        {
          id: `wk_start_${Date.now()}`,
          depth: 1,
          kind: 'scenery',
          text: `${partner.name}とおさんぽに出発！「奥へすすむ」でどんどん探検しよう！`,
        },
      ],
      totalCoinsFound: 0,
      totalWins: 0,
      itemsFound: [],
    };
    setWalkSession(initialSession);
    setActiveOverlay('walk');
  };

  const handleWalkStepForward = () => {
    if (!partner || !walkSession || activeBattle) return;
    const nextDepth = walkSession.depth + 1;
    const nextAreaName = getWalkAreaName(nextDepth);
    const nextBestDepth = Math.max(walkBestDepth, nextDepth);
    const nextCounters: GlobalStatsCounters = {
      ...statsCounters,
      totalWalkSteps: statsCounters.totalWalkSteps + 1,
    };

    setWalkBestDepth(nextBestDepth);
    setStatsCounters(nextCounters);

    const roll = Math.random();

    // 38%: Wild Monster Encounter (uses 3-command battle + learnable wild skill!)
    if (roll < 0.38) {
      const { tournament, wildSkill } = createWildWalkOpponent(partner, nextDepth);
      const battle = createBattleState(partner, tournament, season, rival, {
        mode: 'walk',
        walkAreaDepth: nextDepth,
        wildSkillCandidate: wildSkill,
        homePartners,
      });
      const updatedSession: WalkSessionState = {
        ...walkSession,
        depth: nextDepth,
        areaName: nextAreaName,
        logs: [
          {
            id: `wk_${Date.now()}`,
            depth: nextDepth,
            kind: 'battle' as const,
            text: `野良の「${tournament.opponentName}」と遭遇！バトル開始！`,
          },
          ...walkSession.logs,
        ].slice(0, 14),
      };
      retroSfx.tournamentStart();
      setWalkSession(updatedSession);
      setActiveBattle(battle);
      persistNow({
        walkBestDepth: nextBestDepth,
        statsCounters: nextCounters,
        activeBattle: battle,
      });
      return;
    }

    // 26%: Coin discovery
    if (roll < 0.64) {
      retroSfx.select();
      const foundCoins = 16 + Math.floor(Math.random() * 24) + Math.min(45, nextDepth * 4);
      const nextCoins = coins + foundCoins;
      const updatedPartner: Partner = {
        ...partner,
        bond: Math.min(MAX_BOND, partner.bond + 1),
        growthPoints: partner.growthPoints + 3,
      };
      setCoins(nextCoins);
      setPartner(updatedPartner);
      setWalkSession({
        ...walkSession,
        depth: nextDepth,
        areaName: nextAreaName,
        totalCoinsFound: walkSession.totalCoinsFound + foundCoins,
        logs: [
          {
            id: `wk_${Date.now()}`,
            depth: nextDepth,
            kind: 'coins' as const,
            text: `きらきら光るコインを拾った！（+${foundCoins}G・絆+1）`,
          },
          ...walkSession.logs,
        ].slice(0, 14),
      });
      persistNow({
        coins: nextCoins,
        partner: updatedPartner,
        walkBestDepth: nextBestDepth,
        statsCounters: nextCounters,
      });
      return;
    }

    // 20%: Wild tasty feed snack
    if (roll < 0.84) {
      retroSfx.feed();
      const snackNames = ['木の実のおやつ', '新鮮な野草', 'あまい花蜜', 'ほくほく木の実'];
      const snack = snackNames[Math.floor(Math.random() * snackNames.length)];
      const updatedPartner: Partner = {
        ...partner,
        hunger: Math.min(100, partner.hunger + 16),
        mood: Math.min(100, partner.mood + 6),
        bond: Math.min(MAX_BOND, partner.bond + 2),
        growthPoints: partner.growthPoints + 4,
      };
      setPartner(updatedPartner);
      setWalkSession({
        ...walkSession,
        depth: nextDepth,
        areaName: nextAreaName,
        logs: [
          {
            id: `wk_${Date.now()}`,
            depth: nextDepth,
            kind: 'feed' as const,
            text: `道ばたで「${snack}」を見つけてモグモグ！（空腹+16・機嫌+6・絆+2）`,
          },
          ...walkSession.logs,
        ].slice(0, 14),
      });
      persistNow({
        partner: updatedPartner,
        walkBestDepth: nextBestDepth,
        statsCounters: nextCounters,
      });
      return;
    }

    // 10%: Rare Decoration or Accessory discovery!
    if (roll < 0.94) {
      const unownedDecos = RANCH_DECORATIONS.filter((d) => !ownedDecorations.includes(d.id));
      const unownedAccs = PARTNER_ACCESSORIES.filter((a) => !ownedAccessories.includes(a.id));

      if (unownedDecos.length > 0 || unownedAccs.length > 0) {
        retroSfx.trainDone();
        const pickAcc = unownedAccs.length > 0 && (unownedDecos.length === 0 || Math.random() < 0.5);
        if (pickAcc) {
          const found = unownedAccs[Math.floor(Math.random() * unownedAccs.length)];
          const nextAccs = [...ownedAccessories, found.id];
          setOwnedAccessories(nextAccs);
          setWalkSession({
            ...walkSession,
            depth: nextDepth,
            areaName: nextAreaName,
            itemsFound: [...walkSession.itemsFound, found.name],
            logs: [
              {
                id: `wk_${Date.now()}`,
                depth: nextDepth,
                kind: 'item' as const,
                text: `ラッキー！装備品「${found.name}」を見つけた！ショップから装着できるよ！`,
              },
              ...walkSession.logs,
            ].slice(0, 14),
          });
          persistNow({
            ownedAccessories: nextAccs,
            walkBestDepth: nextBestDepth,
            statsCounters: nextCounters,
          });
          return;
        } else {
          const found = unownedDecos[Math.floor(Math.random() * unownedDecos.length)];
          const nextDecos = [...ownedDecorations, found.id];
          setOwnedDecorations(nextDecos);
          setWalkSession({
            ...walkSession,
            depth: nextDepth,
            areaName: nextAreaName,
            itemsFound: [...walkSession.itemsFound, found.name],
            logs: [
              {
                id: `wk_${Date.now()}`,
                depth: nextDepth,
                kind: 'item' as const,
                text: `すてきな牧場の飾り「${found.name}」を見つけた！ショップから配置できるよ！`,
              },
              ...walkSession.logs,
            ].slice(0, 14),
          });
          persistNow({
            ownedDecorations: nextDecos,
            walkBestDepth: nextBestDepth,
            statsCounters: nextCounters,
          });
          return;
        }
      }
    }

    // Scenic joyful step
    retroSfx.pet();
    const bonusCoins = 28;
    const nextCoins = coins + bonusCoins;
    const updatedPartner: Partner = {
      ...partner,
      mood: Math.min(100, partner.mood + 8),
      bond: Math.min(MAX_BOND, partner.bond + 3),
      growthPoints: partner.growthPoints + 5,
    };
    setCoins(nextCoins);
    setPartner(updatedPartner);
    setWalkSession({
      ...walkSession,
      depth: nextDepth,
      areaName: nextAreaName,
      totalCoinsFound: walkSession.totalCoinsFound + bonusCoins,
      logs: [
        {
          id: `wk_${Date.now()}`,
          depth: nextDepth,
          kind: 'scenery' as const,
          text: `${nextAreaName}のきれいな景色にうっとり♪（機嫌+8・絆+3・+${bonusCoins}G）`,
        },
        ...walkSession.logs,
      ].slice(0, 14),
    });
    persistNow({
      coins: nextCoins,
      partner: updatedPartner,
      walkBestDepth: nextBestDepth,
      statsCounters: nextCounters,
    });
  };

  const handleCloseWalk = () => {
    setWalkSession(null);
    setActiveOverlay('none');
    persistNow({ activeOverlay: 'none' });
  };

  // --- Battle, Ladder & Legend League Handlers ---

  const handleEnterTournamentEarly = () => {
    if (!partner || activeBattle || seasonTimeLeft > 30) return;
    const nextTour = getCurrentLadderTournament(ladderProgress);
    const battle = createBattleState(partner, nextTour, season, rival, {
      mode: 'ladder',
      homePartners,
    });
    retroSfx.tournamentStart();
    setActiveBattle(battle);
    setActiveOverlay('none');
    persistNow({ activeBattle: battle, activeOverlay: 'none' });
  };

  const handleStartLegendBattle = () => {
    if (!partner || activeBattle || !isGrandChampion) return;
    const { tournament, restriction, restrictionLabel } =
      createLegendLeagueTournament(legendCurrentStreak);
    const battle = createBattleState(partner, tournament, season, rival, {
      mode: 'legend',
      restriction,
      restrictionLabel,
      legendStreakBefore: legendCurrentStreak,
      homePartners,
    });
    retroSfx.tournamentStart();
    setActiveBattle(battle);
    setActiveOverlay('none');
    persistNow({ activeBattle: battle, activeOverlay: 'none' });
  };

  const handleStartBattleCommandPhase = () => {
    if (!activeBattle) return;
    const next: BattleState = { ...activeBattle, phase: 'command' };
    setActiveBattle(next);
    persistNow({ activeBattle: next });
  };

  const handleSelectBattleSkill = (skillId: string) => {
    if (!activeBattle || activeBattle.phase !== 'command') return;
    const next = selectPlayerBattleSkill(activeBattle, skillId);
    setActiveBattle(next);
    persistNow({ activeBattle: next });
  };

  const handleBattleCommand = (command: BattleCommand) => {
    if (!partner || !activeBattle || activeBattle.phase !== 'command') return;
    if (command === 'attack') retroSfx.trainStart();
    else if (command === 'skill') retroSfx.hatch();
    else retroSfx.pet();

    const next = resolveBattleTurn(activeBattle, command, partner, rival);
    if (next.phase === 'victory') retroSfx.reveal(1);
    else if (next.phase === 'defeat') retroSfx.rest();

    setActiveBattle(next);
    persistNow({ activeBattle: next });

    window.setTimeout(() => {
      setActiveBattle((cur) =>
        cur ? { ...cur, playerHitFlash: false, enemyHitFlash: false } : null
      );
    }, 260);
  };

  const handleFinishBattle = () => {
    if (!partner || !activeBattle) return;
    const b = activeBattle;
    const mode = b.mode ?? 'ladder';
    const won = b.phase === 'victory';
    const today = formatTodayLabel();

    // Merge skill mastery counts from this battle
    const nextSkillMastery: Record<string, number> = { ...(partner.skillMastery ?? {}) };
    let totalSkillsDelta = 0;
    for (const [skName, count] of Object.entries(b.usedSkillsInBattle ?? {})) {
      nextSkillMastery[skName] = (nextSkillMastery[skName] ?? 0) + count;
      totalSkillsDelta += count;
    }

    // --- Case A: Walk Exploration Wild Battle ---
    if (mode === 'walk') {
      const nextCoins = coins + b.prize;
      const nextLearnedSkills = [...(partner.learnedSkills ?? [])];
      const addedMemories = [...partner.memories];

      if (b.learnedSkillResult && !nextLearnedSkills.some((s) => s.id === b.learnedSkillResult?.id)) {
        nextLearnedSkills.push(b.learnedSkillResult);
        addedMemories.push({
          id: `mem_skill_${Date.now().toString(36)}`,
          dateLabel: today,
          season,
          day,
          title: `特技「${b.learnedSkillResult.name}」を見て覚えた！`,
          detail: `おさんぽ探索のバトルで${partner.name}が野良モンスターの特技を習得した！`,
          category: 'skill',
          partnerName: partner.name,
        });
      }

      const afterWalkBattle: Partner = {
        ...partner,
        bond: Math.min(MAX_BOND, partner.bond + b.bondBonus),
        growthPoints: partner.growthPoints + b.growthBonus,
        mood: Math.min(100, partner.mood + (won ? 8 : 2)),
        learnedSkills: nextLearnedSkills,
        skillMastery: nextSkillMastery,
        memories: addedMemories,
      };
      const upgraded = checkGrowthUpgrade(afterWalkBattle, season, day);
      const nextCounters: GlobalStatsCounters = {
        ...statsCounters,
        totalWalkWins: statsCounters.totalWalkWins + (won ? 1 : 0),
        totalSkillsUsed: statsCounters.totalSkillsUsed + totalSkillsDelta,
      };
      const nextDisc = discoveredForms.includes(upgraded.partner.formId)
        ? discoveredForms
        : [...discoveredForms, upgraded.partner.formId];

      setCoins(nextCoins);
      setPartner(upgraded.partner);
      setStatsCounters(nextCounters);
      setDiscoveredForms(nextDisc);
      setActiveBattle(null);

      if (walkSession) {
        const resultMsg = won
          ? `野良の${b.enemy.name}に勝利！（+${b.prize}G${
              b.learnedSkillResult ? `・特技「${b.learnedSkillResult.name}」習得！` : ''
            }）`
          : `${b.enemy.name}に惜敗（ペナルティなし・絆+${b.bondBonus}）`;
        setWalkSession({
          ...walkSession,
          totalCoinsFound: walkSession.totalCoinsFound + b.prize,
          totalWins: walkSession.totalWins + (won ? 1 : 0),
          logs: [
            {
              id: `wk_bat_${Date.now()}`,
              depth: walkSession.depth,
              kind: 'battle' as const,
              text: resultMsg,
            },
            ...walkSession.logs,
          ].slice(0, 14),
        });
        setActiveOverlay('walk');
      }

      if (upgraded.growthEvent) {
        retroSfx.growthUp();
        setPendingGrowthEvent(upgraded.growthEvent);
      }

      persistNow({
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
      const nextCoins = coins + b.prize;
      const nextLegendStreak = won ? legendCurrentStreak + 1 : 0;
      const nextLegendBest = Math.max(legendBestStreak, nextLegendStreak);
      const nextWinStreak = won ? statsCounters.currentWinStreak + 1 : 0;
      const nextBestWinStreak = Math.max(statsCounters.bestWinStreak, nextWinStreak);
      const specialistWin = won && isPartnerSpecialist(partner);

      const nextMemories = [...partner.memories];
      if (won && nextLegendStreak > 0 && nextLegendStreak % 10 === 0) {
        nextMemories.push({
          id: `mem_leg_${nextLegendStreak}_${Date.now().toString(36)}`,
          dateLabel: today,
          season,
          day,
          title: `レジェンド${nextLegendStreak}連勝達成！`,
          detail: `${partner.name}が縛り戦を制して無限防衛戦${nextLegendStreak}連勝を記録した！`,
          category: 'legend',
          partnerName: partner.name,
        });
      }

      const afterLegend: Partner = {
        ...partner,
        bond: Math.min(MAX_BOND, partner.bond + b.bondBonus),
        growthPoints: partner.growthPoints + b.growthBonus,
        mood: Math.min(100, partner.mood + (won ? 10 : 3)),
        skillMastery: nextSkillMastery,
        memories: nextMemories,
        bubble: won ? 'sparkle' : 'heart',
        bubbleText: b.encouragementLine,
        bubbleTimer: 5,
      };
      const nextCounters: GlobalStatsCounters = {
        ...statsCounters,
        currentWinStreak: nextWinStreak,
        bestWinStreak: nextBestWinStreak,
        totalSkillsUsed: statsCounters.totalSkillsUsed + totalSkillsDelta,
        wonSpecialistMatch: statsCounters.wonSpecialistMatch || specialistWin,
      };

      setCoins(nextCoins);
      setLegendCurrentStreak(nextLegendStreak);
      setLegendBestStreak(nextLegendBest);
      setStatsCounters(nextCounters);
      setPartner(afterLegend);
      setActiveBattle(null);
      setActiveOverlay('ladder');

      persistNow({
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
    const nextCoins = coins + b.prize;
    const nextSeason = season + 1;
    const nextLadder =
      won && b.tournament.index === ladderProgress
        ? Math.min(20, ladderProgress + 1)
        : ladderProgress;

    const nextWinStreak = won ? statsCounters.currentWinStreak + 1 : 0;
    const nextBestWinStreak = Math.max(statsCounters.bestWinStreak, nextWinStreak);
    const specialistWin = won && isPartnerSpecialist(partner);

    // Update Rival state & letters
    let nextRival: RivalState = { ...rival };
    if (b.tournament.isRivalMatch) {
      const encounters = rival.encounters + 1;
      const playerWins = rival.playerWins + (won ? 1 : 0);
      const rivalWins = rival.rivalWins + (won ? 0 : 1);
      nextRival = {
        ...rival,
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
    const challengeLetter = buildRivalLetter(upcomingTour, nextRival, partner, nextSeason);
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
      won && b.tournament.isGrandChampion && !isGrandChampion;
    const nextIsChamp = isGrandChampion || achievedGrandChampionNow;
    const nextChampAt = achievedGrandChampionNow ? today : championClearedAt;
    const nextChampTitle = achievedGrandChampionNow
      ? GRAND_CHAMPION_TITLE
      : championTitle;

    const hadWonBefore = partner.tournamentHistory.some((h) => h.won);
    const nextHistory = [
      ...partner.tournamentHistory,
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

    const nextMemories = [...partner.memories];
    if (won && !hadWonBefore) {
      nextMemories.push({
        id: `mem_firstwin_${Date.now().toString(36)}`,
        dateLabel: today,
        season: b.season,
        day,
        title: '大会初優勝！',
        detail: `${partner.name}が「${b.tournament.name}」で念願の初優勝を飾った！`,
        category: 'first_win',
        partnerName: partner.name,
      });
    }
    if (
      won &&
      b.tournament.stepInRank === 4 &&
      !b.tournament.isGrandChampion &&
      b.tournament.index === ladderProgress
    ) {
      nextMemories.push({
        id: `mem_rankup_${b.tournament.rankId}_${Date.now().toString(36)}`,
        dateLabel: today,
        season: b.season,
        day,
        title: `${b.tournament.rankLabel}階級を制覇・昇格！`,
        detail: `${partner.name}が決勝戦で勝利し、つぎの階級へ昇格した！`,
        category: 'rank_up',
        partnerName: partner.name,
      });
    }
    if (achievedGrandChampionNow) {
      nextMemories.push({
        id: `mem_champ_${Date.now().toString(36)}`,
        dateLabel: today,
        season: b.season,
        day,
        title: 'グランドチャンピオン制覇！',
        detail: `${partner.name}と共にライバル・レンのアッシュに勝利し、「${GRAND_CHAMPION_TITLE}」の称号を得た！`,
        category: 'champion',
        partnerName: partner.name,
      });
    }

    const afterBattle: Partner = {
      ...partner,
      bond: Math.min(MAX_BOND, partner.bond + b.bondBonus),
      growthPoints: partner.growthPoints + b.growthBonus,
      mood: Math.min(100, partner.mood + (won ? 12 : 4)),
      title: achievedGrandChampionNow ? GRAND_CHAMPION_TITLE : partner.title,
      skillMastery: nextSkillMastery,
      tournamentHistory: nextHistory,
      memories: nextMemories,
      bubble: won ? 'sparkle' : 'heart',
      bubbleText: b.encouragementLine,
      bubbleTimer: 5.5,
    };

    const upgraded = checkGrowthUpgrade(afterBattle, nextSeason, day);
    const nextDisc = discoveredForms.includes(upgraded.partner.formId)
      ? discoveredForms
      : [...discoveredForms, upgraded.partner.formId];
    const nextCounters: GlobalStatsCounters = {
      ...statsCounters,
      currentWinStreak: nextWinStreak,
      bestWinStreak: nextBestWinStreak,
      totalSkillsUsed: statsCounters.totalSkillsUsed + totalSkillsDelta,
      wonSpecialistMatch: statsCounters.wonSpecialistMatch || specialistWin,
    };

    setCoins(nextCoins);
    setSeason(nextSeason);
    setSeasonTimeLeft(SEASON_DURATION_SECONDS);
    setLadderProgress(nextLadder);
    setRival(nextRival);
    setIsGrandChampion(nextIsChamp);
    setChampionClearedAt(nextChampAt);
    setChampionTitle(nextChampTitle);
    setDiscoveredForms(nextDisc);
    setStatsCounters(nextCounters);
    setPartner(upgraded.partner);
    setActiveBattle(null);

    if (achievedGrandChampionNow) {
      retroSfx.growthUp();
      setPendingChampionClear(true);
    } else if (upgraded.growthEvent) {
      retroSfx.growthUp();
      setPendingGrowthEvent(upgraded.growthEvent);
    }

    persistNow({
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
  };

  const handleMarkRivalLetterRead = () => {
    if (!rival.latestLetter) return;
    const nextRival: RivalState = {
      ...rival,
      latestLetter: { ...rival.latestLetter, unread: false },
    };
    setRival(nextRival);
    persistNow({ rival: nextRival });
  };

  const handleConfirmGrowthEvent = () => {
    setPendingGrowthEvent(null);
    persistNow({ pendingGrowthEvent: null });
  };

  const handleConfirmChampionClear = () => {
    setPendingChampionClear(false);
    persistNow({ pendingChampionClear: false });
  };

  const handleCycleSpeed = () => {
    retroSfx.select();
    const next: GameSpeed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
    setSpeed(next);
    persistNow({ speed: next });
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    retroSfx.muted = next;
    if (!next) retroSfx.select();
    if (screen === 'RANCH') {
      persistNow({ muted: next });
    }
  };

  const handleImportSave = (payload: SaveGamePayload) => {
    saveGame(payload);
    setSavedSnapshot(payload);
    setTitleImportOpen(false);
    hydrateFromSave(payload);
  };

  const handleReturnToTitle = () => {
    persistNow();
    setWalkSession(null);
    setActiveOverlay('none');
    setScreen('TITLE');
  };

  const nextTournament = useMemo(
    () => getCurrentLadderTournament(ladderProgress),
    [ladderProgress]
  );

  const guide = useMemo<GuideRecommendation | null>(() => {
    if (!partner) return null;
    return getGuideRecommendation(partner, seasonTimeLeft, day, nextTournament.name);
  }, [partner, seasonTimeLeft, day, nextTournament.name]);

  const handleGuideTap = () => {
    if (!guide || !partner) return;
    if (guide.target === 'none') return;
    retroSfx.select();
    if (guide.target === 'feed') setActiveOverlay('feed');
    else if (guide.target === 'train') setActiveOverlay('train');
    else if (guide.target === 'play') setActiveOverlay('play');
    else if (guide.target === 'pet') handlePet();
    else if (guide.target === 'care') {
      if (partner.isSick) handleCure();
      else setActiveOverlay('care');
    } else if (guide.target === 'rest') handleRest();
    else if (guide.target === 'evolution') setActiveOverlay('evolution');
    else if (guide.target === 'tournament') handleEnterTournamentEarly();
  };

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
          <SettingsModal
            currentSave={savedSnapshot}
            muted={muted}
            onToggleMute={handleToggleMute}
            onImportSave={handleImportSave}
            onClose={() => setTitleImportOpen(false)}
          />
        )}
      </>
    );
  }

  // --- Screen 2: Egg Selection & Hatching ---
  if (screen === 'HATCH' || !partner) {
    return (
      <EggHatchScreen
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
        {/* 1. Top Status Bar */}
        <header className="rpg-window px-2 py-1 shrink-0 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0 tabular-nums">
            <span className="font-pixel text-xs sm:text-sm text-[#ffd866] whitespace-nowrap">
              S{season}·{day}日
            </span>
            <span className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#fffbf0] whitespace-nowrap">
              <PixelIconCanvas icon="coin" pixelSize={2} />
              <span>{coins}G</span>
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {seasonTimeLeft <= 30 ? (
              <button
                type="button"
                onClick={handleEnterTournamentEarly}
                className="min-h-[28px] px-2 py-0.5 text-xs rpg-btn-amber rpg-btn-guide flex items-center gap-1 whitespace-nowrap tabular-nums"
              >
                <PixelIconCanvas icon="trophy" pixelSize={2} />
                <span>大会へ！</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  setActiveOverlay('ladder');
                }}
                className="min-h-[28px] px-2 py-0.5 bg-[#1a1814] border border-[#8c7f67] hover:bg-[#2b261e] text-xs font-bold text-[#e8dfca] flex items-center gap-1 whitespace-nowrap tabular-nums"
                aria-label="大会ラダーとレジェンドリーグを開く"
              >
                <PixelIconCanvas
                  icon={hasUnreadRivalLetter ? 'mail' : isGrandChampion ? 'crown' : 'trophy'}
                  pixelSize={2}
                />
                <span>{formatCountdown(seasonTimeLeft)}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCycleSpeed}
              className={`min-h-[28px] px-2 py-0.5 text-xs whitespace-nowrap tabular-nums ${
                speed > 1 ? 'rpg-btn-active' : 'rpg-btn'
              }`}
              aria-label={`再生速度 ${speed}倍速`}
            >
              {speed}x
            </button>

            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                setActiveOverlay('settings');
              }}
              className="min-h-[28px] px-2 py-0.5 text-xs rpg-btn flex items-center justify-center"
              aria-label="設定・データ管理"
            >
              <PixelIconCanvas icon="gear" pixelSize={2} />
            </button>
          </div>
        </header>

        {/* 1b. Quick Feature Strip (Album / Achievements / Shop / Ladder) */}
        <nav
          className="shrink-0 grid grid-cols-4 gap-1"
          aria-label="牧場メニュー"
        >
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setActiveOverlay('album');
            }}
            className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <PixelIconCanvas icon="album" pixelSize={2} className="w-3.5 h-3.5" />
            <span>アルバム</span>
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setActiveOverlay('achievements');
            }}
            className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <PixelIconCanvas icon="medal" pixelSize={2} className="w-3.5 h-3.5" />
            <span>実績</span>
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setActiveOverlay('shop');
            }}
            className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <PixelIconCanvas icon="shop" pixelSize={2} className="w-3.5 h-3.5" />
            <span>ショップ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setActiveOverlay('ladder');
            }}
            className="min-h-[30px] px-1 text-xs rpg-btn flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <PixelIconCanvas
              icon={isGrandChampion ? 'crown' : 'trophy'}
              pixelSize={2}
              className="w-3.5 h-3.5"
            />
            <span>{isGrandChampion ? '防衛戦' : '大会'}</span>
          </button>
        </nav>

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

        {/* 2. Always-Visible Guide Bar (includes Evolution Goal & Training Intervention) */}
        {interventionActive && partner.trainingIntervention ? (
          <div className="rpg-window px-2 py-1.5 shrink-0 bg-[#2e271a] border-[#ffd866] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd866]">
              <PixelIconCanvas icon="sparkle" pixelSize={2} />
              <span className="truncate">{partner.trainingIntervention.promptText}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleTrainingIntervention('push')}
                className="min-h-[32px] px-2 py-0.5 text-xs rpg-btn-amber whitespace-nowrap"
              >
                がんばれ！（伸びUP）
              </button>
              <button
                type="button"
                onClick={() => handleTrainingIntervention('easy')}
                className="min-h-[32px] px-2 py-0.5 text-xs rpg-btn-primary whitespace-nowrap"
              >
                ゆっくり（疲労ひかえめ）
              </button>
            </div>
          </div>
        ) : (
          guide && (
            <button
              type="button"
              onClick={handleGuideTap}
              disabled={guide.target === 'none'}
              className={`w-full shrink-0 px-2 py-1 text-left border-2 flex items-center justify-between gap-2 transition-colors ${
                guide.urgent
                  ? 'bg-[#36271d] border-[#ffd866] text-[#fff8e0]'
                  : 'bg-[#221f19] border-[#8c7f67] text-[#f2ead8]'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-xs font-bold text-[#ffd866] shrink-0">つぎ：</span>
                <span className="text-xs font-bold truncate">{guide.text}</span>
              </div>
              {guide.target !== 'none' && (
                <span className="text-xs font-bold text-[#ffd866] shrink-0 whitespace-nowrap">
                  実行 ▶
                </span>
              )}
            </button>
          )
        )}

        {/* Next Tournament Topic Forecast Strip */}
        <button
          type="button"
          onClick={() => {
            retroSfx.select();
            setActiveOverlay('ladder');
          }}
          className="w-full shrink-0 px-2 py-0.5 bg-[#1e241b] border border-[#6e7d63] hover:bg-[#273024] flex items-center justify-between gap-2 text-xs text-left"
        >
          <div className="flex items-center gap-1 min-w-0">
            <PixelIconCanvas
              icon={nextTournament.isRivalMatch ? 'mail' : 'trophy'}
              pixelSize={2}
              className="w-3.5 h-3.5"
            />
            <span className="text-[#ffd866] font-bold shrink-0">
              {nextTournament.rankLabel}{nextTournament.stepInRank}/4：
            </span>
            <span className="text-[#e8dfca] truncate">
              {nextTournament.topicStatHint}
            </span>
          </div>
          <span className="text-[#8fd2ff] font-bold shrink-0 whitespace-nowrap">
            {hasUnreadRivalLetter ? '手紙あり' : '詳細 ▶'}
          </span>
        </button>

        {/* 3. Center Flexible Ranch Canvas + Compact Partner Strip */}
        <main className="flex-1 min-h-0 flex flex-col gap-1 overflow-hidden">
          <RanchCanvas
            partner={partner}
            homePartners={homePartners}
            placedDecorations={placedDecorations}
            floatingTexts={floatingTexts}
            particles={particles}
            onTapRanch={handleTapRanch}
          />

          <div className="rpg-window px-2 py-1 shrink-0 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {isGrandChampion && (
                <PixelIconCanvas icon="crown" pixelSize={2} className="w-3.5 h-3.5" />
              )}
              <span className="font-pixel text-sm text-[#fffbf0] truncate">
                {partner.name}
              </span>
              <span className="text-xs font-bold text-[#ffd866] whitespace-nowrap shrink-0">
                {stageMeta.shortLabel}·{formMeta.name}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  setActiveOverlay('evolution');
                }}
                className={`min-h-[28px] px-2 py-0.5 text-xs flex items-center gap-1 whitespace-nowrap ${
                  evoReady ? 'rpg-btn-amber rpg-btn-guide' : 'rpg-btn'
                }`}
              >
                <PixelIconCanvas icon="evo" pixelSize={2} className="w-3.5 h-3.5" />
                <span>{evoReady ? '進化可！' : '進化'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  setActiveOverlay('detail');
                }}
                className="min-h-[28px] px-2 py-0.5 text-xs rpg-btn whitespace-nowrap"
              >
                くわしく
              </button>
            </div>
          </div>
        </main>

        {/* 4. Bottom Panel: 5 State Icons + 8 Care/Walk/Home Action Buttons (4x2 Grid) */}
        <section
          className="rpg-window p-1.5 shrink-0 space-y-1.5"
          aria-label="状態と行動メニュー"
        >
          <div className="grid grid-cols-5 gap-1">
            <StateMetricCell
              icon="hungry"
              label="空腹"
              value={hungerVal}
              barPct={hungerVal}
              barColor={
                hungerVal <= 35 ? '#ff6b6b' : hungerVal <= 55 ? '#f5b841' : '#79d679'
              }
              warn={hungerVal <= 38}
            />
            <StateMetricCell
              icon={moodVal <= 38 ? 'gloomy' : 'heart'}
              label="機嫌"
              value={moodVal}
              barPct={moodVal}
              barColor={
                moodVal <= 35 ? '#ff6b6b' : moodVal <= 55 ? '#f5b841' : '#ffb84d'
              }
              warn={moodVal <= 38}
            />
            <StateMetricCell
              icon={cleanVal <= 38 ? 'dirty' : 'soap'}
              label="清潔"
              value={cleanVal}
              barPct={cleanVal}
              barColor={
                cleanVal <= 35 ? '#ff6b6b' : cleanVal <= 55 ? '#f5b841' : '#6ecbff'
              }
              warn={cleanVal <= 38}
            />
            <StateMetricCell
              icon="tired"
              label="疲労"
              value={fatigueVal}
              barPct={fatigueVal}
              barColor={
                fatigueVal >= 70 ? '#ff6b6b' : fatigueVal >= 45 ? '#f5b841' : '#85db72'
              }
              warn={fatigueVal >= 65}
            />
            <StateMetricCell
              icon="star"
              label="絆"
              value={bondVal}
              barPct={Math.min(100, (bondVal / BOND_DISPLAY_CAP) * 100)}
              barColor="#ff8cb8"
              warn={false}
            />
          </div>

          <div className="grid grid-cols-4 gap-1">
            <ActionDeckButton
              icon="feed_meat"
              label="餌"
              subLabel={busy ? '行動中' : '4種類'}
              disabled={busy}
              highlighted={guide?.target === 'feed'}
              onClick={() => {
                retroSfx.select();
                setActiveOverlay('feed');
              }}
            />

            <ActionDeckButton
              icon="train"
              label="訓練"
              subLabel={busy ? '行動中' : partner.isSick ? '病気中' : '能力&器具'}
              disabled={busy || partner.isSick}
              highlighted={guide?.target === 'train'}
              onClick={() => {
                retroSfx.select();
                setActiveOverlay('train');
              }}
            />

            <ActionDeckButton
              icon="play"
              label="遊び"
              subLabel={busy ? '行動中' : partner.isSick ? '病気中' : '機嫌&絆'}
              disabled={busy || partner.isSick}
              highlighted={guide?.target === 'play'}
              onClick={() => {
                retroSfx.select();
                setActiveOverlay('play');
              }}
            />

            <ActionDeckButton
              icon="walk"
              label="おさんぽ"
              subLabel={busy ? '行動中' : partner.isSick ? '病気中' : '探索&技'}
              disabled={busy || partner.isSick}
              highlighted={false}
              onClick={handleOpenWalk}
            />

            <ActionDeckButton
              icon="hand"
              label="撫でる"
              subLabel={
                busy
                  ? '行動中'
                  : remainingPetBonuses > 0
                    ? `あと${remainingPetBonuses}回`
                    : '今日済♪'
              }
              disabled={busy}
              highlighted={guide?.target === 'pet'}
              onClick={() => handlePet()}
            />

            <ActionDeckButton
              icon={partner.isSick ? 'medicine' : 'soap'}
              label={partner.isSick ? 'くすり' : 'お世話'}
              subLabel={busy ? '行動中' : partner.isSick ? '治す' : 'あらう'}
              disabled={busy}
              highlighted={guide?.target === 'care'}
              variant={partner.isSick ? 'amber' : 'default'}
              onClick={() => {
                retroSfx.select();
                if (partner.isSick) {
                  handleCure();
                } else {
                  setActiveOverlay('care');
                }
              }}
            />

            <ActionDeckButton
              icon="sleep"
              label="休養"
              subLabel={busy ? '行動中' : partner.fatigue <= 0 ? '元気' : '回復'}
              disabled={busy || partner.fatigue <= 0}
              highlighted={guide?.target === 'rest'}
              onClick={handleRest}
            />

            <ActionDeckButton
              icon="home"
              label="おうち"
              subLabel={
                homePartners.length > 0
                  ? `${homePartners.length}匹待機`
                  : partner.stage === 'mature'
                    ? '殿堂可！'
                    : '殿堂入り'
              }
              disabled={false}
              highlighted={false}
              onClick={() => {
                retroSfx.select();
                setActiveOverlay('home');
              }}
            />
          </div>
        </section>
      </div>

      {/* --- Modals & Overlays --- */}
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
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'train' && (
        <TrainSheetModal
          partner={partner}
          coins={coins}
          equipment={equipment}
          onTrain={handleTrain}
          onUpgradeEquipment={handleUpgradeEquipment}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'play' && (
        <PlaySheetModal
          partner={partner}
          onPlay={handlePlay}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'care' && (
        <CareSheetModal
          partner={partner}
          onWash={handleWash}
          onCure={handleCure}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'evolution' && (
        <EvolutionModal
          partner={partner}
          onSetGoal={handleSetEvolutionGoal}
          onEvolve={handleEvolvePartner}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'ladder' && (
        <LadderModal
          ladderProgress={ladderProgress}
          seasonTimeLeft={seasonTimeLeft}
          rival={rival}
          isGrandChampion={isGrandChampion}
          legendCurrentStreak={legendCurrentStreak}
          legendBestStreak={legendBestStreak}
          onEnterTournamentNow={handleEnterTournamentEarly}
          onStartLegendBattle={handleStartLegendBattle}
          onMarkLetterRead={handleMarkRivalLetterRead}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'home' && (
        <HomeModal
          partner={partner}
          homePartners={homePartners}
          canSwitch={!activeBattle && !walkSession}
          onArchiveAndHatchNew={handleArchiveAndHatchNew}
          onSwapWithHomePartner={handleSwapWithHomePartner}
          onOpenAlbum={() => setActiveOverlay('album')}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'album' && (
        <AlbumModal
          partner={partner}
          homePartners={homePartners}
          discoveredForms={discoveredForms}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'achievements' && (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          featuredIds={featuredAchievements}
          counters={statsCounters}
          onToggleFeatured={handleToggleFeaturedAchievement}
          onClose={() => setActiveOverlay('none')}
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
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'walk' && walkSession && !activeBattle && (
        <WalkModal
          partner={partner}
          session={walkSession}
          walkBestDepth={walkBestDepth}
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
          onOpenEvolution={() => setActiveOverlay('evolution')}
          onOpenAchievements={() => setActiveOverlay('achievements')}
          onOpenAlbum={() => setActiveOverlay('album')}
          onClose={() => setActiveOverlay('none')}
        />
      )}

      {activeOverlay === 'settings' && (
        <SettingsModal
          currentSave={buildPayload()}
          muted={muted}
          onToggleMute={handleToggleMute}
          onImportSave={handleImportSave}
          onReturnToTitle={handleReturnToTitle}
          onClose={() => setActiveOverlay('none')}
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

      {activeBattle && (
        <TournamentModal
          battle={activeBattle}
          partnerBond={partner.bond}
          onStartBattle={handleStartBattleCommandPhase}
          onSelectCommand={handleBattleCommand}
          onSelectSkill={handleSelectBattleSkill}
          onFinishBattle={handleFinishBattle}
        />
      )}
    </div>
  );
}

interface StateMetricCellProps {
  icon: 'hungry' | 'heart' | 'gloomy' | 'soap' | 'dirty' | 'tired' | 'star';
  label: string;
  value: number;
  barPct: number;
  barColor: string;
  warn: boolean;
}

function StateMetricCell({
  icon,
  label,
  value,
  barPct,
  barColor,
  warn,
}: StateMetricCellProps) {
  return (
    <div
      className={`px-1 py-0.5 border flex flex-col items-center gap-0.5 ${
        warn ? 'bg-[#36201c] border-[#ff8c75]' : 'bg-[#1a1814] border-[#6e6450]'
      }`}
    >
      <div className="flex items-center gap-0.5">
        <PixelIconCanvas icon={icon} pixelSize={2} className="w-3 h-3" />
        <span className="text-xs font-bold text-[#e8dfca] leading-none whitespace-nowrap">
          {label}
        </span>
      </div>
      <div className="text-sm font-extrabold text-[#fffbf0] leading-none tabular-nums">
        {value}
      </div>
      <div className="w-full h-1.5 bg-[#100f0b] border border-[#423b30]">
        <div
          className="h-full transition-all"
          style={{
            width: `${Math.max(0, Math.min(100, barPct))}%`,
            backgroundColor: barColor,
          }}
        />
      </div>
    </div>
  );
}

interface ActionDeckButtonProps {
  icon:
    | 'feed_meat'
    | 'train'
    | 'play'
    | 'walk'
    | 'hand'
    | 'soap'
    | 'medicine'
    | 'sleep'
    | 'home';
  label: string;
  subLabel: string;
  disabled: boolean;
  highlighted: boolean;
  variant?: 'default' | 'amber';
  onClick: () => void;
}

function ActionDeckButton({
  icon,
  label,
  subLabel,
  disabled,
  highlighted,
  variant = 'default',
  onClick,
}: ActionDeckButtonProps) {
  const baseClass = variant === 'amber' ? 'rpg-btn-amber' : 'rpg-btn';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[44px] px-1 py-1 flex flex-col items-center justify-center gap-0.5 ${baseClass} ${
        highlighted && !disabled ? 'rpg-btn-guide' : ''
      }`}
    >
      <div className="flex items-center gap-1">
        <PixelIconCanvas icon={icon} pixelSize={2} className="w-3.5 h-3.5" />
        <span className="text-xs sm:text-sm font-bold leading-none whitespace-nowrap">
          {label}
        </span>
      </div>
      <span className="text-xs text-[#e0d6bf] leading-none truncate max-w-full">
        {subLabel}
      </span>
    </button>
  );
}

export default App;
