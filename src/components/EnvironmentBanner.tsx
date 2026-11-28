import {
  ELEMENT_LABELS,
  getSeasonOfYear,
  getThemeDisplayLabel,
  getUpheavalLabel,
  isPositiveUpheaval,
  SUBSIDY_MAX_SEASON,
  TREND_META,
} from '../data/gameData';
import type { ActiveUpheaval, ThemeTopicId, TrendId } from '../types/game';

export interface EnvironmentNotice {
  id: string;
  tone: 'info' | 'warn' | 'boom';
  title: string;
  body: string;
}

interface EnvironmentBannerProps {
  season: number;
  currentTheme: ThemeTopicId;
  nextTheme: ThemeTopicId;
  activeTrend: TrendId;
  activeUpheaval: ActiveUpheaval | null;
  notices: EnvironmentNotice[];
  onDismissNotice: (id: string) => void;
}

export function EnvironmentBanner({
  season,
  currentTheme,
  nextTheme,
  activeTrend,
  activeUpheaval,
  notices,
  onDismissNotice,
}: EnvironmentBannerProps) {
  const seasonMeta = getSeasonOfYear(season);
  const trendMeta = TREND_META[activeTrend];
  const upheavalInfo = activeUpheaval ? getUpheavalLabel(activeUpheaval) : null;
  const currentThemeText = getThemeDisplayLabel(currentTheme, season);
  const nextThemeText = getThemeDisplayLabel(nextTheme, season + 1);
  const yearNum = Math.floor((season - 1) / 4) + 1;

  return (
    <div className="space-y-2">
      {/* Persistent Ranch Environment & Theme Forecast Strip */}
      <div className="rpg-window px-3.5 sm:px-4 py-2.5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          {/* Season & Favored Attribute */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-bold" style={{ color: seasonMeta.color }}>
              {yearNum}年目・{seasonMeta.label}
            </span>
            <span aria-hidden="true" className="text-[#8d8470]">
              ·
            </span>
            <span className="font-bold text-[#fffbf0]">
              有利属性：{ELEMENT_LABELS[seasonMeta.favoredAttr]}
            </span>
            <span aria-hidden="true" className="text-[#8d8470] hidden sm:inline">
              ·
            </span>
            <span className="text-[#efe8d8] hidden sm:inline">
              {seasonMeta.priceHint}
            </span>
            {season <= SUBSIDY_MAX_SEASON && (
              <>
                <span aria-hidden="true" className="text-[#8d8470]">
                  ·
                </span>
                <span className="font-bold text-[#9be880]">
                  1年目補助金(+100G)
                </span>
              </>
            )}
          </div>

          {/* Active Trend */}
          <div className="text-sm text-[#ffd866] font-bold">
            流行：{trendMeta.label}
            <span className="text-[#efe8d8] font-normal ml-1.5 hidden md:inline">
              （{trendMeta.description}）
            </span>
          </div>
        </div>

        {/* Theme League Current & 1-Season-Ahead Forecast */}
        <div className="mt-2 pt-2 border-t border-[#4d4538] flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[#efe8d8]">
              今期のテーマ大会：
              <strong className="font-bold text-[#ffd866]">
                {currentThemeText}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#8d8470]">
              ／
            </span>
            <span className="text-[#efe8d8]">
              次回のテーマ大会予告：
              <strong className="font-bold text-[#8ce6ff]">
                {nextThemeText}
              </strong>
            </span>
          </div>

          {upheavalInfo && (
            <span
              className={`font-bold ${
                isPositiveUpheaval(activeUpheaval)
                  ? 'text-[#9be880]'
                  : 'text-[#ff9482]'
              }`}
            >
              【大変動】{upheavalInfo.title}：{upheavalInfo.detail}
            </span>
          )}
        </div>
      </div>

      {/* Dismissible Event Announcements */}
      {notices.length > 0 && (
        <div className="space-y-2" role="status" aria-live="polite">
          {notices.map((n) => {
            const borderClass =
              n.tone === 'warn'
                ? 'border-[#e66c57]'
                : n.tone === 'boom'
                  ? 'border-[#76cf5b]'
                  : 'border-[#ffd866]';
            const titleColor =
              n.tone === 'warn'
                ? 'text-[#ff9482]'
                : n.tone === 'boom'
                  ? 'text-[#9be880]'
                  : 'text-[#ffd866]';
            return (
              <div
                key={n.id}
                className={`rpg-subbox px-3.5 py-2.5 flex items-center justify-between gap-3 ${borderClass}`}
              >
                <div className="text-sm sm:text-base min-w-0 leading-relaxed">
                  <span className={`font-bold mr-2 ${titleColor}`}>
                    【{n.title}】
                  </span>
                  <span className="text-[#fffbf0]">{n.body}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissNotice(n.id)}
                  className="min-h-[38px] px-3 py-1 text-sm rpg-btn whitespace-nowrap shrink-0"
                >
                  確認
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
