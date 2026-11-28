import { AFFINITY_LABELS, PERSONALITY_META } from '../data/gameData';
import type { BattleCommand, BattleState } from '../types/game';
import { CHEER_BOND_COST, getSkillCompatibility } from '../utils/battle';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface TournamentModalProps {
  battle: BattleState;
  partnerBond: number;
  onStartBattle: () => void;
  onSelectCommand: (command: BattleCommand) => void;
  onSelectSkill: (skillId: string) => void;
  onFinishBattle: () => void;
}

export function TournamentModal({
  battle,
  partnerBond,
  onStartBattle,
  onSelectCommand,
  onSelectSkill,
  onFinishBattle,
}: TournamentModalProps) {
  const { player, enemy, tournament } = battle;
  const mode = battle.mode ?? 'ladder';
  const restriction = battle.restriction ?? 'none';

  const compat = getSkillCompatibility(
    player.skillAffinity,
    enemy.affinity,
    enemy.personality
  );

  const playerHpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
  const skillBlocked = restriction === 'no_skill';
  const cheerBlocked = restriction === 'no_cheer';
  const canSkill = !skillBlocked && player.skillUses > 0;
  const canCheer = !cheerBlocked && battle.battleBond >= CHEER_BOND_COST;

  const isEnded = battle.phase === 'victory' || battle.phase === 'defeat';
  const homeCheers = battle.homeCheers ?? [];
  const skills = player.skills ?? [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="バトル画面"
    >
      <div className="w-full max-w-[464px] max-h-[94dvh] rpg-window p-2.5 sm:p-3 flex flex-col gap-1.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas
              icon={
                mode === 'walk'
                  ? 'walk'
                  : mode === 'legend' || tournament.isGrandChampion
                    ? 'crown'
                    : 'trophy'
              }
              pixelSize={2}
            />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base text-[#ffd866] truncate">
                {mode === 'walk'
                  ? tournament.name
                  : mode === 'legend'
                    ? tournament.name
                    : `${tournament.rankLabel} ${tournament.stepInRank}/4 · ${tournament.name}`}
              </h2>
              <div className="text-xs text-[#dcd2bc] truncate">
                {battle.restrictionLabel || `お題：${tournament.topicStatHint}`}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-[#ffd866] shrink-0 tabular-nums">
            T{battle.turn}
          </span>
        </div>

        {/* Restriction Banner (10-win Legend milestone) */}
        {restriction !== 'none' && battle.restrictionLabel && (
          <div className="shrink-0 bg-[#3d231d] border border-[#ff8c75] px-2 py-1 text-xs font-bold text-[#ffd8cc] text-center">
            {battle.restrictionLabel}
          </div>
        )}

        {/* Battle Arena */}
        <div className="shrink-0 bg-[#3a4f31] border-2 border-[#7b6f59] p-2 space-y-1.5">
          {/* Enemy Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0 rpg-subbox p-1.5 sm:p-2 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-pixel text-sm text-[#fffbf0] truncate">
                  {enemy.name}
                </span>
                <span className="text-xs font-bold text-[#ff9b85] whitespace-nowrap">
                  {AFFINITY_LABELS[enemy.affinity]}
                </span>
              </div>
              <div className="text-xs text-[#cfc5b0] truncate">
                {enemy.title} · {PERSONALITY_META[enemy.personality].label}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 h-2.5 bg-[#12100d] border border-[#5c5345]">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${enemyHpPct}%`,
                      backgroundColor:
                        enemyHpPct <= 25 ? '#ff6b6b' : enemyHpPct <= 50 ? '#f5b841' : '#79d679',
                    }}
                  />
                </div>
                <span className="text-xs font-bold text-[#fffbf0] tabular-nums whitespace-nowrap">
                  HP {enemy.hp}/{enemy.maxHp}
                </span>
              </div>
            </div>

            <div
              className={`p-1 border-2 shrink-0 transition-transform ${
                battle.enemyHitFlash
                  ? 'bg-[#6b2d26] border-[#ff8566] translate-x-1'
                  : 'bg-[#2c3d25] border-[#8c7f67]'
              }`}
            >
              <PartnerSpriteCanvas
                formId={enemy.formId}
                bodyColor={enemy.bodyColor}
                pattern={enemy.pattern}
                pose={battle.phase === 'victory' ? 'sick1' : 'train1'}
                flipX={true}
                pixelSize={2}
              />
            </div>
          </div>

          {/* Home Partners Cheering Strip! */}
          {homeCheers.length > 0 && (
            <div className="bg-[#2a3b23] border border-[#8db874] px-2 py-1 flex items-center gap-2 overflow-hidden">
              <div className="flex items-center gap-1 shrink-0">
                {homeCheers.map((hc) => (
                  <PartnerSpriteCanvas
                    key={hc.id}
                    formId={hc.formId}
                    bodyColor={hc.bodyColor}
                    pattern={hc.pattern}
                    accessoryId={hc.accessoryId}
                    pose="happy1"
                    pixelSize={1}
                  />
                ))}
              </div>
              <div className="min-w-0 flex-1 bg-[#fcfaf2] text-[#1b1610] border border-[#1e1913] px-2 py-0.5 text-xs font-bold truncate">
                {homeCheers[0].name}「{homeCheers[0].line}」
                {homeCheers.length > 1 ? ` (+${homeCheers.length - 1}匹応援)` : ''}
              </div>
            </div>
          )}

          {/* Player Row */}
          <div className="flex items-center justify-between gap-2">
            <div
              className={`p-1 border-2 shrink-0 transition-transform ${
                battle.playerHitFlash
                  ? 'bg-[#6b2d26] border-[#ff8566] -translate-x-1'
                  : 'bg-[#2c3d25] border-[#ffd866]'
              }`}
            >
              <PartnerSpriteCanvas
                formId={player.formId}
                bodyColor={player.bodyColor}
                pattern={player.pattern}
                accessoryId={player.accessoryId}
                pose={
                  battle.phase === 'victory'
                    ? 'happy1'
                    : battle.phase === 'defeat'
                      ? 'sick1'
                      : 'train1'
                }
                pixelSize={2}
              />
            </div>

            <div className="flex-1 min-w-0 rpg-subbox p-1.5 sm:p-2 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-pixel text-sm text-[#ffd866] truncate">
                  {player.name}
                </span>
                <span className="text-xs font-bold text-[#ffb8cb] tabular-nums whitespace-nowrap">
                  きずなP {battle.battleBond}
                </span>
              </div>
              <div className="text-xs text-[#c5e8a2] flex items-center gap-2 flex-wrap">
                <span>{player.title}</span>
                {player.braceActive && (
                  <span className="text-[#ffd866] font-bold">★踏ん張りUP中</span>
                )}
                {player.enduredOnce && (
                  <span className="text-[#ff96c5] font-bold">踏ん張り済</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 h-2.5 bg-[#12100d] border border-[#5c5345]">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${playerHpPct}%`,
                      backgroundColor:
                        playerHpPct <= 25 ? '#ff6b6b' : playerHpPct <= 50 ? '#f5b841' : '#79d679',
                    }}
                  />
                </div>
                <span className="text-xs font-bold text-[#fffbf0] tabular-nums whitespace-nowrap">
                  HP {player.hp}/{player.maxHp}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Battle Log Box */}
        <div className="flex-1 min-h-0 overflow-y-auto rpg-subbox p-2 space-y-1 text-xs sm:text-sm">
          {battle.logs.slice(-4).map((line, i) => (
            <p
              key={`${i}_${line.slice(0, 12)}`}
              className={
                i === battle.logs.slice(-4).length - 1
                  ? 'text-[#fffbf0] font-bold'
                  : 'text-[#cfc5b0]'
              }
            >
              ▸ {line}
            </p>
          ))}

          {isEnded && (
            <div className="pt-1.5 mt-1 border-t border-[#5c5345] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-pixel text-base ${
                    battle.phase === 'victory' ? 'text-[#ffd866]' : 'text-[#e0d6bf]'
                  }`}
                >
                  {battle.phase === 'victory'
                    ? mode === 'walk'
                      ? '★ 野良バトル勝利！'
                      : mode === 'legend'
                        ? `★ ${(battle.legendStreakBefore ?? 0) + 1}連勝達成！`
                        : '★ 優勝おめでとう！'
                    : '今回は惜敗…'}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#9be880] tabular-nums">
                  {battle.prize > 0 ? `報酬 +${battle.prize}G` : 'ペナルティなし'}
                </span>
              </div>

              {battle.learnedSkillResult && (
                <div className="bg-[#362c14] border-2 border-[#ffd866] px-2.5 py-1.5 text-xs font-bold text-[#fff2b8]">
                  ★ 見て覚えた！特技「{battle.learnedSkillResult.name}」（
                  {AFFINITY_LABELS[battle.learnedSkillResult.affinity]}）を習得！
                </div>
              )}

              <div className="bg-[#fcfaf2] text-[#1b1610] border-2 border-[#1e1913] px-2.5 py-1.5 text-xs font-bold">
                {player.name}「{battle.encouragementLine}」
              </div>

              {battle.rivalPostLine && (
                <div className="bg-[#1e2d3b] text-[#e8f4ff] border border-[#6ec4ff] px-2.5 py-1.5 text-xs">
                  {battle.rivalPostLine}
                </div>
              )}

              <div className="text-xs font-bold text-[#ffb8cb] tabular-nums">
                報酬：きずな +{battle.bondBonus}
                {(battle.homeCheerBondBonus ?? 0) > 0
                  ? `（おうち応援+${battle.homeCheerBondBonus}含む）`
                  : ''}{' '}
                · 成長P +{battle.growthBonus}
              </div>
            </div>
          )}
        </div>

        {/* Bottom 3-Tap Command Deck */}
        <div className="shrink-0 space-y-1.5">
          {/* Learned Skill Selector Strip (only when partner knows 2+ skills and not blocked) */}
          {battle.phase === 'command' && skills.length > 1 && !skillBlocked && (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {skills.map((sk) => {
                const c = getSkillCompatibility(
                  sk.affinity,
                  enemy.affinity,
                  enemy.personality
                );
                const selected = sk.id === player.selectedSkillId;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      onSelectSkill(sk.id);
                    }}
                    className={`min-h-[28px] px-2 py-0.5 text-xs whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      selected ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    <span>{sk.name}</span>
                    <span style={{ color: c.color }}>{c.symbol}</span>
                    <span className="tabular-nums text-[#cfc5b0]">({sk.uses})</span>
                  </button>
                );
              })}
            </div>
          )}

          {battle.phase === 'intro' && (
            <div className="space-y-1.5">
              <div className="text-xs text-[#e0d6bf] text-center tabular-nums">
                勝利報酬 <strong className="text-[#ffd866]">{tournament.prize}G</strong> · 負けてもケガ＆絆低下なし
              </div>
              <button
                type="button"
                onClick={() => {
                  retroSfx.tournamentStart();
                  onStartBattle();
                }}
                className="w-full min-h-[46px] text-base rpg-btn-primary rpg-btn-guide"
              >
                バトル開始！
              </button>
            </div>
          )}

          {battle.phase === 'command' && (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onSelectCommand('attack')}
                className="min-h-[62px] px-1.5 py-1.5 rpg-btn flex flex-col items-center justify-center gap-0.5 text-center"
              >
                <div className="flex items-center gap-1">
                  <PixelIconCanvas icon="sword" pixelSize={2} />
                  <span className="text-sm font-bold whitespace-nowrap">こうげき</span>
                </div>
                <span className="text-xs text-[#e0d6bf] leading-tight">
                  力・速さ攻撃
                </span>
              </button>

              <button
                type="button"
                disabled={!canSkill}
                onClick={() => onSelectCommand('skill')}
                className={`min-h-[62px] px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 text-center ${
                  canSkill && compat.level === 'great' ? 'rpg-btn-amber' : 'rpg-btn'
                }`}
              >
                <div className="flex items-center gap-1">
                  <PixelIconCanvas icon="sparkle" pixelSize={2} />
                  <span className="text-sm font-bold whitespace-nowrap">とくぎ</span>
                </div>
                <span
                  className="text-xs font-bold leading-tight whitespace-nowrap"
                  style={{ color: canSkill ? compat.color : '#a89f8d' }}
                >
                  {skillBlocked
                    ? '縛りで禁止'
                    : `${compat.symbol}${compat.label} (${player.skillUses}/${player.maxSkillUses})`}
                </span>
              </button>

              <button
                type="button"
                disabled={!canCheer}
                onClick={() => onSelectCommand('cheer')}
                className="min-h-[62px] px-1.5 py-1.5 rpg-btn-primary flex flex-col items-center justify-center gap-0.5 text-center"
              >
                <div className="flex items-center gap-1">
                  <PixelIconCanvas icon="heart" pixelSize={2} />
                  <span className="text-sm font-bold whitespace-nowrap">おうえん</span>
                </div>
                <span className="text-xs text-[#e8ffe8] leading-tight tabular-nums">
                  {cheerBlocked
                    ? '縛りで禁止'
                    : canCheer
                      ? `回復&踏ん張り(-${CHEER_BOND_COST})`
                      : 'きずなP不足'}
                </span>
              </button>
            </div>
          )}

          {isEnded && (
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onFinishBattle();
              }}
              className="w-full min-h-[46px] text-base rpg-btn-primary"
            >
              {mode === 'walk'
                ? 'おさんぽ探索にもどる'
                : mode === 'legend'
                  ? 'レジェンド結果を受け取る'
                  : battle.phase === 'victory'
                    ? '賞金を受け取って牧場へもどる'
                    : '牧場へもどって鍛え直す'}
            </button>
          )}

          {battle.phase === 'command' && (
            <div className="text-xs text-[#cfc5b0] text-center truncate">
              選択とくぎ：{player.skillName}（賢さ依存） · 絆 {Math.round(partnerBond)} が踏ん張り率に反映
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
