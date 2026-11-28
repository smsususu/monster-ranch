import type {
  BattleRestriction,
  BodyColorId,
  LadderTournamentDef,
  LearnedSkill,
  Partner,
  PartnerFormId,
  PartnerStats,
  PatternId,
  PersonalityId,
  SkillAffinity,
} from '../types/game';
import {
  ALL_MATURE_FORMS,
  BODY_COLOR_LIST,
  PERSONALITY_LIST,
  YOUTH_FORMS,
} from './gameData';

export const WILD_LEARNABLE_SKILLS: LearnedSkill[] = [
  {
    id: 'wild_flame_tackle',
    name: 'ほのおタックル',
    affinity: 'power',
    power: 1.56,
    maxUses: 3,
    description: '熱い勢いでぶつかる剛の特技（野良から習得）',
  },
  {
    id: 'wild_iron_crush',
    name: '岩くだきプレス',
    affinity: 'power',
    power: 1.66,
    maxUses: 3,
    description: 'ずっしり重い一撃を叩き込む剛の特技（野良から習得）',
  },
  {
    id: 'wild_leaf_gale',
    name: 'リーフ旋風',
    affinity: 'speed',
    power: 1.56,
    maxUses: 3,
    description: '葉っぱの風を巻き起こす迅の特技（野良から習得）',
  },
  {
    id: 'wild_sonic_dive',
    name: 'ソニックダイブ',
    affinity: 'speed',
    power: 1.68,
    maxUses: 3,
    description: '目にも留まらぬ急降下を放つ迅の特技（野良から習得）',
  },
  {
    id: 'wild_aqua_wave',
    name: 'みずしぶき波',
    affinity: 'wit',
    power: 1.58,
    maxUses: 3,
    description: '澄んだ波で相手を翻弄する智の特技（野良から習得）',
  },
  {
    id: 'wild_prism_ray',
    name: 'プリズム光線',
    affinity: 'wit',
    power: 1.7,
    maxUses: 3,
    description: 'まばゆい光の束を放つ智の特技（野良から習得）',
  },
];

const WALK_AREA_PREFIXES = [
  'そよかぜ',
  'ひだまり',
  'きらめき',
  'こもれび',
  'ほしぞら',
  'あかつき',
  'にじいろ',
  'しずかな',
];

const WALK_AREA_SUFFIXES = [
  '小道',
  '林',
  '草原',
  'せせらぎ',
  '丘',
  '渓谷',
  '遺跡',
  '花畑',
];

export function getWalkAreaName(depth: number): string {
  const pre = WALK_AREA_PREFIXES[(depth - 1) % WALK_AREA_PREFIXES.length];
  const suf = WALK_AREA_SUFFIXES[Math.floor((depth - 1) / 2) % WALK_AREA_SUFFIXES.length];
  return `エリア${depth}「${pre}${suf}」`;
}

const WILD_NAMES = [
  'のらぽこ',
  'もりのすけ',
  'かぜまる',
  'みずたま',
  'こだま',
  'どんぐり',
  'きつねび',
  'そらっぴ',
  'つゆだま',
  'ほしころ',
];

const LEGEND_PREFIXES = ['覇王', '星天', '疾風', '蒼穹', '黄金', '不屈', '閃光', '聖域'];
const LEGEND_NAMES = [
  'レグルス',
  'アルタイル',
  'シリウス',
  'ヴェガ',
  'オリオン',
  'スピカ',
  'プロキオン',
  'アークトゥルス',
];

const PATTERNS: PatternId[] = ['plain', 'spots', 'stripes', 'heart', 'starlight', 'rainbow'];
const AFFINITIES: SkillAffinity[] = ['power', 'speed', 'wit'];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createWildWalkOpponent(
  partner: Partner,
  depth: number
): { tournament: LadderTournamentDef; wildSkill: LearnedSkill } {
  const wildSkill = pick(WILD_LEARNABLE_SKILLS);
  const personality = pick(PERSONALITY_LIST);
  const color = pick(BODY_COLOR_LIST);
  const pattern = pick(PATTERNS);

  let form: PartnerFormId = 'baby';
  if (depth >= 9 || partner.stage === 'mature') {
    form = pick(ALL_MATURE_FORMS);
  } else if (depth >= 4 || partner.stage === 'youth') {
    form = pick(YOUTH_FORMS);
  } else if (depth >= 2 || partner.stage === 'child') {
    form = 'child';
  }

  // Scale gently with partner stats + depth so exploration stays fun & endless
  const avgStat =
    (partner.stats.speed +
      partner.stats.power +
      partner.stats.wit +
      partner.stats.charm +
      partner.stats.tough) /
    5;
  const depthScale = Math.min(245, Math.round(avgStat * 0.78 + depth * 5 + 8));
  const jitter = () => Math.max(8, Math.round(depthScale * (0.88 + Math.random() * 0.24)));

  const enemyAffinity = wildSkill.affinity;
  const effectiveAgainst: SkillAffinity =
    enemyAffinity === 'speed' ? 'power' : enemyAffinity === 'wit' ? 'speed' : 'wit';

  const baseStats: PartnerStats = {
    speed: jitter(),
    power: jitter(),
    wit: jitter(),
    charm: jitter(),
    tough: jitter(),
  };

  const name = pick(WILD_NAMES);

  return {
    wildSkill,
    tournament: {
      index: 200 + depth,
      rankId: 'rookie',
      rankLabel: 'おさんぽ',
      stepInRank: depth,
      name: `${getWalkAreaName(depth)}の野良バトル`,
      prize: 25 + Math.min(180, depth * 8),
      isRivalMatch: false,
      isGrandChampion: false,
      topicStatHint: `奥地レベル${depth}（特技を「見て覚える」チャンス！）`,
      effectiveSkillAffinity: effectiveAgainst,
      opponentName: name,
      opponentTitle: `エリア${depth}の野良モンスター`,
      opponentPersonality: personality,
      opponentAffinity: enemyAffinity,
      opponentForm: form,
      opponentColor: color,
      opponentPattern: pattern,
      opponentSkillName: wildSkill.name,
      baseStats,
    },
  };
}

