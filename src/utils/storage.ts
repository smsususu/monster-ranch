import {
  ACHIEVEMENT_META,
  ALL_SPECIES_LIST,
  createEmptyDex,
  getNextUpheavalSeason,
  pickRandomTheme,
  pickRandomTrend,
  registerMonstersInDex,
  SPECIES_META,
  THEME_TOPIC_META,
  TRAIT_META,
  TREND_META,
} from '../data/gameData';
import type {
  AchievementId,
  ActiveOverlay,
  ActivePlayPhase,
  ActiveSessionSnapshot,
  ActiveUpheaval,
  DexRecord,
  ElementAttr,
  MetaProgress,
  Monster,
  PersistedTournamentState,
  RetiredMonster,
  SaveGamePayload,
  SpeciesId,
  SpeedMultiplier,
  ThemeTopicId,
  TraitId,
  TrendId,
  UpheavalKind,
  VisitorMonster,
} from '../types/game';

const STORAGE_KEY = 'monster_ranch_generation_save_v1';
const META_STORAGE_KEY = 'monster_ranch_generation_meta_v1';
const SESSION_STORAGE_KEY = 'monster_ranch_generation_session_v1';
const ONBOARDING_STORAGE_KEY = 'monster_ranch_generation_onboarding_v1';
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours
const EXPORT_PREFIX = 'MRG1:';

const VALID_ACTIVE_PHASES = new Set<ActivePlayPhase>([
  'RANCH',
  'TOURNAMENT',
  'SETTLEMENT',
  'CLEAR',
  'RETIREMENT',
]);

const VALID_OVERLAYS = new Set<ActiveOverlay>([
  'none',
  'feed',
  'train',
  'detail',
  'info',
  'breeding',
  'egg_shop',
  'dex',
  'achievements',
  'family_tree',
  'retired',
  'settings',
]);

const VALID_UPHEAVALS = new Set<UpheavalKind>([
  'attr_ban',
  'feed_surge',
  'training_boom',
  'harvest_festival',
  'prize_festival',
  'heatwave_fatigue',
]);

function isValidNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeSpeciesId(val: unknown): SpeciesId {
  if (typeof val === 'string' && val in SPECIES_META) {
    return val as SpeciesId;
  }
  return 'mocorin';
}

function normalizeTraits(raw: unknown): TraitId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter((t): t is TraitId => typeof t === 'string' && t in TRAIT_META)
    )
  );
}

function normalizeElementAttr(raw: unknown): ElementAttr {
  // Backward compatibility: map pre-expansion 'wind' -> 'grass' and 'mind' -> 'thunder'
  if (raw === 'wind') return 'grass';
  if (raw === 'mind') return 'thunder';
  if (
    raw === 'fire' ||
    raw === 'water' ||
    raw === 'grass' ||
    raw === 'thunder' ||
    raw === 'earth'
  ) {
    return raw;
  }
  return 'fire';
}

function isValidMonsterLike(m: unknown): m is Monster {
  if (!m || typeof m !== 'object') return false;
  const obj = m as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.name !== 'string' ||
    typeof obj.species !== 'string' ||
    typeof obj.personality !== 'string' ||
    !obj.stats ||
    typeof obj.stats !== 'object'
  ) {
    return false;
  }
  const s = obj.stats as Record<string, unknown>;
  return (
    isValidNumber(s.speed) &&
    isValidNumber(s.power) &&
    isValidNumber(s.wisdom) &&
    isValidNumber(s.looks) &&
    isValidNumber(s.toughness) &&
    isValidNumber(obj.age) &&
    isValidNumber(obj.careerLength)
  );
}

function isValidRetiredLike(r: unknown): r is RetiredMonster {
  if (!r || typeof r !== 'object') return false;
  const obj = r as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.species === 'string' &&
    typeof obj.stats === 'object' &&
    obj.stats !== null
  );
}

function normalizeTheme(val: unknown, fallback: ThemeTopicId): ThemeTopicId {
  if (typeof val === 'string' && val in THEME_TOPIC_META) {
    return val as ThemeTopicId;
  }
  return fallback;
}

function normalizeTrend(val: unknown): TrendId {
  if (typeof val === 'string' && val in TREND_META) {
    return val as TrendId;
  }
  return pickRandomTrend();
}

function normalizeUpheaval(val: unknown): ActiveUpheaval | null {
  if (!val || typeof val !== 'object') return null;
  const obj = val as Record<string, unknown>;
  if (
    typeof obj.kind !== 'string' ||
    !VALID_UPHEAVALS.has(obj.kind as UpheavalKind)
  ) {
    return null;
  }
  const kind = obj.kind as UpheavalKind;
  if (kind === 'attr_ban') {
    return {
      kind: 'attr_ban',
      bannedAttribute: normalizeElementAttr(obj.bannedAttribute),
    };
  }
  return { kind };
}

