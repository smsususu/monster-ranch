import {
  BODY_SHAPE_LIST,
  PARTNER_FORMS,
  PERSONALITY_META,
  getSkillMasteryLevel,
  inferElementTypeFromLegacy,
} from '../data/gameData';
import {
  computeRivalScaledStats,
  getRivalFormForStage,
  getRivalPostMatchMessage,
} from '../data/tournaments';
import type {
  BattleCheerMember,
  BattleCommand,
  BattleEffectElement,
  BattleFighter,
  BattleMode,
  BattleRestriction,
  BattleSkillOption,
  BattleState,
  BattleTurnEvent,
  BodyShapeId,
  ElementType,
  LadderTournamentDef,
  LearnedSkill,
  Partner,
  PersonalityId,
  RivalState,
  SkillAffinity,
} from '../types/game';

export const CHEER_BOND_COST = 15;

function inferOpponentElement(tournament: LadderTournamentDef): ElementType {
  if (tournament.opponentElement) return tournament.opponentElement;
  return inferElementTypeFromLegacy(undefined, tournament.opponentColor);
}

function inferOpponentShape(tournament: LadderTournamentDef): BodyShapeId {
  if (tournament.opponentShape) return tournament.opponentShape;
  if (tournament.isRivalMatch) return 'spiky';
  return BODY_SHAPE_LIST[Math.abs(tournament.index) % BODY_SHAPE_LIST.length];
}

export type CompatibilityLevel = 'great' | 'normal' | 'weak';

export interface CompatibilityInfo {
  level: CompatibilityLevel;
  symbol: '◎' | '○' | '△';
  label: string;
  multiplier: number;
  color: string;
}

const HOME_CHEER_LINES = [
  'がんばって！応援してるよ！',
  'きみならきっと勝てるよ♪',
  'おうちから見てるからね！',
  'いつもの調子でいこう！',
  'きずなの力を見せてやろう！',
];

export function getSkillCompatibility(
  skillAffinity: SkillAffinity,
  defenderAffinity: SkillAffinity,
  defenderPersonality: PersonalityId
): CompatibilityInfo {
  const beats =
    (skillAffinity === 'power' && defenderAffinity === 'speed') ||
    (skillAffinity === 'speed' && defenderAffinity === 'wit') ||
    (skillAffinity === 'wit' && defenderAffinity === 'power');

  const loses =
    (defenderAffinity === 'power' && skillAffinity === 'speed') ||
    (defenderAffinity === 'speed' && skillAffinity === 'wit') ||
    (defenderAffinity === 'wit' && skillAffinity === 'power');

  if (beats) {
    return {
      level: 'great',
      symbol: '◎',
      label: 'ばつぐん',
      multiplier: 1.4,
      color: '#ff96c5',
    };
  }

  if (loses) {
    return {
      level: 'weak',
      symbol: '△',
      label: 'いまひとつ',
      multiplier: 0.72,
      color: '#9bb3cc',
    };
  }

  const personalityWeakTo: Record<PersonalityId, SkillAffinity> = {
    hardworking: 'wit',
    laidback: 'speed',
    whimsical: 'power',
    clingy: 'wit',
    earnest: 'power',
    playful: 'speed',
  };
  if (personalityWeakTo[defenderPersonality] === skillAffinity) {
    return {
      level: 'great',
      symbol: '◎',
      label: '相性よい',
      multiplier: 1.22,
      color: '#ffd866',
    };
  }

  return {
    level: 'normal',
    symbol: '○',
    label: 'ふつう',
    multiplier: 1.0,
    color: '#c5e8a2',
  };
}

export function calcMaxHp(tough: number): number {
  return 64 + Math.round(tough * 2.5);
}

export interface CreateBattleOptions {
  mode?: BattleMode;
  restriction?: BattleRestriction;
  restrictionLabel?: string;
  legendStreakBefore?: number;
  walkAreaDepth?: number;
  wildSkillCandidate?: LearnedSkill | null;
  homePartners?: Partner[];
}

