import {
  ACTION_DURATIONS,
  BODY_COLOR_LIST,
  BODY_SHAPES,
  BODY_SHAPE_LIST,
  CUSTOM_PATTERN_LIST,
  EGG_OPTION_MAP,
  ELEMENT_TYPES,
  ELEMENT_TYPE_LIST,
  FEED_OPTION_MAP,
  FEED_TROUGH_POS,
  MAX_BOND,
  MAX_NAME_LENGTH,
  MAX_PETS_PER_DAY,
  PASSIVE_DECAY_FLOOR,
  PERSONALITY_LIST,
  PERSONALITY_META,
  PLAY_AREA_POS,
  PLAY_OPTION_MAP,
  PLAY_OPTIONS,
  RANCH_BOUNDS,
  STAGE_META,
  STAT_COLORS,
  STAT_KEYS,
  STAT_LABELS,
  TRAIN_POST_POS,
  TRAINING_MENU_MAP,
  formatTodayLabel,
  pickRandomName,
} from '../data/gameData';
import type {
  BodyColorId,
  BodyShapeId,
  CareRank,
  EggColor,
  ElementType,
  EquipmentLevels,
  FeedId,
  FloatingText,
  Partner,
  PartnerFormId,
  PartnerStats,
  PatternId,
  PendingGrowthEvent,
  PersonalityId,
  PlayId,
  RanchParticle,
  StatKey,
  TrainingInterventionChoice,
} from '../types/game';
import { PARTNER_FORMS } from '../data/gameData';

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function computeCareRank(careScore: number): CareRank {
  if (careScore >= 82) return 'S';
  if (careScore >= 65) return 'A';
  if (careScore >= 45) return 'B';
  return 'C';
}

export function sanitizePartnerName(raw: string, fallback?: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH);
  if (cleaned.length > 0) return cleaned;
  return fallback && fallback.trim().length > 0
    ? fallback.trim().slice(0, MAX_NAME_LENGTH)
    : pickRandomName();
}

export interface GeneratedPartnerTraits {
  eggColor: EggColor;
  personality: PersonalityId;
  favoriteFeed: FeedId;
  dislikedTraining: StatKey;
  favoritePlay: PlayId;
  bodyColor: BodyColorId;
  pattern: PatternId;
  isRarePattern: boolean;
  stats: PartnerStats;
  suggestedName: string;
}

export function generatePartnerTraitsFromEgg(eggColor: EggColor): GeneratedPartnerTraits {
  const egg = EGG_OPTION_MAP[eggColor];

  const personality =
    PERSONALITY_LIST[Math.floor(Math.random() * PERSONALITY_LIST.length)] ?? 'hardworking';

  const allFeeds: FeedId[] = ['basic', 'meat', 'veggie', 'sweet'];
  const favoriteFeed =
    Math.random() < 0.6
      ? egg.preferredFeed
      : allFeeds[Math.floor(Math.random() * allFeeds.length)];

  const dislikedTraining =
    STAT_KEYS[Math.floor(Math.random() * STAT_KEYS.length)] ?? 'wit';

  const favoritePlay =
    PLAY_OPTIONS[Math.floor(Math.random() * PLAY_OPTIONS.length)]?.id ?? 'ball';

  const bodyColor =
    Math.random() < 0.7
      ? egg.preferredColors[Math.floor(Math.random() * egg.preferredColors.length)]
      : BODY_COLOR_LIST[Math.floor(Math.random() * BODY_COLOR_LIST.length)];

  const rareRoll = Math.random();
  let pattern: PatternId;
  let isRarePattern = false;
  if (rareRoll < 0.07) {
    pattern = 'starlight';
    isRarePattern = true;
  } else if (rareRoll < 0.14) {
    pattern = 'rainbow';
    isRarePattern = true;
  } else {
    const normals: PatternId[] = ['plain', 'spots', 'stripes', 'heart'];
    pattern = normals[Math.floor(Math.random() * normals.length)];
  }

  const base: PartnerStats = {
    speed: 8 + Math.floor(Math.random() * 3),
    power: 8 + Math.floor(Math.random() * 3),
    wit: 8 + Math.floor(Math.random() * 3),
    charm: 8 + Math.floor(Math.random() * 3),
    tough: 8 + Math.floor(Math.random() * 3),
  };
  if (eggColor === 'red') base.power += 2;
  if (eggColor === 'blue') base.wit += 2;
  if (eggColor === 'green') base.tough += 2;
  if (eggColor === 'yellow') {
    base.speed += 1;
    base.charm += 1;
  }

  return {
    eggColor,
    personality,
    favoriteFeed,
    dislikedTraining,
    favoritePlay,
    bodyColor,
    pattern,
    isRarePattern,
    stats: base,
    suggestedName: pickRandomName(),
  };
}

export interface PartnerCustomizeConfig {
  bodyShape: BodyShapeId;
  bodyColor: BodyColorId;
  pattern: PatternId;
  elementType: ElementType;
  personality: PersonalityId | 'random';
  name: string;
}

