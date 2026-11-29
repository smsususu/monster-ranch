import { useEffect, useState } from 'react';
import {
  BODY_COLORS,
  BODY_COLOR_LIST,
  BODY_SHAPES,
  BODY_SHAPE_LIST,
  CUSTOM_PATTERN_LIST,
  ELEMENT_TYPES,
  ELEMENT_TYPE_LIST,
  MAX_NAME_LENGTH,
  PATTERN_META,
  PERSONALITY_LIST,
  PERSONALITY_META,
  pickRandomName,
} from '../data/gameData';
import type { Partner, PersonalityId, SpritePose } from '../types/game';
import {
  buildRandomCustomizeConfig,
  createCustomizedPartner,
  type PartnerCustomizeConfig,
} from '../utils/simulation';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface PartnerCustomizeScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onComplete: (partner: Partner) => void;
  onBack: () => void;
}

type CustomizeTab = 'look' | 'trait';

export function PartnerCustomizeScreen({
  muted,
  onToggleMute,
  onComplete,
  onBack,
}: PartnerCustomizeScreenProps) {
  const [config, setConfig] = useState<PartnerCustomizeConfig>(() => ({
    bodyShape: 'round',
    bodyColor: 'coral',
    pattern: 'plain',
    elementType: 'fire',
    personality: 'random',
    name: pickRandomName(),
  }));
  const [tab, setTab] = useState<CustomizeTab>('look');
  const [animTick, setAnimTick] = useState(0);
  const [happyBurstUntil, setHappyBurstUntil] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setAnimTick((t) => (t + 1) % 2), 540);
    return () => window.clearInterval(id);
  }, []);

  const triggerPreviewBounce = () => {
    setHappyBurstUntil(Date.now() + 700);
  };

  const handleRandomizeAll = () => {
    retroSfx.select();
    setConfig((prev) => buildRandomCustomizeConfig(prev.name));
    triggerPreviewBounce();
  };

  const handleQuickRandomStart = () => {
    retroSfx.hatch();
    const randomConfig = buildRandomCustomizeConfig();
    const partner = createCustomizedPartner(randomConfig);
    onComplete(partner);
  };

  const handleStartCustom = () => {
    retroSfx.hatch();
    const partner = createCustomizedPartner(config);
    onComplete(partner);
  };

  const isHappyBurst = Date.now() < happyBurstUntil;
  const previewPose: SpritePose = isHappyBurst
    ? animTick === 0
      ? 'happy1'
      : 'happy2'
    : animTick === 0
      ? 'walk1'
      : 'walk2';

  const shapeMeta = BODY_SHAPES[config.bodyShape];
  const colorMeta = BODY_COLORS[config.bodyColor];
  const patternMeta = PATTERN_META[config.pattern];
  const elemMeta = ELEMENT_TYPES[config.elementType];
  const personalityLabel =
    config.personality === 'random'
      ? 'おまかせ'
      : PERSONALITY_META[config.personality].label;

  return (
    <div className="h-full w-full bg-pixel-meadow-dark text-[#fffbf0] flex justify-center overflow-hidden">
      <div className="w-full max-w-[480px] h-full flex flex-col p-2 sm:p-2.5 gap-1.5 overflow-hidden">
        {/* Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              onBack();
            }}
            className="min-h-[34px] px-2.5 py-1 text-xs rpg-btn whitespace-nowrap"
          >
            ◀ 戻る
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <PixelIconCanvas icon="star" pixelSize={2} />
            <h1 className="text-sm sm:text-base text-[#ffd866] truncate">
              パートナーをカスタマイズ
            </h1>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleRandomizeAll}
              className="min-h-[34px] px-2.5 py-1 text-xs rpg-btn-amber whitespace-nowrap"
            >
              おまかせ
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[34px] px-2 py-1 text-xs flex items-center justify-center ${
                muted ? 'rpg-btn opacity-80' : 'rpg-btn'
              }`}
              aria-label={muted ? '音声ミュートを解除' : '音声をミュート'}
              aria-pressed={muted}
              title={muted ? '音声：OFF（クリックでON）' : '音声：ON（クリックでミュート）'}
            >
              <PixelIconCanvas icon={muted ? 'sound_off' : 'sound_on'} pixelSize={2} />
            </button>
          </div>
        </div>

        {/* Always-Visible Large Live Preview */}
        <div className="shrink-0 rpg-window p-2 sm:p-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                retroSfx.pet();
                triggerPreviewBounce();
              }}
              className="relative bg-gradient-to-b from-[#557046] via-[#688356] to-[#4e6440] border-2 border-[#ffd866] p-1 shrink-0 cursor-pointer"
              aria-label="プレビューをなでる"
            >
              <PartnerSpriteCanvas
                formId="baby"
                bodyColor={config.bodyColor}
                bodyShape={config.bodyShape}
                pattern={config.pattern}
                pose={previewPose}
                pixelSize={4}
                className="w-[104px] h-[104px] sm:w-[118px] sm:h-[118px]"
              />
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-pixel text-base sm:text-lg text-[#fffbf0] truncate">
                  {config.name.trim() || 'なまえ未入力'}
                </span>
                <span
                  className="px-1.5 py-0.5 text-xs font-bold border border-[#1a1610] whitespace-nowrap"
                  style={{ backgroundColor: elemMeta.bgColor, color: elemMeta.color }}
                >
                  {elemMeta.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-xs">
                <div className="text-[#dcd2bc] truncate">
                  形：<strong className="text-[#fffbf0]">{shapeMeta.shortLabel}</strong>
                </div>
                <div className="text-[#dcd2bc] truncate">
                  模様：<strong className="text-[#fffbf0]">{patternMeta.shortLabel}</strong>
                </div>
                <div className="text-[#dcd2bc] truncate">
                  色：<strong className="text-[#fffbf0]">{colorMeta.label.slice(0, 5)}</strong>
                </div>
                <div className="text-[#dcd2bc] truncate">
                  性格：<strong className="text-[#ffd866]">{personalityLabel}</strong>
                </div>
              </div>

              <div className="bg-[#1b1814] border border-[#5c5345] px-2 py-1 text-xs text-[#c5e8a2] leading-snug">
                {elemMeta.skillFlavor} · {elemMeta.feedHint}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('look');
            }}
            className={`min-h-[36px] text-xs sm:text-sm ${
              tab === 'look' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            1. 見た目（形・色・模様）
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('trait');
            }}
            className={`min-h-[36px] text-xs sm:text-sm ${
              tab === 'trait' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            2. タイプ・性格・名前
          </button>
        </div>

        {/* Customization Controls Deck */}
        <div className="flex-1 min-h-0 rpg-window p-2.5 flex flex-col justify-between gap-2 overflow-y-auto">
          {tab === 'look' ? (
            <div className="space-y-2.5">
              {/* 1. Body Shape (4 options) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#ffd866]">体の形（進化後にも反映）</span>
                  <span className="text-[#cfc5b0] truncate">{shapeMeta.summary}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {BODY_SHAPE_LIST.map((shapeId) => {
                    const meta = BODY_SHAPES[shapeId];
                    const selected = config.bodyShape === shapeId;
                    return (
                      <button
                        key={shapeId}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setConfig((prev) => ({ ...prev, bodyShape: shapeId }));
                          triggerPreviewBounce();
                        }}
                        className={`min-h-[40px] px-1 py-1 text-xs whitespace-nowrap ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Body Color (8 swatches) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#ffd866]">体の色（8色）</span>
                  <span className="text-[#fffbf0] font-bold">{colorMeta.label}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {BODY_COLOR_LIST.map((colorId) => {
                    const c = BODY_COLORS[colorId];
                    const selected = config.bodyColor === colorId;
                    return (
                      <button
                        key={colorId}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setConfig((prev) => ({ ...prev, bodyColor: colorId }));
                          triggerPreviewBounce();
                        }}
                        className={`min-h-[38px] px-1.5 py-1 flex items-center gap-1.5 text-xs ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        <span
                          className="w-4 h-4 shrink-0 border-2 border-[#191510]"
                          style={{ backgroundColor: c.main }}
                        />
                        <span className="truncate">{c.label.slice(0, 4)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Pattern (5 options) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#ffd866]">模様</span>
                  <span className="text-[#cfc5b0]">{patternMeta.label}</span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {CUSTOM_PATTERN_LIST.map((patId) => {
                    const pMeta = PATTERN_META[patId];
                    const selected = config.pattern === patId;
                    return (
                      <button
                        key={patId}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setConfig((prev) => ({ ...prev, pattern: patId }));
                          triggerPreviewBounce();
                        }}
                        className={`min-h-[38px] px-1 py-1 text-xs whitespace-nowrap ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        {pMeta.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* 4. Element Type (5 elements) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#ffd866]">タイプ（技演出＆好みの餌）</span>
                  <span style={{ color: elemMeta.color }} className="font-bold">
                    {elemMeta.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {ELEMENT_TYPE_LIST.map((elId) => {
                    const meta = ELEMENT_TYPES[elId];
                    const selected = config.elementType === elId;
                    return (
                      <button
                        key={elId}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setConfig((prev) => ({ ...prev, elementType: elId }));
                          triggerPreviewBounce();
                        }}
                        className={`min-h-[40px] px-1 py-1 text-xs font-bold whitespace-nowrap ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                        style={
                          selected
                            ? { borderColor: meta.color, color: meta.color }
                            : { color: meta.color }
                        }
                      >
                        {meta.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Personality (6 + おまかせ) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-[#ffd866] shrink-0">性格</span>
                  <span className="text-[#cfc5b0] truncate">
                    {config.personality === 'random'
                      ? '育成開始時に6種からランダム決定'
                      : PERSONALITY_META[config.personality].summary}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      setConfig((prev) => ({ ...prev, personality: 'random' }));
                    }}
                    className={`min-h-[34px] px-1 py-1 text-xs whitespace-nowrap ${
                      config.personality === 'random' ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    おまかせ
                  </button>
                  {PERSONALITY_LIST.map((pid: PersonalityId) => {
                    const pMeta = PERSONALITY_META[pid];
                    const selected = config.personality === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setConfig((prev) => ({ ...prev, personality: pid }));
                        }}
                        className={`min-h-[34px] px-1 py-1 text-xs whitespace-nowrap ${
                          selected ? 'rpg-btn-active' : 'rpg-btn'
                        }`}
                      >
                        {pMeta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Name Input + Suggest */}
              <div className="space-y-1">
                <label
                  htmlFor="custom-partner-name"
                  className="block text-xs font-bold text-[#ffd866]"
                >
                  なまえ（最大{MAX_NAME_LENGTH}文字・あとで変更OK）
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="custom-partner-name"
                    type="text"
                    maxLength={MAX_NAME_LENGTH}
                    value={config.name}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="なまえを入力"
                    className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 bg-[#14110d] border-2 border-[#a89a82] text-[#fffbf0] text-sm font-bold focus:outline-none focus:border-[#ffd866]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      retroSfx.select();
                      setConfig((prev) => ({ ...prev, name: pickRandomName(prev.name) }));
                    }}
                    className="min-h-[38px] px-3 py-1 text-xs rpg-btn whitespace-nowrap shrink-0"
                  >
                    提案
                  </button>
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#cfc5b0] text-center leading-snug pt-1 border-t border-[#4a4236]">
            ※ 好きな餌や苦手な訓練などの細かい個性は、タイプと性格から生まれて詳細画面で確認できます
          </p>
        </div>

        {/* Bottom Action CTAs */}
        <div className="shrink-0 grid grid-cols-5 gap-1.5">
          <button
            type="button"
            onClick={handleQuickRandomStart}
            className="col-span-2 min-h-[46px] px-2 py-1.5 text-xs sm:text-sm rpg-btn-amber leading-tight"
          >
            おまかせで
            <br />
            即スタート
          </button>
          <button
            type="button"
            onClick={handleStartCustom}
            className="col-span-3 min-h-[46px] px-3 py-1.5 text-sm sm:text-base rpg-btn-primary rpg-btn-guide"
          >
            この子と牧場を始める！
          </button>
        </div>
      </div>
    </div>
  );
}