export function createBattleState(
  partner: Partner,
  tournament: LadderTournamentDef,
  season: number,
  rival: RivalState,
  options?: CreateBattleOptions
): BattleState {
  const mode: BattleMode = options?.mode ?? 'ladder';
  const restriction: BattleRestriction = options?.restriction ?? 'none';
  const restrictionLabel = options?.restrictionLabel ?? '';
  const homePartners = options?.homePartners ?? [];

  const playerForm = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const playerMaxHp = calcMaxHp(partner.stats.tough);

  const enemyFormId = tournament.isRivalMatch
    ? getRivalFormForStage(partner.stage, tournament.index)
    : tournament.opponentForm;
  const enemyStats = tournament.isRivalMatch
    ? computeRivalScaledStats(tournament.baseStats, partner.stats, tournament.isGrandChampion)
    : { ...tournament.baseStats };
  const enemyMaxHp = calcMaxHp(enemyStats.tough);
  const enemyMaxSkillUses =
    mode === 'legend'
      ? 4
      : mode === 'walk'
        ? 3
        : tournament.rankId === 'rookie'
          ? 2
          : tournament.rankId === 'bronze' || tournament.rankId === 'silver'
            ? 3
            : 4;

  // Build selectable skill list (form's signature skill + any learned wild skills)
  const formSkill: BattleSkillOption = {
    id: `form_${playerForm.id}`,
    name: playerForm.skillName,
    affinity: playerForm.skillAffinity,
    power: playerForm.skillPower,
    uses: playerForm.maxSkillUses,
    maxUses: playerForm.maxSkillUses,
  };
  const extraSkills: BattleSkillOption[] = (partner.learnedSkills ?? []).map((sk) => ({
    id: sk.id,
    name: sk.name,
    affinity: sk.affinity,
    power: sk.power,
    uses: sk.maxUses,
    maxUses: sk.maxUses,
  }));
  const allSkills = [formSkill, ...extraSkills];

  // Auto-select the best compatibility skill initially for convenience
  let bestSkill = allSkills[0];
  let bestMult = getSkillCompatibility(
    bestSkill.affinity,
    tournament.opponentAffinity,
    tournament.opponentPersonality
  ).multiplier;
  for (const sk of allSkills) {
    const mult = getSkillCompatibility(
      sk.affinity,
      tournament.opponentAffinity,
      tournament.opponentPersonality
    ).multiplier;
    if (mult > bestMult) {
      bestMult = mult;
      bestSkill = sk;
    }
  }

  const playerElement: ElementType =
    partner.elementType ?? inferElementTypeFromLegacy(partner.eggColor, partner.bodyColor);
  const enemyElement: ElementType = inferOpponentElement(tournament);
  const enemyShape: BodyShapeId = inferOpponentShape(tournament);

  const player: BattleFighter = {
    name: partner.name,
    title: playerForm.name,
    formId: partner.formId,
    bodyColor: partner.bodyColor,
    bodyShape: partner.bodyShape ?? 'round',
    elementType: playerElement,
    pattern: partner.pattern,
    accessoryId: partner.equippedAccessory ?? null,
    personality: partner.personality,
    affinity: playerForm.skillAffinity,
    stats: { ...partner.stats },
    hp: playerMaxHp,
    maxHp: playerMaxHp,
    skillName: bestSkill.name,
    skillAffinity: bestSkill.affinity,
    skillUses: bestSkill.uses,
    maxSkillUses: bestSkill.maxUses,
    selectedSkillId: bestSkill.id,
    skills: allSkills,
    braceActive: false,
    enduredOnce: false,
  };

  const enemy: BattleFighter = {
    name: tournament.opponentName,
    title: tournament.opponentTitle,
    formId: enemyFormId,
    bodyColor: tournament.opponentColor,
    bodyShape: enemyShape,
    elementType: enemyElement,
    pattern: tournament.opponentPattern,
    accessoryId: null,
    personality: tournament.opponentPersonality,
    affinity: tournament.opponentAffinity,
    stats: enemyStats,
    hp: enemyMaxHp,
    maxHp: enemyMaxHp,
    skillName: tournament.opponentSkillName,
    skillAffinity: tournament.opponentAffinity,
    skillUses: enemyMaxSkillUses,
    maxSkillUses: enemyMaxSkillUses,
    braceActive: false,
    enduredOnce: false,
  };

  // Up to 2 home partners show up to cheer!
  const shuffledHome = [...homePartners].sort(() => Math.random() - 0.5).slice(0, 2);
  const homeCheers: BattleCheerMember[] = shuffledHome.map((hp, i) => ({
    id: hp.id,
    name: hp.name,
    formId: hp.formId,
    bodyColor: hp.bodyColor,
    bodyShape: hp.bodyShape ?? 'round',
    pattern: hp.pattern,
    accessoryId: hp.equippedAccessory ?? null,
    line: HOME_CHEER_LINES[(i + Math.floor(Math.random() * HOME_CHEER_LINES.length)) % HOME_CHEER_LINES.length],
  }));
  const homeCheerBondBonus = homePartners.length > 0 ? Math.min(6, homePartners.length * 2) : 0;

  const initialBattleBond =
    Math.max(20, Math.min(999, Math.round(partner.bond))) + homeCheers.length * 10;

  const logs: string[] = [];
  if (mode === 'legend') {
    logs.push(
      `レジェンド防衛戦！${enemy.title}「${enemy.name}」が立ちはだかった！`
    );
    if (restrictionLabel) {
      logs.push(restrictionLabel);
    }
  } else if (mode === 'walk') {
    logs.push(`おさんぽ中に野良の「${enemy.name}」があらわれた！`);
  } else if (tournament.isRivalMatch) {
    logs.push(`ライバル「${rival.name}」の${enemy.name}が立ちはだかった！`);
  } else {
    logs.push(`${tournament.name}！${enemy.title}「${enemy.name}」と対戦！`);
  }

  if (homeCheers.length > 0) {
    const names = homeCheers.map((h) => h.name).join('＆');
    logs.push(`おうちの${names}が応援にかけつけた！（きずなP+${homeCheers.length * 10}・絆ボーナス+${homeCheerBondBonus}）`);
  }

  return {
    mode,
    restriction,
    restrictionLabel,
    legendStreakBefore: options?.legendStreakBefore ?? 0,
    walkAreaDepth: options?.walkAreaDepth ?? 1,
    wildSkillCandidate: options?.wildSkillCandidate ?? null,
    learnedSkillResult: null,
    homeCheers,
    homeCheerBondBonus,
    usedSkillsInBattle: {},

    season,
    tournament,
    turn: 1,
    turnSequenceId: 0,
    lastTurnEvents: [],
    player,
    enemy,
    battleBond: initialBattleBond,
    maxBattleBond: initialBattleBond,
    logs,
    phase: 'intro',
    lastPlayerAction: null,
    lastEnemyAction: null,
    playerHitFlash: false,
    enemyHitFlash: false,
    prize: tournament.prize,
    bondBonus: 8 + homeCheerBonusSafe(homeCheerBondBonus),
    growthBonus: mode === 'walk' ? 14 : 24,
    encouragementLine: PERSONALITY_META[partner.personality].encouragementLine,
    rivalPostLine: null,
  };
}

