#!/usr/bin/env node
/**
 * 百鬼ノ夜 — 配布用ビルド
 *
 *   node public/game/build.mjs
 *
 * public/game/dist/ に以下を出力する。
 *   hyakki-no-yoru.html …… 単一ファイルの完全版(そのまま開けば遊べる)
 *   hyakki-no-yoru.zip  …… 上記 + 分割ソース + README
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, 'dist');
const NAME = 'hyakki-no-yoru';

const src = readFileSync(join(HERE, 'school-demon.html'), 'utf8');

/* 外部スクリプトを埋め込んで単一ファイルにする */
let standalone = src;
for (const asset of ['art.js', 'bgm.js']) {
  const TAG = `<script src="assets/${asset}"></script>`;
  if (!standalone.includes(TAG)) {
    console.error(`× assets/${asset} の読み込みタグが見つかりません。`);
    process.exit(1);
  }
  const body = readFileSync(join(HERE, 'assets', asset), 'utf8');
  standalone = standalone.replace(TAG, '<script>\n' + body + '\n</script>');
}

/* 調整用のデバッグフックは配布版から外す */
standalone = standalone.replace(
  /\/\* 調整用: 鬼の知覚状態を覗く \*\/\r?\nwindow\.__oni = \(\)=>\([\s\S]*?\}\);\r?\n/,
  ''
);

mkdirSync(DIST, { recursive: true });
rmSync(join(DIST, 'src'), { recursive: true, force: true });
writeFileSync(join(DIST, `${NAME}.html`), standalone);

/* ZIP 用に分割ソースと説明書を並べる */
const SRCDIR = join(DIST, 'src');
mkdirSync(join(SRCDIR, 'assets'), { recursive: true });
cpSync(join(HERE, 'school-demon.html'), join(SRCDIR, 'school-demon.html'));
cpSync(join(HERE, 'assets', 'art.js'), join(SRCDIR, 'assets', 'art.js'));
cpSync(join(HERE, 'assets', 'bgm.js'), join(SRCDIR, 'assets', 'bgm.js'));

writeFileSync(join(DIST, 'README.md'), `# 百鬼ノ夜 — 配布一式

深夜の校舎と温泉宿から逃げ延びる、和風ホラーの鬼ごっこです。

## 遊びかた

\`${NAME}.html\` をブラウザで開くだけで動きます。
インターネット接続もインストールも不要です(画像も音もファイルの中に入っています)。

| 操作 | キーボード | スマートフォン |
|---|---|---|
| 移動 | WASD / 矢印キー | 画面をなぞる |
| 板を倒す | E | 右下のボタン |
| 中断・設定 | Esc | 左下の ‖ ボタン |

階段は乗るだけで昇り降りします。

## 目的

灯り(発電機・配電盤)を 4 つ取り戻すと出口の錠が落ちます。
一階の昇降口(玄関)まで辿り着けば脱出です。

体力は 2。一度斬られても走れますが、**血の跡が鬼を導きます**。

## 鬼について

鬼は最短距離で寄ってくるわけではありません。

- **見る** — 視線の通る範囲だけ。壁やロッカーの陰には気づきません
- **聴く** — 板を倒す音 > 手負いの疾走 > 湯を渡る音 > 修理音 の順に響きます。**普通に歩く分にはほぼ無音**です
- **見失う** — 視線を切って静かにしていれば諦め、最後に見た場所を探ったあと巡回に戻ります

画面端の印は、追跡中は赤、捜索中は琥珀、撒けると消えます。

## 中身

| ファイル | 説明 |
|---|---|
| \`${NAME}.html\` | 単一ファイルの完全版。配布や公開はこれだけで足ります |
| \`src/school-demon.html\` | 開発用のソース。画像を外部ファイルとして読み込みます |
| \`src/assets/art.js\` | キービジュアル(WebP を data URI で格納) |
| \`src/assets/bgm.js\` | BGM(Opus を data URI で格納。継ぎ目のないループ) |

改造する場合は \`src/\` を編集し、\`node build.mjs\` で単一ファイルを組み直せます。

## 技術メモ

- 依存ライブラリなし。Canvas 2D と WebAudio だけで動きます
- 光源は影を落とし、壁や什器で遮られます
- BGM と効果音はすべてその場で合成しています(音声ファイルは持ちません)
`);

/* ZIP を作る(zip が無ければ HTML だけ出力して終える) */
try {
  execFileSync('zip', ['-qr', `${NAME}.zip`, `${NAME}.html`, 'src', 'README.md'], { cwd: DIST });
} catch (e) {
  console.warn('! zip コマンドが使えないため、ZIP は作成しませんでした。');
}

console.log(`✓ ${join(DIST, NAME)}.html`);
console.log(`✓ ${join(DIST, NAME)}.zip`);
