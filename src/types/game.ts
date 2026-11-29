export type EggColor = 'red' | 'blue' | 'green' | 'yellow';

export type BodyShapeId = 'round' | 'spiky' | 'fluffy' | 'square';

export type ElementType = 'fire' | 'water' | 'grass' | 'thunder' | 'earth';

export type BattleEffectElement = ElementType | 'common';

export type GrowthStage = 'baby' | 'child' | 'youth' | 'mature';

export type YouthPath = 'power' | 'speed' | 'wit';
export type MatureStyle = 'sturdy' | 'sparkle' | 'bond';

export type PartnerFormId =
  | 'baby'
  | 'child'
  | 'youth_power'
  | 'youth_speed'
  | 'youth_wit'
  | 'guardian'
  | 'hero'
  | 'buddy'
  | 'runner_kai'
  | 'star'
  | 'wind'
  | 'tactician'
  | 'mage'
  | 'sage';

export type SkillAffinity = 'power' | 'speed' | 'wit';

export type PersonalityId =
  | 'hardworking'
  | 'laidback'
  | 'whimsical'
  | 'clingy'
  | 'earnest'
  | 'playful';

export type FeedId = 'basic' | 'meat' | 'veggie' | 'sweet';

export type PlayId = 'ball' | 'tag' | 'blocks';

export type StatKey = 'speed' | 'power' | 'wit' | 'charm' | 'tough';

export type CareRank = 'S' | 'A' | 'B' | 'C';

export type BodyColorId =
  | 'coral'
  | 'aqua'
  | 'leaf'
  | 'sunny'
  | 'lavender'
  | 'apricot'
  | 'mint'
  | 'cream';

export type PatternId =
  | 'plain'
  | 'spots'
  | 'stripes'
  | 'heart'
  | 'starlight'
  | 'rainbow';

export type DecorationId =
  | 'flowerbed'
  | 'lantern'
  | 'windmill'
  | 'bench'
  | 'fountain'
  | 'arch';

export type AccessoryId =
  | 'ribbon_red'
  | 'ribbon_blue'
  | 'flower_crown'
  | 'straw_hat'
  | 'scarf_star'
  | 'mini_crown';

export interface LearnedSkill {
  id: string;
  name: string;
  affinity: SkillAffinity;
  power: number;
  maxUses: number;
  description: string;
}

export interface PartnerStats {
  speed: number;
  power: number;
  wit: number;
  charm: number;
  tough: number;
}

export type PartnerActivity =
  | 'idle'
  | 'walking'
  | 'eating'
  | 'training'
  | 'playing'
  | 'petting'
  | 'washing'
  | 'curing'
  | 'resting';

export type SpritePose =
  | 'walk1'
  | 'walk2'
  | 'eat1'
  | 'eat2'
  | 'train1'
  | 'train2'
  | 'sleep1'
  | 'sleep2'
  | 'play1'
  | 'play2'
  | 'happy1'
  | 'happy2'
  | 'sick1'
  | 'sick2';

export type BubbleIconType =
  | 'none'
  | 'hungry'
  | 'tired'
  | 'gloomy'
  | 'dirty'
  | 'sick'
  | 'heart'
  | 'sparkle'
  | 'train'
  | 'sleep'
  | 'play'
  | 'medicine';

export type TrainingInterventionChoice = 'push' | 'easy';

export interface TrainingInterventionState {
  shouldTrigger: boolean;
  triggerProgress: number;
  active: boolean;
  resolved: boolean;
  choice: TrainingInterventionChoice | null;
  promptText: string;
}

export type MemoryCategory =
  | 'hatch'
  | 'growth'
  | 'evolution'
  | 'first_win'
  | 'rank_up'
  | 'champion'
  | 'cure'
  | 'archive'
  | 'legend'
  | 'skill';

export interface MemoryEntry {
  id: string;
  dateLabel: string;
  season: number;
  day: number;
  title: string;
  detail: string;
  category?: MemoryCategory;
  partnerName?: string;
}

export interface TournamentHistoryEntry {
  id: string;
  season: number;
  ladderIndex: number;
  tournamentName: string;
  rankLabel: string;
  won: boolean;
  opponentName: string;
  isRivalMatch: boolean;
  prize: number;
  dateLabel: string;
}