function homeCheerBonusSafe(val: number): number {
  return val;
}

export function selectPlayerBattleSkill(battle: BattleState, skillId: string): BattleState {
  const skills = battle.player.skills ?? [];
  const chosen = skills.find((s) => s.id === skillId);
  if (!chosen) return battle;
  return {
    ...battle,
    player: {
      ...battle.player,
      selectedSkillId: chosen.id,
      skillName: chosen.name,
      skillAffinity: chosen.affinity,
      skillUses: chosen.uses,
      maxSkillUses: chosen.maxUses,
    },
  };
}

function chooseEnemyCommand(
  enemy: BattleFighter,
  player: BattleFighter,
  restriction: BattleRestriction
): BattleCommand {
  const hpRatio = enemy.hp / enemy.maxHp;
  if (restriction !== 'no_cheer' && hpRatio <= 0.36 && Math.random() < 0.42) {
    return 'cheer';
  }
  if (restriction !== 'no_skill' && enemy.skillUses > 0) {
    const compat = getSkillCompatibility(
      enemy.skillAffinity,
      player.affinity,
      player.personality
    );
    const skillChance = compat.level === 'great' ? 0.55 : compat.level === 'weak' ? 0.2 : 0.38;
    if (Math.random() < skillChance) {
      return 'skill';
    }
  }
  return 'attack';
}