export function getLegendRestrictionForMatch(nextWinNumber: number): {
  restriction: BattleRestriction;
  label: string;
} {
  if (nextWinNumber > 0 && nextWinNumber % 10 === 0) {
    const cycle = (nextWinNumber / 10) % 3;
    if (cycle === 1) {
      return {
        restriction: 'no_skill',
        label: `【${nextWinNumber}連勝・縛り戦】とくぎ禁止！こうげき＆おうえんで勝負！`,
      };
    }
    if (cycle === 2) {
      return {
        restriction: 'no_cheer',
        label: `【${nextWinNumber}連勝・縛り戦】おうえん禁止！回復なしで勝ち抜け！`,
      };
    }
    return {
      restriction: 'high_stakes',
      label: `【${nextWinNumber}連勝・縛り戦】超真剣勝負！お互いの与ダメージ1.25倍！`,
    };
  }
  return { restriction: 'none', label: '' };
}

export function createLegendLeagueTournament(
  streak: number
): {
  tournament: LadderTournamentDef;
  restriction: BattleRestriction;
  restrictionLabel: string;
} {
  const matchNumber = streak + 1;
  const { restriction, label } = getLegendRestrictionForMatch(matchNumber);

  const affinity = pick(AFFINITIES);
  const personality = pick(PERSONALITY_LIST);
  const form = pick(ALL_MATURE_FORMS);
  const color = pick(BODY_COLOR_LIST);
  const pattern = pick(PATTERNS);
  const skill =
    WILD_LEARNABLE_SKILLS.find((s) => s.affinity === affinity) ?? WILD_LEARNABLE_SKILLS[0];
  const effectiveAgainst: SkillAffinity =
    affinity === 'speed' ? 'power' : affinity === 'wit' ? 'speed' : 'wit';

  // Starts near Champion level (~165) and climbs steadily with every win
  const baseVal = Math.min(280, 162 + streak * 7);
  const roll = (bonus = 0) =>
    Math.max(120, Math.round(baseVal + bonus + (Math.random() * 18 - 9)));

  const baseStats: PartnerStats = {
    speed: roll(affinity === 'speed' ? 16 : 0),
    power: roll(affinity === 'power' ? 16 : 0),
    wit: roll(affinity === 'wit' ? 16 : 0),
    charm: roll(0),
    tough: roll(8),
  };

  const opponentName = `${pick(LEGEND_NAMES)}`;
  const opponentTitle = `${pick(LEGEND_PREFIXES)}の挑戦者（第${matchNumber}戦）`;

  return {
    restriction,
    restrictionLabel: label,
    tournament: {
      index: 100 + matchNumber,
      rankId: 'champion',
      rankLabel: 'レジェンド',
      stepInRank: matchNumber,
      name:
        restriction !== 'none'
          ? `レジェンド防衛戦 #${matchNumber}（縛り戦）`
          : `レジェンド無限防衛戦 #${matchNumber}`,
      prize: 320 + Math.min(900, streak * 35),
      isRivalMatch: false,
      isGrandChampion: false,
      topicStatHint:
        restriction !== 'none'
          ? label
          : `現在${streak}連勝中 · 勝つほど強敵が出現！`,
      effectiveSkillAffinity: effectiveAgainst,
      opponentName,
      opponentTitle,
      opponentPersonality: personality,
      opponentAffinity: affinity,
      opponentForm: form,
      opponentColor: color,
      opponentPattern: pattern,
      opponentSkillName: skill.name,
      baseStats,
    },
  };
}