function normalizeDex(raw: unknown): DexRecord {
  if (!raw || typeof raw !== 'object') return createEmptyDex();
  const obj = raw as Record<string, unknown>;
  const validSpecies = new Set<string>(ALL_SPECIES_LIST);
  const species = Array.isArray(obj.species)
    ? Array.from(
        new Set(
          obj.species.filter(
            (s): s is SpeciesId => typeof s === 'string' && validSpecies.has(s)
          )
        )
      )
    : [];
  const variants = Array.isArray(obj.variants)
    ? Array.from(
        new Set(
          obj.variants.filter(
            (s): s is SpeciesId => typeof s === 'string' && validSpecies.has(s)
          )
        )
      )
    : [];
  const traits = normalizeTraits(obj.traits);
  return { species, variants, traits };
}

function normalizeAchievements(raw: unknown): AchievementId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (id): id is AchievementId =>
          typeof id === 'string' && id in ACHIEVEMENT_META
      )
    )
  );
}

function normalizeVisitor(raw: unknown): VisitorMonster | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.name !== 'string' ||
    typeof obj.species !== 'string' ||
    !obj.stats ||
    typeof obj.stats !== 'object'
  ) {
    return null;
  }
  return {
    ...(obj as unknown as VisitorMonster),
    species: normalizeSpeciesId(obj.species),
    traits: normalizeTraits(obj.traits),
  };
}

