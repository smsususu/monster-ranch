import type {
  BodyColorId,
  BodyShapeId,
  EggColor,
  ElementType,
  EquipmentLevels,
  FeedId,
  GrowthStage,
  MatureStyle,
  Partner,
  PartnerFormId,
  PatternId,
  PersonalityId,
  PlayId,
  RivalState,
  SkillAffinity,
  StatKey,
  YouthPath,
} from '../types/game';

export const RANCH_WIDTH = 320;
export const RANCH_HEIGHT = 320;

export const RANCH_BOUNDS = {
  minX: 84,
  maxX: 236,
  minY: 204,
  maxY: 286,
};

export const FEED_TROUGH_POS = { x: 74, y: 84 };
export const TRAIN_POST_POS = { x: 248, y: 86 };
export const PLAY_AREA_POS = { x: 160, y: 248 };

export const SEASON_DURATION_SECONDS = 180;
export const DAY_DURATION_SECONDS = 30;
export const INITIAL_COINS = 140;
export const MAX_BOND = 99999;
export const BOND_DISPLAY_CAP = 999;
export const MAX_PETS_PER_DAY = 3;
export const PASSIVE_DECAY_FLOOR = 20;
export const MAX_NAME_LENGTH = 10;

export const FIRST_EVO_GROWTH_REQ = 220;
export const FIRST_EVO_STAT_REQ = 60;
export const SECOND_EVO_GROWTH_REQ = 420;
export const SECOND_EVO_TOUGH_REQ = 80;
export const SECOND_EVO_CHARM_REQ = 80;
export const SECOND_EVO_BOND_REQ = 150;

export const GRAND_CHAMPION_TITLE = 'きずなのグランドチャンピオン';

export function getBondLevel(bond: number): { level: number; intoLevel: number; step: number } {
  const safe = Math.max(0, Math.floor(bond));
  const step = 50;
  return {
    level: Math.floor(safe / step) + 1,
    intoLevel: safe % step,
    step,
  };
}

export function getSkillMasteryLevel(uses: number): { level: number; intoLevel: number; step: number } {
  const safe = Math.max(0, Math.floor(uses));
  const step = 3;
  return {
    level: Math.floor(safe / step) + 1,
    intoLevel: safe % step,
    step,
  };
}

export interface EggOption {
  color: EggColor;
  name: string;
  elementTendency: string;
  feedHint: string;
  preferredFeed: FeedId;
  preferredColors: BodyColorId[];
  shellMain: string;
  shellShade: string;
  spotColor: string;
  accentBg: string;
}

export const EGG_OPTIONS: EggOption[] = [
  {
    color: 'red',
    name: 'あかいたまご',
    elementTendency: 'ほのお傾向（力・げんき）',
    feedHint: '肉系が好きになりやすい',
    preferredFeed: 'meat',
    preferredColors: ['coral', 'apricot', 'sunny'],
    shellMain: '#f5d2c6',
    shellShade: '#d99b89',
    spotColor: '#d9483b',
    accentBg: '#4d2621',
  },
  {
    color: 'blue',
    name: 'あおいたまご',
    elementTendency: 'みず傾向（賢さ・おだやか）',
    feedHint: '野菜系が好きになりやすい',
    preferredFeed: 'veggie',
    preferredColors: ['aqua', 'mint', 'lavender'],
    shellMain: '#d2eaf5',
    shellShade: '#96bed4',
    spotColor: '#2f84c4',
    accentBg: '#1e384a',
  },
  {
    color: 'green',
    name: 'みどりのたまご',
    elementTendency: 'くさ傾向（丈夫さ・のびのび）',
    feedHint: '基本が好きになりやすい',
    preferredFeed: 'basic',
    preferredColors: ['leaf', 'mint', 'cream'],
    shellMain: '#d8f0cf',
    shellShade: '#9bc48d',
    spotColor: '#48993d',
    accentBg: '#233d22',
  },
  {
    color: 'yellow',
    name: 'きいろいたまご',
    elementTendency: 'ひかり傾向（速さ・見た目）',
    feedHint: '甘い系が好きになりやすい',
    preferredFeed: 'sweet',
    preferredColors: ['sunny', 'cream', 'apricot'],
    shellMain: '#faf0c5',
    shellShade: '#d9c57e',
    spotColor: '#e09a1d',
    accentBg: '#47391c',
  },
];

export const EGG_OPTION_MAP: Record<EggColor, EggOption> = EGG_OPTIONS.reduce(
  (acc, item) => {
    acc[item.color] = item;
    return acc;
  },
  {} as Record<EggColor, EggOption>
);

