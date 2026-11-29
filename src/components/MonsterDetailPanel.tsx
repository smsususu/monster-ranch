import { useState } from 'react';
import { ACHIEVEMENT_MAP } from '../data/achievements';
import { ACCESSORY_MAP } from '../data/customization';
import {
  AFFINITY_LABELS,
  BODY_COLORS,
  BODY_SHAPES,
  ELEMENT_TYPES,
  FEED_OPTION_MAP,
  MAX_NAME_LENGTH,
  MAX_PETS_PER_DAY,
  PARTNER_FORMS,
  PATTERN_META,
  PERSONALITY_META,
  PLAY_OPTION_MAP,
  STAGE_META,
  STAT_COLORS,
  STAT_KEYS,
  STAT_LABELS,
  getBondLevel,
  getSkillMasteryLevel,
  inferElementTypeFromLegacy,
} from '../data/gameData';
import type { Partner, RivalState } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface MonsterDetailPanelProps {
  partner: Partner;
  currentDay: number;
  ladderProgress: number;
  isGrandChampion: boolean;
  championTitle: string | null;
  championClearedAt: string | null;
  rival: RivalState;
  featuredAchievements: string[];
  legendBestStreak: number;
  onRename: (newName: string) => void;
  onOpenEvolution: () => void;
  onOpenAchievements: () => void;
  onOpenAlbum: () => void;
  onClose: () => void;
}

const RELATIONSHIP_LABELS: Record<RivalState['relationship'], string> = {
  stranger: 'これから対決',
  rival: '良きライバル',
  respected: '認め合う好敵手',
  best_rival: '最高のライバル',
};