export function validateSavePayload(raw: unknown): SaveGamePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (
    obj.version !== 1 ||
    !isValidNumber(obj.season) ||
    obj.season < 1 ||
    !isValidNumber(obj.seasonTimeLeft) ||
    !isValidNumber(obj.gold) ||
    !Array.isArray(obj.monsters) ||
    obj.monsters.length === 0 ||
    obj.monsters.length > 8 ||
    !Array.isArray(obj.retiredMonsters)
  ) {
    return null;
  }

  if (!obj.monsters.every(isValidMonsterLike)) return null;
  if (!obj.retiredMonsters.every(isValidRetiredLike)) return null;

  const speed: SpeedMultiplier =
    obj.speed === 2 || obj.speed === 4 ? obj.speed : 1;

  const normalizedMonsters: Monster[] = obj.monsters.map((m) => ({
    ...m,
    species: normalizeSpeciesId(m.species),
    traits: normalizeTraits(m.traits),
    generation: isValidNumber(m.generation) ? m.generation : 1,
    parents: m.parents ?? null,
    bestRank: isValidNumber(m.bestRank) ? m.bestRank : null,
    children: Array.isArray(m.children) ? m.children : [],
    mood: isValidNumber(m.mood) ? m.mood : 70,
    fatigue: isValidNumber(m.fatigue) ? m.fatigue : 10,
    hunger: isValidNumber(m.hunger) ? m.hunger : 20,
    x: isValidNumber(m.x) ? m.x : 160,
    y: isValidNumber(m.y) ? m.y : 120,
    targetX: isValidNumber(m.targetX) ? m.targetX : 160,
    targetY: isValidNumber(m.targetY) ? m.targetY : 120,
    facing: m.facing === 'left' ? 'left' : 'right',
    animFrame: m.animFrame === 1 ? 1 : 0,
    animTimer: isValidNumber(m.animTimer) ? m.animTimer : 0,
    aiTimer: isValidNumber(m.aiTimer) ? m.aiTimer : 1,
    activity: m.activity ?? 'walking',
    actionProgress: isValidNumber(m.actionProgress) ? m.actionProgress : 0,
    actionDuration: isValidNumber(m.actionDuration) ? m.actionDuration : 0,
    bubble: m.bubble ?? 'none',
    bubbleTimer: isValidNumber(m.bubbleTimer) ? m.bubbleTimer : 0,
  }));

  const normalizedRetired: RetiredMonster[] = obj.retiredMonsters.map((r) => ({
    ...r,
    species: normalizeSpeciesId(r.species),
    traits: normalizeTraits(r.traits),
    generation: isValidNumber(r.generation) ? r.generation : 1,
    parents: r.parents ?? null,
    bestRank: isValidNumber(r.bestRank) ? r.bestRank : null,
    children: Array.isArray(r.children) ? r.children : [],
    careerLength: isValidNumber(r.careerLength) ? r.careerLength : 10,
    retiredAtSeason: isValidNumber(r.retiredAtSeason) ? r.retiredAtSeason : 1,
  }));

  const selectedId =
    typeof obj.selectedMonsterId === 'string' &&
    normalizedMonsters.some((m) => m.id === obj.selectedMonsterId)
      ? obj.selectedMonsterId
      : normalizedMonsters[0].id;

  const seasonInt = Math.floor(obj.season);
  const currentTheme = normalizeTheme(obj.currentTheme, pickRandomTheme());
  const nextTheme = normalizeTheme(obj.nextTheme, pickRandomTheme(currentTheme));
  const activeTrend = normalizeTrend(obj.activeTrend);
  const trendStartSeason = isValidNumber(obj.trendStartSeason)
    ? Math.floor(obj.trendStartSeason)
    : seasonInt;
  const activeUpheaval = normalizeUpheaval(obj.activeUpheaval);
  const nextUpheavalSeason = isValidNumber(obj.nextUpheavalSeason)
    ? Math.floor(obj.nextUpheavalSeason)
    : getNextUpheavalSeason(seasonInt);

  const baseDex = normalizeDex(obj.dex);
  const syncedDex = registerMonstersInDex(baseDex, [
    ...normalizedMonsters,
    ...normalizedRetired,
  ]);

  const titles = Array.isArray(obj.titles)
    ? Array.from(
        new Set(obj.titles.filter((t): t is string => typeof t === 'string'))
      )
    : [];

  return {
    version: 1,
    savedAt: isValidNumber(obj.savedAt) ? obj.savedAt : Date.now(),
    season: seasonInt,
    seasonTimeLeft: Math.max(0, obj.seasonTimeLeft),
    speed,
    gold: Math.max(0, Math.floor(obj.gold)),
    bredThisSeason: Boolean(obj.bredThisSeason),
    selectedMonsterId: selectedId,
    monsters: normalizedMonsters,
    retiredMonsters: normalizedRetired,
    currentTheme,
    nextTheme,
    activeTrend,
    trendStartSeason,
    activeUpheaval,
    nextUpheavalSeason,
    fame: isValidNumber(obj.fame) ? Math.max(0, Math.floor(obj.fame)) : 0,
    visitorBredThisSeason: Boolean(obj.visitorBredThisSeason),
    seasonVisitor: normalizeVisitor(obj.seasonVisitor),
    dex: syncedDex,
    unlockedAchievements: normalizeAchievements(obj.unlockedAchievements),
    titles,
    hasClearedOnce: Boolean(obj.hasClearedOnce),
    playthroughCount: isValidNumber(obj.playthroughCount)
      ? Math.max(1, Math.floor(obj.playthroughCount))
      : 1,
    totalTournamentWins: isValidNumber(obj.totalTournamentWins)
      ? Math.max(0, Math.floor(obj.totalTournamentWins))
      : 0,
    totalRetirements: isValidNumber(obj.totalRetirements)
      ? Math.max(0, Math.floor(obj.totalRetirements))
      : normalizedRetired.length,
  };
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage unavailability
  }
}

export function loadMetaProgress(
  fallbackSave?: SaveGamePayload | null
): MetaProgress {
  const empty: MetaProgress = {
    dex: createEmptyDex(),
    unlockedAchievements: [],
    titles: [],
    hasClearedOnce: false,
    playthroughCount: 1,
  };

  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (raw) {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      const dex = normalizeDex(obj.dex);
      const achievements = normalizeAchievements(obj.unlockedAchievements);
      const titles = Array.isArray(obj.titles)
        ? Array.from(
            new Set(obj.titles.filter((t): t is string => typeof t === 'string'))
          )
        : [];
      return {
        dex,
        unlockedAchievements: achievements,
        titles,
        hasClearedOnce: Boolean(obj.hasClearedOnce),
        playthroughCount: isValidNumber(obj.playthroughCount)
          ? Math.max(1, Math.floor(obj.playthroughCount))
          : 1,
      };
    }
  } catch {
    // Ignore corrupt meta
  }

  if (fallbackSave) {
    return {
      dex: fallbackSave.dex,
      unlockedAchievements: fallbackSave.unlockedAchievements,
      titles: fallbackSave.titles,
      hasClearedOnce: fallbackSave.hasClearedOnce,
      playthroughCount: fallbackSave.playthroughCount,
    };
  }
  return empty;
}

