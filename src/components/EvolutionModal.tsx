import {
  AFFINITY_LABELS,
  ALL_MATURE_FORMS,
  PARTNER_FORMS,
  PLAY_OPTION_MAP,
  STAGE_META,
  YOUTH_FORMS,
  getNextEvolutionCandidates,
} from '../data/gameData';
import type { Partner, PartnerFormId } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface EvolutionModalProps {
  partner: Partner;
  onSetGoal: (formId: PartnerFormId | null) => void;
  onEvolve: (formId: PartnerFormId) => void;
  onClose: () => void;
}

export function EvolutionModal({
  partner,
  onSetGoal,
  onEvolve,
  onClose,
}: EvolutionModalProps) {
  const candidates = getNextEvolutionCandidates(partner);
  const anyUnlocked = candidates.some((c) => c.unlocked);
  const currentForm = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const stageMeta = STAGE_META[partner.stage];

  // Unchosen forms shown as "もしもの姿" silhouettes
  const whatIfYouth =
    partner.stage === 'youth' || partner.stage === 'mature'
      ? YOUTH_FORMS.filter((id) => PARTNER_FORMS[id].youthPath !== partner.youthPath)
      : [];
  const whatIfMature =
    partner.stage === 'mature'
      ? ALL_MATURE_FORMS.filter((id) => id !== partner.formId)
      : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="進化・成長ルート"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Sticky Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="evo" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              進化予告・きずな進化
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

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {/* Current Form & Roadmap */}
          <div className="rpg-subbox p-2.5 flex items-center gap-3">
            <div className="bg-[#384d30] border-2 border-[#8c7f67] p-1.5 shrink-0">
              <PartnerSpriteCanvas
                formId={partner.formId}
                bodyColor={partner.bodyColor}
                bodyShape={partner.bodyShape}
                pattern={partner.pattern}
                pose="walk1"
                pixelSize={2}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-pixel text-base text-[#fffbf0]">
                  現在：{stageMeta.label}「{currentForm.name}」
                </span>
              </div>
              <div className="text-xs text-[#e0d6bf] tabular-nums">
                成長ポイント：{Math.floor(partner.growthPoints)}
                {stageMeta.nextThreshold !== null
                  ? ` / 次段階 ${stageMeta.nextThreshold}`
                  : '（最終段階）'}
              </div>
              <div className="text-xs text-[#cfc5b0]">
                幼年(30) → 少年(80) → 青年(150) → 成熟(250)
              </div>
            </div>
          </div>

          {/* Upcoming Evolution Candidates */}
          {partner.stage !== 'mature' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h3 className="text-sm text-[#ffd866]">
                  {partner.stage === 'youth'
                    ? '2回目の進化候補（青年 → 成熟）'
                    : '1回目の進化候補（少年 → 青年）'}
                </h3>
                {partner.evolutionGoal && (
                  <button
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      onSetGoal(null);
                    }}
                    className="text-xs text-[#cfc5b0] underline"
                  >
                    目標解除
                  </button>
                )}
              </div>

              <p className="text-xs text-[#dcd2bc] px-0.5">
                条件を満たした候補を選んで進化できます。「目標」にすると不足条件が牧場画面のガイドバーに表示されます。
              </p>

              {candidates.map((cand) => {
                const isGoal = partner.evolutionGoal === cand.form.id;
                return (
                  <div
                    key={cand.form.id}
                    className={`p-2.5 border-2 space-y-2 ${
                      cand.unlocked
                        ? 'bg-[#2b3622] border-[#ffd866]'
                        : isGoal
                          ? 'bg-[#2e281d] border-[#e6ae38]'
                          : 'bg-[#211e19] border-[#6b6252]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-[#2c3827] border border-[#6e6450] p-1 shrink-0">
                        <PartnerSpriteCanvas
                          formId={cand.form.id}
                          bodyColor={partner.bodyColor}
                          bodyShape={partner.bodyShape}
                          pattern={partner.pattern}
                          pose="walk1"
                          silhouette={!cand.unlocked}
                          pixelSize={2}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-pixel text-base text-[#fffbf0]">
                            {cand.form.name}
                          </span>
                          <span className="text-xs font-bold text-[#ffd866]">
                            {cand.form.role}
                          </span>
                          {isGoal && (
                            <span className="text-xs font-bold text-[#ff96c5]">
                              ★目標中
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#e8dfca]">
                          条件：{cand.form.conditionText}
                        </div>
                        <div className="text-xs text-[#c5e8a2]">
                          特技：{cand.form.skillName}（{AFFINITY_LABELS[cand.form.skillAffinity]}） · 好き：{PLAY_OPTION_MAP[cand.form.favoritePlay].shortName}
                        </div>
                        <div
                          className={`text-xs font-bold tabular-nums ${
                            cand.unlocked ? 'text-[#9be880]' : 'text-[#ffb899]'
                          }`}
                        >
                          {cand.unlocked ? '★条件達成！進化できます' : `不足：${cand.missingText}`}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          onSetGoal(isGoal ? null : cand.form.id);
                        }}
                        className={`min-h-[36px] px-2 text-xs ${
                          isGoal ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        {isGoal ? '目標設定中' : 'この姿を目標にする'}
                      </button>
                      <button
                        type="button"
                        disabled={!cand.unlocked}
                        onClick={() => onEvolve(cand.form.id)}
                        className={`min-h-[36px] px-2 text-xs ${
                          cand.unlocked ? 'rpg-btn-primary rpg-btn-guide' : 'rpg-btn'
                        }`}
                      >
                        {cand.unlocked ? 'この姿に進化！' : '条件未達'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {anyUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    retroSfx.select();
                    onClose();
                  }}
                  className="w-full min-h-[40px] text-xs sm:text-sm rpg-btn"
                >
                  今は見送る（育成を続けて成長ポイントを貯める）
                </button>
              )}
            </div>
          ) : (
            <div className="rpg-subbox p-3 text-center space-y-1">
              <div className="font-pixel text-base text-[#ffd866]">
                最終形態「{currentForm.name}」に到達済み！
              </div>
              <p className="text-xs text-[#e0d6bf]">
                パラメータ上限250までさらに鍛え、チャンピオン階級制覇を目指そう！
              </p>
            </div>
          )}

          {/* Unchosen Branches: "もしもの姿" Silhouettes */}
          {(whatIfYouth.length > 0 || whatIfMature.length > 0) && (
            <div className="rpg-subbox p-3 space-y-2">
              <h3 className="text-sm text-[#cfc5b0]">
                もしもの姿（選ばなかった進化ルート）
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {[...whatIfYouth, ...whatIfMature].map((id) => {
                  const f = PARTNER_FORMS[id];
                  return (
                    <div
                      key={id}
                      className="bg-[#181612] border border-[#4a4338] p-2 flex flex-col items-center text-center gap-1"
                    >
                      <PartnerSpriteCanvas
                        formId={id}
                        bodyColor={partner.bodyColor}
                        bodyShape={partner.bodyShape}
                        pattern="plain"
                        pose="walk1"
                        silhouette={true}
                        pixelSize={1}
                      />
                      <div className="text-xs font-bold text-[#a89f8d] truncate w-full">
                        {f.name}
                      </div>
                      <div className="text-xs text-[#7d7567] truncate w-full">
                        {STAGE_META[f.stage].shortLabel}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
