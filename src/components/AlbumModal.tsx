import { useEffect, useMemo, useState } from 'react';
import {
  AFFINITY_LABELS,
  ALL_MATURE_FORMS,
  PARTNER_FORMS,
  STAGE_META,
  YOUTH_FORMS,
} from '../data/gameData';
import type { MemoryEntry, Partner, PartnerFormId } from '../types/game';
import { retroSfx } from '../utils/sound';
import { PartnerSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface AlbumModalProps {
  partner: Partner;
  homePartners: Partner[];
  discoveredForms: PartnerFormId[];
  onClose: () => void;
}

type AlbumTab = 'photo' | 'memories' | 'dex';

export function AlbumModal({
  partner,
  homePartners,
  discoveredForms,
  onClose,
}: AlbumModalProps) {
  const [tab, setTab] = useState<AlbumTab>('photo');
  const [animTick, setAnimTick] = useState(0);
  const [partnerFilter, setPartnerFilter] = useState<string>('all');

  useEffect(() => {
    const id = window.setInterval(() => setAnimTick((t) => (t + 1) % 2), 600);
    return () => window.clearInterval(id);
  }, []);

  const allFamily = useMemo(() => [partner, ...homePartners], [partner, homePartners]);

  const discoveredSet = useMemo(() => new Set<PartnerFormId>(discoveredForms), [discoveredForms]);

  const timelineMemories = useMemo(() => {
    const list: (MemoryEntry & { ownerId: string; ownerName: string })[] = [];
    for (const p of allFamily) {
      for (const m of p.memories) {
        list.push({
          ...m,
          ownerId: p.id,
          ownerName: m.partnerName ?? p.name,
        });
      }
    }
    const filtered =
      partnerFilter === 'all' ? list : list.filter((m) => m.ownerId === partnerFilter);
    return filtered.sort((a, b) => {
      if (b.season !== a.season) return b.season - a.season;
      if (b.day !== a.day) return b.day - a.day;
      return b.id.localeCompare(a.id);
    });
  }, [allFamily, partnerFilter]);

  const dexGroups: { label: string; forms: PartnerFormId[] }[] = [
    { label: '幼年期・少年期', forms: ['baby', 'child'] },
    { label: '青年期（1回目進化・3形態）', forms: YOUTH_FORMS },
    { label: '成熟期（最終進化・9形態）', forms: ALL_MATURE_FORMS },
  ];

  const totalFormsCount = 2 + YOUTH_FORMS.length + ALL_MATURE_FORMS.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="思い出アルバムと進化図鑑"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="album" pixelSize={2} />
            <h2 className="text-base sm:text-lg text-[#ffd866] truncate">
              思い出アルバム・進化図鑑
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

        {/* 3 Segmented Tabs (Group Photo is FIRST as requested!) */}
        <div className="shrink-0 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('photo');
            }}
            className={`min-h-[36px] text-xs whitespace-nowrap ${
              tab === 'photo' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            集合写真
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('memories');
            }}
            className={`min-h-[36px] text-xs whitespace-nowrap ${
              tab === 'memories' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            思い出({timelineMemories.length})
          </button>
          <button
            type="button"
            onClick={() => {
              retroSfx.select();
              setTab('dex');
            }}
            className={`min-h-[36px] text-xs whitespace-nowrap ${
              tab === 'dex' ? 'rpg-btn-active' : 'rpg-btn'
            }`}
          >
            進化図鑑({discoveredSet.size}/{totalFormsCount})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {tab === 'photo' && (
            <>
              <div className="border-4 border-[#e8dfca] bg-[#4b6340] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#fff8dc] bg-[#2a3824]/90 px-2.5 py-1 border border-[#8c7f67]">
                  <span>きずな牧場 みんなの大集合！</span>
                  <span className="tabular-nums">全 {allFamily.length} 匹</span>
                </div>

                {/* Meadow portrait lineup */}
                <div className="bg-gradient-to-b from-[#5d7a4f] via-[#6e8a5c] to-[#566e46] border-2 border-[#34452b] p-3 min-h-[168px] flex flex-wrap items-end justify-center gap-3">
                  {allFamily.map((m, idx) => {
                    const isCurrent = idx === 0;
                    const form = PARTNER_FORMS[m.formId] ?? PARTNER_FORMS.baby;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col items-center gap-1"
                      >
                        <PartnerSpriteCanvas
                          formId={m.formId}
                          bodyColor={m.bodyColor}
                          pattern={m.pattern}
                          accessoryId={m.equippedAccessory}
                          pose={animTick === 0 ? 'happy1' : 'happy2'}
                          pixelSize={isCurrent ? 3 : 2}
                        />
                        <div className="bg-[#211d17] border border-[#e8dfca] px-2 py-0.5 text-center">
                          <div className="text-xs font-bold text-[#fffbf0] leading-tight whitespace-nowrap">
                            {isCurrent ? '★' : ''}
                            {m.name}
                          </div>
                          <div className="text-xs text-[#ffd866] leading-tight whitespace-nowrap">
                            {form.name}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-[#f5eed9] text-center">
                  現在のパートナーとおうちで待っている子たち、全員のきずな記念写真です。
                </p>
              </div>

              <div className="rpg-subbox p-2.5 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                <div>
                  <div className="text-[#cfc5b0]">仲間のかず</div>
                  <div className="font-pixel text-base text-[#ffd866]">
                    {allFamily.length}匹
                  </div>
                </div>
                <div>
                  <div className="text-[#cfc5b0]">きずな合計</div>
                  <div className="font-pixel text-base text-[#ffb8cb]">
                    {Math.round(allFamily.reduce((acc, p) => acc + p.bond, 0))}
                  </div>
                </div>
                <div>
                  <div className="text-[#cfc5b0]">進化図鑑</div>
                  <div className="font-pixel text-base text-[#9be880]">
                    {discoveredSet.size}/{totalFormsCount}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'memories' && (
            <>
              {allFamily.length > 1 && (
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setPartnerFilter('all')}
                    className={`min-h-[30px] px-2.5 text-xs whitespace-nowrap shrink-0 ${
                      partnerFilter === 'all' ? 'rpg-btn-active' : 'rpg-btn'
                    }`}
                  >
                    全員
                  </button>
                  {allFamily.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPartnerFilter(p.id)}
                      className={`min-h-[30px] px-2.5 text-xs whitespace-nowrap shrink-0 ${
                        partnerFilter === p.id ? 'rpg-btn-active' : 'rpg-btn'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              )}

              {timelineMemories.length === 0 ? (
                <div className="rpg-subbox p-4 text-center text-xs text-[#cfc5b0]">
                  まだ記録された思い出はありません。
                </div>
              ) : (
                <div className="space-y-1.5">
                  {timelineMemories.map((mem) => (
                    <div
                      key={`${mem.ownerId}_${mem.id}`}
                      className="rpg-subbox p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#ffd866] truncate">
                          {mem.title}
                        </span>
                        <span className="text-[#cfc5b0] tabular-nums shrink-0 whitespace-nowrap">
                          {mem.dateLabel} · S{mem.season}・{mem.day}日
                        </span>
                      </div>
                      <p className="text-[#f2ead8] leading-snug">{mem.detail}</p>
                      <div className="text-[#a89e8a]">パートナー：{mem.ownerName}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'dex' && (
            <div className="space-y-3">
              <p className="text-xs text-[#e0d6bf] px-0.5">
                到達した形態はカラーで、まだ出会っていない形態はシルエットと解放条件で表示されます。
              </p>

              {dexGroups.map((group) => (
                <div key={group.label} className="space-y-1.5">
                  <h3 className="text-xs font-bold text-[#ffd866] px-0.5">
                    {group.label}
                  </h3>
                  <div className="grid grid-cols-1 gap-1.5">
                    {group.forms.map((formId) => {
                      const form = PARTNER_FORMS[formId];
                      const reached = discoveredSet.has(formId);
                      const ownerMatch = allFamily.find((p) => p.formId === formId);
                      return (
                        <div
                          key={formId}
                          className={`p-2 border-2 flex items-center gap-2.5 ${
                            reached
                              ? 'bg-[#283324] border-[#82ad6a]'
                              : 'bg-[#1c1a16] border-[#4d463b]'
                          }`}
                        >
                          <div className="bg-[#31402a] border border-[#6e6450] p-1 shrink-0">
                            <PartnerSpriteCanvas
                              formId={formId}
                              bodyColor={ownerMatch?.bodyColor ?? partner.bodyColor}
                              pattern={ownerMatch?.pattern ?? partner.pattern}
                              silhouette={!reached}
                              pose="walk1"
                              pixelSize={2}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-pixel text-sm text-[#fffbf0]">
                                {reached ? form.name : '？？？（未到達）'}
                              </span>
                              <span
                                className={`font-bold shrink-0 ${
                                  reached ? 'text-[#9be880]' : 'text-[#9e9482]'
                                }`}
                              >
                                {reached ? '登録済' : STAGE_META[form.stage].shortLabel}
                              </span>
                            </div>
                            {reached ? (
                              <>
                                <div className="text-[#ffd866]">{form.role}</div>
                                <div className="text-[#dcd2bc]">
                                  特技：{form.skillName}（{AFFINITY_LABELS[form.skillAffinity]}）
                                </div>
                              </>
                            ) : (
                              <div className="text-[#b5aa94]">
                                条件：{form.conditionText}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
