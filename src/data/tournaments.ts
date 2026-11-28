import type {
  GrowthStage,
  LadderRankId,
  LadderTournamentDef,
  Partner,
  PartnerFormId,
  PartnerStats,
  RivalRelationship,
  RivalState,
} from '../types/game';

export const LADDER_RANKS: { id: LadderRankId; label: string; color: string; themeHint: string }[] = [
  { id: 'rookie', label: 'ルーキー', color: '#9be880', themeHint: '基本バランス入門' },
  { id: 'bronze', label: 'ブロンズ', color: '#e6a567', themeHint: '力＆丈夫さがカギ' },
  { id: 'silver', label: 'シルバー', color: '#8fd2ff', themeHint: '速さ勝負がカギ' },
  { id: 'gold', label: 'ゴールド', color: '#ffd866', themeHint: '賢さ＆特技戦がカギ' },
  { id: 'champion', label: 'チャンピオン', color: '#ff96c5', themeHint: '総合力＆絆の頂上決戦' },
];

// 5 Ranks x 4 Tournaments = 20 Ladder Tournaments
// Effective affinity triangle: power > speed > wit > power
// (If opponentAffinity is 'speed', player's 'power' skill is ◎ effective!)
export const LADDER_TOURNAMENTS: LadderTournamentDef[] = [
  // --- ROOKIE (0..3) ---
  {
    index: 0,
    rankId: 'rookie',
    rankLabel: 'ルーキー',
    stepInRank: 1,
    name: 'ルーキー牧場カップ',
    prize: 100,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '力・丈夫さ（剛とくぎ◎）',
    effectiveSkillAffinity: 'power',
    opponentName: 'こむぎ丸',
    opponentTitle: 'ルーキー挑戦者',
    opponentPersonality: 'playful',
    opponentAffinity: 'speed',
    opponentForm: 'baby',
    opponentColor: 'cream',
    opponentPattern: 'plain',
    opponentSkillName: 'ころころダッシュ',
    baseStats: { speed: 12, power: 10, wit: 10, charm: 10, tough: 11 },
  },
  {
    index: 1,
    rankId: 'rookie',
    rankLabel: 'ルーキー',
    stepInRank: 2,
    name: 'ルーキー草原杯',
    prize: 120,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '速さ・賢さ（迅とくぎ◎）',
    effectiveSkillAffinity: 'speed',
    opponentName: 'ポコ太',
    opponentTitle: 'のんびり牧場っ子',
    opponentPersonality: 'laidback',
    opponentAffinity: 'wit',
    opponentForm: 'baby',
    opponentColor: 'leaf',
    opponentPattern: 'spots',
    opponentSkillName: 'はっぱひらめき',
    baseStats: { speed: 13, power: 13, wit: 15, charm: 12, tough: 14 },
  },
  {
    index: 2,
    rankId: 'rookie',
    rankLabel: 'ルーキー',
    stepInRank: 3,
    name: 'ルーキー元気杯',
    prize: 140,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '賢さ・丈夫さ（智とくぎ◎）',
    effectiveSkillAffinity: 'wit',
    opponentName: 'ガッツ',
    opponentTitle: '力じまんのルーキー',
    opponentPersonality: 'hardworking',
    opponentAffinity: 'power',
    opponentForm: 'child',
    opponentColor: 'coral',
    opponentPattern: 'stripes',
    opponentSkillName: 'どすこいアタック',
    baseStats: { speed: 15, power: 19, wit: 13, charm: 14, tough: 18 },
  },
  {
    index: 3,
    rankId: 'rookie',
    rankLabel: 'ルーキー',
    stepInRank: 4,
    name: 'ルーキー階級 決勝戦',
    prize: 180,
    isRivalMatch: true,
    isGrandChampion: false,
    topicStatHint: '総合力（剛とくぎ◎・ライバル戦）',
    effectiveSkillAffinity: 'power',
    opponentName: 'アッシュ',
    opponentTitle: 'レンのパートナー',
    opponentPersonality: 'earnest',
    opponentAffinity: 'speed',
    opponentForm: 'child',
    opponentColor: 'aqua',
    opponentPattern: 'starlight',
    opponentSkillName: 'アッシュドライブ',
    baseStats: { speed: 22, power: 20, wit: 18, charm: 18, tough: 20 },
  },

  // --- BRONZE (4..7) — Power & Toughness focus ---
  {
    index: 4,
    rankId: 'bronze',
    rankLabel: 'ブロンズ',
    stepInRank: 1,
    name: 'ブロンズ丸太カップ',
    prize: 200,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '力・賢さ（智とくぎ◎）',
    effectiveSkillAffinity: 'wit',
    opponentName: 'ガンモ',
    opponentTitle: '丸太押しの達人',
    opponentPersonality: 'hardworking',
    opponentAffinity: 'power',
    opponentForm: 'child',
    opponentColor: 'apricot',
    opponentPattern: 'stripes',
    opponentSkillName: 'まるたクラッシュ',
    baseStats: { speed: 22, power: 34, wit: 20, charm: 20, tough: 32 },
  },
  {
    index: 5,
    rankId: 'bronze',
    rankLabel: 'ブロンズ',
    stepInRank: 2,
    name: 'ブロンズ岩場杯',
    prize: 220,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '賢さ・丈夫さ（智とくぎ◎）',
    effectiveSkillAffinity: 'wit',
    opponentName: 'ドッスン',
    opponentTitle: 'ブロンズの鉄壁',
    opponentPersonality: 'laidback',
    opponentAffinity: 'power',
    opponentForm: 'youth_power',
    opponentColor: 'coral',
    opponentPattern: 'plain',
    opponentSkillName: 'ヘビープレス',
    baseStats: { speed: 24, power: 40, wit: 22, charm: 24, tough: 38 },
  },
  {
    index: 6,
    rankId: 'bronze',
    rankLabel: 'ブロンズ',
    stepInRank: 3,
    name: 'ブロンズ力くらべ',
    prize: 240,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '力・速さ（剛とくぎ◎）',
    effectiveSkillAffinity: 'power',
    opponentName: 'ハヤブサ',
    opponentTitle: '突貫ファイター',
    opponentPersonality: 'playful',
    opponentAffinity: 'speed',
    opponentForm: 'youth_speed',
    opponentColor: 'sunny',
    opponentPattern: 'stripes',
    opponentSkillName: 'ソニックタックル',
    baseStats: { speed: 38, power: 38, wit: 26, charm: 28, tough: 36 },
  },
  {
    index: 7,
    rankId: 'bronze',
    rankLabel: 'ブロンズ',
    stepInRank: 4,
    name: 'ブロンズ階級 決勝戦',
    prize: 290,
    isRivalMatch: true,
    isGrandChampion: false,
    topicStatHint: '力・丈夫さ（智とくぎ◎・ライバル戦）',
    effectiveSkillAffinity: 'wit',
    opponentName: 'アッシュ',
    opponentTitle: 'レンのパートナー',
    opponentPersonality: 'earnest',
    opponentAffinity: 'power',
    opponentForm: 'youth_power',
    opponentColor: 'aqua',
    opponentPattern: 'starlight',
    opponentSkillName: 'ブレイズインパクト',
    baseStats: { speed: 38, power: 48, wit: 36, charm: 34, tough: 44 },
  },

  // --- SILVER (8..11) — Speed focus ---
  {
    index: 8,
    rankId: 'silver',
    rankLabel: 'シルバー',
    stepInRank: 1,
    name: 'シルバー疾風カップ',
    prize: 310,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '速さ・力（剛とくぎ◎）',
    effectiveSkillAffinity: 'power',
    opponentName: 'カゼマル',
    opponentTitle: '草原のスピードスター',
    opponentPersonality: 'playful',
    opponentAffinity: 'speed',
    opponentForm: 'youth_speed',
    opponentColor: 'mint',
    opponentPattern: 'stripes',
    opponentSkillName: 'ウインドエッジ',
    baseStats: { speed: 62, power: 48, wit: 42, charm: 45, tough: 48 },
  },
  {
    index: 9,
    rankId: 'silver',
    rankLabel: 'シルバー',
    stepInRank: 2,
    name: 'シルバー流星杯',
    prize: 340,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '力・丈夫さ（剛とくぎ◎）',
    effectiveSkillAffinity: 'power',
    opponentName: 'シロップ',
    opponentTitle: '華麗なる走者',
    opponentPersonality: 'whimsical',
    opponentAffinity: 'speed',
    opponentForm: 'star',
    opponentColor: 'sunny',
    opponentPattern: 'heart',
    opponentSkillName: 'グリッターダッシュ',
    baseStats: { speed: 72, power: 54, wit: 50, charm: 66, tough: 54 },
  },
  {
    index: 10,
    rankId: 'silver',
    rankLabel: 'シルバー',
    stepInRank: 3,
    name: 'シルバー天空杯',
    prize: 370,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '速さ・賢さ（迅とくぎ◎）',
    effectiveSkillAffinity: 'speed',
    opponentName: 'ミントス',
    opponentTitle: '冷静な策士',
    opponentPersonality: 'earnest',
    opponentAffinity: 'wit',
    opponentForm: 'youth_wit',
    opponentColor: 'lavender',
    opponentPattern: 'spots',
    opponentSkillName: 'プリズムビーム',
    baseStats: { speed: 68, power: 56, wit: 74, charm: 58, tough: 60 },
  },
  {
    index: 11,
    rankId: 'silver',
    rankLabel: 'シルバー',
    stepInRank: 4,
    name: 'シルバー階級 決勝戦',
    prize: 430,
    isRivalMatch: true,
    isGrandChampion: false,
    topicStatHint: '速さ・力（剛とくぎ◎・ライバル戦）',
    effectiveSkillAffinity: 'power',
    opponentName: 'アッシュ',
    opponentTitle: 'レンのパートナー',
    opponentPersonality: 'earnest',
    opponentAffinity: 'speed',
    opponentForm: 'youth_speed',
    opponentColor: 'aqua',
    opponentPattern: 'starlight',
    opponentSkillName: 'テンペストラッシュ',
    baseStats: { speed: 84, power: 70, wit: 66, charm: 64, tough: 72 },
  },

  // --- GOLD (12..15) — Wit & Skill focus ---
  {
    index: 12,
    rankId: 'gold',
    rankLabel: 'ゴールド',
    stepInRank: 1,
    name: 'ゴールド知恵の杯',
    prize: 460,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '速さ・賢さ（迅とくぎ◎）',
    effectiveSkillAffinity: 'speed',
    opponentName: 'アルカナ',
    opponentTitle: '星読みの術師',
    opponentPersonality: 'whimsical',
    opponentAffinity: 'wit',
    opponentForm: 'mage',
    opponentColor: 'lavender',
    opponentPattern: 'starlight',
    opponentSkillName: 'スターフレア',
    baseStats: { speed: 88, power: 78, wit: 108, charm: 95, tough: 84 },
  },
  {
    index: 13,
    rankId: 'gold',
    rankLabel: 'ゴールド',
    stepInRank: 2,
    name: 'ゴールド軍師杯',
    prize: 500,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '速さ・丈夫さ（迅とくぎ◎）',
    effectiveSkillAffinity: 'speed',
    opponentName: 'クロガネ',
    opponentTitle: '堅守のタクティシャン',
    opponentPersonality: 'earnest',
    opponentAffinity: 'wit',
    opponentForm: 'tactician',
    opponentColor: 'leaf',
    opponentPattern: 'stripes',
    opponentSkillName: 'カウンターウェーブ',
    baseStats: { speed: 92, power: 88, wit: 114, charm: 84, tough: 106 },
  },
  {
    index: 14,
    rankId: 'gold',
    rankLabel: 'ゴールド',
    stepInRank: 3,
    name: 'ゴールド輝き杯',
    prize: 540,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '賢さ・力（智とくぎ◎）',
    effectiveSkillAffinity: 'wit',
    opponentName: 'レオン',
    opponentTitle: '黄金のヒーロー',
    opponentPersonality: 'hardworking',
    opponentAffinity: 'power',
    opponentForm: 'hero',
    opponentColor: 'sunny',
    opponentPattern: 'rainbow',
    opponentSkillName: 'ゴールデンブレイク',
    baseStats: { speed: 100, power: 120, wit: 96, charm: 115, tough: 108 },
  },
  {
    index: 15,
    rankId: 'gold',
    rankLabel: 'ゴールド',
    stepInRank: 4,
    name: 'ゴールド階級 決勝戦',
    prize: 620,
    isRivalMatch: true,
    isGrandChampion: false,
    topicStatHint: '賢さ・絆（迅とくぎ◎・ライバル戦）',
    effectiveSkillAffinity: 'speed',
    opponentName: 'アッシュ',
    opponentTitle: 'レンのパートナー',
    opponentPersonality: 'earnest',
    opponentAffinity: 'wit',
    opponentForm: 'sage',
    opponentColor: 'aqua',
    opponentPattern: 'starlight',
    opponentSkillName: '蒼穹ハーモニー',
    baseStats: { speed: 112, power: 108, wit: 126, charm: 112, tough: 118 },
  },

  // --- CHAMPION (16..19) — All-out summit ---
  {
    index: 16,
    rankId: 'champion',
    rankLabel: 'チャンピオン',
    stepInRank: 1,
    name: 'チャンピオン鉄壁戦',
    prize: 680,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '賢さ・丈夫さ（智とくぎ◎）',
    effectiveSkillAffinity: 'wit',
    opponentName: 'タイタン',
    opponentTitle: '不動のガーディアン',
    opponentPersonality: 'hardworking',
    opponentAffinity: 'power',
    opponentForm: 'guardian',
    opponentColor: 'coral',
    opponentPattern: 'stripes',
    opponentSkillName: 'ギガシールドバッシュ',
    baseStats: { speed: 122, power: 158, wit: 118, charm: 120, tough: 162 },
  },
  {
    index: 17,
    rankId: 'champion',
    rankLabel: 'チャンピオン',
    stepInRank: 2,
    name: 'チャンピオン疾風戦',
    prize: 760,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '力・丈夫さ（剛とくぎ◎）',
    effectiveSkillAffinity: 'power',
    opponentName: 'ゼファー',
    opponentTitle: '音速のランナー改',
    opponentPersonality: 'playful',
    opponentAffinity: 'speed',
    opponentForm: 'runner_kai',
    opponentColor: 'mint',
    opponentPattern: 'starlight',
    opponentSkillName: 'マッハストーム',
    baseStats: { speed: 172, power: 146, wit: 132, charm: 138, tough: 152 },
  },
  {
    index: 18,
    rankId: 'champion',
    rankLabel: 'チャンピオン',
    stepInRank: 3,
    name: 'チャンピオン星天戦',
    prize: 850,
    isRivalMatch: false,
    isGrandChampion: false,
    topicStatHint: '速さ・絆（迅とくぎ◎）',
    effectiveSkillAffinity: 'speed',
    opponentName: 'セレスティア',
    opponentTitle: '星天のメイジ',
    opponentPersonality: 'whimsical',
    opponentAffinity: 'wit',
    opponentForm: 'mage',
    opponentColor: 'lavender',
    opponentPattern: 'rainbow',
    opponentSkillName: 'コズミックノヴァ',
    baseStats: { speed: 152, power: 144, wit: 184, charm: 170, tough: 156 },
  },
  {
    index: 19,
    rankId: 'champion',
    rankLabel: 'チャンピオン',
    stepInRank: 4,
    name: 'グランドチャンピオン戦',
    prize: 1200,
    isRivalMatch: true,
    isGrandChampion: true,
    topicStatHint: '全能力＆絆の総力戦（ライバル最終決戦）',
    effectiveSkillAffinity: 'power',
    opponentName: 'アッシュ',
    opponentTitle: '最強のライバル・レンの相棒',
    opponentPersonality: 'earnest',
    opponentAffinity: 'speed',
    opponentForm: 'hero',
    opponentColor: 'aqua',
    opponentPattern: 'starlight',
    opponentSkillName: '蒼ききずなブレード',
    baseStats: { speed: 178, power: 178, wit: 168, charm: 166, tough: 176 },
  },
];