export function buildRandomCustomizeConfig(excludeName?: string): PartnerCustomizeConfig {
  const bodyShape =
    BODY_SHAPE_LIST[Math.floor(Math.random() * BODY_SHAPE_LIST.length)] ?? 'round';
  const bodyColor =
    BODY_COLOR_LIST[Math.floor(Math.random() * BODY_COLOR_LIST.length)] ?? 'coral';
  const pattern =
    CUSTOM_PATTERN_LIST[Math.floor(Math.random() * CUSTOM_PATTERN_LIST.length)] ?? 'plain';
  const elementType =
    ELEMENT_TYPE_LIST[Math.floor(Math.random() * ELEMENT_TYPE_LIST.length)] ?? 'fire';
  const personality =
    PERSONALITY_LIST[Math.floor(Math.random() * PERSONALITY_LIST.length)] ?? 'hardworking';

  return {
    bodyShape,
    bodyColor,
    pattern,
    elementType,
    personality,
    name: pickRandomName(excludeName),
  };
}

export function createCustomizedPartner(config: PartnerCustomizeConfig): Partner {
  const finalName = sanitizePartnerName(config.name, pickRandomName());
  const today = formatTodayLabel();
  const elemMeta = ELEMENT_TYPES[config.elementType] ?? ELEMENT_TYPES.fire;
  const shapeMeta = BODY_SHAPES[config.bodyShape] ?? BODY_SHAPES.round;

  const resolvedPersonality: PersonalityId =
    config.personality === 'random'
      ? PERSONALITY_LIST[Math.floor(Math.random() * PERSONALITY_LIST.length)] ?? 'hardworking'
      : config.personality;

  // Favorite feed is guided by elementType (72% preferred feed, 28% fun surprise)
  const allFeeds: FeedId[] = ['basic', 'meat', 'veggie', 'sweet'];
  const favoriteFeed: FeedId =
    Math.random() < 0.72
      ? elemMeta.preferredFeed
      : allFeeds[Math.floor(Math.random() * allFeeds.length)] ?? elemMeta.preferredFeed;

  // Disliked training is subtly biased away from element's boosted stat
  const boostedKeys = Object.keys(elemMeta.statBoost) as StatKey[];
  const dislikeCandidates = STAT_KEYS.filter((k) => !boostedKeys.includes(k));
  const dislikedTraining: StatKey =
    dislikeCandidates[Math.floor(Math.random() * dislikeCandidates.length)] ??
    STAT_KEYS[Math.floor(Math.random() * STAT_KEYS.length)] ??
    'wit';

  const playByPersonality: Record<PersonalityId, PlayId> = {
    hardworking: 'ball',
    laidback: 'blocks',
    whimsical: 'blocks',
    clingy: 'ball',
    earnest: 'blocks',
    playful: 'tag',
  };
  const favoritePlay: PlayId =
    Math.random() < 0.65
      ? playByPersonality[resolvedPersonality]
      : PLAY_OPTIONS[Math.floor(Math.random() * PLAY_OPTIONS.length)]?.id ?? 'ball';

  const stats: PartnerStats = {
    speed: 8 + Math.floor(Math.random() * 3),
    power: 8 + Math.floor(Math.random() * 3),
    wit: 8 + Math.floor(Math.random() * 3),
    charm: 8 + Math.floor(Math.random() * 3),
    tough: 8 + Math.floor(Math.random() * 3),
  };
  for (const [k, amt] of Object.entries(elemMeta.statBoost) as [StatKey, number][]) {
    stats[k] += amt;
  }

  return {
    id: uid('partner'),
    name: finalName,
    eggColor: elemMeta.eggColor,
    bodyShape: config.bodyShape,
    elementType: config.elementType,
    stage: 'baby',
    formId: 'baby',
    youthPath: null,
    matureStyle: null,
    evolutionGoal: null,
    growthPoints: 0,
    personality: resolvedPersonality,
    favoriteFeed,
    dislikedTraining,
    favoritePlay,
    bodyColor: config.bodyColor,
    pattern: config.pattern,
    isRarePattern: config.pattern === 'rainbow',
    stats,
    hunger: 82,
    mood: 85,
    cleanliness: 95,
    fatigue: 5,
    bond: 10,
    isSick: false,
    lowCleanSeconds: 0,
    careScore: 84,
    careRank: 'S',
    petCountToday: 0,
    lastPetDay: 0,
    hatchedAt: today,

    isHallOfFame: false,
    archivedAt: null,
    title: null,
    equippedAccessory: null,
    learnedSkills: [],
    skillMastery: {},

    x: 160,
    y: 252,
    targetX: 160,
    targetY: 252,
    facing: 'right',
    activity: 'idle',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    actionProgress: 0,
    actionDuration: 0,
    trainingIntervention: null,
    animFrame: 0,
    animTimer: 0,
    idleTimer: 1.5,
    bubble: 'heart',
    bubbleText: 'よろしくね！',
    bubbleTimer: 5,

    memories: [
      {
        id: uid('mem'),
        dateLabel: today,
        season: 1,
        day: 1,
        title: 'パートナーと出会った日',
        detail: `${shapeMeta.label}・${elemMeta.label}の「${finalName}」との牧場生活がはじまった！`,
        category: 'hatch',
        partnerName: finalName,
      },
    ],
    tournamentHistory: [],
  };
}

