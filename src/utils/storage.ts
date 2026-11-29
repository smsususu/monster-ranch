import { DEFAULT_STATS_COUNTERS } from '../data/achievements';
import { ACCESSORY_MAP, DECORATION_MAP } from '../data/customization';
import {
  BODY_SHAPES,
  DEFAULT_EQUIPMENT,
  DEFAULT_RIVAL_STATE,
  ELEMENT_TYPES,
  INITIAL_COINS,
  MAX_BOND,
  PARTNER_FORMS,
  RANCH_BOUNDS,
  SEASON_DURATION_SECONDS,
  inferElementTypeFromLegacy,
} from '../data/gameData';
import type {
  AccessoryId,
  ActiveOverlay,
  BodyShapeId,
  DecorationId,
  ElementType,
  Partner,
  PartnerFormId,
  SaveGamePayload,
} from '../types/game';

const SAVE_STORAGE_KEY = 'monster_ranch_kizuna_save_v1';
const ONBOARDING_STORAGE_KEY = 'monster_ranch_kizuna_onboarding_v1';
const EXPORT_PREFIX = 'MRK1:';

const VALID_OVERLAYS = new Set<ActiveOverlay>([
  'none',
  'feed',
  'train',
  'play',
  'care',
  'evolution',
  'ladder',
  'detail',
  'settings',
  'home',
  'album',
  'achievements',
  'shop',
  'walk',
]);

function inferFormId(stage: string, rawFormId?: string): PartnerFormId {
  if (rawFormId && rawFormId in PARTNER_FORMS) {
    return rawFormId as PartnerFormId;
  }
  if (stage === 'child') return 'child';
  if (stage === 'youth') return 'youth_power';
  if (stage === 'mature') return 'guardian';
  return 'baby';
}