export function getCurrentLadderTournament(ladderProgress: number): LadderTournamentDef {
  const idx = Math.max(0, Math.min(LADDER_TOURNAMENTS.length - 1, ladderProgress));
  return LADDER_TOURNAMENTS[idx];
}

// Rival partner dynamically matches the player's growth stage and adapts stats gently
export function getRivalFormForStage(stage: GrowthStage, tournamentIndex: number): PartnerFormId {
  if (stage === 'baby') return 'baby';
  if (stage === 'child') return 'child';
  if (stage === 'youth') {
    if (tournamentIndex <= 7) return 'youth_power';
    if (tournamentIndex <= 11) return 'youth_speed';
    return 'youth_wit';
  }
  // Mature rival forms
  if (tournamentIndex >= 19) return 'hero';
  if (tournamentIndex >= 15) return 'sage';
  return 'wind';
}

export function computeRivalScaledStats(
  baseStats: PartnerStats,
  playerStats: PartnerStats,
  isGrandChampion: boolean
): PartnerStats {
  // Blend 55% tier baseline + 45% player's current stats (slightly gentle so never an unwinnable wall)
  const factor = isGrandChampion ? 0.98 : 0.94;
  const blend = (base: number, pl: number) =>
    Math.max(10, Math.round(base * 0.52 + pl * 0.48 * factor));

  return {
    speed: blend(baseStats.speed, playerStats.speed),
    power: blend(baseStats.power, playerStats.power),
    wit: blend(baseStats.wit, playerStats.wit),
    charm: blend(baseStats.charm, playerStats.charm),
    tough: blend(baseStats.tough, playerStats.tough),
  };
}

