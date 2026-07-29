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
for (const asset of ['art.js', 'bgm.js', 'depth.js']) {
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
cpSync(join(HERE, 'assets', 'depth.js'), join(SRCDIR, 'assets', 'depth.js'));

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
| \`src/assets/depth.js\` | 深度マップ(キービジュアルの視差表現に使用) |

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

/* ============ 配布ページ ============
   単一HTMLとZIPを丸ごと抱えたページ。置いたURLがそのまま配布口になる。 */
const kb = n => (n / 1024 < 1024 ? `${Math.round(n / 1024)} KB`
                                 : `${(n / 1048576).toFixed(1)} MB`);
const htmlBuf = readFileSync(join(DIST, `${NAME}.html`));
let zipBuf = null;
try { zipBuf = readFileSync(join(DIST, `${NAME}.zip`)); } catch (e) { /* zip 無し */ }

/* 見出しの背景にゲームのキービジュアルを流用する */
let keyart = '';
try {
  const artSrc = readFileSync(join(HERE, 'assets', 'art.js'), 'utf8');
  const m = artSrc.match(/title:\s*"(data:image\/webp;base64,[^"]+)"/);
  if (m) keyart = m[1];
} catch (e) { /* 無ければ無地 */ }

const page = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>百鬼ノ夜 — ダウンロード</title>
<style>
  :root{ --ink:#07090b; --panel:#0e1215; --bone:#d7d1c2; --dim:#8c8578;
         --gold:#e8c37a; --blood:#9c1f1f; --line:rgba(215,209,194,.16); }
  *{margin:0;padding:0;box-sizing:border-box;}
  body{background:var(--ink);color:var(--bone);min-height:100vh;
    font-family:"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;
    line-height:1.9;-webkit-font-smoothing:antialiased;}
  .sans{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;}
  .hero{position:relative;padding:clamp(64px,14vw,120px) 24px clamp(40px,8vw,64px);
    text-align:center;overflow:hidden;border-bottom:1px solid var(--line);}
  .hero::before{content:"";position:absolute;inset:0;z-index:0;
    ${keyart ? `background-image:url("${keyart}");background-size:cover;background-position:center 30%;` : ''}
    filter:saturate(.9) contrast(1.05);}
  .hero::after{content:"";position:absolute;inset:0;z-index:1;background:
    linear-gradient(180deg,rgba(7,9,11,.42) 0%,rgba(7,9,11,.55) 45%,rgba(7,9,11,.97) 100%);}
  .hero > *{position:relative;z-index:2;}
  h1{font-size:clamp(30px,8vw,46px);letter-spacing:.4em;text-indent:.4em;font-weight:600;
    text-shadow:0 0 34px rgba(156,31,31,.5),0 2px 0 rgba(0,0,0,.85);}
  .tagline{margin-top:18px;color:var(--dim);font-size:clamp(12px,3.2vw,14px);letter-spacing:.14em;}
  .rule{width:56px;height:1px;margin:22px auto;background:linear-gradient(90deg,
    rgba(215,209,194,0),rgba(215,209,194,.6),rgba(215,209,194,0));}
  main{max-width:760px;margin:0 auto;padding:clamp(36px,7vw,56px) 24px 96px;}
  section{margin-bottom:clamp(40px,8vw,64px);}
  h2{font-size:13px;letter-spacing:.34em;color:var(--dim);font-weight:400;
    text-transform:uppercase;margin-bottom:20px;font-family:system-ui,sans-serif;}
  .grid{display:grid;gap:16px;grid-template-columns:1fr;}
  @media(min-width:620px){ .grid{grid-template-columns:1fr 1fr;} }
  .card{display:flex;flex-direction:column;gap:12px;padding:24px;text-align:left;
    background:var(--panel);border:1px solid var(--line);cursor:pointer;
    color:inherit;font:inherit;transition:.18s;width:100%;}
  .card:hover,.card:focus-visible{border-color:var(--gold);background:#141a1e;
    transform:translateY(-2px);outline:none;}
  .card:active{transform:none;border-color:var(--blood);}
  .card[disabled]{opacity:.45;cursor:not-allowed;transform:none;border-color:var(--line);}
  .card .k{font-size:10px;letter-spacing:.26em;color:var(--gold);
    font-family:system-ui,sans-serif;text-transform:uppercase;}
  .card .t{font-size:19px;letter-spacing:.18em;font-weight:600;}
  .card .d{font-size:12.5px;color:var(--dim);line-height:1.85;}
  .card .m{margin-top:auto;padding-top:12px;border-top:1px solid var(--line);
    font-size:11px;color:var(--dim);letter-spacing:.1em;
    font-family:system-ui,sans-serif;display:flex;justify-content:space-between;gap:12px;}
  table{width:100%;border-collapse:collapse;font-size:13px;}
  th,td{text-align:left;padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top;}
  th{color:var(--dim);font-weight:400;font-size:10.5px;letter-spacing:.22em;
    font-family:system-ui,sans-serif;text-transform:uppercase;white-space:nowrap;}
  td code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--gold);}
  p{font-size:13.5px;color:var(--dim);}
  p b{color:var(--bone);font-weight:600;}
  .note{margin-top:14px;padding:14px 16px;border-left:2px solid var(--blood);
    background:rgba(156,31,31,.07);font-size:12.5px;color:var(--dim);}
  footer{border-top:1px solid var(--line);padding:26px 24px;text-align:center;
    font-size:11px;color:var(--dim);letter-spacing:.16em;font-family:system-ui,sans-serif;}
  .ok{color:var(--gold);}
  @media (prefers-reduced-motion:reduce){ *{transition:none!important;} }
</style>
</head>
<body>
<header class="hero">
  <h1>百鬼ノ夜</h1>
  <div class="rule"></div>
  <p class="tagline">逃げ場のない夜に、鬼が出る。<br>灯りを四つ取り戻せば、出口の錠が落ちる。</p>
</header>
<main>
  <section>
    <h2>Download</h2>
    <div class="grid">
      <button class="card" id="dlHtml">
        <span class="k">すぐ遊ぶ</span>
        <span class="t">単一 HTML</span>
        <span class="d">ダウンロードしてブラウザで開くだけ。インストールもネット接続も要りません。絵も音もこの一枚に入っています。</span>
        <span class="m"><span><code>${NAME}.html</code></span><span>${kb(htmlBuf.length)}</span></span>
      </button>
      <button class="card" id="dlZip"${zipBuf ? '' : ' disabled'}>
        <span class="k">改造する</span>
        <span class="t">配布一式 ZIP</span>
        <span class="d">上の HTML に加えて、分割したソースと説明書。作り替えて組み直せます。</span>
        <span class="m"><span><code>${NAME}.zip</code></span><span>${zipBuf ? kb(zipBuf.length) : '—'}</span></span>
      </button>
    </div>
    <p class="note" id="status">ボタンを押すと保存が始まります。ファイルはこのページの中に入っているので、通信は発生しません。</p>
  </section>

  <section>
    <h2>操作</h2>
    <table>
      <tr><th>操作</th><th>キーボード</th><th>スマートフォン</th></tr>
      <tr><td>移動</td><td>WASD / 矢印キー</td><td>画面をなぞる</td></tr>
      <tr><td>板を倒す</td><td>E</td><td>右下のボタン</td></tr>
      <tr><td>中断・設定</td><td>Esc</td><td>左下の ‖ ボタン</td></tr>
    </table>
    <p style="margin-top:16px">階段は乗るだけで昇り降りします。灯りを四つ取り戻し、一階の出口へ。体力は二つ。
      一度斬られても走れますが、<b>血の跡が鬼を導きます</b>。</p>
  </section>

  <section>
    <h2>鬼について</h2>
    <p>鬼は最短距離で寄ってくるわけではありません。<b>視線の通る範囲</b>しか見えず、壁やロッカーの陰には気づきません。
      音には反応します — 板を倒す音がいちばん響き、手負いの疾走、湯を渡る音、修理音と続きます。
      <b>普通に歩く分にはほぼ無音</b>なので、忍び足が成立します。
      視線を切って静かにしていれば諦め、最後に見た場所を探ったあと巡回に戻ります。</p>
    <p style="margin-top:12px">画面端の印は、追跡中は赤、捜索中は琥珀、撒けると消えます。</p>
  </section>

  <section>
    <h2>中身</h2>
    <table>
      <tr><th>ファイル</th><th>説明</th></tr>
      <tr><td><code>${NAME}.html</code></td><td>単一ファイルの完全版。配布や公開はこれだけで足ります</td></tr>
      <tr><td><code>src/school-demon.html</code></td><td>開発用のソース。素材を外部ファイルとして読み込みます</td></tr>
      <tr><td><code>src/assets/art.js</code></td><td>キービジュアル(WebP を data URI で格納)</td></tr>
      <tr><td><code>src/assets/bgm.js</code></td><td>BGM(Opus を data URI で格納。継ぎ目のないループ)</td></tr>
      <tr><td><code>src/assets/depth.js</code></td><td>深度マップ(キービジュアルの視差表現に使用)</td></tr>
      <tr><td><code>README.md</code></td><td>遊びかたと構成の説明</td></tr>
    </table>
  </section>
</main>
<footer>依存ライブラリなし — Canvas 2D と WebAudio のみ</footer>

<script>
(()=>{
  const FILES = {
    html: { name:"${NAME}.html", type:"text/html;charset=utf-8", b64:"${htmlBuf.toString('base64')}" }${zipBuf ? `,
    zip:  { name:"${NAME}.zip",  type:"application/zip",         b64:"${zipBuf.toString('base64')}" }` : ''}
  };
  const status = document.getElementById('status');
  function save(key){
    const f = FILES[key];
    if(!f) return;
    try{
      const bin = atob(f.b64);
      const buf = new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) buf[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([buf], {type:f.type}));
      const a = document.createElement('a');
      a.href = url; a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 60000);
      status.innerHTML = '<span class="ok">' + f.name + ' を保存しました。</span>';
    }catch(err){
      status.textContent = '保存できませんでした: ' + err.message;
    }
  }
  document.getElementById('dlHtml').addEventListener('click', ()=>save('html'));
  const z = document.getElementById('dlZip');
  if(z && !z.disabled) z.addEventListener('click', ()=>save('zip'));
})();
</script>
</body>
</html>`;

writeFileSync(join(DIST, 'index.html'), page);

console.log(`✓ ${join(DIST, NAME)}.html  (${kb(htmlBuf.length)})`);
if (zipBuf) console.log(`✓ ${join(DIST, NAME)}.zip   (${kb(zipBuf.length)})`);
console.log(`✓ ${join(DIST, 'index.html')}  — 配布ページ (${kb(Buffer.byteLength(page))})`);