export function createPartnerFromTraits(
  traits: GeneratedPartnerTraits,
  chosenName: string
): Partner {
  const finalName = sanitizePartnerName(chosenName, traits.suggestedName);
  const today = formatTodayLabel();

  return {
    id: uid('partner'),
    name: finalName,
    eggColor: traits.eggColor,
    bodyShape: 'round',
    elementType:
      traits.eggColor === 'red'
        ? 'fire'
        : traits.eggColor === 'blue'
          ? 'water'
          : traits.eggColor === 'yellow'
            ? 'thunder'
            : 'grass',
    stage: 'baby',
    formId: 'baby',
    youthPath: null,
    matureStyle: null,
    evolutionGoal: null,
    growthPoints: 0,
    personality: traits.personality,
    favoriteFeed: traits.favoriteFeed,
    dislikedTraining: traits.dislikedTraining,
    favoritePlay: traits.favoritePlay,
    bodyColor: traits.bodyColor,
    pattern: traits.pattern,
    isRarePattern: traits.isRarePattern,
    stats: { ...traits.stats },
    hunger: 82,
    mood: 85,
    cleanliness: 95,
    fatigue: 5,
    bond: 10,
    isSick: false,
    lowCleanSeconds: 0,
    careScore: 84,
    careRank: 'S',
    petCountToday: 0,
    lastPetDay: 0,
    hatchedAt: today,

    isHallOfFame: false,
    archivedAt: null,
    title: null,
    equippedAccessory: null,
    learnedSkills: [],
    skillMastery: {},

    x: 160,
    y: 252,
    targetX: 160,
    targetY: 252,
    facing: 'right',
    activity: 'idle',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    actionProgress: 0,
    actionDuration: 0,
    trainingIntervention: null,
    animFrame: 0,
    animTimer: 0,
    idleTimer: 1.5,
    bubble: 'heart',
    bubbleText: 'よろしくね！',
    bubbleTimer: 5,

    memories: [
      {
        id: uid('mem'),
        dateLabel: today,
        season: 1,
        day: 1,
        title: 'たまごから生まれた日',
        detail: `${EGG_OPTION_MAP[traits.eggColor].name}から「${finalName}」が誕生した！`,
        category: 'hatch',
        partnerName: finalName,
      },
    ],
    tournamentHistory: [],
  };
}

export function archivePartnerForHome(
  partner: Partner,
  season: number,
  day: number,
  isGrandChampion: boolean
): Partner {
  const today = formatTodayLabel();
  const alreadyHall = Boolean(partner.isHallOfFame);
  const title =
    partner.title ??
    (isGrandChampion ? 'きずなのグランドチャンピオン' : 'おうちの殿堂パートナー');

  const memories = alreadyHall
    ? partner.memories
    : [
        ...partner.memories,
        {
          id: uid('mem'),
          dateLabel: today,
          season,
          day,
          title: 'おうちで殿堂入り！',
          detail: `${partner.name}がおうちの殿堂パートナーになった。いつでもまた一緒に歩けるよ！`,
          category: 'archive' as const,
          partnerName: partner.name,
        },
      ];

  return {
    ...partner,
    isHallOfFame: true,
    archivedAt: partner.archivedAt ?? today,
    title,
    activity: 'idle',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    actionProgress: 0,
    actionDuration: 0,
    trainingIntervention: null,
    memories,
  };
}

export function isPartnerBusy(partner: Partner): boolean {
  return (
    partner.activity === 'eating' ||
    partner.activity === 'training' ||
    partner.activity === 'playing' ||
    partner.activity === 'petting' ||
    partner.activity === 'washing' ||
    partner.activity === 'curing' ||
    partner.activity === 'resting'
  );
}

export function startFeedAction(partner: Partner, feedId: FeedId): Partner {
  return {
    ...partner,
    activity: 'eating',
    activeFeedId: feedId,
    activeTrainStat: null,
    activePlayId: null,
    trainingIntervention: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.feed,
    targetX: clamp(FEED_TROUGH_POS.x + randRange(4, 24), RANCH_BOUNDS.minX, RANCH_BOUNDS.maxX),
    targetY: clamp(RANCH_BOUNDS.minY + randRange(2, 12), RANCH_BOUNDS.minY, RANCH_BOUNDS.maxY),
    bubble: 'hungry',
    bubbleText: `${FEED_OPTION_MAP[feedId].shortName}だー！`,
    bubbleTimer: 3.5,
  };
}

export function startTrainAction(partner: Partner, stat: StatKey): Partner {
  const isDisliked = partner.dislikedTraining === stat;
  const shouldTrigger = Math.random() < 0.65;
  const triggerProgress = ACTION_DURATIONS.train * randRange(0.38, 0.58);

  return {
    ...partner,
    activity: 'training',
    activeTrainStat: stat,
    activeFeedId: null,
    activePlayId: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.train,
    targetX: clamp(TRAIN_POST_POS.x + randRange(-24, -4), RANCH_BOUNDS.minX, RANCH_BOUNDS.maxX),
    targetY: clamp(RANCH_BOUNDS.minY + randRange(2, 14), RANCH_BOUNDS.minY, RANCH_BOUNDS.maxY),
    trainingIntervention: {
      shouldTrigger,
      triggerProgress,
      active: false,
      resolved: false,
      choice: null,
      promptText: isDisliked
        ? 'ちょっとキツそう…どう声をかける？'
        : 'いい調子で訓練中！どう声をかける？',
    },
    bubble: 'train',
    bubbleText: isDisliked ? 'むむ…ちょっと苦手かも' : `${STAT_LABELS[stat]}きたえるぞ！`,
    bubbleTimer: 3.5,
  };
}