function calcNormalAttackDamage(
  attacker: BattleFighter,
  defender: BattleFighter,
  highStakes: boolean
): {
  damage: number;
  crit: boolean;
} {
  const atkScore = attacker.stats.power * 0.72 + attacker.stats.speed * 0.42 + 12;
  const defReduce = defender.stats.tough * 0.26;
  const critChance = Math.min(0.28, 0.06 + attacker.stats.speed / 550);
  const crit = Math.random() < critChance;
  const raw = Math.max(8, atkScore - defReduce);
  const variance = 0.92 + Math.random() * 0.16;
  const mult = (crit ? 1.35 : 1) * (highStakes ? 1.25 : 1);
  const damage = Math.max(6, Math.round(raw * variance * mult));
  return { damage, crit };
}

function calcSkillDamage(
  attacker: BattleFighter,
  defender: BattleFighter,
  skillPower: number,
  masteryLevel: number,
  highStakes: boolean
): { damage: number; compat: CompatibilityInfo } {
  const compat = getSkillCompatibility(
    attacker.skillAffinity,
    defender.affinity,
    defender.personality
  );
  const masteryMult = 1 + Math.min(0.25, (masteryLevel - 1) * 0.03);
  const atkScore = attacker.stats.wit * 0.92 + attacker.stats.charm * 0.24 + 16;
  const defReduce = defender.stats.tough * 0.18 + defender.stats.wit * 0.12;
  const raw = Math.max(12, (atkScore - defReduce) * skillPower * masteryMult);
  const variance = 0.94 + Math.random() * 0.12;
  const stakeMult = highStakes ? 1.25 : 1;
  const damage = Math.max(10, Math.round(raw * compat.multiplier * variance * stakeMult));
  return { damage, compat };
}

