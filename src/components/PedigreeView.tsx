import {
  ELEMENT_LABELS,
  PERSONALITY_META,
  SPECIES_META,
  TRAIT_META,
} from '../data/gameData';
import type { Monster, RetiredMonster } from '../types/game';
import { MonsterSpriteCanvas } from './PixelSpriteCanvas';

interface PedigreeViewProps {
  record: Monster | RetiredMonster;
  isRetired?: boolean;
}

export function formatBestRank(bestRank: number | null): string {
  if (bestRank === null) return '未出場';
  if (bestRank === 1) return '1位（優勝！）';
  return `${bestRank}位`;
}

export function PedigreeView({ record, isRetired = false }: PedigreeViewProps) {
  const speciesMeta = SPECIES_META[record.species];
  const personalityMeta = PERSONALITY_META[record.personality];

  return (
    <div className="space-y-3 text-sm">
      {/* Generation & Career Summary */}
      <div className="rpg-subbox p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#efe8d8]">血統書</span>
          <span className="text-base font-bold text-[#ffd866] tabular-nums">
            第{record.generation}世代 · {ELEMENT_LABELS[speciesMeta.attribute]}
            {speciesMeta.secondaryAttribute
              ? `×${ELEMENT_LABELS[speciesMeta.secondaryAttribute]}`
              : ''}
            属性
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#524a3c]">
          <div>
            <div className="text-sm text-[#dcd3bc]">大会最高成績</div>
            <div className="text-base font-bold text-[#ffd866] mt-0.5">
              {formatBestRank(record.bestRank)}
            </div>
          </div>
          <div>
            <div className="text-sm text-[#dcd3bc]">
              {isRetired ? '引退シーズン' : '現役期間'}
            </div>
            <div className="text-base font-bold text-[#fffbf0] tabular-nums mt-0.5">
              {isRetired && 'retiredAtSeason' in record
                ? `第${record.retiredAtSeason}季（現役${record.careerLength}季）`
                : `${'age' in record ? record.age : record.careerLength} / ${record.careerLength}季`}
            </div>
          </div>
        </div>
        <div className="text-sm text-[#efe8d8]">
          性格：<strong className="text-[#fffbf0]">{personalityMeta.label}</strong>
          {speciesMeta.isHybrid ? ' · 混合種' : ''}
        </div>
      </div>

      {/* Parents */}
      <div className="rpg-subbox p-3 space-y-2">
        <div className="text-sm font-bold text-[#efe8d8]">両親</div>
        {record.parents ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#24211b] border border-[#665c4b] p-2.5 flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                <MonsterSpriteCanvas
                  species={record.parents.fatherSpecies}
                  pixelSize={1}
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm text-[#dcd3bc]">父</div>
                <div className="text-sm font-bold text-[#fffbf0] truncate">
                  {record.parents.fatherName}
                </div>
                <div className="text-sm text-[#efe8d8] truncate">
                  {SPECIES_META[record.parents.fatherSpecies].name}
                </div>
              </div>
            </div>
            <div className="bg-[#24211b] border border-[#665c4b] p-2.5 flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                <MonsterSpriteCanvas
                  species={record.parents.motherSpecies}
                  pixelSize={1}
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm text-[#dcd3bc]">母</div>
                <div className="text-sm font-bold text-[#fffbf0] truncate">
                  {record.parents.motherName}
                </div>
                <div className="text-sm text-[#efe8d8] truncate">
                  {SPECIES_META[record.parents.motherSpecies].name}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#dcd3bc]">
            初代個体（父・母の記録なし）
          </p>
        )}
      </div>

      {/* Traits */}
      <div className="rpg-subbox p-3 space-y-2">
        <div className="text-sm font-bold text-[#efe8d8]">特徴</div>
        {record.traits.length > 0 ? (
          <ul className="space-y-1.5">
            {record.traits.map((traitId) => {
              const info = TRAIT_META[traitId];
              return (
                <li
                  key={traitId}
                  className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm"
                >
                  <span className="font-bold text-[#ffd866]">{info.label}</span>
                  <span className="text-[#efe8d8]">{info.effectText}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-[#dcd3bc]">なし</p>
        )}
      </div>

      {/* Offspring List */}
      <div className="rpg-subbox p-3 space-y-2">
        <div className="flex items-center justify-between text-sm text-[#efe8d8]">
          <span className="font-bold">配合で残した子</span>
          <span className="text-base font-bold text-[#ffd866] tabular-nums">
            {record.children.length}体
          </span>
        </div>
        {record.children.length > 0 ? (
          <ul className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {record.children.map((child, idx) => (
              <li
                key={`${child.childName}-${child.bornSeason}-${idx}`}
                className="bg-[#24211b] border border-[#665c4b] px-2.5 py-2 flex items-center justify-between gap-2.5 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 bg-[#4f6341] border border-[#6e6450] flex items-center justify-center shrink-0">
                    <MonsterSpriteCanvas
                      species={child.childSpecies}
                      pixelSize={1}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#fffbf0] truncate">
                      {child.childName}
                      <span className="font-normal text-[#dcd3bc] ml-1.5">
                        ({SPECIES_META[child.childSpecies].name})
                      </span>
                    </div>
                    <div className="text-sm text-[#efe8d8] truncate">
                      相手：{child.partnerName}（
                      {SPECIES_META[child.partnerSpecies].name}）
                    </div>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#ffd866] tabular-nums shrink-0">
                  第{child.bornSeason}季
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#dcd3bc]">まだ子はいません</p>
        )}
      </div>
    </div>
  );
}