export interface StageMeta {
  id: GrowthStage;
  label: string;
  shortLabel: string;
  statCap: number;
  nextThreshold: number | null;
  description: string;
}

export const STAGE_META: Record<GrowthStage, StageMeta> = {
  baby: {
    id: 'baby',
    label: '幼年期',
    shortLabel: '幼年',
    statCap: 30,
    nextThreshold: 80,
    description: 'たまごから生まれたばかりの小さなころ。たくさんお世話してあげよう。',
  },
  child: {
    id: 'child',
    label: '少年期',
    shortLabel: '少年',
    statCap: 80,
    nextThreshold: FIRST_EVO_GROWTH_REQ,
    description: 'ぐんぐん育つ時期。力・速さ・賢さを60以上まで伸ばすと1回目の進化が解放！',
  },
  youth: {
    id: 'youth',
    label: '青年期',
    shortLabel: '青年',
    statCap: 150,
    nextThreshold: SECOND_EVO_GROWTH_REQ,
    description: 'たくましく育った青年期。丈夫さ・見た目・絆を磨くと最終形態への進化が解放！',
  },
  mature: {
    id: 'mature',
    label: '成熟期',
    shortLabel: '成熟',
    statCap: 250,
    nextThreshold: null,
    description: 'きずなが導いた究極の成熟形態。グランドチャンピオンを目指して共に進もう！',
  },
};

export interface PartnerFormMeta {
  id: PartnerFormId;
  name: string;
  stage: GrowthStage;
  youthPath: YouthPath | null;
  matureStyle: MatureStyle | null;
  role: string;
  skillName: string;
  skillAffinity: SkillAffinity;
  skillPower: number;
  maxSkillUses: number;
  favoritePlay: PlayId;
  tournamentStrength: string;
  conditionText: string;
}