export function applyTrainingIntervention(
  partner: Partner,
  choice: TrainingInterventionChoice
): { partner: Partner; floatingText: FloatingText } {
  const nextMood = choice === 'easy' ? clamp(partner.mood + 6, 0, 100) : partner.mood;
  const nextBond = clamp(partner.bond + 3, 0, MAX_BOND);
  const bubbleText =
    choice === 'push' ? 'よっしゃー！がんばるぞ！' : 'うん、マイペースでいくね♪';

  const updated: Partner = {
    ...partner,
    mood: nextMood,
    bond: nextBond,
    trainingIntervention: partner.trainingIntervention
      ? {
          ...partner.trainingIntervention,
          active: false,
          resolved: true,
          choice,
        }
      : null,
    bubble: choice === 'push' ? 'sparkle' : 'heart',
    bubbleText,
    bubbleTimer: 4,
  };

  return {
    partner: updated,
    floatingText: {
      id: uid('ft'),
      x: partner.x,
      y: partner.y - 46,
      text: choice === 'push' ? '気合アップ！ 絆+3' : 'あんしん♪ 機嫌+6 絆+3',
      color: choice === 'push' ? '#ffd866' : '#8ef0c0',
      life: 0,
      maxLife: 2.2,
    },
  };
}

export function startPlayAction(partner: Partner, playId: PlayId): Partner {
  return {
    ...partner,
    activity: 'playing',
    activePlayId: playId,
    activeFeedId: null,
    activeTrainStat: null,
    trainingIntervention: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.play,
    targetX: clamp(PLAY_AREA_POS.x + randRange(-36, 36), RANCH_BOUNDS.minX, RANCH_BOUNDS.maxX),
    targetY: clamp(PLAY_AREA_POS.y + randRange(-12, 12), RANCH_BOUNDS.minY, RANCH_BOUNDS.maxY),
    bubble: 'play',
    bubbleText: `${PLAY_OPTION_MAP[playId].name}わーい！`,
    bubbleTimer: 3.5,
  };
}

export function startPetAction(
  partner: Partner,
  currentDay: number,
  approachX?: number,
  approachY?: number
): { partner: Partner; gotDailyBonus: boolean; floatingText: FloatingText; particles: RanchParticle[] } {
  const isNewDay = partner.lastPetDay !== currentDay;
  const countToday = isNewDay ? 0 : partner.petCountToday;
  const gotDailyBonus = countToday < MAX_PETS_PER_DAY;
  const nextCount = countToday + 1;

  const bondGain =
    countToday === 0 ? 6 : countToday === 1 ? 4 : countToday === 2 ? 3 : 0;
  const moodGain =
    countToday === 0 ? 7 : countToday === 1 ? 5 : countToday === 2 ? 3 : 1;
  const growthGain = gotDailyBonus ? 4 : 0;

  const pMeta = PERSONALITY_META[partner.personality];
  const line = gotDailyBonus
    ? pMeta.petLines[Math.floor(Math.random() * pMeta.petLines.length)]
    : 'えへへ♪ 今日はいっぱい撫でてもらったよ';

  const tx =
    approachX !== undefined
      ? clamp(approachX, RANCH_BOUNDS.minX, RANCH_BOUNDS.maxX)
      : partner.x;
  const ty =
    approachY !== undefined
      ? clamp(approachY, RANCH_BOUNDS.minY, RANCH_BOUNDS.maxY)
      : partner.y;

  const nextCareScore = clamp(partner.careScore + (gotDailyBonus ? 2.5 : 0), 0, 100);
  const updated: Partner = {
    ...partner,
    mood: clamp(partner.mood + moodGain, 0, 100),
    bond: clamp(partner.bond + bondGain, 0, MAX_BOND),
    growthPoints: partner.growthPoints + growthGain,
    careScore: nextCareScore,
    careRank: computeCareRank(nextCareScore),
    petCountToday: nextCount,
    lastPetDay: currentDay,
    activity: 'petting',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    trainingIntervention: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.pet,
    targetX: tx,
    targetY: ty,
    bubble: 'heart',
    bubbleText: line,
    bubbleTimer: 4.2,
  };

  const particles: RanchParticle[] = Array.from({ length: 5 }, (_, i) => ({
    id: uid('pt'),
    x: partner.x + randRange(-12, 12),
    y: partner.y - 98 - i * 8,
    vx: randRange(-12, 12),
    vy: randRange(-24, -12),
    color: '#ff7096',
    size: 3,
    life: 0,
    maxLife: 1.2 + i * 0.1,
    kind: 'heart',
  }));

  return {
    partner: updated,
    gotDailyBonus,
    floatingText: {
      id: uid('ft'),
      x: partner.x,
      y: partner.y - 128,
      text: gotDailyBonus
        ? `なでなで♪ 絆+${bondGain} 機嫌+${moodGain}`
        : 'なでなで♪（今日の絆ボーナス済み）',
      color: '#ff96b8',
      life: 0,
      maxLife: 2.3,
    },
    particles,
  };
}

export function startWashAction(partner: Partner): Partner {
  return {
    ...partner,
    activity: 'washing',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    trainingIntervention: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.wash,
    targetX: partner.x,
    targetY: partner.y,
    bubble: 'sparkle',
    bubbleText: 'あわあわ〜♪',
    bubbleTimer: 3.5,
  };
}

export function startCureAction(partner: Partner): Partner {
  return {
    ...partner,
    activity: 'curing',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    trainingIntervention: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.cure,
    targetX: partner.x,
    targetY: partner.y,
    bubble: 'medicine',
    bubbleText: 'くすり飲むね…',
    bubbleTimer: 3.5,
  };
}

