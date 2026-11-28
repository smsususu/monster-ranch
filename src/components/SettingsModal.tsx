import { useState } from 'react';
import type { SaveGamePayload } from '../types/game';
import { decodeSaveString, encodeSaveString } from '../utils/storage';
import { retroSfx } from '../utils/sound';
import { PixelIconCanvas } from './PixelSpriteCanvas';

interface SettingsModalProps {
  currentSave: SaveGamePayload;
  muted: boolean;
  onToggleMute: () => void;
  onImportSave: (payload: SaveGamePayload) => void;
  onReturnToTitle?: () => void;
  onClose: () => void;
}

export function SettingsModal({
  currentSave,
  muted,
  onToggleMute,
  onImportSave,
  onReturnToTitle,
  onClose,
}: SettingsModalProps) {
  const [exportText, setExportText] = useState<string>(() =>
    encodeSaveString(currentSave)
  );
  const [copyStatus, setCopyStatus] = useState<string>('');
  const [importInput, setImportInput] = useState<string>('');
  const [importStatus, setImportStatus] = useState<{
    type: 'ok' | 'err';
    message: string;
  } | null>(null);

  const handleRefreshExport = () => {
    retroSfx.select();
    setExportText(encodeSaveString(currentSave));
    setCopyStatus('最新の状態に更新しました');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      retroSfx.select();
      setCopyStatus('クリップボードにコピーしました！');
    } catch {
      setCopyStatus('下の文字列を選択してコピーしてください');
    }
  };

  const handleImport = () => {
    const parsed = decodeSaveString(importInput);
    if (!parsed) {
      setImportStatus({
        type: 'err',
        message: '読み込みに失敗しました。書き出した文字列をそのまま貼り付けてください。',
      });
      return;
    }
    retroSfx.trainDone();
    onImportSave(parsed);
    setImportStatus({
      type: 'ok',
      message: `第${parsed.season}シーズンのデータを復元しました！`,
    });
    setImportInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="設定"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2">
            <PixelIconCanvas icon="gear" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866]">
              設定・データ管理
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

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
        {/* Sound Toggle & Auto-save Note */}
        <div className="rpg-subbox p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div>
            <div className="text-base font-bold text-[#fffbf0]">効果音</div>
            <div className="text-sm text-[#dcd3bc]">
              プレイ状態はブラウザ内に自動保存されます（外部送信なし）
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[42px] px-4 py-1.5 text-sm rpg-btn whitespace-nowrap"
            >
              {muted ? '効果音：OFF' : '効果音：ON'}
            </button>
            {onReturnToTitle && (
              <button
                type="button"
                onClick={() => {
                  retroSfx.select();
                  onReturnToTitle();
                }}
                className="min-h-[42px] px-4 py-1.5 text-sm rpg-btn whitespace-nowrap"
              >
                タイトルへ
              </button>
            )}
          </div>
        </div>

        {/* Export Data */}
        <div className="rpg-subbox p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base text-[#ffd866]">データ書き出し</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshExport}
                className="min-h-[40px] px-3 py-1 text-sm rpg-btn whitespace-nowrap"
              >
                最新化
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[40px] px-3.5 py-1 text-sm rpg-btn-primary whitespace-nowrap"
              >
                コピーする
              </button>
            </div>
          </div>
          <p className="text-sm text-[#efe8d8]">
            下の文字列をコピーしてメモ等に保存しておくと、あとから復元できます。
          </p>
          <textarea
            readOnly
            rows={3}
            value={exportText}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full p-2.5 bg-[#12100d] border-2 border-[#6e6450] text-sm text-[#fffbf0] font-mono break-all focus:outline-none focus:border-[#ffd866]"
            aria-label="書き出しデータ文字列"
          />
          {copyStatus && (
            <p className="text-sm font-bold text-[#9be880]">{copyStatus}</p>
          )}
        </div>

        {/* Import Data */}
        <div className="rpg-subbox p-3.5 space-y-2.5">
          <h3 className="text-base text-[#ffd866]">データ読み込み</h3>
          <p className="text-sm text-[#efe8d8]">
            書き出した文字列を貼り付けて「読み込む」を押すと、その状態から再開します。
          </p>
          <textarea
            rows={3}
            value={importInput}
            onChange={(e) => {
              setImportInput(e.target.value);
              setImportStatus(null);
            }}
            placeholder="MRG1:... の文字列を貼り付け"
            className="w-full p-2.5 bg-[#12100d] border-2 border-[#6e6450] text-sm text-[#fffbf0] placeholder-[#a89f8d] font-mono break-all focus:outline-none focus:border-[#ffd866]"
            aria-label="読み込みデータ入力欄"
          />
          {importStatus && (
            <p
              className={`text-sm font-bold ${
                importStatus.type === 'ok'
                  ? 'text-[#9be880]'
                  : 'text-[#ff9482]'
              }`}
            >
              {importStatus.message}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!importInput.trim()}
              onClick={handleImport}
              className="min-h-[44px] px-5 py-1.5 text-sm sm:text-base rpg-btn-amber whitespace-nowrap"
            >
              読み込む
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
