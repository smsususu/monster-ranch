import {
  ELEMENT_LABELS,
  FEED_LIST,
  getAdjustedFeedPrice,
  getHungerLabel,
  getSeasonOfYear,
  getThemeDisplayLabel,
  getUpheavalLabel,
  GRAND_PRIX_SEASON,
  isPositiveUpheaval,
  STAT_LIST,
  TREND_META,
} from '../data/gameData';
import type {
  ActiveUpheaval,
  FeedId,
  Monster,
  StatKey,
  ThemeTopicId,
  TrendId,
} from '../types/game';
import { retroSfx } from '../utils/sound';
import type { EnvironmentNotice } from './EnvironmentBanner';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface FeedSheetModalProps {
  monster: Monster;
  season: number;
  gold: number;
  activeUpheaval: ActiveUpheaval | null;
  onFeed: (monsterId: string, feedId: FeedId) => boolean;
  onClose: () => void;
}

export function FeedSheetModal({
  monster,
  season,
  gold,
  activeUpheaval,
  onFeed,
  onClose,
}: FeedSheetModalProps) {
  const seasonMeta = getSeasonOfYear(season);
  const hungerInfo = getHungerLabel(monster.hunger);
  const harvestFestival = activeUpheaval?.kind === 'harvest_festival';

  const handleSelect = (feedId: FeedId) => {
    if (onFeed(monster.id, feedId)) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="餌やりメニュー"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="eating" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
                {monster.name}に餌をあげる
              </h2>
              <p className="text-xs text-[#efe8d8] tabular-nums">
                空腹：{hungerInfo.text}（{Math.round(monster.hunger)}） · 所持金{' '}
                <strong className="text-sm text-[#ffd866]">{gold}G</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          <div className="text-xs text-[#dcd3bc]">
            {seasonMeta.label}の餌相場（タップですぐに食べ始めます）
          </div>
          {activeUpheaval?.kind === 'feed_surge' && (
            <p className="rpg-subbox px-2.5 py-1.5 border-[#e66c57] text-xs font-bold text-[#ff9482]">
              ※ 大変動「餌価格の高騰」により相場+50%上昇中
            </p>
          )}
          {harvestFestival && (
            <p className="rpg-subbox px-2.5 py-1.5 border-[#76cf5b] text-xs font-bold text-[#9be880]">
              ★ 大変動「大豊作フェア」により全品さらに40%引き！
            </p>
          )}

          <div className="space-y-2">
            {FEED_LIST.map((feed) => {
              const pricing = getAdjustedFeedPrice(
                feed.id,
                season,
                activeUpheaval
              );
              const canAfford = gold >= pricing.price;
              const diffLabel =
                pricing.diffPercent > 0
                  ? `+${pricing.diffPercent}%`
                  : pricing.diffPercent < 0
                    ? `${pricing.diffPercent}%`
                    : '標準';
              const diffColor =
                pricing.diffPercent < 0
                  ? 'text-[#9be880]'
                  : pricing.diffPercent > 0
                    ? 'text-[#ff9482]'
                    : 'text-[#dcd3bc]';

              return (
                <button
                  key={feed.id}
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleSelect(feed.id)}
                  className="w-full min-h-[54px] px-3 py-2 rpg-btn flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PixelIconCanvas icon={feed.icon} pixelSize={2} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#fffbf0] truncate">
                        {feed.name}
                      </div>
                      <div className="text-xs text-[#dcd3bc] font-normal">
                        {feed.description}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                        canAfford ? 'text-[#ffd866]' : 'text-[#ff9482]'
                      }`}
                    >
                      {pricing.price}G
                    </div>
                    <div className={`text-xs tabular-nums ${diffColor}`}>
                      {canAfford ? diffLabel : '資金不足'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TrainSheetModalProps {
  monster: Monster;
  activeUpheaval: ActiveUpheaval | null;
  trainingFacilityUnlocked: boolean;
  onTrain: (monsterId: string, stat: StatKey) => boolean;
  onClose: () => void;
}

export function TrainSheetModal({
  monster,
  activeUpheaval,
  trainingFacilityUnlocked,
  onTrain,
  onClose,
}: TrainSheetModalProps) {
  const trainingBoom = activeUpheaval?.kind === 'training_boom';
  const heatwaveFatigue = activeUpheaval?.kind === 'heatwave_fatigue';

  const handleSelect = (stat: StatKey) => {
    if (onTrain(monster.id, stat)) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="訓練メニュー"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="training" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
                {monster.name}の訓練を選ぶ
              </h2>
              <p className="text-xs text-[#efe8d8]">
                伸ばしたいパラメータをタップするとすぐ開始します
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          {trainingFacilityUnlocked && (
            <p className="rpg-subbox px-2.5 py-1.5 border-[#ffd866] text-xs font-bold text-[#ffd866]">
              ★ 訓練施設強化済み：パラメータの伸びが常時+2！
            </p>
          )}
          {trainingBoom && (
            <p className="rpg-subbox px-2.5 py-1.5 border-[#76cf5b] text-xs font-bold text-[#9be880]">
              ★ 大変動「訓練ブーム」開催中：速度UP＆伸び+2！
            </p>
          )}
          {heatwaveFatigue && (
            <p className="rpg-subbox px-2.5 py-1.5 border-[#e66c57] text-xs font-bold text-[#ff9482]">
              ※ 大変動「猛暑と熱気」：訓練疲労+25%（入賞で名声+3）
            </p>
          )}
          {monster.fatigue >= 65 && (
            <p className="rpg-subbox px-2.5 py-1.5 border-[#e66c57] text-xs font-bold text-[#ff9482]">
              ※ 疲労が溜まっています。先に「休養」で回復すると安心です。
            </p>
          )}

          <div className="grid grid-cols-1 gap-2">
            {STAT_LIST.map((stat) => {
              const val = monster.stats[stat.key];
              const barPct = Math.min(100, Math.round((val / 100) * 100));
              return (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => handleSelect(stat.key)}
                  className="w-full min-h-[48px] px-3 py-2 rpg-btn flex items-center gap-2.5 text-left"
                >
                  <span className="w-16 text-sm font-bold text-[#fffbf0] shrink-0">
                    {stat.label}
                  </span>
                  <div className="flex-1 h-3 bg-[#1a1814] border border-[#6e6450] p-[1px]">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.max(4, barPct)}%`,
                        backgroundColor: stat.color,
                      }}
                    />
                  </div>
                  <span className="w-9 text-right text-base font-bold text-[#ffd866] tabular-nums shrink-0">
                    {val}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface SeasonInfoModalProps {
  season: number;
  seasonTimeLeft: number;
  currentTheme: ThemeTopicId;
  nextTheme: ThemeTopicId;
  activeTrend: TrendId;
  activeUpheaval: ActiveUpheaval | null;
  notices: EnvironmentNotice[];
  onDismissNotice: (id: string) => void;
  onEnterTournamentNow?: () => void;
  onClose: () => void;
}

function formatSec(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SeasonInfoModal({
  season,
  seasonTimeLeft,
  currentTheme,
  nextTheme,
  activeTrend,
  activeUpheaval,
  notices,
  onDismissNotice,
  onEnterTournamentNow,
  onClose,
}: SeasonInfoModalProps) {
  const seasonMeta = getSeasonOfYear(season);
  const currentThemeLabel = getThemeDisplayLabel(currentTheme, season);
  const nextThemeLabel = getThemeDisplayLabel(nextTheme, season + 1);
  const trendMeta = TREND_META[activeTrend];
  const upheavalInfo = activeUpheaval ? getUpheavalLabel(activeUpheaval) : null;
  const upheavalPositive = activeUpheaval
    ? isPositiveUpheaval(activeUpheaval)
    : false;
  const canStartNow = seasonTimeLeft <= 30 && Boolean(onEnterTournamentNow);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="大会と今シーズンの状況"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="trophy" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
                {season === GRAND_PRIX_SEASON
                  ? `第${season}季 牧場グランプリ情報`
                  : `第${season}季 大会・環境情報`}
              </h2>
              <p className="text-xs text-[#efe8d8] tabular-nums">
                大会開始まで あと{' '}
                <strong className="text-sm text-[#fffbf0]">
                  {formatSec(seasonTimeLeft)}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {/* Season & Tournament Forecast */}
          <div className="rpg-subbox p-3 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#dcd3bc]">季節と有利属性</span>
              <span className="font-bold" style={{ color: seasonMeta.color }}>
                {seasonMeta.label}（{ELEMENT_LABELS[seasonMeta.favoredAttr]}有利）
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#dcd3bc]">今期テーマ大会</span>
              <span className="font-bold text-[#ffd866]">
                {currentThemeLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#dcd3bc]">次期テーマ予告</span>
              <span className="font-bold text-[#8ce6ff]">{nextThemeLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#dcd3bc]">今の流行</span>
              <span className="font-bold text-[#9be880]">{trendMeta.label}</span>
            </div>
            <p className="text-xs text-[#efe8d8] pt-1 border-t border-[#423b30]">
              {trendMeta.description}
            </p>
          </div>

          {upheavalInfo && (
            <div
              className={`rpg-subbox p-3 space-y-1 text-xs sm:text-sm ${
                upheavalPositive ? 'border-[#76cf5b]' : 'border-[#e66c57]'
              }`}
            >
              <div
                className={`font-bold ${
                  upheavalPositive ? 'text-[#9be880]' : 'text-[#ff9482]'
                }`}
              >
                {upheavalPositive ? '★ 大変動：' : '⚠ 大変動：'}
                {upheavalInfo.title}
              </div>
              <p className="text-xs text-[#fffbf0] leading-relaxed">
                {upheavalInfo.detail}
              </p>
            </div>
          )}

          {/* Notices */}
          {notices.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#ffd866]">
                牧場からのお知らせ（{notices.length}件）
              </div>
              {notices.map((n) => {
                const border =
                  n.tone === 'warn'
                    ? 'border-[#e66c57]'
                    : n.tone === 'boom'
                      ? 'border-[#76cf5b]'
                      : 'border-[#968a73]';
                const badgeColor =
                  n.tone === 'warn'
                    ? 'text-[#ff9482]'
                    : n.tone === 'boom'
                      ? 'text-[#9be880]'
                      : 'text-[#ffd866]';
                return (
                  <div
                    key={n.id}
                    className={`rpg-subbox px-2.5 py-2 ${border} flex items-start justify-between gap-2`}
                  >
                    <div className="min-w-0 text-xs leading-relaxed">
                      <span className={`font-bold mr-1.5 ${badgeColor}`}>
                        【{n.title}】
                      </span>
                      <span className="text-[#fffbf0]">{n.body}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDismissNotice(n.id)}
                      className="min-h-[30px] px-2 text-xs rpg-btn shrink-0"
                    >
                      確認
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-xs text-[#dcd3bc] leading-relaxed">
            ※ シーズンの残り時間が00:00になると自動で大会が始まります。
            {seasonTimeLeft <= 30
              ? '残り30秒以内のため、今すぐ大会へ出場することもできます！'
              : '残り30秒を切ると、この画面や「大会」ボタンから今すぐ出場できるようになります。'}
          </p>
        </div>

        <div className="shrink-0 pt-1 flex gap-2">
          {canStartNow && onEnterTournamentNow ? (
            <button
              type="button"
              onClick={() => {
                retroSfx.select();
                onEnterTournamentNow();
              }}
              className="w-full min-h-[46px] px-4 py-2 text-sm sm:text-base rpg-btn-primary rpg-btn-guide"
            >
              今すぐ大会へ出場する
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] px-4 py-2 text-sm rpg-btn"
            >
              牧場へ戻る
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