export function startRestAction(partner: Partner): Partner {
  return {
    ...partner,
    activity: 'resting',
    activeFeedId: null,
    activeTrainStat: null,
    activePlayId: null,
    trainingIntervention: null,
    actionProgress: 0,
    actionDuration: ACTION_DURATIONS.rest,
    targetX: partner.x,
    targetY: partner.y,
    bubble: 'sleep',
    bubbleText: 'すやすや…',
    bubbleTimer: 4,
  };
}

// Automatic baby -> child growth only.
// child -> youth and youth -> mature are player-chosen conditional evolutions!
export function checkGrowthUpgrade(
  partner: Partner,
  season: number,
  day: number
): { partner: Partner; growthEvent: PendingGrowthEvent | null } {
  if (partner.stage !== 'baby') {
    return { partner, growthEvent: null };
  }
  const meta = STAGE_META.baby;
  if (meta.nextThreshold === null || partner.growthPoints < meta.nextThreshold) {
    return { partner, growthEvent: null };
  }

  const nextMeta = STAGE_META.child;
  const today = formatTodayLabel();
  const memory = {
    id: uid('mem'),
    dateLabel: today,
    season,
    day,
    title: '少年期に成長した！',
    detail: `すくすく育った${partner.name}が少年期へ！能力上限が${nextMeta.statCap}になり、進化の予告が解放された。`,
    category: 'growth' as const,
    partnerName: partner.name,
  };

  return {
    partner: {
      ...partner,
      stage: 'child',
      formId: 'child',
      mood: clamp(partner.mood + 15, 0, 100),
      bond: clamp(partner.bond + 10, 0, MAX_BOND),
      memories: [...partner.memories, memory],
      bubble: 'sparkle',
      bubbleText: '少年期になったよ！',
      bubbleTimer: 5,
    },
    growthEvent: {
      fromStage: 'baby',
      toStage: 'child',
      fromForm: 'baby',
      toForm: 'child',
      oldCap: meta.statCap,
      newCap: nextMeta.statCap,
      isEvolution: false,
      memory,
    },
  };
}

// Player-triggered branching evolution (1st: child->youth, 2nd: youth->mature)
export function evolvePartnerToForm(
  partner: Partner,
  targetFormId: PartnerFormId,
  season: number,
  day: number
): { partner: Partner; event: PendingGrowthEvent } {
  const form = PARTNER_FORMS[targetFormId];
  const oldMeta = STAGE_META[partner.stage];
  const newMeta = STAGE_META[form.stage];
  const today = formatTodayLabel();

  const memory = {
    id: uid('mem'),
    dateLabel: today,
    season,
    day,
    title: `「${form.name}」へ進化した！`,
    detail: `${partner.name}が${newMeta.label}「${form.name}」に進化！特技「${form.skillName}」を覚え、能力上限が${newMeta.statCap}になった。`,
    category: 'evolution' as const,
    partnerName: partner.name,
  };

  const nextPartner: Partner = {
    ...partner,
    stage: form.stage,
    formId: form.id,
    youthPath: form.youthPath ?? partner.youthPath,
    matureStyle: form.matureStyle ?? partner.matureStyle,
    evolutionGoal: partner.evolutionGoal === form.id ? null : partner.evolutionGoal,
    favoritePlay: form.favoritePlay,
    mood: clamp(partner.mood + 20, 0, 100),
    bond: clamp(partner.bond + 15, 0, MAX_BOND),
    memories: [...partner.memories, memory],
    bubble: 'sparkle',
    bubbleText: `「${form.name}」に進化したよ！`,
    bubbleTimer: 6,
  };

  const event: PendingGrowthEvent = {
    fromStage: partner.stage,
    toStage: form.stage,
    fromForm: partner.formId,
    toForm: form.id,
    oldCap: oldMeta.statCap,
    newCap: newMeta.statCap,
    learnedSkillName: form.skillName,
    isEvolution: true,
    memory,
  };

  return { partner: nextPartner, event };
}

export interface PartnerTickResult {
  partner: Partner;
  floatingTexts: FloatingText[];
  particles: RanchParticle[];
  completedAction: Partner['activity'] | null;
  completedFavFeed: boolean;
  growthEvent: PendingGrowthEvent | null;
  becameSick: boolean;
  interventionTriggered: boolean;
}

