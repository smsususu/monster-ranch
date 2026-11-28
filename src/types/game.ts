export type BaseSpeciesId =
  | 'mocorin'
  | 'gaodon'
  | 'fukuron'
  | 'kabutos'
  | 'shizukun'
  | 'hinokon'
  | 'raipii'
  | 'morikuma';

export type HybridSpeciesId =
  | 'mocodon'
  | 'fuwakuron'
  | 'mokobuto'
  | 'gaokuron'
  | 'gaobuto'
  | 'fukubuto'
  | 'yukemurin'
  | 'hasurin'
  | 'raishizu'
  | 'dorogame';

export type SpeciesId = BaseSpeciesId | HybridSpeciesId;

export type ElementAttr = 'fire' | 'water' | 'grass' | 'thunder' | 'earth';

export type SeasonOfYear = 'spring' | 'summer' | 'autumn' | 'winter';

export type ThemeTopicId =
  | 'speed'
  | 'power'
  | 'wisdom'
  | 'looks'
  | 'toughness'
  | 'attribute';

export type TrendId =
  | 'looks_boom'
  | 'speed_boom'
  | 'power_boom'
  | 'wisdom_boom'
  | 'toughness_boom'
  | 'attr_boom'
  | 'hybrid_boom'
  | 'allround_boom';

export type UpheavalKind =
  | 'attr_ban'
  | 'feed_surge'
  | 'training_boom'
  | 'harvest_festival'
  | 'prize_festival'
  | 'heatwave_fatigue';

export interface ActiveUpheaval {
  kind: UpheavalKind;
  bannedAttribute?: ElementAttr;
}

export type LeagueType = 'regular' | 'theme';
export type LeagueTier = 'standard' | 'upper';

export type FameUnlockId =
  | 'egg_shop'
  | 'training_facility'
  | 'visitor_breeding'
  | 'upper_league'
  | 'ranch_expansion';

export type AchievementId =
  | 'first_win'
  | 'shiny_born'
  | 'gen_3'
  | 'specialist_win'
  | 'underdog_podium'
  | 'ten_wins'
  | 'ten_retirees'
  | 'dex_half'
  | 'hybrid_born'
  | 'grand_prix_clear';

export interface DexRecord {
  species: SpeciesId[];
  variants: SpeciesId[];
  traits: TraitId[];
}

export interface VisitorMonster {
  id: string;
  name: string;
  species: SpeciesId;
  isVariant: boolean;
  personality: PersonalityId;
  traits: TraitId[];
  stats: Record<StatKey, number>;
  generation: number;
}

export type StatKey = 'speed' | 'power' | 'wisdom' | 'looks' | 'toughness';

export type PersonalityId =
  | 'hardworking'
  | 'relaxed'
  | 'whimsical'
  | 'glutton'
  | 'calm';

export type TraitId =
  | 'big_eater'
  | 'night_owl'
  | 'glass_legs'
  | 'tenacious'
  | 'early_bloomer'
  | 'showstopper'
  | 'iron_will'
  | 'carefree'
  | 'swift_step'
  | 'herculean'
  | 'bookworm'
  | 'photogenic'
  | 'iron_hide'
  | 'small_appetite'
  | 'cheerful'
  | 'moody'
  | 'workaholic'
  | 'nap_lover'
  | 'stage_star'
  | 'gourmet';

export type SpeechCategory =
  | 'walking'
  | 'eating'
  | 'training'
  | 'sleepy'
  | 'happy'
  | 'gloomy';

export type FeedId = 'crisp_grass' | 'power_meat' | 'spark_berry';

export type SpeedMultiplier = 1 | 2 | 4;

export type ShopTier = 'basic' | 'shiny_egg' | 'rare_hybrid';

export type GamePhase =
  | 'START'
  | 'PARTNER_SELECT'
  | 'RANCH'
  | 'TOURNAMENT'
  | 'SETTLEMENT'
  | 'CLEAR'
  | 'RETIREMENT';

export type MonsterActivityType =
  | 'idle'
  | 'walking'
  | 'eating'
  | 'training'
  | 'resting';

export type BubbleIconType =
  | 'none'
  | 'hungry'
  | 'tired'
  | 'happy'
  | 'gloomy'
  | 'eating'
  | 'training'
  | 'sleeping'
  | 'heart';

export type SpritePose =
  | 'walk1'
  | 'walk2'
  | 'eat1'
  | 'eat2'
  | 'train1'
  | 'train2'
  | 'sleep1'
  | 'sleep2';

export interface PedigreeParentInfo {
  fatherId?: string;
  fatherName: string;
  fatherSpecies: SpeciesId;
  motherId?: string;
  motherName: string;
  motherSpecies: SpeciesId;
  isVisitorMother?: boolean;
}

export interface ChildRecord {
  childId?: string;
  childName: string;
  childSpecies: SpeciesId;
  partnerName: string;
  partnerSpecies: SpeciesId;
  bornSeason: number;
}