export const PARTNER_FORMS: Record<PartnerFormId, PartnerFormMeta> = {
  baby: {
    id: 'baby',
    name: 'ベビまる',
    stage: 'baby',
    youthPath: null,
    matureStyle: null,
    role: '生まれたての幼体',
    skillName: 'ぽこぽこアタック',
    skillAffinity: 'power',
    skillPower: 1.15,
    maxSkillUses: 2,
    favoritePlay: 'ball',
    tournamentStrength: 'まだまだ成長中',
    conditionText: '孵化直後の姿',
  },
  child: {
    id: 'child',
    name: 'ジュニア',
    stage: 'child',
    youthPath: null,
    matureStyle: null,
    role: '元気な少年体',
    skillName: 'げんきスパーク',
    skillAffinity: 'speed',
    skillPower: 1.25,
    maxSkillUses: 2,
    favoritePlay: 'tag',
    tournamentStrength: 'のびしろたっぷり',
    conditionText: '成長P 80以上で自動成長',
  },
  // 1st Evolution (3 Youth Forms)
  youth_power: {
    id: 'youth_power',
    name: 'ブレイブ',
    stage: 'youth',
    youthPath: 'power',
    matureStyle: null,
    role: '力型・パワフル青年体',
    skillName: 'パワータックル',
    skillAffinity: 'power',
    skillPower: 1.45,
    maxSkillUses: 3,
    favoritePlay: 'ball',
    tournamentStrength: '力勝負・ブロンズ戦が得意',
    conditionText: `力 ${FIRST_EVO_STAT_REQ}以上（かつ成長P ${FIRST_EVO_GROWTH_REQ}以上）`,
  },
  youth_speed: {
    id: 'youth_speed',
    name: 'ダッシュ',
    stage: 'youth',
    youthPath: 'speed',
    matureStyle: null,
    role: '速さ型・疾風青年体',
    skillName: 'はやてステップ',
    skillAffinity: 'speed',
    skillPower: 1.45,
    maxSkillUses: 3,
    favoritePlay: 'tag',
    tournamentStrength: 'スピード戦・シルバー戦が得意',
    conditionText: `速さ ${FIRST_EVO_STAT_REQ}以上（かつ成長P ${FIRST_EVO_GROWTH_REQ}以上）`,
  },
  youth_wit: {
    id: 'youth_wit',
    name: 'クレバー',
    stage: 'youth',
    youthPath: 'wit',
    matureStyle: null,
    role: '賢さ型・知略青年体',
    skillName: 'ひらめきパルス',
    skillAffinity: 'wit',
    skillPower: 1.48,
    maxSkillUses: 3,
    favoritePlay: 'blocks',
    tournamentStrength: '特技戦・ゴールド戦が得意',
    conditionText: `賢さ ${FIRST_EVO_STAT_REQ}以上（かつ成長P ${FIRST_EVO_GROWTH_REQ}以上）`,
  },
  // 2nd Evolution (9 Final Mature Forms)
  guardian: {
    id: 'guardian',
    name: 'ガーディアン',
    stage: 'mature',
    youthPath: 'power',
    matureStyle: 'sturdy',
    role: '力×がっちり・鉄壁の守護者',
    skillName: 'イージスインパクト',
    skillAffinity: 'power',
    skillPower: 1.72,
    maxSkillUses: 4,
    favoritePlay: 'ball',
    tournamentStrength: '高耐久＆重撃の長期戦が得意',
    conditionText: `丈夫さ ${SECOND_EVO_TOUGH_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  hero: {
    id: 'hero',
    name: 'ヒーロー',
    stage: 'mature',
    youthPath: 'power',
    matureStyle: 'sparkle',
    role: '力×きらきら・輝きの英雄',
    skillName: 'シャイニングブレイク',
    skillAffinity: 'power',
    skillPower: 1.78,
    maxSkillUses: 4,
    favoritePlay: 'tag',
    tournamentStrength: '大舞台の一撃決戦が得意',
    conditionText: `見た目 ${SECOND_EVO_CHARM_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  buddy: {
    id: 'buddy',
    name: 'バディ',
    stage: 'mature',
    youthPath: 'power',
    matureStyle: 'bond',
    role: '力×なかよし・最高の相棒',
    skillName: 'きずなナックル',
    skillAffinity: 'power',
    skillPower: 1.75,
    maxSkillUses: 4,
    favoritePlay: 'ball',
    tournamentStrength: 'おうえん連携＆逆転戦が得意',
    conditionText: `絆 ${SECOND_EVO_BOND_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  runner_kai: {
    id: 'runner_kai',
    name: 'ランナー改',
    stage: 'mature',
    youthPath: 'speed',
    matureStyle: 'sturdy',
    role: '速さ×がっちり・不屈の疾走者',
    skillName: 'ターボチャージ',
    skillAffinity: 'speed',
    skillPower: 1.72,
    maxSkillUses: 4,
    favoritePlay: 'tag',
    tournamentStrength: '攻守両立の高速戦が得意',
    conditionText: `丈夫さ ${SECOND_EVO_TOUGH_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  star: {
    id: 'star',
    name: 'スター',
    stage: 'mature',
    youthPath: 'speed',
    matureStyle: 'sparkle',
    role: '速さ×きらきら・華麗な主役',
    skillName: 'スターライトラッシュ',
    skillAffinity: 'speed',
    skillPower: 1.78,
    maxSkillUses: 4,
    favoritePlay: 'blocks',
    tournamentStrength: '先手必勝の華麗な連撃が得意',
    conditionText: `見た目 ${SECOND_EVO_CHARM_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  wind: {
    id: 'wind',
    name: 'ウィンド',
    stage: 'mature',
    youthPath: 'speed',
    matureStyle: 'bond',
    role: '速さ×なかよし・寄り添う疾風',
    skillName: 'そよかぜストーム',
    skillAffinity: 'speed',
    skillPower: 1.75,
    maxSkillUses: 4,
    favoritePlay: 'tag',
    tournamentStrength: '機動力と絆の粘り勝ちが得意',
    conditionText: `絆 ${SECOND_EVO_BOND_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  tactician: {
    id: 'tactician',
    name: 'タクティシャン',
    stage: 'mature',
    youthPath: 'wit',
    matureStyle: 'sturdy',
    role: '賢さ×がっちり・不動の軍師',
    skillName: 'ロジックカウンター',
    skillAffinity: 'wit',
    skillPower: 1.74,
    maxSkillUses: 4,
    favoritePlay: 'blocks',
    tournamentStrength: '堅実な読み合い＆特技戦が得意',
    conditionText: `丈夫さ ${SECOND_EVO_TOUGH_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  mage: {
    id: 'mage',
    name: 'メイジ',
    stage: 'mature',
    youthPath: 'wit',
    matureStyle: 'sparkle',
    role: '賢さ×きらきら・星紡ぐ術師',
    skillName: 'アストラルノヴァ',
    skillAffinity: 'wit',
    skillPower: 1.82,
    maxSkillUses: 4,
    favoritePlay: 'blocks',
    tournamentStrength: '高威力の特技決戦が得意',
    conditionText: `見た目 ${SECOND_EVO_CHARM_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
  sage: {
    id: 'sage',
    name: 'セージ',
    stage: 'mature',
    youthPath: 'wit',
    matureStyle: 'bond',
    role: '賢さ×なかよし・心通う賢者',
    skillName: 'ハーモニーレイ',
    skillAffinity: 'wit',
    skillPower: 1.76,
    maxSkillUses: 4,
    favoritePlay: 'ball',
    tournamentStrength: '回復と特技の万能戦が得意',
    conditionText: `絆 ${SECOND_EVO_BOND_REQ}以上（かつ成長P ${SECOND_EVO_GROWTH_REQ}以上）`,
  },
};

export const YOUTH_FORMS: PartnerFormId[] = ['youth_power', 'youth_speed', 'youth_wit'];

export const MATURE_FORMS_BY_YOUTH: Record<YouthPath, PartnerFormId[]> = {
  power: ['guardian', 'hero', 'buddy'],
  speed: ['runner_kai', 'star', 'wind'],
  wit: ['tactician', 'mage', 'sage'],
};

export const ALL_MATURE_FORMS: PartnerFormId[] = [
  'guardian',
  'hero',
  'buddy',
  'runner_kai',
  'star',
  'wind',
  'tactician',
  'mage',
  'sage',
];

export const AFFINITY_LABELS: Record<SkillAffinity, string> = {
  power: '剛（力）',
  speed: '迅（速さ）',
  wit: '智（賢さ）',
};

export const MATURE_STYLE_LABELS: Record<MatureStyle, string> = {
  sturdy: 'がっちり',
  sparkle: 'きらきら',
  bond: 'なかよし',
};

export const YOUTH_PATH_LABELS: Record<YouthPath, string> = {
  power: '力型',
  speed: '速さ型',
  wit: '賢さ型',
};

export interface EvolutionCandidateStatus {
  form: PartnerFormMeta;
  unlocked: boolean;
  growthMet: boolean;
  statMet: boolean;
  missingText: string;
}

export function getNextEvolutionCandidates(partner: Partner): EvolutionCandidateStatus[] {
  if (partner.stage === 'child' || partner.stage === 'baby') {
    const growthNeed = Math.max(0, FIRST_EVO_GROWTH_REQ - Math.floor(partner.growthPoints));
    const growthMet = partner.stage === 'child' && growthNeed === 0;

    return YOUTH_FORMS.map((formId) => {
      const form = PARTNER_FORMS[formId];
      const statKey: StatKey =
        form.youthPath === 'power' ? 'power' : form.youthPath === 'speed' ? 'speed' : 'wit';
      const curStat = Math.floor(partner.stats[statKey]);
      const statNeed = Math.max(0, FIRST_EVO_STAT_REQ - curStat);
      const statMet = statNeed === 0;

      const missingParts: string[] = [];
      if (partner.stage === 'baby') missingParts.push('少年期に成長');
      if (statNeed > 0) missingParts.push(`${STAT_LABELS[statKey]}あと${statNeed}`);
      if (growthNeed > 0) missingParts.push(`成長Pあと${growthNeed}`);

      return {
        form,
        unlocked: growthMet && statMet,
        growthMet,
        statMet,
        missingText: missingParts.length > 0 ? missingParts.join('・') : '進化できるよ！',
      };
    });
  }

  if (partner.stage === 'youth') {
    const path: YouthPath = partner.youthPath ?? 'power';
    const forms = MATURE_FORMS_BY_YOUTH[path];
    const growthNeed = Math.max(0, SECOND_EVO_GROWTH_REQ - Math.floor(partner.growthPoints));
    const growthMet = growthNeed === 0;

    return forms.map((formId) => {
      const form = PARTNER_FORMS[formId];
      let statNeed = 0;
      let statLabel = '';
      if (form.matureStyle === 'sturdy') {
        statNeed = Math.max(0, SECOND_EVO_TOUGH_REQ - Math.floor(partner.stats.tough));
        statLabel = '丈夫さ';
      } else if (form.matureStyle === 'sparkle') {
        statNeed = Math.max(0, SECOND_EVO_CHARM_REQ - Math.floor(partner.stats.charm));
        statLabel = '見た目';
      } else {
        statNeed = Math.max(0, SECOND_EVO_BOND_REQ - Math.floor(partner.bond));
        statLabel = '絆';
      }
      const statMet = statNeed === 0;

      const missingParts: string[] = [];
      if (statNeed > 0) missingParts.push(`${statLabel}あと${statNeed}`);
      if (growthNeed > 0) missingParts.push(`成長Pあと${growthNeed}`);

      return {
        form,
        unlocked: growthMet && statMet,
        growthMet,
        statMet,
        missingText: missingParts.length > 0 ? missingParts.join('・') : '進化できるよ！',
      };
    });
  }

  return [];
}

export function canEvolveNow(partner: Partner): boolean {
  const candidates = getNextEvolutionCandidates(partner);
  return candidates.some((c) => c.unlocked);
}

export interface PersonalityMeta {
  id: PersonalityId;
  label: string;
  summary: string;
  petLines: string[];
  idleLines: string[];
  encouragementLine: string;
}

export const PERSONALITY_META: Record<PersonalityId, PersonalityMeta> = {
  hardworking: {
    id: 'hardworking',
    label: 'がんばり屋',
    summary: '訓練に前向きで努力を惜しまない',
    petLines: ['もっと強くなれるよ！', 'なでてくれて力わくー！', 'よし、つぎもがんばるぞ！'],
    idleLines: ['きょうもはりきるぞ！', 'からだ動かしたいな'],
    encouragementLine: 'くやしいけど、つぎはぜったい勝つからね！',
  },
  laidback: {
    id: 'laidback',
    label: 'のんびり',
    summary: 'マイペースで休養と日向ぼっこが好き',
    petLines: ['ふわぁ…きもちいいな〜', 'ぽかぽかするねぇ…', 'ゆっくり一緒にいようね'],
    idleLines: ['いいお天気だなぁ…', 'ぼーっとするの好き'],
    encouragementLine: 'ぼくたちのペースで、またつぎ楽しもうね〜',
  },
  whimsical: {
    id: 'whimsical',
    label: 'きまぐれ',
    summary: '気分屋だけど楽しいことには目を輝かせる',
    petLines: ['ふふ、そこそこ♪', 'もっとかまってくれてもいいよ？', 'なんだかいい気分！'],
    idleLines: ['なにか面白いことないかな', 'そっちに行ってみようっと'],
    encouragementLine: 'まあ、こんな日もあるよね！つぎは本気出すよ！',
  },
  clingy: {
    id: 'clingy',
    label: 'あまえんぼ',
    summary: '撫でてもらうのが大好きで絆が深まりやすい',
    petLines: ['えへへ、だいすきっ！', 'ずっとそばにいてね♪', 'なでなでうれしいな〜'],
    idleLines: ['こっち見てる？', 'いっしょに遊ぼうよ〜'],
    encouragementLine: 'きみが応援してくれたから最後までがんばれたよ！',
  },
  earnest: {
    id: 'earnest',
    label: 'まじめ',
    summary: '約束を守りコツコツ取り組む優等生',
    petLines: ['ありがとう、励みになるよ！', 'きちんと応えたいな', 'すごく安心するよ'],
    idleLines: ['よし、準備はばっちり', '今日も規則正しくいこう'],
    encouragementLine: 'いい経験になったよ。つぎに向けてまた練習しよう！',
  },
  playful: {
    id: 'playful',
    label: 'やんちゃ',
    summary: '元気いっぱいで遊ぶことが何より大好き',
    petLines: ['わーい！くすぐったいよ！', 'もういっかい遊ぼうぜ！', 'へへっ、元気まんたん！'],
    idleLines: ['うずうずしてきたぞー！', 'かけっこしようぜ！'],
    encouragementLine: '思いっきり暴れられて楽しかったぜ！つぎは勝つぞ！',
  },
};

export const PERSONALITY_LIST: PersonalityId[] = [
  'hardworking',
  'laidback',
  'whimsical',
  'clingy',
  'earnest',
  'playful',
];

export const STAT_KEYS: StatKey[] = ['speed', 'power', 'wit', 'charm', 'tough'];

export const STAT_LABELS: Record<StatKey, string> = {
  speed: '速さ',
  power: '力',
  wit: '賢さ',
  charm: '見た目',
  tough: '丈夫さ',
};

export const STAT_COLORS: Record<StatKey, string> = {
  speed: '#6ec4ff',
  power: '#ff8566',
  wit: '#c699ff',
  charm: '#ff96c5',
  tough: '#85db72',
};

export interface FeedOption {
  id: FeedId;
  name: string;
  shortName: string;
  cost: number;
  hungerGain: number;
  moodGain: number;
  bondGain: number;
  statBoost: Partial<Record<StatKey, number>>;
  description: string;
  icon: 'feed_basic' | 'feed_meat' | 'feed_veggie' | 'feed_sweet';
}

export const FEED_OPTIONS: FeedOption[] = [
  {
    id: 'basic',
    name: '基本のペレット',
    shortName: '基本',
    cost: 0,
    hungerGain: 32,
    moodGain: 3,
    bondGain: 2,
    statBoost: { tough: 1 },
    description: '牧場定番の栄養食。お財布にやさしい。',
    icon: 'feed_basic',
  },
  {
    id: 'meat',
    name: 'スタミナ肉系',
    shortName: '肉系',
    cost: 30,
    hungerGain: 40,
    moodGain: 5,
    bondGain: 3,
    statBoost: { power: 2, tough: 1 },
    description: '食べごたえ抜群！力と丈夫さが伸びる。',
    icon: 'feed_meat',
  },
  {
    id: 'veggie',
    name: 'シャキシャキ野菜系',
    shortName: '野菜系',
    cost: 30,
    hungerGain: 38,
    moodGain: 5,
    bondGain: 3,
    statBoost: { wit: 2, speed: 1 },
    description: '新鮮な高原野菜。賢さと速さが伸びる。',
    icon: 'feed_veggie',
  },
  {
    id: 'sweet',
    name: 'ハチミツ甘い系',
    shortName: '甘い系',
    cost: 35,
    hungerGain: 35,
    moodGain: 10,
    bondGain: 4,
    statBoost: { charm: 2 },
    description: 'とろける甘さ！見た目と機嫌がアップ。',
    icon: 'feed_sweet',
  },
];

export const FEED_OPTION_MAP: Record<FeedId, FeedOption> = FEED_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FeedId, FeedOption>
);

export interface PlayOption {
  id: PlayId;
  name: string;
  shortName: string;
  moodGain: number;
  bondGain: number;
  fatigueCost: number;
  cleanCost: number;
  statBoost: Partial<Record<StatKey, number>>;
  description: string;
}

export const PLAY_OPTIONS: PlayOption[] = [
  {
    id: 'ball',
    name: 'ボール遊び',
    shortName: 'ボール',
    moodGain: 24,
    bondGain: 7,
    fatigueCost: 6,
    cleanCost: 6,
    statBoost: { speed: 1, power: 1 },
    description: '弾むボールを追いかける！速さ・力が少しアップ。',
  },
  {
    id: 'tag',
    name: 'かけっこ遊び',
    shortName: 'かけっこ',
    moodGain: 22,
    bondGain: 7,
    fatigueCost: 8,
    cleanCost: 8,
    statBoost: { speed: 2, tough: 1 },
    description: '牧場を元気よく走る！速さ・丈夫さが少しアップ。',
  },
  {
    id: 'blocks',
    name: 'つみき遊び',
    shortName: 'つみき',
    moodGain: 25,
    bondGain: 7,
    fatigueCost: 4,
    cleanCost: 3,
    statBoost: { wit: 2, charm: 1 },
    description: 'カラフルな積み木で遊ぶ！賢さ・見た目が少しアップ。',
  },
];

export const PLAY_OPTION_MAP: Record<PlayId, PlayOption> = PLAY_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PlayId, PlayOption>
);

export interface TrainingMenuOption {
  stat: StatKey;
  name: string;
  gearName: string;
  baseGain: number;
  fatigueCost: number;
  hungerCost: number;
  cleanCost: number;
  description: string;
}

export const TRAINING_MENUS: TrainingMenuOption[] = [
  {
    stat: 'speed',
    name: 'ダッシュ訓練',
    gearName: 'ランニングレーン',
    baseGain: 5,
    fatigueCost: 18,
    hungerCost: 10,
    cleanCost: 8,
    description: 'ステップワークで「速さ」を伸ばす。',
  },
  {
    stat: 'power',
    name: '丸太押し訓練',
    gearName: 'パワー丸太セット',
    baseGain: 5,
    fatigueCost: 20,
    hungerCost: 11,
    cleanCost: 9,
    description: '力いっぱい押して「力」を伸ばす。',
  },
  {
    stat: 'wit',
    name: 'ひらめき訓練',
    gearName: '知育パズルボード',
    baseGain: 5,
    fatigueCost: 15,
    hungerCost: 8,
    cleanCost: 5,
    description: '仕掛けを解いて「賢さ」を伸ばす。',
  },
  {
    stat: 'charm',
    name: 'ポーズ訓練',
    gearName: 'かがみステージ',
    baseGain: 5,
    fatigueCost: 15,
    hungerCost: 8,
    cleanCost: 6,
    description: '毛並みとポーズで「見た目」を伸ばす。',
  },
  {
    stat: 'tough',
    name: 'たいかん訓練',
    gearName: 'タフネスマット',
    baseGain: 5,
    fatigueCost: 19,
    hungerCost: 10,
    cleanCost: 8,
    description: 'ねばり強く踏ん張り「丈夫さ」を伸ばす。',
  },
];

export const TRAINING_MENU_MAP: Record<StatKey, TrainingMenuOption> =
  TRAINING_MENUS.reduce(
    (acc, item) => {
      acc[item.stat] = item;
      return acc;
    },
    {} as Record<StatKey, TrainingMenuOption>
  );

export const EQUIPMENT_MAX_LEVEL = 3;
export const EQUIPMENT_UPGRADE_COSTS = [80, 160, 280];

export const DEFAULT_EQUIPMENT: EquipmentLevels = {
  speed: 0,
  power: 0,
  wit: 0,
  charm: 0,
  tough: 0,
};

export const DEFAULT_RIVAL_STATE: RivalState = {
  name: 'レン',
  partnerName: 'アッシュ',
  encounters: 0,
  playerWins: 0,
  rivalWins: 0,
  relationship: 'stranger',
  latestLetter: {
    id: 'rival_intro',
    title: 'レンからのあいさつ状',
    body: '「ルーキー階級の決勝で待ってるよ。お互いパートナーをしっかり育てて、いい勝負をしよう！」',
    season: 1,
    unread: true,
  },
};

export interface BodyColorMeta {
  id: BodyColorId;
  label: string;
  main: string;
  shade: string;
  highlight: string;
  belly: string;
  accent: string;
  blush: string;
}

export const BODY_COLORS: Record<BodyColorId, BodyColorMeta> = {
  coral: {
    id: 'coral',
    label: 'さんごレッド',
    main: '#e86858',
    shade: '#b53f35',
    highlight: '#ff9b8c',
    belly: '#fff0e6',
    accent: '#f5b841',
    blush: '#ff7096',
  },
  aqua: {
    id: 'aqua',
    label: 'そらいろブルー',
    main: '#4fa8e0',
    shade: '#2b73a8',
    highlight: '#8fd2ff',
    belly: '#ebf8ff',
    accent: '#ffe066',
    blush: '#ff8da8',
  },
  leaf: {
    id: 'leaf',
    label: 'わかばグリーン',
    main: '#6ec458',
    shade: '#428c32',
    highlight: '#a2e88b',
    belly: '#f2fae8',
    accent: '#f5c242',
    blush: '#ff8b8b',
  },
  sunny: {
    id: 'sunny',
    label: 'ひまわりイエロー',
    main: '#f2be42',
    shade: '#bf851b',
    highlight: '#ffe182',
    belly: '#fff9e3',
    accent: '#eb6c46',
    blush: '#ff8773',
  },
  lavender: {
    id: 'lavender',
    label: 'すみれパープル',
    main: '#9c78e0',
    shade: '#6a49ad',
    highlight: '#c6adff',
    belly: '#f6f0ff',
    accent: '#ffd866',
    blush: '#ff85b3',
  },
  apricot: {
    id: 'apricot',
    label: 'あんずオレンジ',
    main: '#f08b43',
    shade: '#bd5c1e',
    highlight: '#ffb87d',
    belly: '#fff3e3',
    accent: '#5fc470',
    blush: '#ff7582',
  },
  mint: {
    id: 'mint',
    label: 'ミントグリーン',
    main: '#4fc9a4',
    shade: '#2a8f72',
    highlight: '#8ef0d1',
    belly: '#ebfff8',
    accent: '#ffb84d',
    blush: '#ff8da1',
  },
  cream: {
    id: 'cream',
    label: 'ミルククリーム',
    main: '#f0e2c2',
    shade: '#bfa982',
    highlight: '#fff9eb',
    belly: '#ffffff',
    accent: '#e07a5f',
    blush: '#ff8f9c',
  },
};

export const BODY_COLOR_LIST = Object.keys(BODY_COLORS) as BodyColorId[];

export interface BodyShapeMeta {
  id: BodyShapeId;
  label: string;
  shortLabel: string;
  summary: string;
}

export const BODY_SHAPES: Record<BodyShapeId, BodyShapeMeta> = {
  round: {
    id: 'round',
    label: 'まる型',
    shortLabel: 'まる',
    summary: 'ころんと丸みのあるやさしいシルエット',
  },
  spiky: {
    id: 'spiky',
    label: 'とげ型',
    shortLabel: 'とげ',
    summary: 'ツンとしたトゲやツノが映えるクール系',
  },
  fluffy: {
    id: 'fluffy',
    label: 'ほわほわ型',
    shortLabel: 'ほわほわ',
    summary: '雲のようにふっくらもこもこな癒やし系',
  },
  square: {
    id: 'square',
    label: 'かく型',
    shortLabel: 'かく',
    summary: 'しっかり角ばった頼もしいブロック系',
  },
};

export const BODY_SHAPE_LIST: BodyShapeId[] = ['round', 'spiky', 'fluffy', 'square'];

export interface ElementTypeMeta {
  id: ElementType;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  preferredFeed: FeedId;
  feedHint: string;
  eggColor: EggColor;
  skillFlavor: string;
  statBoost: Partial<Record<StatKey, number>>;
}

export const ELEMENT_TYPES: Record<ElementType, ElementTypeMeta> = {
  fire: {
    id: 'fire',
    label: '火タイプ',
    shortLabel: '火',
    color: '#ff8a66',
    bgColor: '#4d231b',
    preferredFeed: 'meat',
    feedHint: '肉系が好きになりやすい',
    eggColor: 'red',
    skillFlavor: '炎エフェクト',
    statBoost: { power: 2 },
  },
  water: {
    id: 'water',
    label: '水タイプ',
    shortLabel: '水',
    color: '#6ec8ff',
    bgColor: '#1b354a',
    preferredFeed: 'veggie',
    feedHint: '野菜系が好きになりやすい',
    eggColor: 'blue',
    skillFlavor: '水しぶきエフェクト',
    statBoost: { wit: 2 },
  },
  grass: {
    id: 'grass',
    label: '草タイプ',
    shortLabel: '草',
    color: '#88e06c',
    bgColor: '#213d20',
    preferredFeed: 'basic',
    feedHint: '基本の餌が好きになりやすい',
    eggColor: 'green',
    skillFlavor: '舞う葉エフェクト',
    statBoost: { tough: 2 },
  },
  thunder: {
    id: 'thunder',
    label: '雷タイプ',
    shortLabel: '雷',
    color: '#ffe066',
    bgColor: '#473915',
    preferredFeed: 'sweet',
    feedHint: '甘い系が好きになりやすい',
    eggColor: 'yellow',
    skillFlavor: '電撃エフェクト',
    statBoost: { speed: 2 },
  },
  earth: {
    id: 'earth',
    label: '土タイプ',
    shortLabel: '土',
    color: '#d9a46c',
    bgColor: '#3d2c1d',
    preferredFeed: 'meat',
    feedHint: '肉系や基本が好きになりやすい',
    eggColor: 'green',
    skillFlavor: '岩と土煙エフェクト',
    statBoost: { tough: 1, power: 1 },
  },
};

export const ELEMENT_TYPE_LIST: ElementType[] = ['fire', 'water', 'grass', 'thunder', 'earth'];

export function inferElementTypeFromLegacy(
  eggColor?: EggColor,
  bodyColor?: BodyColorId
): ElementType {
  if (eggColor === 'red') return 'fire';
  if (eggColor === 'blue') return 'water';
  if (eggColor === 'yellow') return 'thunder';
  if (eggColor === 'green') {
    return bodyColor === 'cream' || bodyColor === 'apricot' ? 'earth' : 'grass';
  }
  if (bodyColor === 'coral' || bodyColor === 'apricot') return 'fire';
  if (bodyColor === 'aqua' || bodyColor === 'lavender') return 'water';
  if (bodyColor === 'sunny') return 'thunder';
  if (bodyColor === 'cream') return 'earth';
  return 'grass';
}

export interface PatternMeta {
  id: PatternId;
  label: string;
  shortLabel: string;
  isRare: boolean;
}

export const PATTERN_META: Record<PatternId, PatternMeta> = {
  plain: { id: 'plain', label: 'すべすべ無地', shortLabel: 'なし', isRare: false },
  stripes: { id: 'stripes', label: 'しましま模様', shortLabel: 'しま', isRare: false },
  spots: { id: 'spots', label: 'てんてん模様', shortLabel: 'てんてん', isRare: false },
  starlight: { id: 'starlight', label: 'ほしぞら模様', shortLabel: 'ほし', isRare: false },
  heart: { id: 'heart', label: 'ハート模様', shortLabel: 'ハート', isRare: false },
  rainbow: { id: 'rainbow', label: 'にじいろ模様', shortLabel: 'にじ', isRare: true },
};

export const CUSTOM_PATTERN_LIST: PatternId[] = [
  'plain',
  'stripes',
  'spots',
  'starlight',
  'heart',
];

export const RANDOM_PARTNER_NAMES = [
  'ぽこまる',
  'もっち',
  'ぴーたん',
  'ころん',
  'まるる',
  'ふわり',
  'ぽんた',
  'きなこ',
  'みるく',
  'そらまめ',
  'ちろる',
  'もこすけ',
  'ぷりん',
  'こむぎ',
  'ラムネ',
  'ひなた',
  'あんず',
  'くるみ',
  'てんてん',
  'ルル',
];

export const ACTION_DURATIONS = {
  feed: 12,
  train: 20,
  play: 14,
  pet: 4,
  wash: 9,
  cure: 6,
  rest: 18,
};

export function pickRandomName(exclude?: string): string {
  const candidates = RANDOM_PARTNER_NAMES.filter((n) => n !== exclude);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 'ぽこまる';
}

export function formatTodayLabel(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}