export function stepPartnerTick(
  partner: Partner,
  dt: number,
  equipment: EquipmentLevels,
  season: number,
  day: number,
  isOfflineResume = false
): PartnerTickResult {
  let p = { ...partner, stats: { ...partner.stats } };
  const floatingTexts: FloatingText[] = [];
  const particles: RanchParticle[] = [];
  let completedAction: Partner['activity'] | null = null;
  let completedFavFeed = false;
  let growthEvent: PendingGrowthEvent | null = null;
  let becameSick = false;
  let interventionTriggered = false;

  // 1. Passive gentle care decay with lower bound of 20
  const hungerDecay = 0.24 * dt;
  const cleanDecay = 0.16 * dt;
  const moodDecayRate =
    (p.hunger <= 35 ? 0.24 : 0.14) + (p.cleanliness <= 35 ? 0.16 : 0) + (p.isSick ? 0.15 : 0);
  const moodDecay = moodDecayRate * dt;

  if (p.hunger > PASSIVE_DECAY_FLOOR) {
    p.hunger = Math.max(PASSIVE_DECAY_FLOOR, p.hunger - hungerDecay);
  }
  if (p.cleanliness > PASSIVE_DECAY_FLOOR) {
    p.cleanliness = Math.max(PASSIVE_DECAY_FLOOR, p.cleanliness - cleanDecay);
  }
  if (p.mood > PASSIVE_DECAY_FLOOR) {
    p.mood = Math.max(PASSIVE_DECAY_FLOOR, p.mood - moodDecay);
  }

  if (p.activity === 'idle' || p.activity === 'walking') {
    if (p.fatigue > 10) {
      p.fatigue = Math.max(10, p.fatigue - 0.12 * dt);
    }
  }

  // 2. Sickness check (active play only)
  if (!isOfflineResume && !p.isSick) {
    if (p.cleanliness <= 30) {
      p.lowCleanSeconds += dt;
      if (p.lowCleanSeconds >= 28) {
        p.lowCleanSeconds = 0;
        if (Math.random() < 0.24) {
          p.isSick = true;
          becameSick = true;
          p.bubble = 'sick';
          p.bubbleText = 'うぅ…ちょっとだるいかも…';
          p.bubbleTimer = 6;
          floatingTexts.push({
            id: uid('ft'),
            x: p.x,
            y: p.y - 34,
            text: '体調をくずした！くすりをあげよう',
            color: '#d4a6ff',
            life: 0,
            maxLife: 2.8,
          });
        }
      }
    } else {
      p.lowCleanSeconds = Math.max(0, p.lowCleanSeconds - dt * 0.5);
    }
  }

  // 3. Rolling care rank
  const instantCare =
    (p.hunger + p.mood + p.cleanliness + (100 - p.fatigue)) / 4 - (p.isSick ? 18 : 0);
  const blend = Math.min(1, dt * 0.03);
  p.careScore = clamp(p.careScore * (1 - blend) + instantCare * blend, 0, 100);
  p.careRank = computeCareRank(p.careScore);

  // 4. Animation & bubble timer
  p.animTimer += dt;
  const animInterval = p.activity === 'resting' ? 0.65 : p.activity === 'training' ? 0.28 : 0.42;
  if (p.animTimer >= animInterval) {
    p.animTimer = 0;
    p.animFrame = p.animFrame === 0 ? 1 : 0;
  }

  if (p.bubbleTimer > 0) {
    p.bubbleTimer = Math.max(0, p.bubbleTimer - dt);
    if (p.bubbleTimer === 0) {
      p.bubble = 'none';
      p.bubbleText = undefined;
    }
  }

  // 5. Movement
  const canMove =
    p.activity !== 'resting' && p.activity !== 'washing' && p.activity !== 'curing';
  if (canMove) {
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1.5) {
      const moveSpeed =
        p.activity === 'playing'
          ? 42
          : p.activity === 'petting'
            ? 56
            : p.activity === 'eating' || p.activity === 'training'
              ? 48
              : 24;
      const step = Math.min(dist, moveSpeed * dt);
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.5) {
        p.facing = dx < 0 ? 'left' : 'right';
      }
      if (p.activity === 'idle') {
        p.activity = 'walking';
      }
    } else if (p.activity === 'walking') {
      p.activity = 'idle';
      p.idleTimer = randRange(2.2, 5.0);
    }
  }

  // 6. Idle wandering
  if (p.activity === 'idle') {
    p.idleTimer -= dt;
    if (p.idleTimer <= 0) {
      p.targetX = randRange(RANCH_BOUNDS.minX + 12, RANCH_BOUNDS.maxX - 12);
      p.targetY = randRange(RANCH_BOUNDS.minY + 12, RANCH_BOUNDS.maxY - 12);
      p.activity = 'walking';
      p.idleTimer = randRange(2.5, 5.5);

      if (!isOfflineResume && p.bubble === 'none' && !p.isSick && Math.random() < 0.25) {
        const lines = PERSONALITY_META[p.personality].idleLines;
        p.bubble = 'sparkle';
        p.bubbleText = lines[Math.floor(Math.random() * lines.length)];
        p.bubbleTimer = 3.5;
      }
    }
  }

  // 7. Timed action progression
  if (isPartnerBusy(p) && p.actionDuration > 0) {
    const waitingForIntervention =
      p.activity === 'training' &&
      p.trainingIntervention?.active &&
      !p.trainingIntervention.resolved &&
      !isOfflineResume;

    if (!waitingForIntervention) {
      p.actionProgress += dt;
    }

    if (
      p.activity === 'training' &&
      p.trainingIntervention &&
      p.trainingIntervention.shouldTrigger &&
      !p.trainingIntervention.active &&
      !p.trainingIntervention.resolved &&
      p.actionProgress >= p.trainingIntervention.triggerProgress &&
      !isOfflineResume
    ) {
      p.trainingIntervention = {
        ...p.trainingIntervention,
        active: true,
      };
      interventionTriggered = true;
    }

    if (!isOfflineResume && Math.random() < dt * 2.2) {
      if (p.activity === 'resting') {
        particles.push({
          id: uid('pt'),
          x: p.x + 12,
          y: p.y - 20,
          vx: 4,
          vy: -12,
          color: '#fcfaf2',
          size: 3,
          life: 0,
          maxLife: 1.5,
          kind: 'zzz',
        });
      } else if (p.activity === 'washing') {
        particles.push({
          id: uid('pt'),
          x: p.x + randRange(-14, 14),
          y: p.y - randRange(4, 22),
          vx: randRange(-8, 8),
          vy: randRange(-18, -8),
          color: '#9ee8ff',
          size: 3,
          life: 0,
          maxLife: 1.1,
          kind: 'bubble',
        });
      } else if (p.activity === 'playing') {
        particles.push({
          id: uid('pt'),
          x: p.x + randRange(-12, 12),
          y: p.y - randRange(8, 22),
          vx: randRange(-14, 14),
          vy: randRange(-20, -10),
          color: '#ffd866',
          size: 3,
          life: 0,
          maxLife: 0.9,
          kind: 'square',
        });
      } else if (p.activity === 'training') {
        particles.push({
          id: uid('pt'),
          x: p.x + randRange(-10, 10),
          y: p.y - randRange(12, 22),
          vx: randRange(-16, 16),
          vy: randRange(-22, -10),
          color: '#8cdbff',
          size: 2,
          life: 0,
          maxLife: 0.8,
          kind: 'square',
        });
      }
    }

    if (p.actionProgress >= p.actionDuration) {
      const done = p.activity;
      completedAction = done;
      const cap = STAGE_META[p.stage].statCap;

      if (done === 'eating' && p.activeFeedId) {
        const feed = FEED_OPTION_MAP[p.activeFeedId];
        const isFav = p.favoriteFeed === feed.id;
        if (isFav) completedFavFeed = true;
        p.hunger = clamp(p.hunger + feed.hungerGain, 0, 100);
        const moodUp = feed.moodGain + (isFav ? 12 : 0);
        const bondUp = feed.bondGain + (isFav ? 6 : 0);
        p.mood = clamp(p.mood + moodUp, 0, 100);
        p.bond = clamp(p.bond + bondUp, 0, MAX_BOND);
        p.growthPoints += isFav ? 10 : 7;
        p.careScore = clamp(p.careScore + 4, 0, 100);

        const gainedLabels: string[] = [];
        for (const [k, amt] of Object.entries(feed.statBoost) as [StatKey, number][]) {
          const before = p.stats[k];
          p.stats[k] = clamp(before + amt, 0, cap);
          const diff = p.stats[k] - before;
          if (diff > 0) gainedLabels.push(`${STAT_LABELS[k]}+${diff}`);
        }

        p.bubble = isFav ? 'heart' : 'sparkle';
        p.bubbleText = isFav ? 'だいすきな味だー！最高！' : 'おいしかった！ごちそうさま♪';
        p.bubbleTimer = 4.5;

        const statText = gainedLabels.length > 0 ? ` ${gainedLabels.join(' ')}` : '';
        floatingTexts.push({
          id: uid('ft'),
          x: p.x,
          y: p.y - 128,
          text: isFav
            ? `大好物！おなか+${feed.hungerGain} 絆+${bondUp}${statText}`
            : `おなか+${feed.hungerGain} 絆+${bondUp}${statText}`,
          color: isFav ? '#ff96c5' : '#9be880',
          life: 0,
          maxLife: 2.6,
        });
      } else if (done === 'training' && p.activeTrainStat) {
        const statKey = p.activeTrainStat;
        const menu = TRAINING_MENU_MAP[statKey];
        const isDisliked = p.dislikedTraining === statKey;
        const gearLv = equipment[statKey] ?? 0;
        const choice = p.trainingIntervention?.choice ?? null;

        let mult = 1.0;
        if (isDisliked) mult *= 0.7;
        if (p.personality === 'hardworking') mult *= 1.1;
        if (p.mood >= 80) mult *= 1.1;
        if (choice === 'push') mult *= 1.45;
        if (choice === 'easy') mult *= 0.85;

        const rawGain = Math.max(1, Math.round((menu.baseGain + gearLv * 3) * mult));
        const before = p.stats[statKey];
        p.stats[statKey] = clamp(before + rawGain, 0, cap);
        const actualGain = p.stats[statKey] - before;

        let fatigueDelta = menu.fatigueCost;
        if (choice === 'push') fatigueDelta += 9;
        if (choice === 'easy') fatigueDelta = Math.max(6, fatigueDelta - 8);

        p.fatigue = clamp(p.fatigue + fatigueDelta, 0, 100);
        p.hunger = clamp(p.hunger - menu.hungerCost, 0, 100);
        p.cleanliness = clamp(p.cleanliness - menu.cleanCost, 0, 100);
        if (isDisliked) {
          p.mood = clamp(p.mood - 8, 0, 100);
        }
        const bondUp = 3;
        p.bond = clamp(p.bond + bondUp, 0, MAX_BOND);
        p.growthPoints += 16;

        p.bubble = isDisliked ? 'gloomy' : 'sparkle';
        p.bubbleText =
          actualGain === 0
            ? `今は${STAT_LABELS[statKey]}がいっぱいだよ！`
            : isDisliked
              ? `ふぅ…苦手だけどがんばったよ！`
              : `${STAT_LABELS[statKey]}が${actualGain}のびたよ！`;
        p.bubbleTimer = 4.5;

        floatingTexts.push({
          id: uid('ft'),
          x: p.x,
          y: p.y - 128,
          text:
            actualGain > 0
              ? `${STAT_LABELS[statKey]}+${actualGain} 疲労+${fatigueDelta} 絆+${bondUp}`
              : `${STAT_LABELS[statKey]}上限(${cap}) 絆+${bondUp}`,
          color: STAT_COLORS[statKey],
          life: 0,
          maxLife: 2.7,
        });
      } else if (done === 'playing' && p.activePlayId) {
        const play = PLAY_OPTION_MAP[p.activePlayId];
        const isFav = p.favoritePlay === play.id;
        const moodUp = play.moodGain + (isFav ? 10 : 0);
        const bondUp = play.bondGain + (isFav ? 7 : 0);
        p.mood = clamp(p.mood + moodUp, 0, 100);
        p.bond = clamp(p.bond + bondUp, 0, MAX_BOND);
        p.fatigue = clamp(p.fatigue + play.fatigueCost, 0, 100);
        p.cleanliness = clamp(p.cleanliness - play.cleanCost, 0, 100);
        p.growthPoints += isFav ? 12 : 9;
        p.careScore = clamp(p.careScore + 4, 0, 100);

        const gainedLabels: string[] = [];
        for (const [k, amt] of Object.entries(play.statBoost) as [StatKey, number][]) {
          const before = p.stats[k];
          p.stats[k] = clamp(before + amt, 0, cap);
          const diff = p.stats[k] - before;
          if (diff > 0) gainedLabels.push(`${STAT_LABELS[k]}+${diff}`);
        }

        p.bubble = 'heart';
        p.bubbleText = isFav ? 'これがいちばん楽しい〜！' : 'すっごく楽しかったよ！';
        p.bubbleTimer = 4.5;

        const statText = gainedLabels.length > 0 ? ` ${gainedLabels.join(' ')}` : '';
        floatingTexts.push({
          id: uid('ft'),
          x: p.x,
          y: p.y - 128,
          text: isFav
            ? `お気に入り！機嫌+${moodUp} 絆+${bondUp}${statText}`
            : `機嫌+${moodUp} 絆+${bondUp}${statText}`,
          color: '#ffd866',
          life: 0,
          maxLife: 2.7,
        });
      } else if (done === 'washing') {
        p.cleanliness = clamp(p.cleanliness + 65, 0, 100);
        p.lowCleanSeconds = 0;
        p.mood = clamp(p.mood + 6, 0, 100);
        p.bond = clamp(p.bond + 3, 0, MAX_BOND);
        p.growthPoints += 6;
        p.careScore = clamp(p.careScore + 5, 0, 100);

        p.bubble = 'sparkle';
        p.bubbleText = 'ぴかぴかサッパリ〜♪';
        p.bubbleTimer = 4.2;

        floatingTexts.push({
          id: uid('ft'),
          x: p.x,
          y: p.y - 128,
          text: 'ぴかぴか！清潔+65 絆+3',
          color: '#8ee8ff',
          life: 0,
          maxLife: 2.5,
        });
      } else if (done === 'curing') {
        p.isSick = false;
        p.lowCleanSeconds = 0;
        p.cleanliness = clamp(p.cleanliness + 25, 0, 100);
        p.mood = clamp(p.mood + 14, 0, 100);
        p.bond = clamp(p.bond + 5, 0, MAX_BOND);
        p.careScore = clamp(p.careScore + 6, 0, 100);

        p.memories = [
          ...p.memories,
          {
            id: uid('mem'),
            dateLabel: formatTodayLabel(),
            season,
            day,
            title: '病気から元気に回復！',
            detail: `やさしい看病とくすりのおかげで、${p.name}がすっかり元気になった！`,
            category: 'cure',
            partnerName: p.name,
          },
        ];

        p.bubble = 'heart';
        p.bubbleText = 'ありがとう！すっかり元気になったよ！';
        p.bubbleTimer = 4.8;

        floatingTexts.push({
          id: uid('ft'),
          x: p.x,
          y: p.y - 128,
          text: '病気がなおった！絆+5',
          color: '#7ef09c',
          life: 0,
          maxLife: 2.8,
        });
      } else if (done === 'resting') {
        const recover = Math.min(p.fatigue, 68);
        p.fatigue = clamp(p.fatigue - 68, 0, 100);
        p.mood = clamp(p.mood + 10, 0, 100);
        p.bond = clamp(p.bond + 2, 0, MAX_BOND);
        p.growthPoints += 5;
        p.careScore = clamp(p.careScore + 3, 0, 100);

        p.bubble = 'sparkle';
        p.bubbleText = 'ぐっすり眠れたよ！元気いっぱい！';
        p.bubbleTimer = 4.5;

        floatingTexts.push({
          id: uid('ft'),
          x: p.x,
          y: p.y - 128,
          text: `すっきり！疲労-${Math.round(recover)} 機嫌+10`,
          color: '#8ef0c0',
          life: 0,
          maxLife: 2.6,
        });
      }

      p.careRank = computeCareRank(p.careScore);
      p.activity = 'idle';
      p.activeFeedId = null;
      p.activeTrainStat = null;
      p.activePlayId = null;
      p.trainingIntervention = null;
      p.actionProgress = 0;
      p.actionDuration = 0;
      p.idleTimer = 1.6;

      const upgraded = checkGrowthUpgrade(p, season, day);
      p = upgraded.partner;
      growthEvent = upgraded.growthEvent;
    }
  }

  return {
    partner: p,
    floatingTexts,
    particles,
    completedAction,
    completedFavFeed,
    growthEvent,
    becameSick,
    interventionTriggered,
  };
}
