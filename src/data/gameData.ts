import type {
  AchievementId,
  ActiveUpheaval,
  BaseSpeciesId,
  DexRecord,
  ElementAttr,
  FameUnlockId,
  FeedId,
  HybridSpeciesId,
  LeagueTier,
  LeagueType,
  Monster,
  PersonalityId,
  RetiredMonster,
  SeasonOfYear,
  ShopTier,
  SpeciesId,
  SpeechCategory,
  StatKey,
  ThemeTopicId,
  TournamentContestant,
  TraitId,
  TrendId,
  UpheavalKind,
  VisitorMonster,
} from '../types/game';
import type { PixelIconKey } from './sprites';

export const SEASON_DURATION_SECONDS = 180; // 3 minutes at 1x speed
export const INITIAL_GOLD = 300;
export const NG_PLUS_GOLD_BONUS = 500;
export const BASE_MAX_RANCH_MONSTERS = 6;
export const EXPANDED_MAX_RANCH_MONSTERS = 8;

// Balance-tuned economy:
// - BREED_COST = 250G (half of Regular League 1st prize 500G)
// - UPKEEP_PER_MONSTER = 35G (sustainable when competing; drains funds if idling)
// - 8-12 season career yields comfortable funds for 2-3 breedings
export const BREED_COST = 250;
export const VISITOR_BREED_COST = 350;
export const EGG_SHOP_PRICE = 250;
export const RARE_HYBRID_SHOP_PRICE = 380;
export const GRAND_PRIX_SEASON = 40; // 10 years (40 seasons)

// Species-specific prices for the always-available basic monster shop
export const BASIC_SHOP_PRICES: Record<BaseSpeciesId, number> = {
  mocorin: 180,
  shizukun: 190,
  hinokon: 200,
  raipii: 200,
  fukuron: 210,
  gaodon: 220,
  kabutos: 220,
  morikuma: 230,
};

export function getShopPrice(species: SpeciesId, tier: ShopTier): number {
  if (tier === 'rare_hybrid') return RARE_HYBRID_SHOP_PRICE;
  if (tier === 'shiny_egg') return EGG_SHOP_PRICE;
  return BASIC_SHOP_PRICES[species as BaseSpeciesId] ?? 200;
}

export const UPKEEP_PER_MONSTER = 35;
export const SUBSIDY_AMOUNT = 100;
export const SUBSIDY_MAX_SEASON = 4; // First 4 seasons (Year 1)

export const RANCH_WIDTH = 320;
export const RANCH_HEIGHT = 200;

export const PASTURE_BOUNDS = {
  minX: 30,
  maxX: 290,
  minY: 56,
  maxY: 168,
};

export const FEED_TROUGH_POS = { x: 74, y: 74 };
export const TRAIN_POST_POS = { x: 246, y: 76 };

// === FAME UNLOCKS (5段階連鎖アンロック) ===
export interface FameUnlockDef {
  id: FameUnlockId;
  threshold: number;
  title: string;
  description: string;
}

export const FAME_UNLOCKS: FameUnlockDef[] = [
  {
    id: 'egg_shop',
    threshold: 10,
    title: '卵ショップ（上位商品）',
    description:
      'ショップに色違いの可能性のある特別たまごやレアな混合種が並びます',
  },
  {
    id: 'training_facility',
    threshold: 25,
    title: '訓練施設の強化',
    description: 'すべての訓練でパラメータ上昇量が常時+2アップします',
  },
  {
    id: 'visitor_breeding',
    threshold: 45,
    title: '来訪者の配合',
    description: '1シーズンに1回、外部の強いモンスターと配合できます',
  },
  {
    id: 'upper_league',
    threshold: 70,
    title: '上位リーグ',
    description: '通常・テーマ大会に強敵＆高賞金の上位級が解放されます',
  },
  {
    id: 'ranch_expansion',
    threshold: 100,
    title: '牧場の拡張',
    description: '飼育できるモンスターの上限が6体から8体に増えます',
  },
];

export function isFameUnlocked(fame: number, id: FameUnlockId): boolean {
  const def = FAME_UNLOCKS.find((u) => u.id === id);
  return def ? fame >= def.threshold : false;
}

export function getMaxRanchMonsters(fame: number): number {
  return isFameUnlocked(fame, 'ranch_expansion')
    ? EXPANDED_MAX_RANCH_MONSTERS
    : BASE_MAX_RANCH_MONSTERS;
}

export function getFameGainForRank(
  rank: number,
  tier: LeagueTier,
  isGrandPrix: boolean,
  activeUpheaval?: ActiveUpheaval | null
): number {
  if (rank > 3) return 0;
  const base =
    tier === 'upper' || isGrandPrix
      ? rank === 1
        ? 20
        : rank === 2
          ? 12
          : 7
      : rank === 1
        ? 12
        : rank === 2
          ? 7
          : 4;
  const heatBonus = activeUpheaval?.kind === 'heatwave_fatigue' ? 3 : 0;
  return base + heatBonus;
}

// === ACHIEVEMENTS (10種) ===
export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
}

export const ACHIEVEMENT_LIST: AchievementDef[] = [
  {
    id: 'first_win',
    title: '初優勝',
    description: 'いずれかの大会で初めて1位に輝く',
  },
  {
    id: 'shiny_born',
    title: '奇跡の色違い',
    description: '色違いのモンスターを牧場に迎える（または誕生させる）',
  },
  {
    id: 'hybrid_born',
    title: '新たなる血統',
    description: '配合で混合種のモンスターを誕生させる',
  },
  {
    id: 'gen_3',
    title: '3世代到達',
    description: '配合を重ねて第3世代以上のモンスターを誕生させる',
  },
  {
    id: 'specialist_win',
    title: '1点特化優勝',
    description: '1つの能力が他4つの平均の1.5倍以上の個体で優勝する',
  },
  {
    id: 'underdog_podium',
    title: '最弱入賞',
    description: '出場5体中で基礎評価最下位の個体で3位以内に入賞する',
  },
  {
    id: 'ten_wins',
    title: '大会10勝',
    description: '大会で通算10回の優勝を達成する',
  },
  {
    id: 'ten_retirees',
    title: '引退10体',
    description: '通算10体のモンスターの引退を見送る',
  },
  {
    id: 'dex_half',
    title: '図鑑50%達成',
    description: '図鑑の達成率が50%以上に到達する',
  },
  {
    id: 'grand_prix_clear',
    title: '牧場マスター',
    description: '第40シーズン（10年）の特別大会「牧場グランプリ」に到達する',
  },
];

export const ACHIEVEMENT_META: Record<AchievementId, AchievementDef> =
  ACHIEVEMENT_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<AchievementId, AchievementDef>
  );

export const STAT_LIST: {
  key: StatKey;
  label: string;
  shortLabel: string;
  color: string;
}[] = [
  { key: 'speed', label: '速さ', shortLabel: '速', color: '#58b878' },
  { key: 'power', label: '力', shortLabel: '力', color: '#de6249' },
  { key: 'wisdom', label: '賢さ', shortLabel: '賢', color: '#4da6b8' },
  { key: 'looks', label: '見た目', shortLabel: '見', color: '#e3a63b' },
  { key: 'toughness', label: '丈夫さ', shortLabel: '丈', color: '#8f9e4d' },
];

export const ELEMENT_LABELS: Record<ElementAttr, string> = {
  fire: '火',
  water: '水',
  grass: '草',
  thunder: '雷',
  earth: '土',
};

export const ALL_ELEMENTS: ElementAttr[] = [
  'fire',
  'water',
  'grass',
  'thunder',
  'earth',
];

export const BASE_SPECIES_LIST: BaseSpeciesId[] = [
  'mocorin',
  'gaodon',
  'fukuron',
  'kabutos',
  'shizukun',
  'hinokon',
  'raipii',
  'morikuma',
];

export const HYBRID_SPECIES_LIST: HybridSpeciesId[] = [
  'mocodon',
  'fuwakuron',
  'mokobuto',
  'gaokuron',
  'gaobuto',
  'fukubuto',
  'yukemurin',
  'hasurin',
  'raishizu',
  'dorogame',
];

export const ALL_SPECIES_LIST: SpeciesId[] = [
  ...BASE_SPECIES_LIST,
  ...HYBRID_SPECIES_LIST,
];

// === SEASONS (春・夏・秋・冬) + 5属性ローテーション ===
export interface SeasonOfYearMeta {
  id: SeasonOfYear;
  label: string;
  favoredAttr: ElementAttr;
  color: string;
  feedMultipliers: Record<FeedId, number>;
  priceHint: string;
}

export const SEASON_OF_YEAR_ORDER: SeasonOfYear[] = [
  'spring',
  'summer',
  'autumn',
  'winter',
];

const FAVORED_ATTR_ROTATION: ElementAttr[] = [
  'grass',
  'fire',
  'water',
  'thunder',
  'earth',
];

export const SEASON_OF_YEAR_META: Record<SeasonOfYear, SeasonOfYearMeta> = {
  spring: {
    id: 'spring',
    label: '春',
    favoredAttr: 'grass',
    color: '#8fd973',
    feedMultipliers: { crisp_grass: 0.7, power_meat: 1.1, spark_berry: 1.2 },
    priceHint: '草が旬で30%引き',
  },
  summer: {
    id: 'summer',
    label: '夏',
    favoredAttr: 'fire',
    color: '#f08a4b',
    feedMultipliers: { crisp_grass: 1.2, power_meat: 0.7, spark_berry: 1.0 },
    priceHint: 'パワー肉が30%引き',
  },
  autumn: {
    id: 'autumn',
    label: '秋',
    favoredAttr: 'thunder',
    color: '#e6b84c',
    feedMultipliers: { crisp_grass: 1.1, power_meat: 1.2, spark_berry: 0.7 },
    priceHint: '木の実が旬で30%引き',
  },
  winter: {
    id: 'winter',
    label: '冬',
    favoredAttr: 'earth',
    color: '#9ec4d9',
    feedMultipliers: { crisp_grass: 1.3, power_meat: 1.15, spark_berry: 1.3 },
    priceHint: '冬期のため餌全般が高め',
  },
};