export function saveGameToLocalStorage(payload: SaveGamePayload): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    saveMetaProgress({
      dex: payload.dex,
      unlockedAchievements: payload.unlockedAchievements,
      titles: payload.titles,
      hasClearedOnce: payload.hasClearedOnce,
      playthroughCount: payload.playthroughCount,
    });
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromLocalStorage(): SaveGamePayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return validateSavePayload(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function encodeSaveString(payload: SaveGamePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `${EXPORT_PREFIX}${btoa(binary)}`;
}

export function decodeSaveString(input: string): SaveGamePayload | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    if (trimmed.startsWith(EXPORT_PREFIX)) {
      const b64 = trimmed.slice(EXPORT_PREFIX.length);
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      return validateSavePayload(JSON.parse(json));
    }
    return validateSavePayload(JSON.parse(trimmed));
  } catch {
    return null;
  }
}

function normalizePersistedTournamentState(
  raw: unknown
): PersistedTournamentState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    !isValidNumber(obj.season) ||
    (obj.stage !== 'SELECT' &&
      obj.stage !== 'COMPETING' &&
      obj.stage !== 'RESULTS') ||
    typeof obj.regularId !== 'string' ||
    typeof obj.themeId !== 'string' ||
    !Array.isArray(obj.runs) ||
    !isValidNumber(obj.runIndex) ||
    !isValidNumber(obj.revealedCount)
  ) {
    return null;
  }
  return {
    season: Math.floor(obj.season),
    stage: obj.stage,
    regularId: obj.regularId,
    themeId: obj.themeId,
    regularTier: obj.regularTier === 'upper' ? 'upper' : 'standard',
    themeTier: obj.themeTier === 'upper' ? 'upper' : 'standard',
    runs: obj.runs as PersistedTournamentState['runs'],
    runIndex: Math.max(0, Math.floor(obj.runIndex)),
    revealedCount: Math.max(0, Math.floor(obj.revealedCount)),
    committedRunIndices: Array.isArray(obj.committedRunIndices)
      ? obj.committedRunIndices.filter(isValidNumber)
      : [],
  };
}

export function saveActiveSession(snapshot: ActiveSessionSnapshot): void {
  try {
    const serialized = JSON.stringify(snapshot);
    localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage unavailability
  }
}

export function clearActiveSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function loadActiveSession(): ActiveSessionSnapshot | null {
  try {
    const raw =
      sessionStorage.getItem(SESSION_STORAGE_KEY) ??
      localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as Record<string, unknown>;
    if (obj.version !== 1 || obj.active !== true) return null;
    if (
      typeof obj.phase !== 'string' ||
      !VALID_ACTIVE_PHASES.has(obj.phase as ActivePlayPhase)
    ) {
      return null;
    }
    const lastActiveAt = isValidNumber(obj.lastActiveAt)
      ? obj.lastActiveAt
      : Date.now();
    if (Date.now() - lastActiveAt > SESSION_MAX_AGE_MS) {
      return null;
    }
    const livePayload = validateSavePayload(obj.livePayload);
    if (!livePayload) return null;

    const overlay: ActiveOverlay =
      typeof obj.overlay === 'string' &&
      VALID_OVERLAYS.has(obj.overlay as ActiveOverlay)
        ? (obj.overlay as ActiveOverlay)
        : 'none';

    return {
      version: 1,
      active: true,
      phase: obj.phase as ActivePlayPhase,
      lastActiveAt,
      overlay,
      livePayload,
      tournamentState: normalizePersistedTournamentState(obj.tournamentState),
      settlementSummary:
        obj.settlementSummary && typeof obj.settlementSummary === 'object'
          ? (obj.settlementSummary as ActiveSessionSnapshot['settlementSummary'])
          : null,
      pendingRetirees: Array.isArray(obj.pendingRetirees)
        ? (obj.pendingRetirees as RetiredMonster[])
        : [],
      pendingContinuing: Array.isArray(obj.pendingContinuing)
        ? (obj.pendingContinuing as Monster[])
        : [],
      retireeIndex: isValidNumber(obj.retireeIndex)
        ? Math.max(0, Math.floor(obj.retireeIndex))
        : 0,
      committedTournamentLeagues: Array.isArray(obj.committedTournamentLeagues)
        ? obj.committedTournamentLeagues.filter(
            (x): x is string => typeof x === 'string'
          )
        : [],
      pendingNextSeasonPlan:
        obj.pendingNextSeasonPlan &&
        typeof obj.pendingNextSeasonPlan === 'object'
          ? (obj.pendingNextSeasonPlan as ActiveSessionSnapshot['pendingNextSeasonPlan'])
          : null,
    };
  } catch {
    return null;
  }
}

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

export function markOnboardingSeen(): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
  } catch {
    // Ignore storage unavailability
  }
}