export function MonsterDetailPanel({
  partner,
  currentDay,
  ladderProgress,
  isGrandChampion,
  championTitle,
  championClearedAt,
  rival,
  featuredAchievements,
  legendBestStreak,
  onRename,
  onOpenEvolution,
  onOpenAchievements,
  onOpenAlbum,
  onClose,
}: MonsterDetailPanelProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(partner.name);

  const stageMeta = STAGE_META[partner.stage];
  const formMeta = PARTNER_FORMS[partner.formId] ?? PARTNER_FORMS.baby;
  const personalityMeta = PERSONALITY_META[partner.personality];
  const shapeMeta = BODY_SHAPES[partner.bodyShape ?? 'round'];
  const elemMeta =
    ELEMENT_TYPES[
      partner.elementType ?? inferElementTypeFromLegacy(partner.eggColor, partner.bodyColor)
    ];
  const petsToday = partner.lastPetDay === currentDay ? partner.petCountToday : 0;

  const bondLv = getBondLevel(partner.bond);
  const anyStatMaxed = STAT_KEYS.some((k) => partner.stats[k] >= stageMeta.statCap);
  const masteryMap = partner.skillMastery ?? {};
  const allKnownSkills = [
    {
      id: `form_${formMeta.id}`,
      name: formMeta.skillName,
      affinity: formMeta.skillAffinity,
      source: '固有とくぎ',
    },
    ...(partner.learnedSkills ?? []).map((sk) => ({
      id: sk.id,
      name: sk.name,
      affinity: sk.affinity,
      source: 'おさんぽ習得',
    })),
  ];

  const featuredDefs = featuredAchievements
    .map((id) => ACHIEVEMENT_MAP[id])
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const handleSaveName = () => {
    const trimmed = draftName.trim().slice(0, MAX_NAME_LENGTH);
    if (trimmed.length > 0) {
      retroSfx.select();
      onRename(trimmed);
    }
    setEditingName(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="パートナー詳細"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="info" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              パートナー詳細
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onOpenEvolution();
              }}
              className="min-h-[34px] px-2 py-1 text-xs rpg-btn-amber whitespace-nowrap"
            >
              進化図
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[34px] px-2.5 py-1 text-xs rpg-btn whitespace-nowrap"
            >
              閉じる
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {/* Grand Champion Clear Banner */}
          {isGrandChampion && (
            <div className="bg-[#382b12] border-2 border-[#ffd866] px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <PixelIconCanvas icon="crown" pixelSize={3} />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#ffd866]">
                    クリア済み称号
                  </div>
                  <div className="text-sm font-bold text-[#fffbf0] truncate">
                    {championTitle ?? 'きずなのグランドチャンピオン'}
                  </div>
                </div>
              </div>
              {championClearedAt && (
                <span className="text-xs text-[#e8dfca] tabular-nums shrink-0">
                  {championClearedAt}
                </span>
              )}
            </div>
          )}

          {/* Featured 3 Achievements */}
          <div className="rpg-subbox p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd866]">
                <PixelIconCanvas icon="medal" pixelSize={2} />
                <span>代表実績（最大3つ）</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  onOpenAchievements();
                }}
                className="text-xs text-[#8fd2ff] underline whitespace-nowrap"
              >
                実績をえらぶ
              </button>
            </div>
            {featuredDefs.length === 0 ? (
              <p className="text-xs text-[#b5aa94]">
                実績を達成すると、お気に入りを3つまでここに飾れます。
              </p>
            ) : (
              <div className="space-y-1">
                {featuredDefs.map((ach) => (
                  <div
                    key={ach.id}
                    className="bg-[#283324] border border-[#ffd866] px-2 py-1 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-bold text-[#fffbf0] truncate">
                      ★ {ach.name}
                    </span>
                    <span className="text-[#c5e8a2] shrink-0">
                      {ach.isUnique ? 'ユニーク' : '達成済'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Profile Hero */}
          <div className="rpg-subbox p-3 flex items-center gap-3">
            <div className="bg-[#384d30] border-2 border-[#8c7f67] p-1.5 shrink-0">
              <PartnerSpriteCanvas
                formId={partner.formId}
                bodyColor={partner.bodyColor}
                bodyShape={partner.bodyShape}
                pattern={partner.pattern}
                accessoryId={partner.equippedAccessory}
                pose={partner.isSick ? 'sick1' : 'happy1'}
                isSick={partner.isSick}
                pixelSize={3}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              {!editingName ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-pixel text-lg text-[#fffbf0] truncate">
                    {partner.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      setDraftName(partner.name);
                      setEditingName(true);
                    }}
                    className="min-h-[28px] px-2 py-0.5 text-xs rpg-btn whitespace-nowrap"
                  >
                    名前変更
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={MAX_NAME_LENGTH}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-1 bg-[#12100d] border-2 border-[#ffd866] text-sm text-[#fffbf0]"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="min-h-[32px] px-2.5 text-xs rpg-btn-primary whitespace-nowrap"
                  >
                    決定
                  </button>
                </div>
              )}

              <div className="text-xs text-[#ffd866] font-bold">
                {stageMeta.label}「{formMeta.name}」（上限 {stageMeta.statCap}）
              </div>
              <div className="text-xs text-[#c5e8a2]">
                装備品：
                {partner.equippedAccessory
                  ? ACCESSORY_MAP[partner.equippedAccessory]?.name
                  : 'なし'}
              </div>

              <div className="text-xs text-[#dcd2bc] tabular-nums flex items-center gap-1.5 flex-wrap">
                <span>誕生日：{partner.hatchedAt}</span>
                <span>·</span>
                <span style={{ color: elemMeta.color }} className="font-bold">
                  {elemMeta.label}
                </span>
              </div>

              <div className="space-y-0.5 pt-0.5">
                <div className="flex justify-between text-xs text-[#e0d6bf] tabular-nums">
                  <span>成長ポイント</span>
                  <span>
                    {stageMeta.nextThreshold !== null
                      ? `${Math.floor(partner.growthPoints)} / ${stageMeta.nextThreshold}`
                      : `${Math.floor(partner.growthPoints)}（成熟期到達）`}
                  </span>
                </div>
                <div className="h-2 bg-[#12100d] border border-[#6e6450]">
                  <div
                    className="h-full bg-[#ffd866]"
                    style={{
                      width: `${
                        stageMeta.nextThreshold !== null
                          ? Math.min(100, (partner.growthPoints / stageMeta.nextThreshold) * 100)
                          : 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Master Progression: Bond Level & Skill Mastery */}
          <div className="rpg-subbox p-3 space-y-2 border-[#9e7d47]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm text-[#ffd866]">
                マスター育成（絆レベル＆特技熟練度）
              </h3>
              {anyStatMaxed && (
                <span className="text-xs font-bold text-[#ff96c5]">★上限到達後も伸びる！</span>
              )}
            </div>

            {/* Endless Bond Level */}
            <div className="bg-[#24211b] border border-[#6e6450] p-2 space-y-1">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-bold text-[#ffb8cb]">
                  絆レベル：Lv.{bondLv.level}（累計 {Math.round(partner.bond)}）
                </span>
                <span className="text-[#cfc5b0]">
                  次Lvまであと {bondLv.step - bondLv.intoLevel}
                </span>
              </div>
              <div className="h-2 bg-[#12100d] border border-[#5c5345]">
                <div
                  className="h-full bg-[#ff8cb8]"
                  style={{ width: `${(bondLv.intoLevel / bondLv.step) * 100}%` }}
                />
              </div>
            </div>

            {/* Skill Mastery for Signature + Learned Wild Skills */}
            <div className="space-y-1.5">
              {allKnownSkills.map((sk) => {
                const uses = masteryMap[sk.name] ?? 0;
                const m = getSkillMasteryLevel(uses);
                return (
                  <div
                    key={sk.id}
                    className="bg-[#24211b] border border-[#5c5345] px-2.5 py-1.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#fffbf0] truncate">
                        {sk.name}
                        <span className="text-[#c5e8a2] font-normal ml-1.5">
                          ({AFFINITY_LABELS[sk.affinity]} · {sk.source})
                        </span>
                      </span>
                      <span className="font-bold text-[#ffd866] tabular-nums shrink-0">
                        熟練Lv.{m.level}（{uses}回）
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#12100d] border border-[#4a4236]">
                      <div
                        className="h-full bg-[#8fd2ff]"
                        style={{ width: `${(m.intoLevel / m.step) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Care States + Care Rank */}
          <div className="rpg-subbox p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm text-[#ffd866]">コンディション</h3>
              <span className="text-xs font-bold text-[#c5e8a2]">
                世話ランク：{partner.careRank}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#cfc5b0]">空腹（満腹度）</span>
                <span className="font-bold text-[#fffbf0]">{Math.round(partner.hunger)} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc5b0]">機嫌</span>
                <span className="font-bold text-[#fffbf0]">{Math.round(partner.mood)} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc5b0]">清潔</span>
                <span className="font-bold text-[#fffbf0]">{Math.round(partner.cleanliness)} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc5b0]">疲労</span>
                <span className="font-bold text-[#fffbf0]">{Math.round(partner.fatigue)} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc5b0]">今日のなでなで</span>
                <span className="font-bold text-[#fffbf0]">
                  {Math.min(petsToday, MAX_PETS_PER_DAY)} / {MAX_PETS_PER_DAY}回
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc5b0]">レジェンド最高</span>
                <span className="font-bold text-[#ffd866]">{legendBestStreak}連勝</span>
              </div>
            </div>
          </div>

          {/* Combat Stats */}
          <div className="rpg-subbox p-3 space-y-2">
            <h3 className="text-sm text-[#ffd866]">
              戦闘パラメータ（上限 {stageMeta.statCap}）
            </h3>
            <div className="space-y-1.5">
              {STAT_KEYS.map((key) => {
                const val = Math.round(partner.stats[key]);
                const pct = Math.min(100, (val / stageMeta.statCap) * 100);
                return (
                  <div key={key} className="space-y-0.5">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="font-bold" style={{ color: STAT_COLORS[key] }}>
                        {STAT_LABELS[key]}
                        {partner.dislikedTraining === key ? '（苦手）' : ''}
                      </span>
                      <span className="font-bold text-[#fffbf0]">
                        {val} / {stageMeta.statCap}
                        {val >= stageMeta.statCap ? ' MAX' : ''}
                      </span>
                    </div>
                    <div className="h-2 bg-[#12100d] border border-[#595042]">
                      <div
                        className="h-full"
                        style={{ width: `${pct}%`, backgroundColor: STAT_COLORS[key] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Personality & Form Preferences */}
          <div className="rpg-subbox p-3 space-y-1.5 text-xs sm:text-sm">
            <h3 className="text-sm text-[#ffd866]">性格・形態特性・すききらい</h3>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">形態役割</span>
              <span className="font-bold text-[#ffd866]">{formMeta.role}</span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">得意大会傾向</span>
              <span className="font-bold text-[#e8dfca]">{formMeta.tournamentStrength}</span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">性格</span>
              <span className="font-bold text-[#fffbf0]">{personalityMeta.label}</span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">好きな餌</span>
              <span className="font-bold text-[#9be880]">
                {FEED_OPTION_MAP[partner.favoriteFeed].name}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">好きな遊び</span>
              <span className="font-bold text-[#ffd866]">
                {PLAY_OPTION_MAP[partner.favoritePlay].name}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">苦手な訓練</span>
              <span className="font-bold text-[#ff9b85]">
                {STAT_LABELS[partner.dislikedTraining]}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">タイプ（属性）</span>
              <span className="font-bold" style={{ color: elemMeta.color }}>
                {elemMeta.label}（{elemMeta.skillFlavor}）
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#3a342a] pb-1">
              <span className="text-[#cfc5b0]">体の形</span>
              <span className="font-bold text-[#fffbf0]">{shapeMeta.label}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#cfc5b0]">体の色・模様</span>
              <span className="font-bold text-[#fffbf0]">
                {BODY_COLORS[partner.bodyColor].label} · {PATTERN_META[partner.pattern].label}
                {partner.isRarePattern ? ' ★レア' : ''}
              </span>
            </div>
          </div>

          {/* Rival Relationship */}
          <div className="rpg-subbox p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm text-[#ffd866]">
                ライバル「{rival.name}」＆{rival.partnerName}
              </h3>
              <span className="font-bold text-[#8fd2ff]">
                {RELATIONSHIP_LABELS[rival.relationship]}
              </span>
            </div>
            <div className="text-[#e0d6bf] tabular-nums">
              対戦成績：{rival.playerWins}勝 {rival.rivalWins}敗（ラダー制覇 {ladderProgress} / 20）
            </div>
            {rival.latestLetter && (
              <div className="bg-[#24211b] border border-[#6e6450] p-2 text-[#f2ead8]">
                <div className="font-bold text-[#ffd866] mb-0.5">{rival.latestLetter.title}</div>
                <p>{rival.latestLetter.body}</p>
              </div>
            )}
          </div>

          {/* Memories Preview with Album Link */}
          <div className="rpg-subbox p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm text-[#ffd866]">成長・進化の思い出</h3>
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  onOpenAlbum();
                }}
                className="text-xs text-[#8fd2ff] underline whitespace-nowrap"
              >
                アルバムで全部見る
              </button>
            </div>
            <div className="space-y-1.5">
              {[...partner.memories].reverse().slice(0, 5).map((mem) => (
                <div
                  key={mem.id}
                  className="bg-[#24211b] border border-[#5c5345] p-2 text-xs space-y-0.5"
                >
                  <div className="flex justify-between gap-2 text-[#ffd866] font-bold">
                    <span>{mem.title}</span>
                    <span className="tabular-nums text-[#cfc5b0] font-normal">
                      {mem.dateLabel}（S{mem.season}・{mem.day}日）
                    </span>
                  </div>
                  <p className="text-[#e8dfca]">{mem.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tournament History */}
          <div className="rpg-subbox p-3 space-y-2">
            <h3 className="text-sm text-[#ffd866]">大会履歴</h3>
            {partner.tournamentHistory.length === 0 ? (
              <p className="text-xs text-[#b5aa94]">
                まだ大会に出場していません。シーズン終わりに挑戦しよう！
              </p>
            ) : (
              <div className="space-y-1.5">
                {[...partner.tournamentHistory].reverse().slice(0, 8).map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-[#24211b] border border-[#5c5345] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#fffbf0] truncate">
                        S{entry.season} {entry.tournamentName}
                        {entry.isRivalMatch ? ' ★レン戦' : ''}
                      </div>
                      <div className="text-[#b5aa94]">
                        vs {entry.opponentName} · {entry.dateLabel}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div
                        className={`font-bold text-sm ${
                          entry.won ? 'text-[#ffd866]' : 'text-[#cfc5b0]'
                        }`}
                      >
                        {entry.won ? '優勝！' : '惜敗'}
                      </div>
                      <div className="text-[#9be880]">
                        {entry.prize > 0 ? `+${entry.prize}G` : '賞金なし'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
