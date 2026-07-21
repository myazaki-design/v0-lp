import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "校舎ノ鬼 — モック v2",
  description: "深夜の校舎に鬼が出る。発電機を二台動かして夜を明かせ。",
}

export default function GamePage() {
  return (
    <main style={{ position: "fixed", inset: 0, background: "#0a0d0c" }}>
      <iframe
        src="/game/school-demon.html"
        title="校舎ノ鬼"
        style={{ width: "100%", height: "100%", border: "none", display: "block" }}
      />
    </main>
  )
}