export function getNextRivalRelationship(
  encounters: number,
  playerWins: number
): RivalRelationship {
  if (encounters >= 4 || playerWins >= 3) return 'best_rival';
  if (encounters >= 2 || playerWins >= 1) return 'respected';
  if (encounters >= 1) return 'rival';
  return 'stranger';
}

export function getRivalPostMatchMessage(
  rival: RivalState,
  playerWon: boolean,
  partnerName: string,
  isGrandChampion: boolean
): string {
  if (isGrandChampion) {
    return playerWon
      ? `レン「すごい…！${partnerName}ときみの絆に完敗だ！グランドチャンピオンおめでとう、これからもずっとライバルでいよう！」`
      : `レン「今回はぼくたちが一歩先だったけど、きみたちの粘りは本物だ。また何度でも頂上で戦おう！」`;
  }
  if (playerWon) {
    if (rival.playerWins === 0) {
      return `レン「くっ、やられた…！${partnerName}の勢い、予想以上だったよ。つぎの階級で必ずリベンジするからね！」`;
    }
    return `レン「また負けたかぁ！きみと${partnerName}の息の合い方、本当にすごいよ。ぼくもアッシュと特訓し直す！」`;
  }
  return `レン「いい勝負だった！${partnerName}、すごく頑張ってたね。つぎはもっと強くなって戻ってこいよ、待ってる！」`;
}

export function buildRivalLetter(
  nextTournament: LadderTournamentDef,
  rival: RivalState,
  partner: Partner,
  season: number
): { title: string; body: string } | null {
  if (nextTournament.isRivalMatch) {
    if (nextTournament.isGrandChampion) {
      return {
        title: 'レンからの挑戦状（頂上決戦）',
        body: `「いよいよグランドチャンピオン戦だね！アッシュも${partner.name}と同じ段階まで成長したよ。お互い全力でぶつかろう！」`,
      };
    }
    return {
      title: `レンからの手紙（${nextTournament.rankLabel}決勝）`,
      body:
        rival.encounters === 0
          ? `「次の${nextTournament.name}で、いよいよ初対決だね！アッシュと準備して待ってるよ！」`
          : `「${nextTournament.name}でまた会えるね！これまでの戦績は${rival.playerWins}勝${rival.rivalWins}敗。次も最高の試合にしよう！」`,
    };
  }
  return null;
}
