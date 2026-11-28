import { useMemo, useState } from 'react';
import { SPECIES_META } from '../data/gameData';
import type { Monster, RetiredMonster, SpeciesId } from '../types/game';
import { retroSfx } from '../utils/sound';
import { formatBestRank } from './PedigreeView';
import { MonsterSpriteCanvas, PixelIconCanvas } from './PixelSpriteCanvas';

interface FamilyTreeModalProps {
  monsters: Monster[];
  retiredMonsters: RetiredMonster[];
  onClose: () => void;
}

interface LineageNode {
  id: string;
  name: string;
  species: SpeciesId;
  isVariant: boolean;
  generation: number;
  status: 'active' | 'retired' | 'visitor';
  bestRank: number | null;
  fatherId?: string;
  fatherLabel?: string;
  motherId?: string;
  motherLabel?: string;
  childIds: string[];
}

export function FamilyTreeModal({
  monsters,
  retiredMonsters,
  onClose,
}: FamilyTreeModalProps) {
  const [focusedId, setFocusedId] = useState<string>('');

  const { nodesById, generations } = useMemo(() => {
    const map = new Map<string, LineageNode>();

    const allKnown: Array<{
      item: Monster | RetiredMonster;
      status: 'active' | 'retired';
    }> = [
      ...monsters.map((item) => ({ item, status: 'active' as const })),
      ...retiredMonsters.map((item) => ({ item, status: 'retired' as const })),
    ];

    for (const { item, status } of allKnown) {
      map.set(item.id, {
        id: item.id,
        name: item.name,
        species: item.species,
        isVariant: item.isVariant,
        generation: item.generation,
        status,
        bestRank: item.bestRank,
        fatherId: item.parents?.fatherId,
        fatherLabel: item.parents
          ? `${item.parents.fatherName}（${SPECIES_META[item.parents.fatherSpecies].name}）`
          : undefined,
        motherId: item.parents?.motherId,
        motherLabel: item.parents
          ? `${item.parents.motherName}（${SPECIES_META[item.parents.motherSpecies].name}）`
          : undefined,
        childIds: [],
      });
    }

    // Fallback linking for older saves without fatherId/motherId + synthetic visitor parent nodes
    const byNameAndSpecies = new Map<string, LineageNode>();
    for (const node of map.values()) {
      byNameAndSpecies.set(`${node.name}::${node.species}`, node);
    }

    for (const { item } of allKnown) {
      const node = map.get(item.id);
      if (!node || !item.parents) continue;

      let fId = item.parents.fatherId;
      if (!fId || !map.has(fId)) {
        const match = byNameAndSpecies.get(
          `${item.parents.fatherName}::${item.parents.fatherSpecies}`
        );
        if (match) fId = match.id;
      }
      node.fatherId = fId;

      let mId = item.parents.motherId;
      if (!mId || !map.has(mId)) {
        const match = byNameAndSpecies.get(
          `${item.parents.motherName}::${item.parents.motherSpecies}`
        );
        if (match) {
          mId = match.id;
        } else if (item.parents.isVisitorMother) {
          const synthId =
            mId ?? `visitor-${item.parents.motherName}-${item.parents.motherSpecies}`;
          if (!map.has(synthId)) {
            map.set(synthId, {
              id: synthId,
              name: item.parents.motherName,
              species: item.parents.motherSpecies,
              isVariant: false,
              generation: Math.max(1, node.generation - 1),
              status: 'visitor',
              bestRank: null,
              childIds: [],
            });
          }
          mId = synthId;
        }
      }
      node.motherId = mId;

      if (fId && map.has(fId)) {
        const fNode = map.get(fId)!;
        if (!fNode.childIds.includes(node.id)) fNode.childIds.push(node.id);
      }
      if (mId && map.has(mId)) {
        const mNode = map.get(mId)!;
        if (!mNode.childIds.includes(node.id)) mNode.childIds.push(node.id);
      }
    }

    const genMap = new Map<number, LineageNode[]>();
    for (const node of map.values()) {
      const arr = genMap.get(node.generation) ?? [];
      arr.push(node);
      genMap.set(node.generation, arr);
    }

    const sortedGens = Array.from(genMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([gen, list]) => ({
        gen,
        list: list.sort((a, b) => {
          const order = { active: 0, retired: 1, visitor: 2 };
          return order[a.status] - order[b.status];
        }),
      }));

    return { nodesById: map, generations: sortedGens };
  }, [monsters, retiredMonsters]);

  // Compute highlighted lineage set (ancestors + descendants of focusedId)
  const relatedIds = useMemo(() => {
    const set = new Set<string>();
    if (!focusedId || !nodesById.has(focusedId)) return set;
    set.add(focusedId);

    const walkAncestors = (id: string) => {
      const n = nodesById.get(id);
      if (!n) return;
      if (n.fatherId && !set.has(n.fatherId)) {
        set.add(n.fatherId);
        walkAncestors(n.fatherId);
      }
      if (n.motherId && !set.has(n.motherId)) {
        set.add(n.motherId);
        walkAncestors(n.motherId);
      }
    };

    const walkDescendants = (id: string) => {
      const n = nodesById.get(id);
      if (!n) return;
      for (const cid of n.childIds) {
        if (!set.has(cid)) {
          set.add(cid);
          walkDescendants(cid);
        }
      }
    };

    walkAncestors(focusedId);
    walkDescendants(focusedId);
    return set;
  }, [focusedId, nodesById]);

  const focusedNode = focusedId ? nodesById.get(focusedId) ?? null : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="血統図（家系図）"
    >
      <div className="w-full max-w-[464px] max-h-[90dvh] rpg-window p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#6e6450] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIconCanvas icon="tree" pixelSize={2} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg text-[#ffd866]">
                血統図（家系図）
              </h2>
              <p className="text-xs text-[#efe8d8] truncate">
                タップで祖先と子孫をハイライト表示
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

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
        {/* Focused Lineage Summary */}
        {focusedNode && (
          <div className="rpg-subbox p-3.5 border-[#ffd866] flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="space-y-1">
              <div className="text-base font-bold text-[#ffd866]">
                選択中：{focusedNode.name}（
                {SPECIES_META[focusedNode.species].name}・第
                {focusedNode.generation}世代）
              </div>
              <div className="text-[#fffbf0]">
                {focusedNode.fatherLabel || focusedNode.motherLabel
                  ? `両親：${focusedNode.fatherLabel ?? '不明'} × ${focusedNode.motherLabel ?? '不明'}`
                  : '初代個体（または外部来訪者）'}
                {focusedNode.childIds.length > 0
                  ? ` ／ 子：${focusedNode.childIds
                      .map((id) => nodesById.get(id)?.name ?? '')
                      .filter(Boolean)
                      .join('・')}`
                  : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFocusedId('')}
              className="min-h-[40px] px-3.5 py-1 text-sm rpg-btn whitespace-nowrap"
            >
              選択解除
            </button>
          </div>
        )}

        {/* Generational Tree */}
        <div className="space-y-4">
          {generations.map((group, gIdx) => (
            <div key={group.gen} className="space-y-2.5">
              {gIdx > 0 && (
                <div
                  className="flex items-center justify-center text-sm font-bold text-[#ffd866]"
                  aria-hidden="true"
                >
                  <span>▼ 世代継承 ▼</span>
                </div>
              )}
              <div className="rpg-subbox p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#524a3c] pb-2">
                  <span className="text-base font-bold text-[#ffd866]">
                    第{group.gen}世代
                  </span>
                  <span className="text-sm font-bold text-[#efe8d8] tabular-nums">
                    {group.list.length}体
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {group.list.map((node) => {
                    const isFocused = focusedId === node.id;
                    const isRelated = relatedIds.has(node.id);
                    const dimmed = focusedId !== '' && !isRelated;
                    const statusLabel =
                      node.status === 'active'
                        ? '現役'
                        : node.status === 'retired'
                          ? '引退'
                          : '来訪者';
                    const statusColor =
                      node.status === 'active'
                        ? 'text-[#9be880]'
                        : node.status === 'retired'
                          ? 'text-[#dcd3bc]'
                          : 'text-[#ffd866]';

                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          retroSfx.select();
                          setFocusedId((prev) =>
                            prev === node.id ? '' : node.id
                          );
                        }}
                        className={`p-3 text-left border-2 transition-none ${
                          isFocused
                            ? 'bg-[#3b321c] border-[#ffd866]'
                            : isRelated
                              ? 'bg-[#23301d] border-[#9be880]'
                              : dimmed
                                ? 'bg-[#14120f] border-[#3d372e]'
                                : 'bg-[#1d1a15] border-[#665c4b]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 bg-[#4f6341] border-2 border-[#6e6450] flex items-center justify-center shrink-0">
                            <MonsterSpriteCanvas
                              species={node.species}
                              isVariant={node.isVariant}
                              pixelSize={2}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-baseline justify-between gap-1.5">
                              <span
                                className={`text-base font-bold truncate ${
                                  dimmed ? 'text-[#c7beaa]' : 'text-[#fffbf0]'
                                }`}
                              >
                                {node.name}
                              </span>
                              <span
                                className={`text-sm font-bold shrink-0 ${statusColor}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                            <div
                              className={`text-sm font-normal truncate ${
                                dimmed ? 'text-[#c7beaa]' : 'text-[#efe8d8]'
                              }`}
                            >
                              {SPECIES_META[node.species].name}
                              {node.bestRank !== null
                                ? ` · ${formatBestRank(node.bestRank)}`
                                : ''}
                            </div>
                          </div>
                        </div>

                        {(node.fatherLabel || node.motherLabel) && (
                          <div className="mt-2.5 pt-2 border-t border-[#423b30] text-sm font-normal text-[#dcd3bc] leading-snug">
                            <div>
                              親：{node.fatherLabel?.split('（')[0]} ×{' '}
                              {node.motherLabel?.split('（')[0]}
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
        </div>
      </div>
    </div>
  );
}