function hydratePartner(raw: Partner): Partner {
  const stage =
    raw.stage === 'baby' ||
    raw.stage === 'child' ||
    raw.stage === 'youth' ||
    raw.stage === 'mature'
      ? raw.stage
      : 'baby';
  const formId = inferFormId(stage, raw.formId);
  const formMeta = PARTNER_FORMS[formId];

  const rawHistory = Array.isArray(raw.tournamentHistory) ? raw.tournamentHistory : [];
  const hydratedHistory = rawHistory.map((item, idx) => {
    const anyItem = item as unknown as Record<string, unknown>;
    return {
      id: typeof anyItem.id === 'string' ? anyItem.id : `th_${idx}`,
      season: typeof anyItem.season === 'number' ? anyItem.season : 1,
      ladderIndex: typeof anyItem.ladderIndex === 'number' ? anyItem.ladderIndex : 0,
      tournamentName:
        typeof anyItem.tournamentName === 'string'
          ? anyItem.tournamentName
          : typeof anyItem.disciplineName === 'string'
            ? anyItem.disciplineName
            : '大会',
      rankLabel:
        typeof anyItem.rankLabel === 'string' ? anyItem.rankLabel : 'ルーキー',
      won:
        typeof anyItem.won === 'boolean'
          ? anyItem.won
          : typeof anyItem.rank === 'number'
            ? anyItem.rank === 1
            : false,
      opponentName:
        typeof anyItem.opponentName === 'string' ? anyItem.opponentName : '対戦相手',
      isRivalMatch: Boolean(anyItem.isRivalMatch),
      prize: typeof anyItem.prize === 'number' ? anyItem.prize : 0,
      dateLabel: typeof anyItem.dateLabel === 'string' ? anyItem.dateLabel : '',
    };
  });

  const accessory =
    raw.equippedAccessory && raw.equippedAccessory in ACCESSORY_MAP
      ? (raw.equippedAccessory as AccessoryId)
      : null;

  const bodyShape: BodyShapeId =
    raw.bodyShape && raw.bodyShape in BODY_SHAPES ? raw.bodyShape : 'round';
  const elementType: ElementType =
    raw.elementType && raw.elementType in ELEMENT_TYPES
      ? raw.elementType
      : inferElementTypeFromLegacy(raw.eggColor, raw.bodyColor);

  const clampedX =
    typeof raw.x === 'number'
      ? Math.max(RANCH_BOUNDS.minX, Math.min(RANCH_BOUNDS.maxX, raw.x))
      : 160;
  const clampedY =
    typeof raw.y === 'number'
      ? Math.max(RANCH_BOUNDS.minY, Math.min(RANCH_BOUNDS.maxY, raw.y))
      : 146;
  const clampedTargetX =
    typeof raw.targetX === 'number'
      ? Math.max(RANCH_BOUNDS.minX, Math.min(RANCH_BOUNDS.maxX, raw.targetX))
      : clampedX;
  const clampedTargetY =
    typeof raw.targetY === 'number'
      ? Math.max(RANCH_BOUNDS.minY, Math.min(RANCH_BOUNDS.maxY, raw.targetY))
      : clampedY;

  return {
    ...raw,
    stage,
    formId,
    bodyShape,
    elementType,
    x: clampedX,
    y: clampedY,
    targetX: clampedTargetX,
    targetY: clampedTargetY,
    youthPath: raw.youthPath ?? formMeta.youthPath ?? null,
    matureStyle: raw.matureStyle ?? formMeta.matureStyle ?? null,
    evolutionGoal:
      raw.evolutionGoal && raw.evolutionGoal in PARTNER_FORMS ? raw.evolutionGoal : null,
    hunger: typeof raw.hunger === 'number' ? Math.max(0, Math.min(100, raw.hunger)) : 80,
    mood: typeof raw.mood === 'number' ? Math.max(0, Math.min(100, raw.mood)) : 80,
    cleanliness:
      typeof raw.cleanliness === 'number' ? Math.max(0, Math.min(100, raw.cleanliness)) : 90,
    fatigue: typeof raw.fatigue === 'number' ? Math.max(0, Math.min(100, raw.fatigue)) : 10,
    bond: typeof raw.bond === 'number' ? Math.max(0, Math.min(MAX_BOND, raw.bond)) : 10,
    isSick: Boolean(raw.isSick),
    lowCleanSeconds: typeof raw.lowCleanSeconds === 'number' ? raw.lowCleanSeconds : 0,
    careScore: typeof raw.careScore === 'number' ? raw.careScore : 80,
    careRank:
      raw.careRank === 'S' ||
      raw.careRank === 'A' ||
      raw.careRank === 'B' ||
      raw.careRank === 'C'
        ? raw.careRank
        : 'A',
    petCountToday: typeof raw.petCountToday === 'number' ? raw.petCountToday : 0,
    lastPetDay: typeof raw.lastPetDay === 'number' ? raw.lastPetDay : 0,
    memories: Array.isArray(raw.memories) ? raw.memories : [],
    tournamentHistory: hydratedHistory,
    activeFeedId: raw.activeFeedId ?? null,
    activeTrainStat: raw.activeTrainStat ?? null,
    activePlayId: raw.activePlayId ?? null,
    trainingIntervention: raw.trainingIntervention ?? null,
    isHallOfFame: Boolean(raw.isHallOfFame),
    archivedAt: typeof raw.archivedAt === 'string' ? raw.archivedAt : null,
    title: typeof raw.title === 'string' ? raw.title : null,
    equippedAccessory: accessory,
    learnedSkills: Array.isArray(raw.learnedSkills) ? raw.learnedSkills : [],
    skillMastery:
      raw.skillMastery && typeof raw.skillMastery === 'object' ? { ...raw.skillMastery } : {},
  };
}

