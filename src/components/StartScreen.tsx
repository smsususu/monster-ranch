import { useEffect, useState } from 'react';
import {
  BODY_SHAPES,
  BODY_SHAPE_LIST,
  PARTNER_FORMS,
  STAGE_META,
} from '../data/gameData';
import type { BodyColorId, SaveGamePayload } from '../types/game';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

const SHOWCASE_COLORS: BodyColorId[] = ['coral', 'aqua', 'sunny', 'mint'];

interface StartScreenProps {
  savedGame: SaveGamePayload | null;
  muted: boolean;
  onToggleMute: () => void;
  onContinue: () => void;
  onHatchNextEggFromTitle: () => void;
  onStartNew: () => void;
  onOpenImport: () => void;
}

export function StartScreen({
  savedGame,
  muted,
  onToggleMute,
  onContinue,
  onHatchNextEggFromTitle,
  onStartNew,
  onOpenImport,
}: StartScreenProps) {
  const [tick, setTick] = useState(0);
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => (t + 1) % 4), 520);
    return () => window.clearInterval(id);
  }, []);

  const pose = tick % 2 === 0 ? 'walk1' : 'walk2';
  const savedForm = savedGame ? PARTNER_FORMS[savedGame.partner.formId] : null;
  const homeCount = savedGame?.homePartners?.length ?? 0;
  const canHatchAdditionalEgg =
    Boolean(savedGame) && (homeCount > 0 || savedGame?.partner.stage === 'mature');

  return (
    <div className="h-full w-full bg-pixel-meadow-dark text-[#fffbf0] flex justify-center overflow-hidden">
      <div className="w-full max-w-[480px] h-full flex flex-col justify-between p-2.5 sm:p-3 gap-2 overflow-hidden">
        {/* Top Utility Strip */}
        <div className="shrink-0 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenImport}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn flex items-center gap-1.5 whitespace-nowrap"
          >
            <PixelIconCanvas icon="gear" pixelSize={2} />
            <span>データ読込</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[36px] px-3 py-1 text-xs rpg-btn flex items-center gap-1.5 whitespace-nowrap"
            aria-label={muted ? '音声ミュートを解除' : '音声をミュート'}
            aria-pressed={muted}
          >
            <PixelIconCanvas icon={muted ? 'sound_off' : 'sound_on'} pixelSize={2} />
            <span>{muted ? '音声：OFF' : '音声：ON'}</span>
          </button>
        </div>

        {/* Main Hero RPG Window */}
        <div className="rpg-window p-3.5 sm:p-4 flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
          <div className="text-center space-y-1 shrink-0">
            <h1 className="text-2xl sm:text-3xl text-[#ffd866] tracking-wider leading-tight">
              モンスター牧場 きずな記
            </h1>
            <p className="text-xs sm:text-sm text-[#e8dfca]">
              たまごから生まれた大切な相棒と、ずっと一緒に暮らす育成牧場
            </p>
            {savedGame?.isGrandChampion && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#3b2f16] border border-[#ffd866] text-xs font-bold text-[#ffd866]">
                <PixelIconCanvas icon="crown" pixelSize={2} />
                <span>
                  クリア済み · {savedGame.championTitle ?? 'きずなのグランドチャンピオン'}
                </span>
              </div>
            )}
          </div>

          {/* Animated Egg & Partner Showcase */}
          <div className="rpg-subbox px-3 py-2.5 shrink-0 flex flex-col items-center gap-2">
            {savedGame ? (
              <div className="w-full flex items-center gap-3">
                <div className="bg-[#384d30] border-2 border-[#7b6f59] p-1.5 shrink-0">
                  <PartnerSpriteCanvas
                    formId={savedGame.partner.formId}
                    bodyColor={savedGame.partner.bodyColor}
                    bodyShape={savedGame.partner.bodyShape}
                    pattern={savedGame.partner.pattern}
                    accessoryId={savedGame.partner.equippedAccessory}
                    pose={pose}
                    isSick={savedGame.partner.isSick}
                    pixelSize={2}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-pixel text-lg text-[#fffbf0] truncate">
                      {savedGame.partner.name}
                    </span>
                    <span className="text-xs font-bold text-[#ffd866]">
                      {STAGE_META[savedGame.partner.stage].shortLabel}·{savedForm?.name}
                    </span>
                  </div>
                  <div className="text-xs text-[#e0d6bf] tabular-nums">
                    第{savedGame.season}シーズン・{savedGame.day}日目 ／ 資金 {savedGame.coins}G
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#ffb8cb] font-bold tabular-nums flex-wrap">
                    <PixelIconCanvas icon="heart" pixelSize={2} />
                    <span>きずな {Math.round(savedGame.partner.bond)}</span>
                    <span className="text-[#a89e8a] font-normal">·</span>
                    <span className="text-[#c5e8a2]">
                      大会 {savedGame.ladderProgress}/20
                    </span>
                    {homeCount > 0 && (
                      <>
                        <span className="text-[#a89e8a] font-normal">·</span>
                        <span className="text-[#ffd866]">おうち {homeCount}匹</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2 w-full justify-items-center py-1">
                  {BODY_SHAPE_LIST.map((shapeId, idx) => (
                    <div key={shapeId} className="flex flex-col items-center gap-0.5">
                      <PartnerSpriteCanvas
                        formId="baby"
                        bodyColor={SHOWCASE_COLORS[idx] ?? 'coral'}
                        bodyShape={shapeId}
                        pattern={idx === 1 ? 'stripes' : idx === 2 ? 'spots' : 'plain'}
                        pose={tick === idx ? 'happy1' : pose}
                        pixelSize={2}
                      />
                      <span className="text-[11px] text-[#e0d6bf]">
                        {BODY_SHAPES[shapeId].shortLabel}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[#e0d6bf] text-center">
                  形・色・模様・タイプ・性格をカスタマイズして、あなただけの相棒を育てよう
                </p>
              </>
            )}
          </div>

          {/* New Save Notice */}
          <div className="bg-[#1b1814] border-2 border-[#9e7d47] px-2.5 py-1.5 text-center shrink-0">
            <p className="text-xs font-bold text-[#ffe299] leading-snug">
              今作から新しいセーブで始まります。前作のデータは引き継げません
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="space-y-1.5 shrink-0">
            {savedGame ? (
              <>
                <button
                  type="button"
                  onClick={onContinue}
                  className="w-full min-h-[46px] px-4 py-2 text-base sm:text-lg rpg-btn-primary"
                >
                  つづきから遊ぶ
                </button>

                {canHatchAdditionalEgg && (
                  <button
                    type="button"
                    onClick={onHatchNextEggFromTitle}
                    className="w-full min-h-[40px] px-4 py-1.5 text-xs sm:text-sm rpg-btn-amber"
                  >
                    新しいパートナーを作る（おうちの子を残して育成）
                  </button>
                )}

                {!confirmNew ? (
                  <button
                    type="button"
                    onClick={() => setConfirmNew(true)}
                    className="w-full min-h-[38px] px-4 py-1 text-xs sm:text-sm rpg-btn"
                  >
                    あたらしく始める（セーブを初期化）
                  </button>
                ) : (
                  <div className="rpg-subbox p-2 space-y-1.5 border-[#d47a57]">
                    <p className="text-xs text-[#ffd2bd] text-center font-bold">
                      現在のセーブを消して、最初からやり直しますか？
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmNew(false)}
                        className="min-h-[36px] text-xs rpg-btn"
                      >
                        やめる
                      </button>
                      <button
                        type="button"
                        onClick={onStartNew}
                        className="min-h-[36px] text-xs rpg-btn-amber"
                      >
                        初期化する
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onStartNew}
                className="w-full min-h-[50px] px-4 py-2 text-base sm:text-lg rpg-btn-primary rpg-btn-guide"
              >
                パートナーを作る（新規スタート）
              </button>
            )}
          </div>
        </div>

        <div className="shrink-0 text-center text-xs text-[#cfc6b2]">
          死も別れもない、ずっと一緒のきずな育成（ブラウザ内保存・外部送信なし）
        </div>
      </div>
    </div>
  );
}