export interface Partner {
  id: string;
  name: string;
  eggColor: EggColor;
  stage: GrowthStage;
  formId: PartnerFormId;
  youthPath: YouthPath | null;
  matureStyle: MatureStyle | null;
  evolutionGoal: PartnerFormId | null;
  growthPoints: number;
  personality: PersonalityId;
  favoriteFeed: FeedId;
  dislikedTraining: StatKey;
  favoritePlay: PlayId;
  bodyColor: BodyColorId;
  bodyShape?: BodyShapeId;
  elementType?: ElementType;
  pattern: PatternId;
  isRarePattern: boolean;
  stats: PartnerStats;
  /** 0 (ぺこぺこ) .. 100 (まんぷく) */
  hunger: number;
  /** 0 (しょんぼり) .. 100 (ごきげん) */
  mood: number;
  /** 0 (どろんこ) .. 100 (ぴかぴか) */
  cleanliness: number;
  /** 0 (げんき) .. 100 (くたくた) */
  fatigue: number;
  /** Cumulative bond (never decreases; grows endlessly for Bond Level) */
  bond: number;
  isSick: boolean;
  lowCleanSeconds: number;
  careScore: number;
  careRank: CareRank;
  petCountToday: number;
  lastPetDay: number;
  hatchedAt: string;

  // Phase D: Archive / Hall of Fame, Customization & Mastery
  isHallOfFame?: boolean;
  archivedAt?: string | null;
  title?: string | null;
  equippedAccessory?: AccessoryId | null;
  learnedSkills?: LearnedSkill[];
  skillMastery?: Record<string, number>;

  // Ranch spatial & animation state
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 'left' | 'right';
  activity: PartnerActivity;
  activeFeedId: FeedId | null;
  activeTrainStat: StatKey | null;
  activePlayId: PlayId | null;
  actionProgress: number;
  actionDuration: number;
  trainingIntervention: TrainingInterventionState | null;
  animFrame: 0 | 1;
  animTimer: number;
  idleTimer: number;
  bubble: BubbleIconType;
  bubbleText?: string;
  bubbleTimer: number;

  // Records
  memories: MemoryEntry[];
  tournamentHistory: TournamentHistoryEntry[];
}

export type EquipmentLevels = Record<StatKey, number>;

export type LadderRankId = 'rookie' | 'bronze' | 'silver' | 'gold' | 'champion';

export interface LadderTournamentDef {
  index: number; // 0..19 (or >= 100 for legend / walk)
  rankId: LadderRankId;
  rankLabel: string;
  stepInRank: number; // 1..4
  name: string;
  prize: number;
  isRivalMatch: boolean;
  isGrandChampion: boolean;
  topicStatHint: string;
  effectiveSkillAffinity: SkillAffinity;
  opponentName: string;
  opponentTitle: string;
  opponentPersonality: PersonalityId;
  opponentAffinity: SkillAffinity;
  opponentForm: PartnerFormId;
  opponentColor: BodyColorId;
  opponentShape?: BodyShapeId;
  opponentElement?: ElementType;
  opponentPattern: PatternId;
  opponentSkillName: string;
  baseStats: PartnerStats;
}

export type BattleCommand = 'attack' | 'skill' | 'cheer';

export type BattleMode = 'ladder' | 'legend' | 'walk';

export type BattleRestriction = 'none' | 'no_skill' | 'no_cheer' | 'high_stakes';

export interface BattleCheerMember {
  id: string;
  name: string;
  formId: PartnerFormId;
  bodyColor: BodyColorId;
  bodyShape?: BodyShapeId;
  pattern: PatternId;
  accessoryId: AccessoryId | null;
  line: string;
}

export interface BattleSkillOption {
  id: string;
  name: string;
  affinity: SkillAffinity;
  power: number;
  uses: number;
  maxUses: number;
}

export interface BattleFighter {
  name: string;
  title: string;
  formId: PartnerFormId;
  bodyColor: BodyColorId;
  bodyShape?: BodyShapeId;
  elementType?: ElementType;
  pattern: PatternId;
  accessoryId?: AccessoryId | null;
  personality: PersonalityId;
  affinity: SkillAffinity;
  stats: PartnerStats;
  hp: number;
  maxHp: number;
  skillName: string;
  skillAffinity: SkillAffinity;
  skillUses: number;
  maxSkillUses: number;
  selectedSkillId?: string;
  skills?: BattleSkillOption[];
  braceActive: boolean;
  enduredOnce: boolean;
}

export interface BattleTurnEvent {
  id: string;
  actor: 'player' | 'enemy';
  command: BattleCommand;
  skillName?: string;
  element: BattleEffectElement;
  damage?: number;
  heal?: number;
  isGreat?: boolean;
  isWeak?: boolean;
  isCrit?: boolean;
  isEndured?: boolean;
  playerHpBefore: number;
  playerHpAfter: number;
  enemyHpBefore: number;
  enemyHpAfter: number;
  logLine: string;
}