export function getSeasonOfYear(seasonNumber: number): SeasonOfYearMeta {
  const seasonIdx = Math.max(0, (seasonNumber - 1) % 4);
  const attrIdx = Math.max(0, (seasonNumber - 1) % FAVORED_ATTR_ROTATION.length);
  const baseMeta = SEASON_OF_YEAR_META[SEASON_OF_YEAR_ORDER[seasonIdx]];
  return {
    ...baseMeta,
    favoredAttr: FAVORED_ATTR_ROTATION[attrIdx],
  };
}

export const SEASON_EVENTS: Record<SeasonOfYear, string[]> = {
  spring: [
    'やわらかな春風が牧場を吹き抜け、新芽の香りにモンスターたちが目を輝かせています。',
    '花びらが柵のまわりを舞う季節。シャキシャキ草が豊作でいつもより安く手に入ります。',
    '雪解け水が小川を潤し、牧場全体がぽかぽかと心地よい春の陽気に包まれました。',
    '渡り鳥が牧場の上空を横切り、モンスターたちも春の大会へ向けて張り切っています。',
  ],
  summer: [
    'まぶしい入道雲が牧場の空に広がりました。栄養満点のパワー肉がお買い得の季節です。',
    '元気な蝉の声がひびく夏到来！太陽の光を浴びてモンスターたちの闘志も燃えています。',
    '夕立のあとの草地から涼しい風が流れ、牧場は夏の熱気と活気にあふれています。',
    '夏祭りの太鼓が遠くから聞こえてきます。夏の大会に向けてしっかり体を鍛えましょう。',
  ],
  autumn: [
    '牧場の木々が黄金色に染まる秋。甘いひらめき木の実が旬を迎え、お買い得になっています。',
    '澄み渡った高い空の下、涼しい風が吹き抜けて訓練にも散歩にも絶好の季節です。',
    '実りの秋が訪れました。落ち葉を踏みしめながらモンスターたちが軽やかに駆け回っています。',
    '夕焼けが牧場の柵を赤く染める秋の午後。今期の大会も白熱した勝負になりそうです。',
  ],
  winter: [
    '凛と澄んだ冬の空気が牧場を包みました。餌の相場は高めですが、冬を越えた個体は強くなります。',
    '白い息を弾ませながらモンスターたちが元気に散歩しています。こまめな休養も大切に。',
    '牧場の屋根にうっすら霜が降りる季節。寒い冬こそ計画的な資金繰りが鍵になります。',
    '星空がひときわ澄んで見える冬の夜。次の世代を見据えた配合の作戦を練りましょう。',
  ],
};

export function pickSeasonEventText(seasonNumber: number): string {
  const seasonMeta = getSeasonOfYear(seasonNumber);
  const pool = SEASON_EVENTS[seasonMeta.id];
  const idx = Math.floor((seasonNumber - 1) / 4) % pool.length;
  return `${pool[idx]}（今期の有利属性：${ELEMENT_LABELS[seasonMeta.favoredAttr]}）`;
}

// === THEME LEAGUE TOPICS (6種) ===
export interface ThemeTopicMeta {
  id: ThemeTopicId;
  label: string;
  focusStat?: StatKey;
  description: string;
}

export const THEME_TOPIC_LIST: ThemeTopicMeta[] = [
  {
    id: 'speed',
    label: '速さ特化',
    focusStat: 'speed',
    description: '「速さ」の比重が大きく評価されるレース大会',
  },
  {
    id: 'power',
    label: '力特化',
    focusStat: 'power',
    description: '「力」の比重が大きく評価される力比べ大会',
  },
  {
    id: 'wisdom',
    label: '賢さ特化',
    focusStat: 'wisdom',
    description: '「賢さ」の比重が大きく評価される知恵比べ大会',
  },
  {
    id: 'looks',
    label: '見た目審査',
    focusStat: 'looks',
    description: '「見た目」の美しさが大きく評価される品評会',
  },
  {
    id: 'toughness',
    label: '丈夫さ勝負',
    focusStat: 'toughness',
    description: '「丈夫さ」が大きく評価される耐久大会',
  },
  {
    id: 'attribute',
    label: '属性限定',
    description: 'その季節の有利属性をもつ個体だけが出場できる限定戦',
  },
];

export const THEME_TOPIC_META: Record<ThemeTopicId, ThemeTopicMeta> =
  THEME_TOPIC_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ThemeTopicId, ThemeTopicMeta>
  );

