import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "百鬼ノ夜 — ダウンロード",
  description: "百鬼ノ夜の配布ページ。単一HTMLとソース一式ZIPをダウンロードできます。",
}

/**
 * 配布ページ本体は public/game/dist/index.html にビルドされる。
 * (node public/game/build.mjs で再生成)
 * ここではそれを全画面で読み込むだけにして、二重管理を避ける。
 */
export default function DownloadPage() {
  return (
    <main style={{ position: "fixed", inset: 0, background: "#07090b" }}>
      <iframe
        src="/game/dist/index.html"
        title="百鬼ノ夜 — ダウンロード"
        style={{ width: "100%", height: "100%", border: "none", display: "block" }}
      />
    </main>
  )
}