export interface BattleState {
  mode?: BattleMode;
  restriction?: BattleRestriction;
  restrictionLabel?: string;
  legendStreakBefore?: number;
  walkAreaDepth?: number;
  wildSkillCandidate?: LearnedSkill | null;
  learnedSkillResult?: LearnedSkill | null;
  homeCheers?: BattleCheerMember[];
  homeCheerBondBonus?: number;
  usedSkillsInBattle?: Record<string, number>;
  turnSequenceId?: number;
  lastTurnEvents?: BattleTurnEvent[];

  season: number;
  tournament: LadderTournamentDef;
  turn: number;
  player: BattleFighter;
  enemy: BattleFighter;
  battleBond: number;
  maxBattleBond: number;
  logs: string[];
  phase: 'intro' | 'command' | 'resolving' | 'victory' | 'defeat';
  lastPlayerAction: BattleCommand | null;
  lastEnemyAction: BattleCommand | null;
  playerHitFlash: boolean;
  enemyHitFlash: boolean;
  prize: number;
  bondBonus: number;
  growthBonus: number;
  encouragementLine: string;
  rivalPostLine: string | null;
}

export type RivalRelationship = 'stranger' | 'rival' | 'respected' | 'best_rival';

export interface RivalLetter {
  id: string;
  title: string;
  body: string;
  season: number;
  unread: boolean;
}

export interface RivalState {
  name: string;
  partnerName: string;
  encounters: number;
  playerWins: number;
  rivalWins: number;
  relationship: RivalRelationship;
  latestLetter: RivalLetter | null;
}

export interface PendingGrowthEvent {
  fromStage: GrowthStage;
  toStage: GrowthStage;
  fromForm: PartnerFormId;
  toForm: PartnerFormId;
  oldCap: number;
  newCap: number;
  learnedSkillName?: string;
  isEvolution: boolean;
  memory: MemoryEntry;
}

export type AchievementCategory = 'raising' | 'bond' | 'battle' | 'life';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  name: string;
  description: string;
  isUnique: boolean;
}

export interface GlobalStatsCounters {
  totalPets: number;
  totalFavFeeds: number;
  totalWalkSteps: number;
  totalWalkWins: number;
  currentWinStreak: number;
  bestWinStreak: number;
  totalCures: number;
  totalSkillsUsed: number;
  wonSpecialistMatch: boolean;
}

export interface WalkLogEntry {
  id: string;
  depth: number;
  kind: 'coins' | 'feed' | 'item' | 'battle' | 'scenery';
  text: string;
}

export interface WalkSessionState {
  depth: number;
  areaName: string;
  logs: WalkLogEntry[];
  totalCoinsFound: number;
  totalWins: number;
  itemsFound: string[];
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
  kind?: 'square' | 'zzz' | 'heart' | 'bubble';
}

export type ScreenMode = 'TITLE' | 'HATCH' | 'RANCH';

export type ActiveOverlay =
  | 'none'
  | 'feed'
  | 'train'
  | 'play'
  | 'care'
  | 'evolution'
  | 'ladder'
  | 'detail'
  | 'settings'
  | 'home'
  | 'album'
  | 'achievements'
  | 'shop'
  | 'walk';

export type GameSpeed = 1 | 2 | 3;

export interface SaveGamePayload {
  version: 1;
  app: 'kizuna';
  savedAt: number;
  season: number;
  day: number;
  dayProgress: number;
  seasonTimeLeft: number;
  coins: number;
  speed: GameSpeed;
  muted: boolean;
  partner: Partner;
  equipment: EquipmentLevels;
  ladderProgress: number; // 0..20 (unlocked tournament index; 20 = all cleared)
  isGrandChampion: boolean;
  championClearedAt: string | null;
  championTitle: string | null;
  rival: RivalState;
  activeBattle: BattleState | null;
  pendingGrowthEvent: PendingGrowthEvent | null;
  pendingChampionClear: boolean;
  activeOverlay?: ActiveOverlay;

  // Phase D persistent state
  homePartners?: Partner[];
  discoveredForms?: PartnerFormId[];
  unlockedAchievements?: string[];
  featuredAchievements?: string[];
  statsCounters?: GlobalStatsCounters;
  ownedDecorations?: DecorationId[];
  placedDecorations?: DecorationId[];
  ownedAccessories?: AccessoryId[];
  legendCurrentStreak?: number;
  legendBestStreak?: number;
  walkBestDepth?: number;
}