export function resolveBattleTurn(
  battle: BattleState,
  playerCommand: BattleCommand,
  partner: Partner,
  rival: RivalState
): BattleState {
  if (battle.phase !== 'command') return battle;

  const restriction = battle.restriction ?? 'none';
  const highStakes = restriction === 'high_stakes';
  const mode = battle.mode ?? 'ladder';
  const homeCheerBonus = battle.homeCheerBondBonus ?? 0;

  const p: BattleFighter = {
    ...battle.player,
    skills: battle.player.skills ? battle.player.skills.map((s) => ({ ...s })) : undefined,
  };
  const e: BattleFighter = { ...battle.enemy };
  let battleBond = battle.battleBond;
  const turnLogs: string[] = [];
  const usedSkillsInBattle = { ...(battle.usedSkillsInBattle ?? {}) };

  const enemyCommand = chooseEnemyCommand(e, p, restriction);
  const playerForm = PARTNER_FORMS[p.formId] ?? PARTNER_FORMS.baby;

  // Enforce restrictions cleanly
  let effectivePlayerCmd = playerCommand;
  if (restriction === 'no_skill' && effectivePlayerCmd === 'skill') {
    effectivePlayerCmd = 'attack';
  }
  if (restriction === 'no_cheer' && effectivePlayerCmd === 'cheer') {
    effectivePlayerCmd = 'attack';
  }

  const playerFirst =
    effectivePlayerCmd === 'cheer'
      ? true
      : enemyCommand === 'cheer'
        ? false
        : p.stats.speed + Math.random() * 6 >= e.stats.speed + Math.random() * 6;

  let playerHit = false;
  let enemyHit = false;
  const turnEvents: BattleTurnEvent[] = [];

  const inferSkillEffectElement = (
    fighter: BattleFighter,
    skillName?: string
  ): BattleEffectElement => {
    if (skillName) {
      if (/[炎火熱焔バーンフレア]/.test(skillName)) return 'fire';
      if (/[水波泡潮氷スプラッシュ]/.test(skillName)) return 'water';
      if (/[草葉森花つるリーフ]/.test(skillName)) return 'grass';
      if (/[雷電稲妻スパークサンダー]/.test(skillName)) return 'thunder';
      if (/[岩土砂地クエイクストーン]/.test(skillName)) return 'earth';
    }
    return fighter.elementType ?? 'common';
  };

  const runPlayerAction = () => {
    if (p.hp <= 0) return;
    const pBefore = p.hp;
    const eBefore = e.hp;
    if (effectivePlayerCmd === 'attack') {
      const { damage, crit } = calcNormalAttackDamage(p, e, highStakes);
      e.hp = Math.max(0, e.hp - damage);
      enemyHit = true;
      const line = `${p.name}のこうげき！${crit ? 'かいしん！ ' : ''}${e.name}に${damage}ダメージ！`;
      turnLogs.push(line);
      turnEvents.push({
        id: `ev_p_${battle.turn}_${turnEvents.length}`,
        actor: 'player',
        command: 'attack',
        element: 'common',
        damage,
        isCrit: crit,
        logLine: line,
        playerHpBefore: pBefore,
        playerHpAfter: p.hp,
        enemyHpBefore: eBefore,
        enemyHpAfter: e.hp,
      });
    } else if (effectivePlayerCmd === 'skill' && p.skillUses > 0) {
      const activeSkill = p.skills?.find((s) => s.id === p.selectedSkillId);
      const skillName = activeSkill?.name ?? p.skillName;
      const skillPower = activeSkill?.power ?? playerForm.skillPower;
      const isFormSignature = !activeSkill || activeSkill.id.startsWith('form_');
      const effectEl: BattleEffectElement = isFormSignature
        ? p.elementType ?? 'common'
        : inferSkillEffectElement(p, skillName);

      p.skillUses -= 1;
      if (activeSkill) {
        activeSkill.uses = p.skillUses;
      }

      const prevUses = (partner.skillMastery?.[skillName] ?? 0) + (usedSkillsInBattle[skillName] ?? 0);
      const masteryLv = getSkillMasteryLevel(prevUses).level;
      usedSkillsInBattle[skillName] = (usedSkillsInBattle[skillName] ?? 0) + 1;

      const { damage, compat } = calcSkillDamage(p, e, skillPower, masteryLv, highStakes);
      e.hp = Math.max(0, e.hp - damage);
      enemyHit = true;
      const line = `${p.name}の「${skillName}」(${compat.symbol}${compat.label})！${damage}ダメージ！`;
      turnLogs.push(line);
      turnEvents.push({
        id: `ev_p_${battle.turn}_${turnEvents.length}`,
        actor: 'player',
        command: 'skill',
        skillName,
        element: effectEl,
        damage,
        isGreat: compat.level === 'great',
        isWeak: compat.level === 'weak',
        logLine: line,
        playerHpBefore: pBefore,
        playerHpAfter: p.hp,
        enemyHpBefore: eBefore,
        enemyHpAfter: e.hp,
      });
    } else if (effectivePlayerCmd === 'cheer' && battleBond >= CHEER_BOND_COST) {
      battleBond -= CHEER_BOND_COST;
      const healPct = Math.min(0.45, 0.22 + partner.bond / 1400);
      const healAmt = Math.max(16, Math.round(p.maxHp * healPct));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      p.braceActive = true;
      const line = `きみのおうえん！${p.name}のHPが${healAmt}回復＆踏ん張りアップ！`;
      turnLogs.push(line);
      turnEvents.push({
        id: `ev_p_${battle.turn}_${turnEvents.length}`,
        actor: 'player',
        command: 'cheer',
        element: 'common',
        heal: healAmt,
        logLine: line,
        playerHpBefore: pBefore,
        playerHpAfter: p.hp,
        enemyHpBefore: eBefore,
        enemyHpAfter: e.hp,
      });
    } else {
      const { damage } = calcNormalAttackDamage(p, e, highStakes);
      e.hp = Math.max(0, e.hp - damage);
      enemyHit = true;
      const line = `${p.name}のこうげき！${e.name}に${damage}ダメージ！`;
      turnLogs.push(line);
      turnEvents.push({
        id: `ev_p_${battle.turn}_${turnEvents.length}`,
        actor: 'player',
        command: 'attack',
        element: 'common',
        damage,
        logLine: line,
        playerHpBefore: pBefore,
        playerHpAfter: p.hp,
        enemyHpBefore: eBefore,
        enemyHpAfter: e.hp,
      });
    }
  };

  const runEnemyAction = () => {
    if (e.hp <= 0) return;
    const pBefore = p.hp;
    const eBefore = e.hp;
    if (enemyCommand === 'cheer') {
      const healAmt = Math.max(12, Math.round(e.maxHp * 0.22));
      e.hp = Math.min(e.maxHp, e.hp + healAmt);
      const line = `${e.name}は気合を入れ直した！HPが${healAmt}回復！`;
      turnLogs.push(line);
      turnEvents.push({
        id: `ev_e_${battle.turn}_${turnEvents.length}`,
        actor: 'enemy',
        command: 'cheer',
        element: 'common',
        heal: healAmt,
        logLine: line,
        playerHpBefore: pBefore,
        playerHpAfter: p.hp,
        enemyHpBefore: eBefore,
        enemyHpAfter: e.hp,
      });
      return;
    }

    let dmg = 0;
    let msgPrefix = '';
    let usedCommand: BattleCommand = 'attack';
    let skillName: string | undefined;
    let effectEl: BattleEffectElement = 'common';
    let isGreat = false;
    let isWeak = false;
    let isCrit = false;

    if (enemyCommand === 'skill' && e.skillUses > 0) {
      e.skillUses -= 1;
      const { damage, compat } = calcSkillDamage(e, p, 1.38, 1, highStakes);
      dmg = damage;
      usedCommand = 'skill';
      skillName = e.skillName;
      effectEl = inferSkillEffectElement(e, e.skillName);
      isGreat = compat.level === 'great';
      isWeak = compat.level === 'weak';
      msgPrefix = `${e.name}の「${e.skillName}」(${compat.symbol})！`;
    } else {
      const { damage, crit } = calcNormalAttackDamage(e, p, highStakes);
      dmg = damage;
      isCrit = crit;
      msgPrefix = `${e.name}のこうげき！${crit ? 'きゅうしょ！ ' : ''}`;
    }

    playerHit = true;
    if (p.hp - dmg <= 0 && !p.enduredOnce) {
      const endureChance = Math.min(
        0.92,
        0.14 + partner.bond / 420 + (p.braceActive ? 0.42 : 0)
      );
      if (Math.random() < endureChance) {
        p.hp = 1;
        p.enduredOnce = true;
        p.braceActive = false;
        const line = `${msgPrefix}${dmg}ダメージ…だが、きずなの力で踏ん張った！（HP1）`;
        turnLogs.push(line);
        turnEvents.push({
          id: `ev_e_${battle.turn}_${turnEvents.length}`,
          actor: 'enemy',
          command: usedCommand,
          skillName,
          element: effectEl,
          damage: dmg,
          isGreat,
          isWeak,
          isCrit,
          isEndured: true,
          logLine: line,
          playerHpBefore: pBefore,
          playerHpAfter: p.hp,
          enemyHpBefore: eBefore,
          enemyHpAfter: e.hp,
        });
        return;
      }
    }

    p.hp = Math.max(0, p.hp - dmg);
    p.braceActive = false;
    const line = `${msgPrefix}${p.name}に${dmg}ダメージ！`;
    turnLogs.push(line);
    turnEvents.push({
      id: `ev_e_${battle.turn}_${turnEvents.length}`,
      actor: 'enemy',
      command: usedCommand,
      skillName,
      element: effectEl,
      damage: dmg,
      isGreat,
      isWeak,
      isCrit,
      logLine: line,
      playerHpBefore: pBefore,
      playerHpAfter: p.hp,
      enemyHpBefore: eBefore,
      enemyHpAfter: e.hp,
    });
  };

  if (playerFirst) {
    runPlayerAction();
    if (e.hp > 0) runEnemyAction();
  } else {
    runEnemyAction();
    if (p.hp > 0) runPlayerAction();
  }

  let nextPhase: BattleState['phase'] = 'command';
  let prize = 0;
  let bondBonus = 4 + homeCheerBonus;
  let growthBonus = mode === 'walk' ? 8 : 16;
  let encouragementLine = battle.encouragementLine;
  let rivalPostLine: string | null = null;
  let learnedSkillResult: LearnedSkill | null = null;

  if (e.hp <= 0) {
    nextPhase = 'victory';
    prize = battle.tournament.prize;
    bondBonus =
      (battle.tournament.isGrandChampion ? 18 : mode === 'walk' ? 6 : 8) + homeCheerBonus;
    growthBonus = mode === 'walk' ? 14 : 24;
    encouragementLine =
      mode === 'legend'
        ? `やったよ！これでレジェンド${(battle.legendStreakBefore ?? 0) + 1}連勝！まだまだいけるね！`
        : mode === 'walk'
          ? '野良モンスターに勝ったよ！おさんぽ楽しいね♪'
          : battle.tournament.isGrandChampion
            ? 'やったー！ぼくたち、グランドチャンピオンだよ！最高の相棒だ！'
            : '勝ったよー！きみと一緒ならどこまでも行けるね！';

    turnLogs.push(
      mode === 'walk'
        ? `勝利！野良の${e.name}に勝った！（+${prize}G）`
        : `勝利！${battle.tournament.name}に勝った！（+${prize}G）`
    );

    // Walk exploration: chance to "見て覚える" (learn wild monster's skill)!
    if (mode === 'walk' && battle.wildSkillCandidate) {
      const alreadyKnown = (partner.learnedSkills ?? []).some(
        (s) => s.id === battle.wildSkillCandidate?.id
      );
      const learnChance = (partner.learnedSkills?.length ?? 0) === 0 ? 0.38 : 0.24;
      if (!alreadyKnown && Math.random() < learnChance) {
        learnedSkillResult = battle.wildSkillCandidate;
        turnLogs.push(
          `ひらめき！${p.name}は相手の特技「${learnedSkillResult.name}」を見て覚えた！`
        );
      }
    }

    if (battle.tournament.isRivalMatch) {
      rivalPostLine = getRivalPostMatchMessage(
        rival,
        true,
        p.name,
        battle.tournament.isGrandChampion
      );
    }
  } else if (p.hp <= 0) {
    nextPhase = 'defeat';
    prize = 0;
    bondBonus = (mode === 'walk' ? 3 : 4) + homeCheerBonus;
    growthBonus = mode === 'walk' ? 8 : 16;
    turnLogs.push(
      mode === 'legend'
        ? '連勝は0に戻ったけど、ケガも絆低下もなし！また挑戦しよう！'
        : '惜敗…でもケガも絆低下もなし！経験をつぎに活かそう！'
    );
    if (battle.tournament.isRivalMatch) {
      rivalPostLine = getRivalPostMatchMessage(
        rival,
        false,
        p.name,
        battle.tournament.isGrandChampion
      );
    }
  }

  return {
    ...battle,
    turn: nextPhase === 'command' ? battle.turn + 1 : battle.turn,
    turnSequenceId: (battle.turnSequenceId ?? 0) + 1,
    lastTurnEvents: turnEvents,
    player: p,
    enemy: e,
    battleBond,
    usedSkillsInBattle,
    learnedSkillResult,
    logs: [...battle.logs, ...turnLogs].slice(-7),
    phase: nextPhase,
    lastPlayerAction: effectivePlayerCmd,
    lastEnemyAction: enemyCommand,
    playerHitFlash: playerHit,
    enemyHitFlash: enemyHit,
    prize,
    bondBonus,
    growthBonus,
    encouragementLine,
    rivalPostLine,
  };
}