export interface Monster {
  id: string;
  name: string;
  species: SpeciesId;
  isVariant: boolean;
  personality: PersonalityId;
  traits: TraitId[];
  stats: Record<StatKey, number>;
  mood: number;
  fatigue: number;
  hunger: number;
  age: number;
  careerLength: number;
  generation: number;
  parents: PedigreeParentInfo | null;
  bestRank: number | null;
  children: ChildRecord[];
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 'left' | 'right';
  animFrame: 0 | 1;
  animTimer: number;
  aiTimer: number;
  activity: MonsterActivityType;
  actionProgress: number;
  actionDuration: number;
  trainingStat?: StatKey;
  eatingFeedId?: FeedId;
  bubble: BubbleIconType;
  bubbleText?: string;
  bubbleTimer: number;
}

export interface RetiredMonster {
  id: string;
  name: string;
  species: SpeciesId;
  isVariant: boolean;
  personality: PersonalityId;
  traits: TraitId[];
  stats: Record<StatKey, number>;
  careerLength: number;
  generation: number;
  parents: PedigreeParentInfo | null;
  bestRank: number | null;
  children: ChildRecord[];
  retiredAtSeason: number;
}

export interface MetaProgress {
  dex: DexRecord;
  unlockedAchievements: AchievementId[];
  titles: string[];
  hasClearedOnce: boolean;
  playthroughCount: number;
}

export interface SaveGamePayload {
  version: 1;
  savedAt: number;
  season: number;
  seasonTimeLeft: number;
  speed: SpeedMultiplier;
  gold: number;
  bredThisSeason: boolean;
  selectedMonsterId: string;
  monsters: Monster[];
  retiredMonsters: RetiredMonster[];
  currentTheme: ThemeTopicId;
  nextTheme: ThemeTopicId;
  activeTrend: TrendId;
  trendStartSeason: number;
  activeUpheaval: ActiveUpheaval | null;
  nextUpheavalSeason: number;
  fame: number;
  visitorBredThisSeason: boolean;
  seasonVisitor: VisitorMonster | null;
  dex: DexRecord;
  unlockedAchievements: AchievementId[];
  titles: string[];
  hasClearedOnce: boolean;
  playthroughCount: number;
  totalTournamentWins: number;
  totalRetirements: number;
}

export interface SeasonSettlementSummary {
  season: number;
  regularPrize: number;
  themePrize: number;
  fameGained: number;
  subsidy: number;
  monsterCount: number;
  upkeepCost: number;
  goldBefore: number;
  goldAfter: number;
  fundsShortage: boolean;
  hasRetirees: boolean;
  triggersGrandPrixClear: boolean;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RanchParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  kind: 'crumb' | 'sweat' | 'sparkle' | 'zzz';
}

export interface TournamentContestant {
  id: string;
  name: string;
  species: SpeciesId;
  isVariant: boolean;
  isPlayer: boolean;
  personality: PersonalityId;
  stats: Record<StatKey, number>;
  baseTotal: number;
  finalScore: number;
  rank: number;
}

export type ActiveOverlay =
  | 'none'
  | 'feed'
  | 'train'
  | 'detail'
  | 'info'
  | 'breeding'
  | 'egg_shop'
  | 'dex'
  | 'achievements'
  | 'family_tree'
  | 'retired'
  | 'settings';

export type ActivePlayPhase = Exclude<GamePhase, 'START' | 'PARTNER_SELECT'>;

export interface ScheduledLeagueRun {
  league: LeagueType;
  tier: LeagueTier;
  isGrandPrix: boolean;
  monster: Monster;
  rankings: TournamentContestant[];
  prizeGold: number;
  fameGained: number;
  trendBoosted: boolean;
  festivalBoosted: boolean;
  wasUnderdog: boolean;
  isSpecialist: boolean;
}

export interface PersistedTournamentState {
  season: number;
  stage: 'SELECT' | 'COMPETING' | 'RESULTS';
  regularId: string;
  themeId: string;
  regularTier: LeagueTier;
  themeTier: LeagueTier;
  runs: ScheduledLeagueRun[];
  runIndex: number;
  revealedCount: number;
  committedRunIndices: number[];
}

export interface PendingNextSeasonPlan {
  nextSeasonNum: number;
  rescueMonster: Monster | null;
  promotedTheme: ThemeTopicId;
  rolledNextTheme: ThemeTopicId;
  nextTrend: TrendId;
  nextTrendStart: number;
  trendChanged: boolean;
  nextUpheaval: ActiveUpheaval | null;
  scheduledUpheavalSeason: number;
  nextVisitor: VisitorMonster | null;
}

export interface ActiveSessionSnapshot {
  version: 1;
  active: boolean;
  phase: ActivePlayPhase;
  lastActiveAt: number;
  overlay: ActiveOverlay;
  livePayload: SaveGamePayload;
  tournamentState?: PersistedTournamentState | null;
  settlementSummary?: SeasonSettlementSummary | null;
  pendingRetirees?: RetiredMonster[];
  pendingContinuing?: Monster[];
  retireeIndex?: number;
  committedTournamentLeagues?: string[];
  pendingNextSeasonPlan?: PendingNextSeasonPlan | null;
}

