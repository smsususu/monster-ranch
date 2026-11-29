import type { AccessoryId, DecorationId } from '../types/game';

export interface DecorationItemDef {
  id: DecorationId;
  name: string;
  price: number;
  moodBonusOnPlace: number;
  description: string;
  /** Coordinates on the 640x640 ranch canvas */
  x: number;
  y: number;
}

export const RANCH_DECORATIONS: DecorationItemDef[] = [
  {
    id: 'flowerbed',
    name: 'いろどり花だん',
    price: 80,
    moodBonusOnPlace: 4,
    description: '牧場のすみに咲く色とりどりの花だん。眺めるだけで機嫌が少しアップ。',
    x: 68,
    y: 420,
  },
  {
    id: 'lantern',
    name: 'あかりランタン',
    price: 120,
    moodBonusOnPlace: 5,
    description: 'あたたかく灯るレトロな木製ランタン。牧場がやさしい雰囲気に。',
    x: 222,
    y: 124,
  },
  {
    id: 'windmill',
    name: 'かざぐるま',
    price: 160,
    moodBonusOnPlace: 6,
    description: 'そよ風でくるくる回るカラフルなかざぐるま。パートナーも興味津々。',
    x: 564,
    y: 280,
  },
  {
    id: 'bench',
    name: '木のベンチ',
    price: 180,
    moodBonusOnPlace: 6,
    description: 'おうちの子とも並んで休めるぬくもりのベンチ。',
    x: 520,
    y: 496,
  },
  {
    id: 'fountain',
    name: 'ちいさな噴水',
    price: 260,
    moodBonusOnPlace: 8,
    description: 'きらきら水がはずむ石づくりの噴水。爽やかな気分になれる。',
    x: 318,
    y: 140,
  },
  {
    id: 'arch',
    name: 'きずなの花アーチ',
    price: 340,
    moodBonusOnPlace: 10,
    description: '牧場の入口を飾る華やかな花アーチ。みんなが集まる自慢の目印。',
    x: 320,
    y: 572,
  },
];

export const DECORATION_MAP: Record<DecorationId, DecorationItemDef> =
  RANCH_DECORATIONS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<DecorationId, DecorationItemDef>
  );

export interface AccessoryItemDef {
  id: AccessoryId;
  name: string;
  price: number;
  moodBonusOnEquip: number;
  description: string;
  previewColor: string;
}

export const PARTNER_ACCESSORIES: AccessoryItemDef[] = [
  {
    id: 'ribbon_red',
    name: 'あかいリボン',
    price: 70,
    moodBonusOnEquip: 5,
    description: 'ちょこんと頭に結ぶかわいい赤リボン（見た目＆機嫌のみ）。',
    previewColor: '#e84a5f',
  },
  {
    id: 'ribbon_blue',
    name: 'そらいろリボン',
    price: 70,
    moodBonusOnEquip: 5,
    description: 'さわやかな水色のリボン（見た目＆機嫌のみ）。',
    previewColor: '#56b4e9',
  },
  {
    id: 'flower_crown',
    name: 'はなかんむり',
    price: 130,
    moodBonusOnEquip: 7,
    description: '野の花を編んだやさしい花かんむり（見た目＆機嫌のみ）。',
    previewColor: '#f7d154',
  },
  {
    id: 'straw_hat',
    name: 'むぎわら帽子',
    price: 150,
    moodBonusOnEquip: 7,
    description: 'おさんぽにぴったりの麦わら帽子（見た目＆機嫌のみ）。',
    previewColor: '#e3b868',
  },
  {
    id: 'scarf_star',
    name: 'ほしぞらマフラー',
    price: 200,
    moodBonusOnEquip: 8,
    description: '星模様のあったかマフラー（見た目＆機嫌のみ）。',
    previewColor: '#7a68d9',
  },
  {
    id: 'mini_crown',
    name: 'ちいさな王冠',
    price: 320,
    moodBonusOnEquip: 10,
    description: 'きらめく小さな金の王冠（見た目＆機嫌のみ）。',
    previewColor: '#ffd84d',
  },
];

export const ACCESSORY_MAP: Record<AccessoryId, AccessoryItemDef> =
  PARTNER_ACCESSORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<AccessoryId, AccessoryItemDef>
  );