export function pickRandomTheme(exclude?: ThemeTopicId): ThemeTopicId {
  const pool = THEME_TOPIC_LIST.map((t) => t.id).filter((id) => id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getThemeDisplayLabel(
  themeId: ThemeTopicId,
  seasonNumber: number
): string {
  const meta = THEME_TOPIC_META[themeId];
  if (themeId === 'attribute') {
    const seasonInfo = getSeasonOfYear(seasonNumber);
    return `属性限定（${ELEMENT_LABELS[seasonInfo.favoredAttr]}属性）`;
  }
  return meta.label;
}

// === TRENDS (8種) ===
export interface TrendMeta {
  id: TrendId;
  label: string;
  boostedTheme?: ThemeTopicId;
  boostedStat?: StatKey;
  regularPrizeBonus?: boolean;
  themePrizeBonus?: boolean;
  description: string;
}

export const TREND_LIST: TrendMeta[] = [
  {
    id: 'looks_boom',
    label: '見た目重視の流行',
    boostedTheme: 'looks',
    boostedStat: 'looks',
    description: '見た目審査の賞金+40%・見た目の高いNPCが強化',
  },
  {
    id: 'speed_boom',
    label: 'スピード勝負の流行',
    boostedTheme: 'speed',
    boostedStat: 'speed',
    description: '速さ特化の賞金+40%・速さの高いNPCが強化',
  },
  {
    id: 'power_boom',
    label: 'パワー重視の流行',
    boostedTheme: 'power',
    boostedStat: 'power',
    description: '力特化の賞金+40%・力の高いNPCが強化',
  },
  {
    id: 'wisdom_boom',
    label: '知性派の流行',
    boostedTheme: 'wisdom',
    boostedStat: 'wisdom',
    description: '賢さ特化の賞金+40%・賢さの高いNPCが強化',
  },
  {
    id: 'toughness_boom',
    label: 'タフネス重視の流行',
    boostedTheme: 'toughness',
    boostedStat: 'toughness',
    description: '丈夫さ勝負の賞金+40%・丈夫さの高いNPCが強化',
  },
  {
    id: 'attr_boom',
    label: '属性相性の流行',
    boostedTheme: 'attribute',
    description: '属性限定の賞金+40%・有利属性のNPCが強化',
  },
  {
    id: 'hybrid_boom',
    label: '混合種ブーム',
    themePrizeBonus: true,
    description: 'テーマ大会の賞金+25%・混合種NPCが多く参戦',
  },
  {
    id: 'allround_boom',
    label: '総合力ブーム',
    regularPrizeBonus: true,
    description: '通常大会の賞金+25%・バランス型NPCが強化',
  },
];

export const TREND_META: Record<TrendId, TrendMeta> = TREND_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TrendId, TrendMeta>
);

export function pickRandomTrend(exclude?: TrendId): TrendId {
  const pool = TREND_LIST.map((t) => t.id).filter((id) => id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

// === GREAT UPHEAVALS (6種) ===
export function rollUpheaval(seasonNumber: number): ActiveUpheaval {
  const kinds: UpheavalKind[] = [
    'attr_ban',
    'feed_surge',
    'training_boom',
    'harvest_festival',
    'prize_festival',
    'heatwave_fatigue',
  ];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  if (kind === 'attr_ban') {
    const favored = getSeasonOfYear(seasonNumber).favoredAttr;
    const candidates = ALL_ELEMENTS.filter((a) => a !== favored);
    const bannedAttribute =
      candidates[Math.floor(Math.random() * candidates.length)];
    return { kind, bannedAttribute };
  }
  return { kind };
}

export function getNextUpheavalSeason(fromSeason: number): number {
  return fromSeason + 7 + Math.floor(Math.random() * 3);
}

export function isPositiveUpheaval(upheaval: ActiveUpheaval | null): boolean {
  if (!upheaval) return false;
  return (
    upheaval.kind === 'training_boom' ||
    upheaval.kind === 'harvest_festival' ||
    upheaval.kind === 'prize_festival'
  );
}

export function getUpheavalLabel(upheaval: ActiveUpheaval): {
  title: string;
  detail: string;
} {
  switch (upheaval.kind) {
    case 'attr_ban': {
      const attrName = upheaval.bannedAttribute
        ? ELEMENT_LABELS[upheaval.bannedAttribute]
        : '特定';
      return {
        title: `${attrName}属性の出場制限`,
        detail: `今シーズンのみ${attrName}属性の個体は大会に出場できません`,
      };
    }
    case 'feed_surge':
      return {
        title: '餌価格の高騰',
        detail: '今シーズンのみ、すべての餌価格が50%値上がりしています',
      };
    case 'training_boom':
      return {
        title: '訓練ブーム到来',
        detail: '今シーズンのみ、訓練の進行が速くなり成長量も+2アップ！',
      };
    case 'harvest_festival':
      return {
        title: '大豊作フェア',
        detail: '今シーズンのみ、すべての餌価格が40%引きになっています！',
      };
    case 'prize_festival':
      return {
        title: '牧場大感謝祭',
        detail: '今シーズンのみ、すべての大会賞金が40%増額されます！',
      };
    case 'heatwave_fatigue':
      return {
        title: '猛暑と熱気',
        detail: '今シーズンのみ訓練の疲労が+25%増える代わりに大会入賞で名声+3！',
      };
  }
}

// === SPECIES METADATA (基本種8種 + 混合種10種 = 18種) ===
export interface SpeciesMetaEntry {
  name: string;
  attribute: ElementAttr;
  secondaryAttribute?: ElementAttr;
  isHybrid: boolean;
  baseStats: Record<StatKey, number>;
  description: string;
}

export const SPECIES_META: Record<SpeciesId, SpeciesMetaEntry> = {
  // --- 基本種 8種 (火2・草2・雷2・水1・土1) ---
  mocorin: {
    name: 'モコリン',
    attribute: 'grass',
    isHybrid: false,
    baseStats: { speed: 16, power: 10, wisdom: 12, looks: 18, toughness: 12 },
    description: 'ふわふわの毛並みと軽やかな足取りが自慢の草原獣。',
  },
  gaodon: {
    name: 'ガオドン',
    attribute: 'fire',
    isHybrid: false,
    baseStats: { speed: 12, power: 19, wisdom: 10, looks: 11, toughness: 16 },
    description: '小さな体でも力持ちで頼もしい炎竜の子ども。',
  },
  fukuron: {
    name: 'フクロン',
    attribute: 'thunder',
    isHybrid: false,
    baseStats: { speed: 15, power: 10, wisdom: 19, looks: 14, toughness: 10 },
    description: '静電気をまとった羽でひらめきを呼ぶ知性派フクロウ獣。',
  },
  kabutos: {
    name: 'カブトス',
    attribute: 'earth',
    isHybrid: false,
    baseStats: { speed: 9, power: 16, wisdom: 11, looks: 12, toughness: 20 },
    description: '硬い甲羅でどんな衝撃もはね返す大地の堅実派。',
  },
  shizukun: {
    name: 'シズクン',
    attribute: 'water',
    isHybrid: false,
    baseStats: { speed: 14, power: 10, wisdom: 16, looks: 17, toughness: 12 },
    description: '透き通るしずくの体をもつ愛らしく賢い水辺の妖精獣。',
  },
  hinokon: {
    name: 'ヒノコン',
    attribute: 'fire',
    isHybrid: false,
    baseStats: { speed: 18, power: 14, wisdom: 12, looks: 15, toughness: 10 },
    description: '燃える尻尾を揺らして風のように駆ける陽気な炎狐。',
  },
  raipii: {
    name: 'ライピィ',
    attribute: 'thunder',
    isHybrid: false,
    baseStats: { speed: 19, power: 11, wisdom: 14, looks: 16, toughness: 9 },
    description: 'ほっぺに電気をためて跳ね回るすばしっこい雷小獣。',
  },
  morikuma: {
    name: 'モリクマ',
    attribute: 'grass',
    isHybrid: false,
    baseStats: { speed: 9, power: 18, wisdom: 11, looks: 12, toughness: 19 },
    description: '頭に若葉を生やした力強く温厚な森の守り熊。',
  },

  // --- 混合種 10種 (5属性の全ペア 10通りに対応) ---
  mocodon: {
    name: 'モコドン',
    attribute: 'grass',
    secondaryAttribute: 'fire',
    isHybrid: true,
    baseStats: { speed: 16, power: 17, wisdom: 11, looks: 16, toughness: 15 },
    description: '炎のたてがみと柔らかな毛並みを併せ持つ草×火の混合種。',
  },
  fuwakuron: {
    name: 'フワクロン',
    attribute: 'grass',
    secondaryAttribute: 'thunder',
    isHybrid: true,
    baseStats: { speed: 17, power: 10, wisdom: 18, looks: 18, toughness: 11 },
    description: '雲のような羽毛に雷光を宿し軽やかに舞う草×雷の混合種。',
  },
  mokobuto: {
    name: 'モコブト',
    attribute: 'grass',
    secondaryAttribute: 'earth',
    isHybrid: true,
    baseStats: { speed: 14, power: 14, wisdom: 12, looks: 17, toughness: 18 },
    description: '硬い甲羅の下にふわふわの毛を隠した愛嬌ある草×土の混合種。',
  },
  gaokuron: {
    name: 'ガオクロン',
    attribute: 'fire',
    secondaryAttribute: 'thunder',
    isHybrid: true,
    baseStats: { speed: 16, power: 17, wisdom: 17, looks: 14, toughness: 12 },
    description: '雷の翼と竜の闘志を宿す疾風の火×雷の混合種。',
  },
  gaobuto: {
    name: 'ガオブト',
    attribute: 'fire',
    secondaryAttribute: 'earth',
    isHybrid: true,
    baseStats: { speed: 11, power: 19, wisdom: 10, looks: 12, toughness: 20 },
    description: '溶岩色の重装甲をまとった豪腕の火×土の混合種。',
  },
  fukubuto: {
    name: 'フクブト',
    attribute: 'thunder',
    secondaryAttribute: 'earth',
    isHybrid: true,
    baseStats: { speed: 12, power: 14, wisdom: 18, looks: 14, toughness: 18 },
    description: '堅固な殻に雷の叡智を秘めた賢者のような雷×土の混合種。',
  },
  yukemurin: {
    name: 'ユケムリン',
    attribute: 'fire',
    secondaryAttribute: 'water',
    isHybrid: true,
    baseStats: { speed: 15, power: 15, wisdom: 15, looks: 17, toughness: 13 },
    description: 'ほかほかの湯気をまとう癒やし系にして器用な火×水の混合種。',
  },
  hasurin: {
    name: 'ハスリン',
    attribute: 'grass',
    secondaryAttribute: 'water',
    isHybrid: true,
    baseStats: { speed: 14, power: 11, wisdom: 16, looks: 20, toughness: 14 },
    description: '頭に瑞々しい蓮の葉を咲かせた気品あふれる草×水の混合種。',
  },
  raishizu: {
    name: 'ライシズ',
    attribute: 'thunder',
    secondaryAttribute: 'water',
    isHybrid: true,
    baseStats: { speed: 19, power: 11, wisdom: 18, looks: 16, toughness: 11 },
    description: 'しずくの中で稲妻がきらめく神速の雷×水の混合種。',
  },
  dorogame: {
    name: 'ドロガメ',
    attribute: 'earth',
    secondaryAttribute: 'water',
    isHybrid: true,
    baseStats: { speed: 10, power: 16, wisdom: 15, looks: 13, toughness: 21 },
    description: '水辺の泥と岩の甲羅で鉄壁の守りを誇る土×水の混合種。',
  },
};

export function speciesHasAttribute(
  species: SpeciesId,
  attr: ElementAttr
): boolean {
  const meta = SPECIES_META[species];
  return meta.attribute === attr || meta.secondaryAttribute === attr;
}

export function isMonsterBannedByUpheaval(
  monster: Monster,
  upheaval: ActiveUpheaval | null
): boolean {
  if (!upheaval || upheaval.kind !== 'attr_ban' || !upheaval.bannedAttribute) {
    return false;
  }
  return speciesHasAttribute(monster.species, upheaval.bannedAttribute);
}

// All 10 attribute pairs (C(5,2) = 10)
const HYBRID_PAIR_TABLE: Record<string, HybridSpeciesId> = {
  'fire+grass': 'mocodon',
  'grass+thunder': 'fuwakuron',
  'earth+grass': 'mokobuto',
  'fire+thunder': 'gaokuron',
  'earth+fire': 'gaobuto',
  'earth+thunder': 'fukubuto',
  'fire+water': 'yukemurin',
  'grass+water': 'hasurin',
  'thunder+water': 'raishizu',
  'earth+water': 'dorogame',
};

export function lookupHybridSpecies(
  a: ElementAttr,
  b: ElementAttr
): HybridSpeciesId | null {
  if (a === b) return null;
  const key = [a, b].sort().join('+');
  return HYBRID_PAIR_TABLE[key] ?? null;
}

export function resolveOffspringSpeciesCandidates(
  speciesA: SpeciesId,
  speciesB: SpeciesId
): { species: SpeciesId; note: string }[] {
  if (speciesA === speciesB) {
    return [{ species: speciesA, note: '両親と同種' }];
  }
  const metaA = SPECIES_META[speciesA];
  const metaB = SPECIES_META[speciesB];
  const hybrid = lookupHybridSpecies(metaA.attribute, metaB.attribute);
  if (hybrid) {
    return [
      {
        species: hybrid,
        note: `混合種（${ELEMENT_LABELS[metaA.attribute]}×${ELEMENT_LABELS[metaB.attribute]}）`,
      },
    ];
  }
  return [
    { species: speciesA, note: '親1の種' },
    { species: speciesB, note: '親2の種' },
  ];
}

export const PERSONALITY_META: Record<
  PersonalityId,
  {
    label: string;
    summary: string;
    walkSpeedMul: number;
    pauseMul: number;
    trainGainBonus: number;
    restRecoveryMul: number;
    hungerRateMul: number;
    feedBonus: number;
  }
> = {
  hardworking: {
    label: 'がんばり屋',
    summary: '訓練の成果が出やすい',
    walkSpeedMul: 1.15,
    pauseMul: 0.85,
    trainGainBonus: 1,
    restRecoveryMul: 1.0,
    hungerRateMul: 1.05,
    feedBonus: 0,
  },
  relaxed: {
    label: 'のんびり',
    summary: '休養での疲れ回復が早い',
    walkSpeedMul: 0.8,
    pauseMul: 1.35,
    trainGainBonus: 0,
    restRecoveryMul: 1.3,
    hungerRateMul: 0.9,
    feedBonus: 0,
  },
  whimsical: {
    label: 'きまぐれ',
    summary: 'ときどき大きく伸びる',
    walkSpeedMul: 1.05,
    pauseMul: 0.9,
    trainGainBonus: 0,
    restRecoveryMul: 1.0,
    hungerRateMul: 1.0,
    feedBonus: 0,
  },
  glutton: {
    label: 'くいしんぼう',
    summary: '餌やりでよく育つ',
    walkSpeedMul: 0.95,
    pauseMul: 1.0,
    trainGainBonus: 0,
    restRecoveryMul: 1.0,
    hungerRateMul: 1.18,
    feedBonus: 1,
  },
  calm: {
    label: 'おだやか',
    summary: '機嫌が安定しやすい',
    walkSpeedMul: 0.9,
    pauseMul: 1.15,
    trainGainBonus: 0,
    restRecoveryMul: 1.1,
    hungerRateMul: 0.95,
    feedBonus: 0,
  },
};

// === TRAITS (20種) ===
export interface TraitMetaEntry {
  id: TraitId;
  label: string;
  effectText: string;
}

export const TRAIT_LIST: TraitMetaEntry[] = [
  { id: 'big_eater', label: '大食い', effectText: '餌の伸び+1／空腹が少し早い' },
  { id: 'night_owl', label: '夜型', effectText: '賢さ訓練+1／休養回復やや遅い' },
  { id: 'glass_legs', label: 'ガラスの脚', effectText: '速さ訓練+2／訓練の疲労やや増' },
  { id: 'tenacious', label: 'ねばり強い', effectText: '訓練の疲労軽減／丈夫さ訓練+1' },
  { id: 'early_bloomer', label: '早熟', effectText: '全訓練で追加成長しやすい' },
  { id: 'showstopper', label: '華がある', effectText: '見た目成長+1／機嫌が下がりにくい' },
  { id: 'iron_will', label: '負けず嫌い', effectText: '力訓練+1／大会で底力(+4)' },
  { id: 'carefree', label: 'マイペース', effectText: '休養回復+20%／機嫌安定' },
  { id: 'swift_step', label: '俊足', effectText: '速さ訓練+1／牧場での移動が速い' },
  { id: 'herculean', label: '怪力自慢', effectText: '力訓練+2／訓練で少し腹が減る' },
  { id: 'bookworm', label: '知的好奇心', effectText: '賢さ訓練+2／訓練スピード+10%' },
  { id: 'photogenic', label: 'モデル気質', effectText: '見た目訓練+2／機嫌が上がりやすい' },
  { id: 'iron_hide', label: '頑丈ボディ', effectText: '丈夫さ訓練+2／訓練疲労を軽減' },
  { id: 'small_appetite', label: '小食', effectText: '空腹の進み-25%／休養回復ややUP' },
  { id: 'cheerful', label: '楽天家', effectText: '機嫌が下がりにくく自然回復UP' },
  { id: 'moody', label: '気分屋', effectText: '好調時の訓練で大成長／不調時は波あり' },
  { id: 'workaholic', label: '練習の虫', effectText: '訓練スピード+22%／疲労やや増' },
  { id: 'nap_lover', label: '昼寝好き', effectText: '休養回復+35%／休養で機嫌も回復' },
  { id: 'stage_star', label: '本番強い', effectText: '大会スコア+5／訓練後の機嫌UP' },
  { id: 'gourmet', label: 'グルメ', effectText: '餌で機嫌+8＆能力さらに+1' },
];

export const TRAIT_META: Record<TraitId, TraitMetaEntry> = TRAIT_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TraitId, TraitMetaEntry>
);

// === SPEECH BUBBLE LINES (6状態 × 各12種 = 72種) ===
export const SPEECH_LINES: Record<SpeechCategory, string[]> = {
  walking: [
    'てくてく…',
    'いい風だなあ',
    'あっちも気になる',
    '牧場パトロール中',
    'お花みーつけた',
    'きょうもいい天気',
    'のんびり歩こう',
    'お散歩たのしい！',
    '草がやわらかいね',
    'ふふーん♪',
    'みんな元気かな',
    'こっちは何がある？',
  ],
  eating: [
    'もぐもぐ…うまい！',
    'シャキシャキ！',
    'おかわりほしいな',
    'ほっぺが落ちそう',
    'じゅわ〜っと最高！',
    'ごちそうさま♪',
    '力がわいてきた！',
    'これ大好物なんだ',
    'よく噛んで食べよう',
    'お腹いっぱい幸せ',
    'いい香りだなあ',
    'むしゃむしゃ！',
  ],
  training: [
    'せーの、ファイト！',
    'もっと強くなるぞ！',
    '汗が気持ちいい！',
    '大会で勝つんだ！',
    'あと1セット！',
    'コツをつかんだぞ',
    '気合い十分だ！',
    'うおーっ！集中！',
    '昨日の自分を超えろ',
    'いいリズムだぞ！',
    'ぐんぐん伸びる感じ',
    '負けないぞー！',
  ],
  sleepy: [
    'ふわぁ…ねむい…',
    'すやすや…zzz',
    'おやすみなさい…',
    'いい夢みてる…',
    'ぐーぐー…',
    'ぽかぽか眠たいな',
    'あと5分だけ…',
    'すぴー…zzz',
    '疲れがとけてく…',
    'うとうと…',
    'ひなたぼっこ昼寝',
    'むにゃむにゃ…',
  ],
  happy: [
    '絶好調だよー！',
    'るんるん♪',
    'なんだかワクワク！',
    'きょうは最高の日！',
    '牧場だいすき！',
    'うれしいなあ♪',
    'やる気まんまん！',
    'きらきら気分！',
    'えへへ、ごきげん',
    'なんでもできそう！',
    'いいことありそう♪',
    'にこにこ元気！',
  ],
  gloomy: [
    'むぅ…つまんない',
    'なんだか元気ない…',
    'しょんぼり…',
    'はぁ…ため息',
    'ちょっぴり不機嫌',
    'かまってほしいな',
    'お腹か疲れかな…',
    'うーん、モヤモヤ',
    'しゅん…',
    'やさしくしてよー',
    '気分が晴れないな',
    'ふて寝したい気分',
  ],
};

export function pickSpeechLine(category: SpeechCategory): string {
  const list = SPEECH_LINES[category];
  return list[Math.floor(Math.random() * list.length)];
}

// === DEX HELPERS ===
export function createEmptyDex(): DexRecord {
  return { species: [], variants: [], traits: [] };
}

export function registerMonstersInDex(
  dex: DexRecord,
  list: Pick<Monster, 'species' | 'isVariant' | 'traits'>[]
): DexRecord {
  const speciesSet = new Set<SpeciesId>(dex.species);
  const variantSet = new Set<SpeciesId>(dex.variants);
  const traitSet = new Set<TraitId>(dex.traits);

  for (const m of list) {
    if (m.species in SPECIES_META) {
      speciesSet.add(m.species);
      if (m.isVariant) variantSet.add(m.species);
    }
    for (const t of m.traits) {
      if (t in TRAIT_META) traitSet.add(t);
    }
  }

  return {
    species: Array.from(speciesSet),
    variants: Array.from(variantSet),
    traits: Array.from(traitSet),
  };
}

export function getDexCompletion(dex: DexRecord): {
  registered: number;
  total: number;
  percent: number;
} {
  const total =
    ALL_SPECIES_LIST.length + ALL_SPECIES_LIST.length + TRAIT_LIST.length; // 18 + 18 + 20 = 56
  const registered =
    dex.species.length + dex.variants.length + dex.traits.length;
  const percent = total > 0 ? Math.round((registered / total) * 100) : 0;
  return { registered, total, percent };
}

export function isSpecialistStats(stats: Record<StatKey, number>): boolean {
  const vals = STAT_LIST.map((s) => stats[s.key]);
  const maxVal = Math.max(...vals);
  const maxIdx = vals.indexOf(maxVal);
  const otherAvg =
    vals.reduce((sum, v, i) => (i === maxIdx ? sum : sum + v), 0) / 4;
  return maxVal >= otherAvg * 1.5 && maxVal >= 25;
}

// === FEED ===
export interface FeedDefinition {
  id: FeedId;
  name: string;
  price: number;
  icon: PixelIconKey;
  hungerRestore: number;
  moodGain: number;
  statGains: Partial<Record<StatKey, number>>;
  description: string;
  reaction: string;
}

export const FEED_LIST: FeedDefinition[] = [
  {
    id: 'crisp_grass',
    name: 'シャキシャキ草',
    price: 45,
    icon: 'feed_grass',
    hungerRestore: 38,
    moodGain: 12,
    statGains: { speed: 2, toughness: 1 },
    description: '速さ+2 / 丈夫さ+1',
    reaction: 'シャキシャキ！',
  },
  {
    id: 'power_meat',
    name: 'パワー肉',
    price: 85,
    icon: 'feed_meat',
    hungerRestore: 55,
    moodGain: 20,
    statGains: { power: 3, toughness: 2 },
    description: '力+3 / 丈夫さ+2',
    reaction: 'うまいガオ！',
  },
  {
    id: 'spark_berry',
    name: 'ひらめき木の実',
    price: 110,
    icon: 'feed_berry',
    hungerRestore: 45,
    moodGain: 24,
    statGains: { wisdom: 3, looks: 3 },
    description: '賢さ+3 / 見た目+3',
    reaction: 'キラッときた！',
  },
];

export const FEED_MAP: Record<FeedId, FeedDefinition> = {
  crisp_grass: FEED_LIST[0],
  power_meat: FEED_LIST[1],
  spark_berry: FEED_LIST[2],
};

export function getAdjustedFeedPrice(
  feedId: FeedId,
  seasonNumber: number,
  activeUpheaval: ActiveUpheaval | null
): { price: number; basePrice: number; diffPercent: number } {
  const basePrice = FEED_MAP[feedId].price;
  const seasonMul = getSeasonOfYear(seasonNumber).feedMultipliers[feedId];
  const upheavalMul =
    activeUpheaval?.kind === 'feed_surge'
      ? 1.5
      : activeUpheaval?.kind === 'harvest_festival'
        ? 0.6
        : 1.0;
  const totalMul = seasonMul * upheavalMul;
  const price = Math.max(10, Math.round(basePrice * totalMul));
  const diffPercent = Math.round((totalMul - 1) * 100);
  return { price, basePrice, diffPercent };
}

// === TOURNAMENT PRIZES ===
export const REGULAR_TOURNAMENT_PRIZES: Record<number, number> = {
  1: 500,
  2: 300,
  3: 180,
  4: 100,
  5: 60,
};

export const UPPER_REGULAR_PRIZES: Record<number, number> = {
  1: 900,
  2: 550,
  3: 340,
  4: 190,
  5: 110,
};

export const THEME_TOURNAMENT_PRIZES: Record<number, number> = {
  1: 750,
  2: 450,
  3: 280,
  4: 160,
  5: 100,
};

export const UPPER_THEME_PRIZES: Record<number, number> = {
  1: 1300,
  2: 800,
  3: 500,
  4: 280,
  5: 170,
};

export const GRAND_PRIX_PRIZES: Record<number, number> = {
  1: 2000,
  2: 1200,
  3: 750,
  4: 450,
  5: 300,
};

export function getTournamentPrize(
  league: LeagueType,
  rank: number,
  theme: ThemeTopicId,
  activeTrend: TrendId,
  tier: LeagueTier = 'standard',
  isGrandPrix = false,
  activeUpheaval?: ActiveUpheaval | null
): { amount: number; trendBoosted: boolean; festivalBoosted: boolean } {
  const festivalBoosted = activeUpheaval?.kind === 'prize_festival';
  const festivalMul = festivalBoosted ? 1.4 : 1.0;
  const trendMeta = TREND_META[activeTrend];

  if (isGrandPrix && league === 'regular') {
    const base = GRAND_PRIX_PRIZES[rank] ?? 300;
    return {
      amount: Math.round(base * festivalMul),
      trendBoosted: false,
      festivalBoosted,
    };
  }

  if (league === 'regular') {
    const table =
      tier === 'upper' ? UPPER_REGULAR_PRIZES : REGULAR_TOURNAMENT_PRIZES;
    const base = table[rank] ?? 60;
    const trendBoosted = Boolean(trendMeta.regularPrizeBonus);
    const trendMul = trendBoosted ? 1.25 : 1.0;
    return {
      amount: Math.round(base * trendMul * festivalMul),
      trendBoosted,
      festivalBoosted,
    };
  }

  const table =
    tier === 'upper' ? UPPER_THEME_PRIZES : THEME_TOURNAMENT_PRIZES;
  const base = table[rank] ?? 100;
  const exactThemeBoost = trendMeta.boostedTheme === theme;
  const generalThemeBoost = Boolean(trendMeta.themePrizeBonus);
  const trendBoosted = exactThemeBoost || generalThemeBoost;
  const trendMul = exactThemeBoost ? 1.4 : generalThemeBoost ? 1.25 : 1.0;

  return {
    amount: Math.round(base * trendMul * festivalMul),
    trendBoosted,
    festivalBoosted,
  };
}

export function getTotalPower(stats: Record<StatKey, number>): number {
  return (
    stats.speed +
    stats.power +
    stats.wisdom +
    stats.looks +
    stats.toughness
  );
}

export function computeLeagueBaseScore(
  stats: Record<StatKey, number>,
  species: SpeciesId,
  league: LeagueType,
  theme: ThemeTopicId,
  seasonNumber: number
): number {
  const seasonMeta = getSeasonOfYear(seasonNumber);
  const hasFavored = speciesHasAttribute(species, seasonMeta.favoredAttr);

  let rawScore = 0;
  if (league === 'regular') {
    rawScore = getTotalPower(stats);
  } else {
    const topicMeta = THEME_TOPIC_META[theme];
    if (topicMeta.focusStat) {
      const focusKey = topicMeta.focusStat;
      let weighted = 0;
      for (const s of STAT_LIST) {
        weighted += stats[s.key] * (s.key === focusKey ? 2.8 : 0.55);
      }
      rawScore = Math.round(weighted);
    } else {
      rawScore = Math.round(getTotalPower(stats) * (hasFavored ? 1.12 : 0.95));
    }
  }

  if (hasFavored) {
    rawScore = Math.round(rawScore * 1.06);
  }
  return rawScore;
}

export function getMoodLabel(mood: number): {
  text: string;
  tone: 'good' | 'mid' | 'bad';
} {
  if (mood >= 70) return { text: 'ごきげん', tone: 'good' };
  if (mood >= 38) return { text: 'ふつう', tone: 'mid' };
  return { text: '不機嫌', tone: 'bad' };
}

export function getFatigueLabel(fatigue: number): {
  text: string;
  tone: 'good' | 'mid' | 'bad';
} {
  if (fatigue <= 0.01) return { text: 'げんき', tone: 'good' };
  if (fatigue <= 30) return { text: '少し疲れ', tone: 'good' };
  if (fatigue <= 68) return { text: 'やや疲れ', tone: 'mid' };
  return { text: 'ヘトヘト', tone: 'bad' };
}

export function getHungerLabel(hunger: number): {
  text: string;
  tone: 'good' | 'mid' | 'bad';
} {
  if (hunger <= 30) return { text: 'まんぷく', tone: 'good' };
  if (hunger <= 65) return { text: 'すこし空腹', tone: 'mid' };
  return { text: 'ペコペコ', tone: 'bad' };
}

export function isRetiringThisSeason(monster: Monster): boolean {
  return monster.age >= monster.careerLength;
}

export function toRetiredMonster(
  monster: Monster,
  retiredAtSeason: number
): RetiredMonster {
  return {
    id: monster.id,
    name: monster.name,
    species: monster.species,
    isVariant: monster.isVariant,
    personality: monster.personality,
    traits: [...monster.traits],
    stats: { ...monster.stats },
    careerLength: monster.careerLength,
    generation: monster.generation,
    parents: monster.parents ? { ...monster.parents } : null,
    bestRank: monster.bestRank,
    children: monster.children.map((c) => ({ ...c })),
    retiredAtSeason,
  };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandomTraits(count: number): TraitId[] {
  const pool = [...TRAIT_LIST].sort(() => Math.random() - 0.5);
  return pool.slice(0, count).map((t) => t.id);
}

const AUTO_NAMES_BY_SPECIES: Record<SpeciesId, string[]> = {
  mocorin: ['モコタ', 'わたまる', 'フワリ', 'マシュ', 'モフコ', 'ポワ'],
  gaodon: ['ガオまる', 'ドンスケ', 'ゴロタ', 'ザウラ', 'バク', 'レオン'],
  fukuron: ['ホウタ', 'ミミズク', 'クルル', 'フクスケ', 'ノア', 'ルーク'],
  kabutos: ['カブたろう', 'ガンテツ', 'ゴツまる', 'カブキ', 'イワオ', 'テツ'],
  shizukun: ['しずく', 'ポチャ', 'ウルル', 'ミズハ', 'プク', 'アクア'],
  hinokon: ['ヒノタ', 'コンまる', 'ホムラ', 'キツネビ', 'アカリ', 'トモシ'],
  raipii: ['ピカリ', 'ライタ', 'ビリまる', 'スパーク', 'チカチカ', 'ボルト'],
  morikuma: ['モクまる', 'クマジロウ', 'ワカバ', 'ドングリ', 'グリズ', 'ゴロウ'],
  mocodon: ['モコドン', 'ほむら丸', 'フワガオ', 'フレアモコ', 'ヒノコ', 'モエ'],
  fuwakuron: ['フワホウ', 'くもまる', 'シエル', 'ハネモコ', 'ソラリ', 'サンダ'],
  mokobuto: ['モコカブ', 'もふテツ', 'コロモコ', 'ツノフワ', 'マロン', 'コケ丸'],
  gaokuron: ['ガオホウ', 'ワイバー', 'ホウリュウ', 'ツバサ', 'レグル', 'ライガ'],
  gaobuto: ['ガオテツ', 'マグマ丸', 'アンキロ', 'ゴウカブ', 'ドゴーン', 'グラナ'],
  fukubuto: ['フクテツ', 'ケンジャ', 'オリオン', 'カブホウ', 'ミドリ', 'ボルトス'],
  yukemurin: ['ユケまる', 'ポカポカ', 'オンセン', 'モクモク', 'スチーム', 'ユノ'],
  hasurin: ['ハスみ', 'ロータス', 'スイレン', 'ミズハナ', 'ハスたろう', 'リリー'],
  raishizu: ['ライしず', 'プラズマ', 'シブキ', 'キラリン', 'パルス', 'スプラ'],
  dorogame: ['ドロたろう', 'ガンガメ', 'ヌマまる', 'イワガメ', 'タートル', 'カワラ'],
};

export function generateAutoName(
  species: SpeciesId,
  existingNames: string[] = []
): string {
  const pool = AUTO_NAMES_BY_SPECIES[species] ?? ['チビまる'];
  const unused = pool.filter((n) => !existingNames.includes(n));
  if (unused.length > 0) {
    return unused[randInt(0, unused.length - 1)];
  }
  const base = pool[randInt(0, pool.length - 1)];
  return `${base}${randInt(2, 9)}`;
}

const STARTER_POOL: {
  species: BaseSpeciesId;
  preferredPersonalities: PersonalityId[];
}[] = [
  { species: 'mocorin', preferredPersonalities: ['relaxed', 'calm', 'whimsical'] },
  { species: 'gaodon', preferredPersonalities: ['hardworking', 'glutton', 'whimsical'] },
  { species: 'fukuron', preferredPersonalities: ['calm', 'whimsical', 'hardworking'] },
  { species: 'kabutos', preferredPersonalities: ['hardworking', 'relaxed', 'glutton'] },
  { species: 'shizukun', preferredPersonalities: ['calm', 'relaxed', 'whimsical'] },
  { species: 'hinokon', preferredPersonalities: ['whimsical', 'hardworking', 'glutton'] },
  { species: 'raipii', preferredPersonalities: ['hardworking', 'whimsical', 'calm'] },
  { species: 'morikuma', preferredPersonalities: ['glutton', 'relaxed', 'hardworking'] },
];

export function createStarterMonster(
  species: SpeciesId,
  options?: {
    customName?: string;
    isVariant?: boolean;
    shinyChance?: number;
    statBonus?: number;
    personality?: PersonalityId;
    stats?: Record<StatKey, number>;
    traits?: TraitId[];
    existingNames?: string[];
    spot?: { x: number; y: number };
  }
): Monster {
  const base = SPECIES_META[species].baseStats;
  const allPersonalities: PersonalityId[] = [
    'hardworking',
    'relaxed',
    'whimsical',
    'glutton',
    'calm',
  ];
  const personality =
    options?.personality ??
    allPersonalities[randInt(0, allPersonalities.length - 1)];
  const spot = options?.spot ?? {
    x: randInt(70, 240),
    y: randInt(90, 150),
  };

  const trimmed = options?.customName?.trim().slice(0, 12) ?? '';
  const name =
    trimmed.length > 0
      ? trimmed
      : generateAutoName(species, options?.existingNames ?? []);

  const bonus = options?.statBonus ?? 0;
  const shinyChance = options?.shinyChance ?? 0.08;
  const isVariant =
    options?.isVariant !== undefined
      ? options.isVariant
      : Math.random() < shinyChance;

  const stats: Record<StatKey, number> = options?.stats
    ? { ...options.stats }
    : {
        speed: Math.max(6, base.speed + bonus + randInt(-3, 4)),
        power: Math.max(6, base.power + bonus + randInt(-3, 4)),
        wisdom: Math.max(6, base.wisdom + bonus + randInt(-3, 4)),
        looks: Math.max(6, base.looks + bonus + randInt(-3, 4)),
        toughness: Math.max(6, base.toughness + bonus + randInt(-3, 4)),
      };

  const traits =
    options?.traits && options.traits.length > 0
      ? [...options.traits]
      : pickRandomTraits(Math.random() < 0.55 ? 2 : 1);

  return {
    id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    species,
    isVariant,
    personality,
    traits,
    stats,
    mood: randInt(74, 90),
    fatigue: randInt(0, 10),
    hunger: randInt(14, 28),
    age: 1,
    careerLength: randInt(8, 12),
    generation: 1,
    parents: null,
    bestRank: null,
    children: [],
    x: spot.x,
    y: spot.y,
    targetX: spot.x + randInt(-28, 28),
    targetY: spot.y + randInt(-18, 18),
    facing: Math.random() < 0.5 ? 'right' : 'left',
    animFrame: 0,
    animTimer: Math.random() * 0.4,
    aiTimer: randInt(1, 3),
    activity: 'walking',
    actionProgress: 0,
    actionDuration: 0,
    bubble: 'none',
    bubbleTimer: 0,
  };
}

export interface PartnerCandidate {
  species: BaseSpeciesId;
  personality: PersonalityId;
  stats: Record<StatKey, number>;
  traits: TraitId[];
  suggestedName: string;
}

export function createPartnerCandidates(): PartnerCandidate[] {
  return STARTER_POOL.map((entry) => {
    const base = SPECIES_META[entry.species].baseStats;
    const personality =
      entry.preferredPersonalities[
        randInt(0, entry.preferredPersonalities.length - 1)
      ];
    return {
      species: entry.species,
      personality,
      stats: {
        speed: Math.max(6, base.speed + randInt(-2, 3)),
        power: Math.max(6, base.power + randInt(-2, 3)),
        wisdom: Math.max(6, base.wisdom + randInt(-2, 3)),
        looks: Math.max(6, base.looks + randInt(-2, 3)),
        toughness: Math.max(6, base.toughness + randInt(-2, 3)),
      },
      traits: pickRandomTraits(Math.random() < 0.55 ? 2 : 1),
      suggestedName: generateAutoName(entry.species),
    };
  });
}

export function createInitialMonsters(): Monster[] {
  // Pick 3 distinct attributes from the 8 base species for a varied starting ranch
  const shuffled = [...STARTER_POOL].sort(() => Math.random() - 0.5);
  const picked: typeof STARTER_POOL = [];
  const usedAttrs = new Set<ElementAttr>();
  for (const entry of shuffled) {
    const attr = SPECIES_META[entry.species].attribute;
    if (!usedAttrs.has(attr)) {
      picked.push(entry);
      usedAttrs.add(attr);
      if (picked.length === 3) break;
    }
  }
  const variantIndex = randInt(0, 2);

  const usedPersonalities = new Set<PersonalityId>();
  const usedNames: string[] = [];
  const allPersonalities: PersonalityId[] = [
    'hardworking',
    'relaxed',
    'whimsical',
    'glutton',
    'calm',
  ];

  const startSpots = [
    { x: 96, y: 112 },
    { x: 164, y: 136 },
    { x: 226, y: 108 },
  ];

  return picked.map((entry, idx) => {
    const personality =
      entry.preferredPersonalities.find((p) => !usedPersonalities.has(p)) ??
      allPersonalities.find((p) => !usedPersonalities.has(p)) ??
      'calm';
    usedPersonalities.add(personality);

    const monster = createStarterMonster(entry.species, {
      isVariant: idx === variantIndex,
      personality,
      existingNames: usedNames,
      spot: startSpots[idx],
    });
    monster.id = `m-${idx + 1}`;
    monster.facing = idx === 2 ? 'left' : 'right';
    usedNames.push(monster.name);
    return monster;
  });
}

// === VISITOR MONSTER GENERATOR (名声45で解放) ===
const VISITOR_PREFIXES = [
  '流浪の',
  '伝説の',
  '旅の',
  '名門の',
  '異国の',
  '孤高の',
  '蒼穹の',
];

export function generateSeasonVisitor(season: number): VisitorMonster {
  const species =
    ALL_SPECIES_LIST[Math.floor(Math.random() * ALL_SPECIES_LIST.length)];
  const base = SPECIES_META[species].baseStats;
  const allPersonalities: PersonalityId[] = [
    'hardworking',
    'relaxed',
    'whimsical',
    'glutton',
    'calm',
  ];
  const seasonBoost = Math.round(8 + season * 2.2);
  const standoutStat =
    STAT_LIST[Math.floor(Math.random() * STAT_LIST.length)].key;

  const stats: Record<StatKey, number> = {
    speed: base.speed + seasonBoost + randInt(2, 8),
    power: base.power + seasonBoost + randInt(2, 8),
    wisdom: base.wisdom + seasonBoost + randInt(2, 8),
    looks: base.looks + seasonBoost + randInt(2, 8),
    toughness: base.toughness + seasonBoost + randInt(2, 8),
  };
  stats[standoutStat] += randInt(10, 18);

  const prefix =
    VISITOR_PREFIXES[Math.floor(Math.random() * VISITOR_PREFIXES.length)];
  const rawName = generateAutoName(species);

  return {
    id: `visitor-${season}-${Math.random().toString(36).slice(2, 5)}`,
    name: `${prefix}${rawName}`,
    species,
    isVariant: Math.random() < 0.3,
    personality:
      allPersonalities[Math.floor(Math.random() * allPersonalities.length)],
    traits: pickRandomTraits(2),
    stats,
    generation: Math.max(2, Math.floor(season / 5) + 1),
  };
}

export interface BreedingOutcome {
  child: Monster;
  isHybridBorn: boolean;
  isColorMutation: boolean;
  mutatedTrait: TraitId | null;
  standoutInheritedStats: StatKey[];
}

type BreedParentLike = Pick<
  Monster,
  | 'id'
  | 'name'
  | 'species'
  | 'isVariant'
  | 'personality'
  | 'traits'
  | 'stats'
  | 'generation'
>;

export function breedMonsters(
  father: BreedParentLike,
  mother: BreedParentLike,
  customName: string,
  currentSeason: number,
  existingNames: string[],
  isVisitorMother = false
): BreedingOutcome {
  let childSpecies: SpeciesId;
  if (father.species === mother.species) {
    childSpecies = father.species;
  } else {
    const attrF = SPECIES_META[father.species].attribute;
    const attrM = SPECIES_META[mother.species].attribute;
    const hybrid = lookupHybridSpecies(attrF, attrM);
    if (hybrid) {
      childSpecies = hybrid;
    } else {
      childSpecies = Math.random() < 0.5 ? father.species : mother.species;
    }
  }
  const isHybridBorn = SPECIES_META[childSpecies].isHybrid;

  const fatherAvg = getTotalPower(father.stats) / 5;
  const motherAvg = getTotalPower(mother.stats) / 5;
  const standoutInheritedStats: StatKey[] = [];

  const childStats: Record<StatKey, number> = {
    speed: 10,
    power: 10,
    wisdom: 10,
    looks: 10,
    toughness: 10,
  };

  // Balance rule: every inherited stat stays strictly within ±20% of the parents' average
  for (const statInfo of STAT_LIST) {
    const key = statInfo.key;
    const fv = father.stats[key];
    const mv = mother.stats[key];
    const pairAvg = (fv + mv) / 2;
    const minBound = Math.max(6, Math.round(pairAvg * 0.8));
    const maxBound = Math.max(minBound, Math.round(pairAvg * 1.2));

    const fatherStandout = fv >= fatherAvg * 1.12 || fv - mv >= 6;
    const motherStandout = mv >= motherAvg * 1.12 || mv - fv >= 6;

    let rawValue: number;
    if ((fatherStandout || motherStandout) && Math.random() < 0.72) {
      // Standout stat biases strongly into the upper +6% ~ +20% band
      const factor = 1.06 + Math.random() * 0.14;
      rawValue = Math.round(pairAvg * factor);
      standoutInheritedStats.push(key);
    } else {
      // Normal inheritance variance within -18% ~ +18% of parents' average
      const factor = 0.82 + Math.random() * 0.36;
      rawValue = Math.round(pairAvg * factor);
    }

    childStats[key] = Math.max(minBound, Math.min(maxBound, rawValue));
  }

  const personality: PersonalityId =
    Math.random() < 0.5 ? father.personality : mother.personality;

  let isVariant = false;
  if (father.isVariant && mother.isVariant) {
    isVariant = Math.random() < 0.85;
  } else if (father.isVariant || mother.isVariant) {
    isVariant = Math.random() < 0.45;
  } else {
    isVariant = false;
  }

  let isColorMutation = false;
  if (!isVariant && Math.random() < 0.05) {
    isVariant = true;
    isColorMutation = true;
  }

  const parentTraitSet = Array.from(
    new Set<TraitId>([...father.traits, ...mother.traits])
  );
  const inheritedTraits: TraitId[] = [];
  for (const t of parentTraitSet.sort(() => Math.random() - 0.5)) {
    if (inheritedTraits.length < 2 && Math.random() < 0.58) {
      inheritedTraits.push(t);
    }
  }
  if (inheritedTraits.length === 0) {
    if (parentTraitSet.length > 0) {
      inheritedTraits.push(
        parentTraitSet[randInt(0, parentTraitSet.length - 1)]
      );
    } else {
      inheritedTraits.push(pickRandomTraits(1)[0]);
    }
  }

  let mutatedTrait: TraitId | null = null;
  if (Math.random() < 0.05) {
    const nonParentTraits = TRAIT_LIST.map((t) => t.id).filter(
      (id) => !parentTraitSet.includes(id)
    );
    if (nonParentTraits.length > 0) {
      mutatedTrait = nonParentTraits[randInt(0, nonParentTraits.length - 1)];
      if (inheritedTraits.length < 2) {
        inheritedTraits.push(mutatedTrait);
      } else {
        inheritedTraits[1] = mutatedTrait;
      }
    }
  }

  const trimmedName = customName.trim().slice(0, 12);
  const finalName =
    trimmedName.length > 0
      ? trimmedName
      : generateAutoName(childSpecies, existingNames);

  const spotX = randInt(80, 240);
  const spotY = randInt(95, 152);

  const child: Monster = {
    id: `m-${currentSeason}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: finalName,
    species: childSpecies,
    isVariant,
    personality,
    traits: inheritedTraits,
    stats: childStats,
    mood: 88,
    fatigue: 0,
    hunger: 15,
    age: 1,
    careerLength: randInt(8, 12),
    generation: Math.max(father.generation, mother.generation) + 1,
    parents: {
      fatherId: father.id,
      fatherName: father.name,
      fatherSpecies: father.species,
      motherId: mother.id,
      motherName: mother.name,
      motherSpecies: mother.species,
      isVisitorMother,
    },
    bestRank: null,
    children: [],
    x: spotX,
    y: spotY,
    targetX: spotX + randInt(-20, 20),
    targetY: spotY + randInt(-14, 14),
    facing: 'right',
    animFrame: 0,
    animTimer: 0,
    aiTimer: 1.5,
    activity: 'idle',
    actionProgress: 0,
    actionDuration: 0,
    bubble: 'heart',
    bubbleText: 'うまれた！',
    bubbleTimer: 4.0,
  };

  return {
    child,
    isHybridBorn,
    isColorMutation,
    mutatedTrait,
    standoutInheritedStats,
  };
}

// === NPC VARIATION (全18種 × 各12名 + 専門二つ名 + 直近重複回避) ===
const NPC_NAMES: Record<SpeciesId, string[]> = {
  mocorin: [
    'シフォン', 'アルパ', 'ミルキー', 'モフのすけ', 'コット', 'ラテ',
    'カシミア', 'メル', 'ポポ', 'フワミ', 'クモタ', 'わたあめ',
  ],
  gaodon: [
    'レックス', 'バクオウ', 'ガブリ', 'イワオ', 'バルカン', 'ドラゴ',
    'ギガス', 'ブレイブ', 'ゴウエン', 'ガルム', 'タケル', 'ダイゴ',
  ],
  fukuron: [
    'ホー助', 'トバリ', 'ソクラ', 'フクミ', 'アテナ', 'ミネルバ',
    'ヨルハ', 'ホクサイ', 'タレス', 'コノハ', 'ミコト', 'フクロウ丸',
  ],
  kabutos: [
    'ヘラク', 'テツカブ', 'ヨロイ', 'マルコ', 'アトラス', 'コーカサス',
    'ゲンブ', 'イワカブ', 'ガンロック', 'ムサシ', 'カブト丸', 'ゴウテツ',
  ],
  shizukun: [
    'ウルル', 'ミズチ', 'しぶき', 'ラピス', 'マリン', 'ティアラ',
    'ミナモ', 'スズネ', 'ポロリ', 'セセリ', 'シズハ', 'ポタリ',
  ],
  hinokon: [
    'キツネビ', 'カガリ', 'コハク', 'タマモ', 'アケビ', 'ヒバチ',
    'スザク', 'ホタル', 'コン太', 'ヒノエ', 'カエン', 'ベニマル',
  ],
  raipii: [
    'スパーク', 'ピカリ', 'テスラ', 'ボルタ', 'ライム', 'ジグザグ',
    'パルス', 'サンダー', 'シビレ丸', 'エクレア', 'フラッシュ', 'チカ',
  ],
  morikuma: [
    'クマジロウ', 'バーム', 'モクゾウ', 'ツキノワ', 'ダケマル', 'ヤマネ',
    'コダマ', 'ブナオ', 'カエデ', 'ゴンザ', 'シゲリ', 'ゴリョウ',
  ],
  mocodon: [
    'ブレイズ', 'わた火', 'バーン', 'フランベ', 'ホムラモコ', 'アッシュ',
    'フレア', 'モコ炎', 'キナコ', 'イグニス', 'ヒダマリ', 'カルナ',
  ],
  fuwakuron: [
    'シルフ', 'そらみ', 'フェザー', 'ゼファー', 'ライウン', 'ハネピカ',
    'アルタイル', 'ルミナス', 'スカイ', 'クモホウ', 'ライカ', 'セレス',
  ],
  mokobuto: [
    'もこ鉄', 'ラムカブ', 'ドングリ', 'モスコ', 'モフ岩', 'コケマル',
    'シバテツ', 'ツノワタ', 'マリモ', 'ウッド', 'クルミ', 'ガジュマル',
  ],
  gaokuron: [
    'グリフ', 'ツバサ丸', 'ドラグ', 'ガルダ', 'ライリュウ', 'フェニクス',
    'ハヤブサ', 'ヴァル', 'サンダー竜', 'レイヴン', 'ストーム', 'バハム',
  ],
  gaobuto: [
    'ボルカノ', 'ガイア', 'テツガオ', 'マグマム', 'グラニット', 'バサルト',
    'カルデラ', 'ゴウエン甲', 'クレーター', 'オブシディ', 'タイタン', 'ゴウキ',
  ],
  fukubuto: [
    'セージ', 'フクロ鉄', 'コケまる', 'ソロモン', 'アリスト', 'トパーズ',
    'カブ知', 'メビウス', 'ゼウス', 'クロノス', 'アルケミ', 'プラトン',
  ],
  yukemurin: [
    'ユノハナ', 'スチーム', 'ポカリン', 'クサツ', 'ベップ', 'ユゲマル',
    'ホカホカ', 'モクユ', 'ミスト', 'テルマエ', 'アツアツ', 'フワユ',
  ],
  hasurin: [
    'ロータス', 'スイレン', 'ハスハ', 'モネ', 'ミズハナ', 'リリー',
    'カレン', 'アオバ', 'ハスノスケ', 'ツユクサ', 'シズハナ', 'カオル',
  ],
  raishizu: [
    'プラズマ', 'シブキ雷', 'アマノガワ', 'レイニー', 'スコール', 'テンペスト',
    'アクア雷', 'ミライ', 'キラメキ', 'ストリーム', 'アーク', 'シエル',
  ],
  dorogame: [
    'ゲンブ丸', 'ヌマタ', 'ガンガメ', 'タートル', 'カワラ', 'ドロスケ',
    'イワシズ', 'ミズガメ', 'ハニワ', 'スイト', 'カッパ丸', 'ゴツガメ',
  ],
};

const SPECIALIST_EPITHETS: Record<StatKey, string[]> = {
  speed: ['疾風の', '韋駄天の', '音速の'],
  power: ['剛腕の', '怪力の', '豪傑の'],
  wisdom: ['知将の', '賢者の', '軍師の'],
  looks: ['麗しの', '華麗な', '気高き'],
  toughness: ['鉄壁の', '不屈の', '重装甲の'],
};

const recentNpcNames: string[] = [];

function recordRecentNpcName(name: string): void {
  recentNpcNames.push(name);
  if (recentNpcNames.length > 16) {
    recentNpcNames.shift();
  }
}

export function generateNpcContestants(
  season: number,
  options: {
    league: LeagueType;
    tier: LeagueTier;
    isGrandPrix?: boolean;
    theme: ThemeTopicId;
    activeTrend: TrendId;
    activeUpheaval: ActiveUpheaval | null;
    excludeNames?: string[];
  }
): TournamentContestant[] {
  const seasonMeta = getSeasonOfYear(season);
  const trendMeta = TREND_META[options.activeTrend];
  const bannedAttr =
    options.activeUpheaval?.kind === 'attr_ban'
      ? options.activeUpheaval.bannedAttribute
      : undefined;

  let eligibleSpecies: SpeciesId[];
  if (options.league === 'theme' && options.theme === 'attribute') {
    eligibleSpecies = ALL_SPECIES_LIST.filter(
      (sp) =>
        speciesHasAttribute(sp, seasonMeta.favoredAttr) &&
        (!bannedAttr || !speciesHasAttribute(sp, bannedAttr))
    );
  } else if (
    options.tier === 'upper' ||
    options.isGrandPrix ||
    options.activeTrend === 'hybrid_boom'
  ) {
    eligibleSpecies = ALL_SPECIES_LIST.filter(
      (sp) => !bannedAttr || !speciesHasAttribute(sp, bannedAttr)
    );
  } else {
    // Mix all 8 base species + some hybrids as seasons progress for rich variety
    const baseEligible = BASE_SPECIES_LIST.filter(
      (sp) => !bannedAttr || !speciesHasAttribute(sp, bannedAttr)
    );
    const hybridEligible = ALL_SPECIES_LIST.filter(
      (sp) =>
        SPECIES_META[sp].isHybrid &&
        (!bannedAttr || !speciesHasAttribute(sp, bannedAttr))
    );
    eligibleSpecies =
      season >= 3 ? [...baseEligible, ...hybridEligible] : [...baseEligible];
  }

  if (eligibleSpecies.length === 0) {
    eligibleSpecies = [...ALL_SPECIES_LIST];
  }

  const focusStat =
    options.league === 'theme' ? THEME_TOPIC_META[options.theme].focusStat : undefined;

  // Prefer species that fit the theme focus or hybrid boom, shuffled for freshness
  const shuffledSpecies = [...eligibleSpecies].sort(() => Math.random() - 0.5);
  if (options.activeTrend === 'hybrid_boom') {
    shuffledSpecies.sort((a, b) => {
      const ah = SPECIES_META[a].isHybrid ? 1 : 0;
      const bh = SPECIES_META[b].isHybrid ? 1 : 0;
      return bh - ah;
    });
  } else if (focusStat) {
    // Let specialists tend toward naturally strong species for the focus stat
    shuffledSpecies.sort((a, b) => {
      const diff =
        SPECIES_META[b].baseStats[focusStat] -
        SPECIES_META[a].baseStats[focusStat];
      return diff + randInt(-6, 6);
    });
  }

  const pickedSpecies: SpeciesId[] = [];
  for (let i = 0; i < 4; i++) {
    pickedSpecies.push(shuffledSpecies[i % shuffledSpecies.length]);
  }
  // Randomize slot order so specialist isn't always in the same slot
  pickedSpecies.sort(() => Math.random() - 0.5);

  const personalities: PersonalityId[] = [
    'hardworking',
    'relaxed',
    'whimsical',
    'glutton',
    'calm',
  ];

  const seasonBonus = (season - 1) * 14;
  const leagueBoost = options.league === 'theme' ? 6 : 0;
  const tierBoost =
    options.isGrandPrix ? 45 : options.tier === 'upper' ? 32 : 0;
  const tierOffsets = [-8, 2, 10, 20];

  const usedInThisBatch = new Set<string>(options.excludeNames ?? []);

  // In Theme League with a focus stat, make slots 2 and 3 dedicated specialists
  // so generalists cannot win purely on total power!
  const specialistIndices = new Set<number>(focusStat ? [2, 3] : []);

  return pickedSpecies.map((species, idx) => {
    const base = SPECIES_META[species].baseStats;
    const isSpecialist = specialistIndices.has(idx);
    const isVariant =
      options.isGrandPrix || options.tier === 'upper'
        ? idx >= 2 || Math.random() < 0.45
        : idx === 3 || Math.random() < 0.3;

    const namePool = NPC_NAMES[species] ?? ['ライバル'];
    const freshNames = namePool.filter(
      (n) => !usedInThisBatch.has(n) && !recentNpcNames.includes(n)
    );
    const fallbackNames = namePool.filter((n) => !usedInThisBatch.has(n));
    const chosenPool =
      freshNames.length > 0
        ? freshNames
        : fallbackNames.length > 0
          ? fallbackNames
          : namePool;
    const rawName = chosenPool[randInt(0, chosenPool.length - 1)];
    usedInThisBatch.add(rawName);
    recordRecentNpcName(rawName);

    let displayName = rawName;
    if (isSpecialist && focusStat) {
      const epithets = SPECIALIST_EPITHETS[focusStat];
      displayName = `${epithets[randInt(0, epithets.length - 1)]}${rawName}`;
    }

    const targetBoost = Math.round(
      (seasonBonus + leagueBoost + tierBoost + tierOffsets[idx]) / 5
    );

    const stats: Record<StatKey, number> = {
      speed: Math.max(6, base.speed + targetBoost + randInt(-2, 4)),
      power: Math.max(6, base.power + targetBoost + randInt(-2, 4)),
      wisdom: Math.max(6, base.wisdom + targetBoost + randInt(-2, 4)),
      looks: Math.max(6, base.looks + targetBoost + randInt(-2, 4)),
      toughness: Math.max(6, base.toughness + targetBoost + randInt(-2, 4)),
    };

    // Apply trend boosts to NPCs
    if (trendMeta.boostedStat) {
      stats[trendMeta.boostedStat] += randInt(3, 7);
    } else if (options.activeTrend === 'allround_boom') {
      for (const s of STAT_LIST) {
        stats[s.key] += randInt(2, 4);
      }
    } else if (
      options.activeTrend === 'attr_boom' &&
      speciesHasAttribute(species, seasonMeta.favoredAttr)
    ) {
      for (const s of STAT_LIST) {
        stats[s.key] += randInt(2, 4);
      }
    }

    // Apply Theme Specialist stat shaping: +38%~+55% on focus stat, -10%~-14% on off-stats
    if (focusStat) {
      if (isSpecialist) {
        const focusMul = 1.38 + Math.random() * 0.17;
        for (const s of STAT_LIST) {
          if (s.key === focusStat) {
            stats[s.key] = Math.round(stats[s.key] * focusMul) + randInt(3, 7);
          } else {
            stats[s.key] = Math.max(
              6,
              Math.round(stats[s.key] * (0.86 + Math.random() * 0.04))
            );
          }
        }
      } else {
        stats[focusStat] += randInt(2, 5);
      }
    }

    const baseTotal = computeLeagueBaseScore(
      stats,
      species,
      options.league,
      options.theme,
      season
    );

    return {
      id: `npc-${options.league}-${options.tier}-${season}-${idx}`,
      name: displayName,
      species,
      isVariant,
      isPlayer: false,
      personality: personalities[randInt(0, personalities.length - 1)],
      stats,
      baseTotal,
      finalScore: baseTotal,
      rank: 0,
    };
  });
}

export function runTournamentSimulation(
  playerMonster: Monster,
  npcs: TournamentContestant[],
  options: {
    season: number;
    league: LeagueType;
    theme: ThemeTopicId;
  }
): { rankings: TournamentContestant[]; wasUnderdog: boolean } {
  const playerBase = computeLeagueBaseScore(
    playerMonster.stats,
    playerMonster.species,
    options.league,
    options.theme,
    options.season
  );
  const wasUnderdog = npcs.every((npc) => playerBase < npc.baseTotal);

  const moodBonus = Math.round((playerMonster.mood - 50) * 0.12);
  const fatiguePenalty =
    playerMonster.fatigue > 65
      ? Math.round((playerMonster.fatigue - 65) * 0.2)
      : 0;
  const traitBonus =
    (playerMonster.traits.includes('iron_will') ? 4 : 0) +
    (playerMonster.traits.includes('stage_star') ? 5 : 0);

  const playerScore = Math.max(
    10,
    playerBase + moodBonus - fatiguePenalty + traitBonus + randInt(-3, 5)
  );

  const playerEntry: TournamentContestant = {
    id: playerMonster.id,
    name: playerMonster.name,
    species: playerMonster.species,
    isVariant: playerMonster.isVariant,
    isPlayer: true,
    personality: playerMonster.personality,
    stats: { ...playerMonster.stats },
    baseTotal: playerBase,
    finalScore: playerScore,
    rank: 0,
  };

  const scoredNpcs = npcs.map((npc) => ({
    ...npc,
    finalScore: Math.max(10, npc.baseTotal + randInt(-4, 5)),
  }));

  const all = [playerEntry, ...scoredNpcs].sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return a.isPlayer ? -1 : 1;
  });

  return {
    rankings: all.map((c, idx) => ({ ...c, rank: idx + 1 })),
    wasUnderdog,
  };
}

export function getTournamentComment(
  monster: Monster,
  rank: number,
  league: LeagueType,
  themeLabel?: string,
  isGrandPrix = false
): string {
  const bestStat = STAT_LIST.reduce((best, cur) =>
    monster.stats[cur.key] > monster.stats[best.key] ? cur : best
  );
  const stageName = isGrandPrix
    ? '特別大会「牧場グランプリ」'
    : league === 'theme' && themeLabel
      ? `テーマ大会「${themeLabel}」`
      : '通常大会';

  if (rank === 1) {
    return `${monster.name}が${stageName}で見事に優勝！自慢の「${bestStat.label}」で会場じゅうを沸かせた！`;
  }
  if (rank === 2) {
    return `${monster.name}は${stageName}で堂々の2位！あと一歩で優勝、次は頂点を狙えそうだ。`;
  }
  if (rank === 3) {
    return `${monster.name}は${stageName}で3位に入賞！「${bestStat.label}」の成果がしっかり出ていたぞ。`;
  }
  if (rank === 4) {
    return `${monster.name}は4位でフィニッシュ。お題や季節に合わせて鍛え直そう！`;
  }
  return `${monster.name}は5位だった。でも最後まで走りきった！ゆっくり休んで再挑戦だ。`;
}
