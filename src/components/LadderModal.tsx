import { useState } from 'react';
import { AFFINITY_LABELS } from '../data/gameData';
import {
  LADDER_RANKS,
  LADDER_TOURNAMENTS,
  getCurrentLadderTournament,
} from '../data/tournaments';
import { getLegendRestrictionForMatch } from '../data/wildSkills';
import type { LadderRankId, RivalState } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface LadderModalProps {
  ladderProgress: number;
  seasonTimeLeft: number;
  rival: RivalState;
  isGrandChampion: boolean;
  legendCurrentStreak: number;
  legendBestStreak: number;
  onEnterTournamentNow?: () => void;
  onStartLegendBattle: () => void;
  onMarkLetterRead: () => void;
  onClose: () => void;
}

export function LadderModal({
  ladderProgress,
  seasonTimeLeft,
  rival,
  isGrandChampion,
  legendCurrentStreak,
  legendBestStreak,
  onEnterTournamentNow,
  onStartLegendBattle,
  onMarkLetterRead,
  onClose,
}: LadderModalProps) {
  const nextTour = getCurrentLadderTournament(ladderProgress);
  const [viewMode, setViewMode] = useState<'ladder' | 'legend'>(
    isGrandChampion ? 'legend' : 'ladder'
  );
  const [selectedRank, setSelectedRank] = useState<LadderRankId>(nextTour.rankId);

  const tournamentsInRank = LADDER_TOURNAMENTS.filter((t) => t.rankId === selectedRank);
  const nextLegendMatch = legendCurrentStreak + 1;
  const nextRestriction = getLegendRestrictionForMatch(nextLegendMatch);
  const matchesUntilRestriction = 10 - (legendCurrentStreak % 10);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="大会ラダーとレジェンドリーグ"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon={isGrandChampion ? 'crown' : 'trophy'} pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              大会ラダー（{ladderProgress}/20制覇）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        {/* Mode Switcher: Ladder vs Legend League */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setViewMode('ladder');
            }}
            className={`min-h-[36px] text-xs sm:text-sm ${
              viewMode === 'ladder' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            公式大会ラダー
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setViewMode('legend');
            }}
            className={`min-h-[36px] text-xs sm:text-sm ${
              viewMode === 'legend' ? 'rpg-btn-amber' : 'rpg-btn'
            }`}
          >
            無限防衛戦{isGrandChampion ? `（${legendCurrentStreak}連勝）` : '（未解放）'}
          </button>
        </div>

        {viewMode === 'legend' ? (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
            {!isGrandChampion ? (
              <div className="rpg-subbox p-4 text-center space-y-2">
                <PixelIconCanvas icon="crown" pixelSize={3} />
                <h3 className="font-pixel text-base text-[#ffd866]">
                  レジェンドリーグ（無限防衛戦）
                </h3>
                <p className="text-xs text-[#e8dfca] leading-relaxed">
                  全20大会の頂点「グランドチャンピオン戦」で優勝すると解放されます！
                  属性×性格×特技の自動生成チャレンジャーと連勝記録を競い、10連勝ごとに縛り戦が登場します。
                </p>
              </div>
            ) : (
              <>
                <div className="bg-[#332714] border-2 border-[#ffd866] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-base text-[#ffd866]">
                      レジェンドリーグ（無限防衛戦）
                    </span>
                    <PixelIconCanvas icon="crown" pixelSize={2} />
                  </div>
                  <p className="text-xs text-[#f2ead8] leading-relaxed">
                    グランドチャンピオンの座を守る果てなき防衛戦！勝つほど強敵が現れ、10連勝ごとに縛り戦が発生します。負けると連勝は0に戻りますが、ケガや絆低下などのペナルティは一切ありません。
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
                    <div className="bg-[#1b1812] border border-[#8c7f67] p-2 text-center">
                      <div className="text-xs text-[#cfc5b0]">現在の連勝</div>
                      <div className="font-pixel text-2xl text-[#ffd866]">
                        {legendCurrentStreak}連勝
                      </div>
                    </div>
                    <div className="bg-[#1b1812] border border-[#8c7f67] p-2 text-center">
                      <div className="text-xs text-[#cfc5b0]">最高連勝記録</div>
                      <div className="font-pixel text-2xl text-[#ff96c5]">
                        {legendBestStreak}連勝
                      </div>
                    </div>
                  </div>
                </div>

                {nextRestriction.restriction !== 'none' ? (
                  <div className="bg-[#3d231d] border-2 border-[#ff8c75] p-2.5 text-xs font-bold text-[#ffd8cc]">
                    次の第{nextLegendMatch}戦は10連勝節目の縛り戦！
                    <div className="mt-0.5 text-[#fffbf0]">{nextRestriction.label}</div>
                  </div>
                ) : (
                  <div className="rpg-subbox p-2.5 text-xs text-[#e0d6bf] tabular-nums">
                    つぎの縛り戦（とくぎ禁止・おうえん禁止など）まで：あと{' '}
                    <strong className="text-[#ffd866]">{matchesUntilRestriction}勝</strong>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    retroSfx.tournamentStart();
                    onStartLegendBattle();
                  }}
                  className="w-full min-h-[48px] text-base rpg-btn-amber rpg-btn-guide"
                >
                  第{nextLegendMatch}戦に挑戦する！
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Next Tournament Forecast Card */}
            <div className="shrink-0 bg-[#30271b] border-2 border-[#ffd866] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#ffd866]">
                  次回大会のお題予告（{nextTour.rankLabel} {nextTour.stepInRank}/4）
                </span>
                <span className="text-xs font-bold text-[#9be880] tabular-nums">
                  優勝賞金 {nextTour.prize}G
                </span>
              </div>
              <div className="font-pixel text-base text-[#fffbf0]">
                {nextTour.name}
                {nextTour.isRivalMatch && (
                  <span className="text-xs text-[#8fd2ff] ml-2">★ライバル「レン」戦</span>
                )}
              </div>
              <div className="text-xs text-[#e8dfca]">
                有利傾向：<strong>{nextTour.topicStatHint}</strong> · 有効とくぎ：
                <strong className="text-[#ff96c5]">
                  {AFFINITY_LABELS[nextTour.effectiveSkillAffinity]}◎
                </strong>
              </div>
              {seasonTimeLeft <= 30 && onEnterTournamentNow && (
                <button
                  type="button"
                  onClick={() => {
                    retroSfx.select();
                    onEnterTournamentNow();
                  }}
                  className="w-full min-h-[38px] mt-1 text-sm rpg-btn-amber rpg-btn-guide"
                >
                  今すぐこの大会に出場する！
                </button>
              )}
            </div>

            {/* Rival Ren's Latest Letter */}
            {rival.latestLetter && (
              <div className="shrink-0 bg-[#1d2b38] border-2 border-[#6ec4ff] p-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#8fd2ff]">
                    <PixelIconCanvas icon="mail" pixelSize={2} />
                    <span>{rival.latestLetter.title}</span>
                  </div>
                  {rival.latestLetter.unread && (
                    <button
                      type="button"
                      onClick={() => {
                        retroSfx.select();
                        onMarkLetterRead();
                      }}
                      className="text-xs text-[#ffd866] underline whitespace-nowrap"
                    >
                      既読にする
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#eef7ff] leading-snug">{rival.latestLetter.body}</p>
              </div>
            )}

            {/* 5 Rank Tabs */}
            <div className="shrink-0 grid grid-cols-5 gap-1">
              {LADDER_RANKS.map((rk) => (
                <button
                  key={rk.id}
                  type="button"
                  onClick={() => {
                    retroSfx.select();
                    setSelectedRank(rk.id);
                  }}
                  className={`min-h-[34px] px-1 text-xs whitespace-nowrap truncate ${
                    selectedRank === rk.id ? 'rpg-btn-active' : 'rpg-btn'
                  }`}
                >
                  {rk.label.slice(0, 4)}
                </button>
              ))}
            </div>

            {/* Tournament List in Selected Rank */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
              {tournamentsInRank.map((t) => {
                const cleared = t.index < ladderProgress;
                const isCurrent =
                  t.index === Math.min(LADDER_TOURNAMENTS.length - 1, ladderProgress);
                const locked = t.index > ladderProgress;

                return (
                  <div
                    key={t.index}
                    className={`p-2.5 border-2 flex items-center justify-between gap-2 ${
                      isCurrent
                        ? 'bg-[#362c1e] border-[#ffd866]'
                        : cleared
                          ? 'bg-[#222e1f] border-[#6b8c5a]'
                          : 'bg-[#1c1915] border-[#4a4338] opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[#ffd866] tabular-nums">
                          #{t.index + 1}
                        </span>
                        <span className="text-sm font-bold text-[#fffbf0] truncate">
                          {t.name}
                        </span>
                        {t.isRivalMatch && (
                          <span className="text-xs font-bold text-[#8fd2ff]">★レン</span>
                        )}
                      </div>
                      <div className="text-xs text-[#dcd2bc]">{t.topicStatHint}</div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <div className="text-xs font-bold text-[#ffd866]">{t.prize}G</div>
                      <div
                        className={`text-xs font-bold ${
                          cleared
                            ? 'text-[#9be880]'
                            : isCurrent
                              ? 'text-[#ffd866]'
                              : 'text-[#8a8070]'
                        }`}
                      >
                        {cleared ? '制覇済' : isCurrent ? '次回挑戦' : locked ? '未解放' : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
