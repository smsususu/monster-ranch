import {
  FEED_MAP,
  FEED_TROUGH_POS,
  PASTURE_BOUNDS,
  PERSONALITY_META,
  pickSpeechLine,
  STAT_LIST,
  TRAIN_POST_POS,
} from '../data/gameData';
import type {
  BubbleIconType,
  FeedId,
  FloatingText,
  Monster,
  RanchParticle,
  StatKey,
} from '../types/game';

export const EAT_DURATION = 4.5; // game seconds
export const TRAIN_DURATION = 11.0; // game seconds
export const REST_DURATION = 20.0; // game seconds (20s at 1x, 10s at 2x, 5s at 4x)

let effectSeq = 1;
function nextEffectId(prefix: string): string {
  effectSeq += 1;
  return `${prefix}-${effectSeq}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickRandomPasturePoint(): { x: number; y: number } {
  return {
    x:
      PASTURE_BOUNDS.minX +
      Math.random() * (PASTURE_BOUNDS.maxX - PASTURE_BOUNDS.minX),
    y:
      PASTURE_BOUNDS.minY +
      Math.random() * (PASTURE_BOUNDS.maxY - PASTURE_BOUNDS.minY),
  };
}

export interface SimulationResult {
  monsters: Monster[];
  seasonTimeLeft: number;
  seasonEnded: boolean;
  newFloatingTexts: FloatingText[];
  newParticles: RanchParticle[];
  completedTraining: boolean;
  completedEating: boolean;
  completedResting: boolean;
}

export function startFeedAction(monster: Monster, feedId: FeedId): Monster {
  return {
    ...monster,
    activity: 'eating',
    eatingFeedId: feedId,
    trainingStat: undefined,
    actionProgress: 0,
    actionDuration: EAT_DURATION,
    targetX: clamp(
      FEED_TROUGH_POS.x + (Math.random() * 28 - 14),
      PASTURE_BOUNDS.minX,
      PASTURE_BOUNDS.maxX
    ),
    targetY: clamp(
      FEED_TROUGH_POS.y + 18 + Math.random() * 14,
      PASTURE_BOUNDS.minY,
      PASTURE_BOUNDS.maxY
    ),
    bubble: 'eating',
    bubbleText: pickSpeechLine('eating'),
    bubbleTimer: EAT_DURATION,
  };
}

export function startTrainAction(monster: Monster, stat: StatKey): Monster {
  return {
    ...monster,
    activity: 'training',
    trainingStat: stat,
    eatingFeedId: undefined,
    actionProgress: 0,
    actionDuration: TRAIN_DURATION,
    targetX: clamp(
      TRAIN_POST_POS.x + (Math.random() * 26 - 13),
      PASTURE_BOUNDS.minX,
      PASTURE_BOUNDS.maxX
    ),
    targetY: clamp(
      TRAIN_POST_POS.y + 18 + Math.random() * 16,
      PASTURE_BOUNDS.minY,
      PASTURE_BOUNDS.maxY
    ),
    bubble: 'training',
    bubbleText: pickSpeechLine('training'),
    bubbleTimer: TRAIN_DURATION,
  };
}

export function startRestAction(monster: Monster): Monster {
  return {
    ...monster,
    activity: 'resting',
    trainingStat: undefined,
    eatingFeedId: undefined,
    actionProgress: 0,
    actionDuration: REST_DURATION,
    targetX: monster.x,
    targetY: monster.y,
    animFrame: 0,
    animTimer: 0,
    bubble: 'sleeping',
    bubbleText: pickSpeechLine('sleepy'),
    bubbleTimer: REST_DURATION,
  };
}

function pickStatusSpeech(m: Monster): {
  bubble: BubbleIconType;
  text?: string;
} {
  if (m.hunger >= 66) {
    return { bubble: 'hungry', text: pickSpeechLine('gloomy') };
  }
  if (m.fatigue >= 68) {
    return { bubble: 'tired', text: pickSpeechLine('sleepy') };
  }
  if (m.mood <= 36) {
    return { bubble: 'gloomy', text: pickSpeechLine('gloomy') };
  }
  if (m.mood >= 76) {
    return {
      bubble: Math.random() < 0.5 ? 'happy' : 'heart',
      text: pickSpeechLine('happy'),
    };
  }
  if (Math.random() < 0.42) {
    return { bubble: 'happy', text: pickSpeechLine('walking') };
  }
  return { bubble: 'none' };
}

function stepSingleTick(
  monsters: Monster[],
  dt: number,
  emitVisualEffects: boolean,
  trainingBoom: boolean,
  trainingFacilityUnlocked: boolean,
  heatwaveFatigue: boolean
): {
  monsters: Monster[];
  floatingTexts: FloatingText[];
  particles: RanchParticle[];
  completedTraining: boolean;
  completedEating: boolean;
  completedResting: boolean;
} {
  const floatingTexts: FloatingText[] = [];
  const particles: RanchParticle[] = [];
  let completedTraining = false;
  let completedEating = false;
  let completedResting = false;

  const updated = monsters.map((orig) => {
    const m: Monster = { ...orig, stats: { ...orig.stats } };
    const personalityMeta = PERSONALITY_META[m.personality];
    const hasTrait = (id: Monster['traits'][number]) => m.traits.includes(id);

    // Passive needs progression (with all 20 trait effects)
    if (m.activity !== 'eating') {
      const hungerTraitMul =
        (hasTrait('big_eater') ? 1.18 : 1.0) *
        (hasTrait('small_appetite') ? 0.75 : 1.0);
      const hungerRate =
        (m.activity === 'training' ? 1.15 : 0.45) *
        personalityMeta.hungerRateMul *
        hungerTraitMul;
      m.hunger = clamp(m.hunger + hungerRate * dt, 0, 100);
    }

    // Gentle passive fatigue recovery only when standing idle (walking does not cure training fatigue)
    if (m.activity === 'idle') {
      const restMul =
        personalityMeta.restRecoveryMul *
        (hasTrait('carefree') ? 1.15 : 1.0) *
        (hasTrait('nap_lover') ? 1.2 : 1.0) *
        (hasTrait('small_appetite') ? 1.05 : 1.0) *
        (hasTrait('night_owl') ? 0.9 : 1.0);
      m.fatigue = clamp(m.fatigue - 0.06 * restMul * dt, 0, 100);
    }

    // Mood drift based on hunger, fatigue & traits
    let moodDelta = 0;
    if (m.hunger >= 75) moodDelta -= 1.0;
    else if (m.hunger <= 30 && m.fatigue <= 35) moodDelta += 0.3;
    if (m.fatigue >= 75) moodDelta -= 0.9;
    if (hasTrait('cheerful')) moodDelta += 0.2;
    if (hasTrait('photogenic')) moodDelta += 0.15;
    if (moodDelta < 0) {
      if (m.personality === 'calm') moodDelta *= 0.65;
      if (hasTrait('showstopper') || hasTrait('carefree')) moodDelta *= 0.78;
      if (hasTrait('cheerful')) moodDelta *= 0.72;
      if (hasTrait('moody')) moodDelta *= 1.15;
    }
    m.mood = clamp(m.mood + moodDelta * dt, 0, 100);

    // Bubble countdown
    if (m.bubbleTimer > 0) {
      m.bubbleTimer = Math.max(0, m.bubbleTimer - dt);
      if (
        m.bubbleTimer === 0 &&
        (m.activity === 'idle' || m.activity === 'walking')
      ) {
        m.bubble = 'none';
        m.bubbleText = undefined;
      }
    }

    // Animation frame speed depends on activity
    const walkMul =
      personalityMeta.walkSpeedMul * (hasTrait('swift_step') ? 1.18 : 1.0);
    const frameInterval =
      m.activity === 'training'
        ? 0.22
        : m.activity === 'eating'
          ? 0.26
          : m.activity === 'resting'
            ? 0.52
            : m.activity === 'walking'
              ? 0.34 / walkMul
              : 0.65;

    m.animTimer += dt;
    if (m.animTimer >= frameInterval) {
      m.animTimer -= frameInterval;
      m.animFrame = m.animFrame === 0 ? 1 : 0;
    }

    // Handle active actions
    if (m.activity === 'eating') {
      const dx = m.targetX - m.x;
      const dy = m.targetY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const moveStep = Math.min(dist, 42 * dt);
        m.x += (dx / dist) * moveStep;
        m.y += (dy / dist) * moveStep;
        if (Math.abs(dx) > 0.5) m.facing = dx >= 0 ? 'right' : 'left';
      } else {
        m.actionProgress += dt;
        if (emitVisualEffects && Math.random() < dt * 4.5) {
          particles.push({
            id: nextEffectId('p'),
            x: m.x + (m.facing === 'right' ? 9 : -9),
            y: m.y - 6,
            vx: (Math.random() - 0.5) * 18,
            vy: -14 - Math.random() * 10,
            color: '#f2c45a',
            size: 2,
            life: 0.55,
            maxLife: 0.55,
            kind: 'crumb',
          });
        }
      }

      if (m.actionProgress >= m.actionDuration) {
        const feed = m.eatingFeedId
          ? FEED_MAP[m.eatingFeedId]
          : FEED_MAP.crisp_grass;
        m.hunger = clamp(m.hunger - feed.hungerRestore, 0, 100);
        const gourmetMood = hasTrait('gourmet') ? 8 : 0;
        m.mood = clamp(
          m.mood + feed.moodGain + personalityMeta.feedBonus * 4 + gourmetMood,
          0,
          100
        );

        const gainedLabels: string[] = [];
        let bigEaterUsed = false;
        let gourmetUsed = false;
        for (const statInfo of STAT_LIST) {
          const baseGain = feed.statGains[statInfo.key] ?? 0;
          if (baseGain > 0) {
            let extra =
              personalityMeta.feedBonus +
              (m.personality === 'whimsical' && Math.random() < 0.35 ? 1 : 0);
            if (hasTrait('big_eater') && !bigEaterUsed) {
              extra += 1;
              bigEaterUsed = true;
            }
            if (hasTrait('gourmet') && !gourmetUsed) {
              extra += 1;
              gourmetUsed = true;
            }
            if (hasTrait('showstopper') && statInfo.key === 'looks') {
              extra += 1;
            }
            const totalGain = baseGain + extra;
            m.stats[statInfo.key] += totalGain;
            gainedLabels.push(`${statInfo.label}+${totalGain}`);
          }
        }

        m.activity = 'idle';
        m.eatingFeedId = undefined;
        m.actionProgress = 0;
        m.actionDuration = 0;
        m.aiTimer = 2.0;
        m.bubble = 'heart';
        m.bubbleText = pickSpeechLine('eating');
        m.bubbleTimer = 3.2;
        completedEating = true;

        if (emitVisualEffects) {
          floatingTexts.push({
            id: nextEffectId('ft'),
            x: m.x,
            y: m.y - 26,
            text: gainedLabels.join(' '),
            color: '#fff2a6',
            life: 1.9,
            maxLife: 1.9,
          });
        }
      }
      return m;
    }

    if (m.activity === 'training') {
      const dx = m.targetX - m.x;
      const dy = m.targetY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 5) {
        const moveStep = Math.min(dist, 44 * dt);
        m.x += (dx / dist) * moveStep;
        m.y += (dy / dist) * moveStep;
        if (Math.abs(dx) > 0.5) m.facing = dx >= 0 ? 'right' : 'left';
      } else {
        const speedMul =
          (trainingBoom ? 1.28 : 1.0) *
          (hasTrait('workaholic') ? 1.22 : 1.0) *
          (hasTrait('bookworm') ? 1.1 : 1.0);
        m.actionProgress += dt * speedMul;
        if (Math.random() < dt * 1.4) {
          m.facing = m.facing === 'right' ? 'left' : 'right';
        }
        if (emitVisualEffects && Math.random() < dt * 3.5) {
          const isSparkle = Math.random() < 0.55;
          particles.push({
            id: nextEffectId('p'),
            x: m.x + (Math.random() - 0.5) * 18,
            y: m.y - 12 - Math.random() * 8,
            vx: (Math.random() - 0.5) * 16,
            vy: -16 - Math.random() * 10,
            color: isSparkle ? '#f7d354' : '#7ad3f0',
            size: 2,
            life: 0.65,
            maxLife: 0.65,
            kind: isSparkle ? 'sparkle' : 'sweat',
          });
        }
      }

      if (m.actionProgress >= m.actionDuration) {
        const statKey = m.trainingStat ?? 'speed';
        const statInfo = STAT_LIST.find((s) => s.key === statKey)!;

        let gain = 3;
        if (m.mood >= 70) gain += 1;
        if (m.mood < 30) gain = Math.max(1, gain - 1);
        if (m.fatigue >= 70) gain = Math.max(1, gain - 1);
        gain += personalityMeta.trainGainBonus;
        if (m.personality === 'whimsical') {
          const roll = Math.random();
          if (roll > 0.65) gain += 2;
          else if (roll < 0.2) gain = Math.max(1, gain - 1);
        }

        // Trait growth bonuses (all 20 traits accounted for)
        if (hasTrait('glass_legs') && statKey === 'speed') gain += 2;
        if (hasTrait('swift_step') && statKey === 'speed') gain += 1;
        if (hasTrait('iron_will') && statKey === 'power') gain += 1;
        if (hasTrait('herculean') && statKey === 'power') gain += 2;
        if (hasTrait('night_owl') && statKey === 'wisdom') gain += 1;
        if (hasTrait('bookworm') && statKey === 'wisdom') gain += 2;
        if (hasTrait('showstopper') && statKey === 'looks') gain += 1;
        if (hasTrait('photogenic') && statKey === 'looks') gain += 2;
        if (hasTrait('tenacious') && statKey === 'toughness') gain += 1;
        if (hasTrait('iron_hide') && statKey === 'toughness') gain += 2;
        if (hasTrait('early_bloomer') && Math.random() < 0.35) gain += 1;
        if (hasTrait('moody')) {
          if (m.mood >= 70 && Math.random() < 0.35) gain += 2;
          else if (m.mood < 45 && Math.random() < 0.25) gain = Math.max(1, gain - 1);
        }

        // Great Upheaval: Training Boom (+2 gain)
        if (trainingBoom) gain += 2;
        // Fame Unlock: Upgraded Training Facility (+2 gain)
        if (trainingFacilityUnlocked) gain += 2;

        let fatigueGain = 24;
        if (hasTrait('tenacious')) fatigueGain = Math.round(fatigueGain * 0.8);
        if (hasTrait('iron_hide')) fatigueGain = Math.round(fatigueGain * 0.88);
        if (hasTrait('glass_legs')) fatigueGain = Math.round(fatigueGain * 1.18);
        if (hasTrait('workaholic')) fatigueGain = Math.round(fatigueGain * 1.1);
        if (heatwaveFatigue) fatigueGain = Math.round(fatigueGain * 1.25);

        const hungerGain = 10 + (hasTrait('herculean') ? 3 : 0);
        const stageStarMood = hasTrait('stage_star') ? 3 : 0;

        m.stats[statKey] += gain;
        m.fatigue = clamp(m.fatigue + fatigueGain, 0, 100);
        m.hunger = clamp(m.hunger + hungerGain, 0, 100);
        m.mood = clamp(
          m.mood + (m.fatigue >= 75 ? -6 : 4) + stageStarMood,
          0,
          100
        );

        m.activity = 'idle';
        m.trainingStat = undefined;
        m.actionProgress = 0;
        m.actionDuration = 0;
        m.aiTimer = 2.0;
        m.bubble = m.fatigue >= 70 ? 'tired' : 'happy';
        m.bubbleText = `${statInfo.label}+${gain}!`;
        m.bubbleTimer = 3.2;
        completedTraining = true;

        if (emitVisualEffects) {
          floatingTexts.push({
            id: nextEffectId('ft'),
            x: m.x,
            y: m.y - 26,
            text: `${statInfo.label} +${gain}`,
            color: '#9ef086',
            life: 2.0,
            maxLife: 2.0,
          });
        }
      }
      return m;
    }

    if (m.activity === 'resting') {
      m.actionProgress += dt;
      m.bubble = 'sleeping';
      if (!m.bubbleText) {
        m.bubbleText = pickSpeechLine('sleepy');
      }
      m.bubbleTimer = 1.0;

      if (emitVisualEffects && Math.random() < dt * 2.6) {
        particles.push({
          id: nextEffectId('p'),
          x: m.x + 8 + (Math.random() - 0.5) * 4,
          y: m.y - 16,
          vx: 4 + Math.random() * 3,
          vy: -11 - Math.random() * 3,
          color: '#f5f0dc',
          size: 2,
          life: 1.15,
          maxLife: 1.15,
          kind: 'zzz',
        });
      }

      if (m.actionProgress >= m.actionDuration) {
        const traitRestMul =
          (hasTrait('carefree') ? 1.2 : 1.0) *
          (hasTrait('nap_lover') ? 1.35 : 1.0) *
          (hasTrait('small_appetite') ? 1.08 : 1.0) *
          (hasTrait('night_owl') ? 0.88 : 1.0);
        const totalFatigueRecovery = Math.round(
          72 * personalityMeta.restRecoveryMul * traitRestMul
        );
        const prevFatigue = m.fatigue;
        m.fatigue = clamp(Math.round(m.fatigue - totalFatigueRecovery), 0, 100);
        const actualRecovered = Math.max(
          0,
          Math.round(prevFatigue - m.fatigue)
        );
        const moodGain = 12 + (hasTrait('nap_lover') ? 6 : 0);
        m.mood = clamp(Math.round(m.mood + moodGain), 0, 100);

        m.activity = 'idle';
        m.actionProgress = 0;
        m.actionDuration = 0;
        m.aiTimer = 1.8;
        m.bubble = 'happy';
        m.bubbleText = pickSpeechLine('happy');
        m.bubbleTimer = 3.4;
        completedResting = true;

        if (emitVisualEffects) {
          floatingTexts.push({
            id: nextEffectId('ft'),
            x: m.x,
            y: m.y - 24,
            text:
              actualRecovered > 0
                ? `疲労-${actualRecovered} 機嫌+${moodGain}`
                : `すっきり！ 機嫌+${moodGain}`,
            color: '#a8e6cf',
            life: 2.1,
            maxLife: 2.1,
          });
        }
      }
      return m;
    }

    // Autonomous wandering & idle behavior
    m.aiTimer -= dt;

    if (m.activity === 'walking') {
      const dx = m.targetX - m.x;
      const dy = m.targetY - m.y;
      const dist = Math.hypot(dx, dy);
      const fatigueSlowdown = m.fatigue >= 72 ? 0.65 : 1.0;
      const speed = 22 * walkMul * fatigueSlowdown;

      if (dist <= 3 || m.aiTimer <= 0) {
        m.activity = 'idle';
        m.aiTimer = (1.4 + Math.random() * 2.4) * personalityMeta.pauseMul;
        if (m.bubbleTimer <= 0) {
          const speech = pickStatusSpeech(m);
          if (speech.bubble !== 'none' && Math.random() < 0.78) {
            m.bubble = speech.bubble;
            m.bubbleText = speech.text;
            m.bubbleTimer = 3.6;
          }
        }
      } else {
        const step = Math.min(dist, speed * dt);
        m.x = clamp(
          m.x + (dx / dist) * step,
          PASTURE_BOUNDS.minX,
          PASTURE_BOUNDS.maxX
        );
        m.y = clamp(
          m.y + (dy / dist) * step,
          PASTURE_BOUNDS.minY,
          PASTURE_BOUNDS.maxY
        );
        if (Math.abs(dx) > 0.3) {
          m.facing = dx >= 0 ? 'right' : 'left';
        }
      }
    } else {
      if (m.aiTimer <= 0) {
        const nextPt = pickRandomPasturePoint();
        m.targetX = nextPt.x;
        m.targetY = nextPt.y;
        m.facing = nextPt.x >= m.x ? 'right' : 'left';
        m.activity = 'walking';
        m.aiTimer = 2.6 + Math.random() * 3.4;

        if (m.bubbleTimer <= 0) {
          if (m.hunger >= 66) {
            m.bubble = 'hungry';
            m.bubbleText = pickSpeechLine('gloomy');
            m.bubbleTimer = 3.4;
          } else if (m.fatigue >= 68) {
            m.bubble = 'tired';
            m.bubbleText = pickSpeechLine('sleepy');
            m.bubbleTimer = 3.4;
          } else if (m.mood <= 36) {
            m.bubble = 'gloomy';
            m.bubbleText = pickSpeechLine('gloomy');
            m.bubbleTimer = 3.4;
          } else if (Math.random() < 0.35) {
            m.bubble = m.mood >= 76 ? 'happy' : 'heart';
            m.bubbleText = pickSpeechLine(m.mood >= 76 ? 'happy' : 'walking');
            m.bubbleTimer = 3.2;
          }
        }
      }
    }

    return m;
  });

  return {
    monsters: updated,
    floatingTexts,
    particles,
    completedTraining,
    completedEating,
    completedResting,
  };
}

export function advanceSimulation(
  monsters: Monster[],
  seasonTimeLeft: number,
  deltaGameSeconds: number,
  trainingBoom = false,
  trainingFacilityUnlocked = false,
  heatwaveFatigue = false
): SimulationResult {
  const effectiveDelta = Math.max(0, Math.min(deltaGameSeconds, seasonTimeLeft));
  const nextTimeLeft = Math.max(0, seasonTimeLeft - effectiveDelta);
  const seasonEnded = nextTimeLeft <= 0.0001;

  if (effectiveDelta <= 0) {
    return {
      monsters,
      seasonTimeLeft: nextTimeLeft,
      seasonEnded,
      newFloatingTexts: [],
      newParticles: [],
      completedTraining: false,
      completedEating: false,
      completedResting: false,
    };
  }

  const isCatchUp = effectiveDelta > 1.0;
  const maxStep = isCatchUp ? 0.25 : 0.1;

  let remaining = effectiveDelta;
  let currentMonsters = monsters;
  const allTexts: FloatingText[] = [];
  const allParticles: RanchParticle[] = [];
  let completedTraining = false;
  let completedEating = false;
  let completedResting = false;

  while (remaining > 0.0001) {
    const step = Math.min(remaining, maxStep);
    remaining -= step;
    const emitEffects = !isCatchUp || remaining < 0.5;
    const res = stepSingleTick(
      currentMonsters,
      step,
      emitEffects,
      trainingBoom,
      trainingFacilityUnlocked,
      heatwaveFatigue
    );
    currentMonsters = res.monsters;
    if (res.floatingTexts.length > 0) allTexts.push(...res.floatingTexts);
    if (res.particles.length > 0) allParticles.push(...res.particles);
    if (res.completedTraining) completedTraining = true;
    if (res.completedEating) completedEating = true;
    if (res.completedResting) completedResting = true;
  }

  return {
    monsters: currentMonsters,
    seasonTimeLeft: nextTimeLeft,
    seasonEnded,
    newFloatingTexts: allTexts,
    newParticles: allParticles,
    completedTraining,
    completedEating,
    completedResting,
  };
}
