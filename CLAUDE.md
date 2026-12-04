# ぼくのモンスター牧場（monster-ranch）

ドット絵のモンスターを卵から孵し、**1匹だけ**を育て続ける育成ゲーム（ブラウザ／スマホ対応）。
公開URL: https://smsususu.github.io/monster-ranch/

## 技術スタック

- React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + motion
- セーブは `localStorage`（キー `monster_ranch_kizuna_save_v1` / `monster_ranch_kizuna_onboarding_v1`）。サーバー処理なし
- `package.json` に `@google/genai` / `express` / `dotenv` があるが、`src` からは未使用（AI Studio テンプレートの名残）
- コマンド: `npm run dev`（port 3000）/ `npm run build` / `npm run lint`（= `tsc --noEmit`）
- デプロイ: `main` への push で GitHub Actions が GitHub Pages に公開（`--base=/monster-ranch/`）

## 遊び方

1. **卵を選ぶ**（赤・青・緑・黄）→ パートナー名・見た目をカスタマイズして孵化。初回はオンボーディング「はじめての育成ガイド」が出る
2. **お世話**: 餌（4種）、撫でる（1日の回数に上限）、洗う、病気の治療、遊び（ボール／おにごっこ／つみき）。状態は空腹・機嫌・清潔・疲労・絆の5つで、吹き出しにも出る
3. **訓練**: 5能力（速さ・力・賢さ・魅力・丈夫さ）を伸ばす。疲れたら休養。訓練器具はショップで強化（最大Lv3）
4. **成長・進化**: 幼年期 → 少年期 → 青年期 → 成熟期。進化は条件を満たした候補から選べる（少年期は力／速さ／賢さの3系統、成熟期は系統ごとの形態）
5. **大会（ラダー）**: ルーキー／ブロンズ／シルバー／ゴールド／チャンピオンの5ランク × 4大会 = 20大会。3択コマンドのターン制バトル。特技には相性（力 > 速さ > 賢さ > 力）、属性（火・水・草・雷・地）あり。ライバル戦あり。大会は季節の終わり（1季節180秒、1日30秒）に開催
6. **グランドチャンピオン**（牧場グランプリ優勝）→ **殿堂入り**。別れはなく、殿堂入りした子は「おうち」「アルバム」でいつでも会える
7. その他: 実績、散歩、成長イベント、設定（サウンド等）

## ファイル構成

```
index.html               OGP/Twitterカード/JSON-LD/favicon/フォント
public/favicon.png       64x64
public/ogp.png           1200x630
.github/workflows/deploy.yml   GitHub Pages デプロイ（VITE_GA_ID 注入）
.env.example             VITE_GA_ID の説明など
src/
  main.tsx               エントリ。initAnalytics() を呼ぶ
  App.tsx                ゲーム本体（約3000行）。状態管理・メインループ・各モーダルの出し分け
  analytics.ts           GA4 の初期化と trackEvent
  types/game.ts          型定義
  data/
    gameData.ts          定数・進化形態・餌/遊び/訓練・属性などのマスタ
    tournaments.ts       ラダー20大会・ライバル
    achievements.ts      実績
    customization.ts     見た目カスタム
    wildSkills.ts        野生特技
    sprites.ts           ドット絵データ
  utils/
    simulation.ts        育成シミュレーション（時間経過・状態変化）
    battle.ts            バトルロジック
    storage.ts           セーブ/ロード
    sound.ts             効果音/BGM（レトロ）
    share.ts             Xシェアの URL・文面生成
  components/            画面・モーダル（Start / EggHatch / Ranch* / Tournament / Ladder /
                         Evolution / HallOfFame / GrandChampion / Album / Home / Shop など）
```

## 標準仕様3点セットの充足状況（2026-12-04 時点の調査）

### 1. Xシェア — ✅ 満たしている
- `src/utils/share.ts` が `https://twitter.com/intent/tweet?text=…&url=<公開URL>` を生成
- シェア導線は3か所（いずれも `target="_blank" rel="noopener noreferrer"`）:
  - 大会優勝時（`TournamentModal.tsx`、ラダー勝利時のみ。グランプリ時は専用文面）
  - グランドチャンピオン獲得（`GrandChampionModal.tsx`）
  - 殿堂入り（`HallOfFameModal.tsx`）
- 注意: `PUBLIC_GAME_URL` は `share.ts` と `index.html`（og:url / og:image）に別々にハードコード。URL変更時は両方直す

### 2. OGP＋ファビコン — ✅ 満たしている
- `index.html`: `og:title/description/site_name/type/url/image`、`twitter:card=summary_large_image`＋title/description/image、`<link rel="icon" href="favicon.png">`、JSON-LD（WebApplication）
- `og:image` / `twitter:image` は絶対URL（`…/monster-ranch/ogp.png`）。`public/ogp.png` は 1200×630、`public/favicon.png` は 64×64 で実体も正しい
- 補足: favicon は相対パスなので `--base` 配下でも解決される。`apple-touch-icon` は未設定（必須ではない）

### 3. GA計測 — ⚠️ コードは満たしている。本番で有効かは未確認
- `src/analytics.ts`: `VITE_GA_ID` があるときだけ gtag.js を動的ロード。未設定なら完全に無効。try/catch でゲームを止めない
- イベント（共通パラメータ `game: boku_no_monster_bokujou`）: `game_start` / `game_over` / `game_clear`（いずれも `monster_name` 付き）。`App.tsx` の1206・1334・1375・2410行付近
- ビルド時注入: deploy.yml が `VITE_GA_ID: ${{ vars.GA_MEASUREMENT_ID }}` を渡す
- **要確認**: GitHub リポジトリ変数 `GA_MEASUREMENT_ID` に測定IDが入っていること（リポジトリ外の設定なのでここからは検証不可）。空だと本番ではGAが無効になる
- 補足: シェアボタンのクリックは計測していない（`share_click` などを足すなら後で）

## メモ（気づき・今は未対応）
- `package.json` の `name` が `react-example` のまま。`metadata.json` の name は「モンスター牧場 きずな記」で、タイトル「ぼくのモンスター牧場」とずれている
- 未使用依存（`@google/genai` / `express` / `dotenv` / `tsx`）は整理候補
- `App.tsx`（約3000行）と `TournamentModal.tsx`（約1400行）が巨大。分割の余地あり