function validateAndHydratePayload(raw: unknown): SaveGamePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<SaveGamePayload>;

  if (data.version !== 1 || data.app !== 'kizuna') return null;
  if (!data.partner || typeof data.partner !== 'object') return null;
  if (typeof data.partner.name !== 'string' || !data.partner.stats) return null;

  const overlay =
    data.activeOverlay && VALID_OVERLAYS.has(data.activeOverlay)
      ? data.activeOverlay
      : 'none';

  const partner = hydratePartner(data.partner);
  const homePartners = Array.isArray(data.homePartners)
    ? data.homePartners
        .filter((hp) => hp && typeof hp === 'object' && typeof hp.name === 'string' && hp.stats)
        .map((hp) => hydratePartner(hp))
    : [];

  // Reconstruct discoveredForms safely from saved list + all partners' forms & stages
  const discoveredSet = new Set<PartnerFormId>(
    Array.isArray(data.discoveredForms)
      ? data.discoveredForms.filter((f): f is PartnerFormId => f in PARTNER_FORMS)
      : []
  );
  for (const p of [partner, ...homePartners]) {
    discoveredSet.add('baby');
    if (p.stage !== 'baby') discoveredSet.add('child');
    if (p.youthPath) {
      const yf: PartnerFormId =
        p.youthPath === 'power'
          ? 'youth_power'
          : p.youthPath === 'speed'
            ? 'youth_speed'
            : 'youth_wit';
      discoveredSet.add(yf);
    }
    discoveredSet.add(p.formId);
  }

  const ownedDecorations = Array.isArray(data.ownedDecorations)
    ? data.ownedDecorations.filter((id): id is DecorationId => id in DECORATION_MAP)
    : [];
  const placedDecorations = Array.isArray(data.placedDecorations)
    ? data.placedDecorations.filter(
        (id): id is DecorationId => id in DECORATION_MAP && ownedDecorations.includes(id)
      )
    : [];
  const ownedAccessories = Array.isArray(data.ownedAccessories)
    ? data.ownedAccessories.filter((id): id is AccessoryId => id in ACCESSORY_MAP)
    : [];

  const unlockedAchievements = Array.isArray(data.unlockedAchievements)
    ? data.unlockedAchievements.filter((a): a is string => typeof a === 'string')
    : [];
  const featuredAchievements = Array.isArray(data.featuredAchievements)
    ? data.featuredAchievements
        .filter((a): a is string => typeof a === 'string' && unlockedAchievements.includes(a))
        .slice(0, 3)
    : [];

  return {
    version: 1,
    app: 'kizuna',
    savedAt: typeof data.savedAt === 'number' ? data.savedAt : Date.now(),
    season: typeof data.season === 'number' && data.season >= 1 ? data.season : 1,
    day: typeof data.day === 'number' && data.day >= 1 ? data.day : 1,
    dayProgress: typeof data.dayProgress === 'number' ? data.dayProgress : 0,
    seasonTimeLeft:
      typeof data.seasonTimeLeft === 'number'
        ? Math.max(0, data.seasonTimeLeft)
        : SEASON_DURATION_SECONDS,
    coins: typeof data.coins === 'number' ? Math.max(0, Math.round(data.coins)) : INITIAL_COINS,
    speed: data.speed === 2 || data.speed === 3 ? data.speed : 1,
    muted: Boolean(data.muted),
    partner,
    equipment: {
      ...DEFAULT_EQUIPMENT,
      ...(data.equipment ?? {}),
    },
    ladderProgress:
      typeof data.ladderProgress === 'number'
        ? Math.max(0, Math.min(20, Math.floor(data.ladderProgress)))
        : 0,
    isGrandChampion: Boolean(data.isGrandChampion),
    championClearedAt:
      typeof data.championClearedAt === 'string' ? data.championClearedAt : null,
    championTitle:
      typeof data.championTitle === 'string' ? data.championTitle : null,
    rival: data.rival
      ? {
          ...DEFAULT_RIVAL_STATE,
          ...data.rival,
        }
      : { ...DEFAULT_RIVAL_STATE },
    activeBattle: data.activeBattle ?? null,
    pendingGrowthEvent: data.pendingGrowthEvent ?? null,
    pendingChampionClear: Boolean(data.pendingChampionClear),
    activeOverlay: overlay,

    homePartners,
    discoveredForms: Array.from(discoveredSet),
    unlockedAchievements,
    featuredAchievements,
    statsCounters: {
      ...DEFAULT_STATS_COUNTERS,
      ...(data.statsCounters ?? {}),
    },
    ownedDecorations,
    placedDecorations,
    ownedAccessories,
    legendCurrentStreak:
      typeof data.legendCurrentStreak === 'number'
        ? Math.max(0, Math.floor(data.legendCurrentStreak))
        : 0,
    legendBestStreak:
      typeof data.legendBestStreak === 'number'
        ? Math.max(0, Math.floor(data.legendBestStreak))
        : 0,
    walkBestDepth:
      typeof data.walkBestDepth === 'number'
        ? Math.max(0, Math.floor(data.walkBestDepth))
        : 0,
  };
}

export function saveGame(payload: SaveGamePayload): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGame(): SaveGamePayload | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateAndHydratePayload(parsed);
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingSeen(): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
  } catch {
    // Ignore
  }
}

export function resetOnboardingSeen(): void {
  try {
    localStorage.removeItem(ONBOARDING_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function encodeSaveString(payload: SaveGamePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return EXPORT_PREFIX + btoa(binary);
}

export function decodeSaveString(input: string): SaveGamePayload | null {
  try {
    const trimmed = input.trim();
    if (!trimmed.startsWith(EXPORT_PREFIX)) return null;
    const base64 = trimmed.slice(EXPORT_PREFIX.length);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return validateAndHydratePayload(parsed);
  } catch {
    return null;
  }
}
