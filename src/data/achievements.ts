import type {
  AccessoryId,
  AchievementCategory,
  AchievementDef,
  DecorationId,
  GlobalStatsCounters,
  Partner,
  PartnerFormId,
} from '../types/game';
import { STAT_KEYS } from './gameData';

export const ACHIEVEMENT_CATEGORIES: { id: AchievementCategory; label: string }[] = [
  { id: 'raising', label: '育成' },
  { id: 'bond', label: '絆' },
  { id: 'battle', label: 'バトル' },
  { id: 'life', label: '暮らし' },
];

export const DEFAULT_STATS_COUNTERS: GlobalStatsCounters = {
  totalPets: 0,
  totalFavFeeds: 0,
  totalWalkSteps: 0,
  totalWalkWins: 0,
  currentWinStreak: 0,
  bestWinStreak: 0,
  totalCures: 0,
  totalSkillsUsed: 0,
  wonSpecialistMatch: false,
};

export const ACHIEVEMENTS: AchievementDef[] = [
  // --- 育成 (raising) ---
  {
    id: 'raise_child',
    category: 'raising',
    name: 'はじめの一歩',
    description: 'パートナーが少年期に成長した',
    isUnique: false,
  },
  {
    id: 'raise_mature',
    category: 'raising',
    name: '一人前の相棒',
    description: 'パートナーが成熟期へ進化した',
    isUnique: false,
  },
  {
    id: 'raise_cap250',
    category: 'raising',
    name: '極みの鍛錬',
    description: 'いずれかの戦闘パラメータを250まで育てた',
    isUnique: false,
  },
  {
    id: 'raise_evo5',
    category: 'raising',
    name: '多彩なきずな',
    description: '進化図鑑で5形態以上の姿に到達した',
    isUnique: true,
  },

  // --- 絆 (bond) ---
  {
    id: 'bond_100',
    category: 'bond',
    name: 'こころ通う相棒',
    description: 'パートナーの絆が100に到達した',
    isUnique: false,
  },
  {
    id: 'bond_300',
    category: 'bond',
    name: '揺るぎないきずな',
    description: 'パートナーの絆が300に到達した',
    isUnique: false,
  },
  {
    id: 'bond_pet100',
    category: 'bond',
    name: 'なでなでマスター',
    description: '累計で100回パートナーを撫でた',
    isUnique: true,
  },
  {
    id: 'bond_fav100',
    category: 'bond',
    name: '大好物ソムリエ',
    description: '好きな餌を累計100回あげた',
    isUnique: true,
  },

  // --- バトル (battle) ---
  {
    id: 'battle_first_win',
    category: 'battle',
    name: '初優勝の輝き',
    description: '大会で初めて優勝した',
    isUnique: false,
  },
  {
    id: 'battle_champ',
    category: 'battle',
    name: 'グランドチャンピオン',
    description: '全20大会を制覇しグランドチャンピオンに輝いた',
    isUnique: false,
  },
  {
    id: 'battle_specialist',
    category: 'battle',
    name: '一点特化の覇者',
    description: '1つの能力が他より30以上高い特化育成で優勝した',
    isUnique: true,
  },
  {
    id: 'battle_streak5',
    category: 'battle',
    name: '連勝街道',
    description: '公式戦または無限防衛戦で5連勝を達成した',
    isUnique: true,
  },

  // --- 暮らし (life) ---
  {
    id: 'life_home1',
    category: 'life',
    name: 'おかえりのおうち',
    description: '成熟したパートナーを殿堂入りさせておうちへ迎えた',
    isUnique: false,
  },
  {
    id: 'life_walk10',
    category: 'life',
    name: 'おさんぽ日和',
    description: 'おさんぽ探索で累計10エリア以上歩いた',
    isUnique: false,
  },
  {
    id: 'life_deco3',
    category: 'life',
    name: 'おしゃれ牧場',
    description: '牧場の飾り・装備品を合計3個以上あつめた',
    isUnique: false,
  },
  {
    id: 'life_learn_skill',
    category: 'life',
    name: '見て覚えた！',
    description: 'おさんぽ探索で野良モンスターの特技を覚えて習得した',
    isUnique: true,
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = ACHIEVEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, AchievementDef>
);

export interface AchievementEvalContext {
  partner: Partner;
  homePartners: Partner[];
  discoveredForms: PartnerFormId[];
  isGrandChampion: boolean;
  ladderProgress: number;
  legendBestStreak: number;
  ownedDecorations: DecorationId[];
  ownedAccessories: AccessoryId[];
  counters: GlobalStatsCounters;
}

export function isPartnerSpecialist(partner: Partner): boolean {
  const vals = STAT_KEYS.map((k) => partner.stats[k]).sort((a, b) => b - a);
  return vals[0] - vals[1] >= 30;
}

export function evaluateUnlockedAchievements(
  ctx: AchievementEvalContext,
  alreadyUnlocked: string[]
): { unlocked: string[]; newlyUnlocked: AchievementDef[] } {
  const set = new Set<string>(alreadyUnlocked);
  const allPartners = [ctx.partner, ...ctx.homePartners];

  const maxBond = Math.max(...allPartners.map((p) => p.bond));
  const hasChildOrAbove = allPartners.some((p) => p.stage !== 'baby');
  const hasMature = allPartners.some((p) => p.stage === 'mature');
  const hasStat250 = allPartners.some((p) => STAT_KEYS.some((k) => p.stats[k] >= 250));
  const hasAnyWin =
    ctx.ladderProgress >= 1 ||
    allPartners.some((p) => p.tournamentHistory.some((h) => h.won));
  const hasHallOfFame = ctx.homePartners.some((p) => p.isHallOfFame || p.stage === 'mature') || Boolean(ctx.partner.isHallOfFame);
  const hasLearnedSkill = allPartners.some((p) => (p.learnedSkills?.length ?? 0) > 0);
  const totalCosmetics = ctx.ownedDecorations.length + ctx.ownedAccessories.length;
  const bestStreak = Math.max(ctx.counters.bestWinStreak, ctx.legendBestStreak);

  const checks: Record<string, boolean> = {
    raise_child: hasChildOrAbove,
    raise_mature: hasMature,
    raise_cap250: hasStat250,
    raise_evo5: ctx.discoveredForms.length >= 5,

    bond_100: maxBond >= 100,
    bond_300: maxBond >= 300,
    bond_pet100: ctx.counters.totalPets >= 100,
    bond_fav100: ctx.counters.totalFavFeeds >= 100,

    battle_first_win: hasAnyWin,
    battle_champ: ctx.isGrandChampion,
    battle_specialist: ctx.counters.wonSpecialistMatch,
    battle_streak5: bestStreak >= 5,

    life_home1: hasHallOfFame,
    life_walk10: ctx.counters.totalWalkSteps >= 10,
    life_deco3: totalCosmetics >= 3,
    life_learn_skill: hasLearnedSkill,
  };

  const newlyUnlocked: AchievementDef[] = [];
  for (const def of ACHIEVEMENTS) {
    if (!set.has(def.id) && checks[def.id]) {
      set.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  return { unlocked: Array.from(set), newlyUnlocked };
}
