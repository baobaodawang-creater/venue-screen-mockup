import { useEffect, useState } from 'react'

const STAGES = [
  { id: 0, label: '正在上传图片...' },
  { id: 1, label: 'AI 正在分析场景...' },
  { id: 2, label: '合成中，请稍候...' },
] as const

export function SubmittingPhase({ active }: { active: boolean }) {
  const [stageIndex, setStageIndex] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)

  useEffect(() => {
    if (!active) {
      setStageIndex(0)
      setElapsedSec(0)
      return
    }

    const started = Date.now()
    const tick = () => setElapsedSec(Math.floor((Date.now() - started) / 1000))
    tick()
    const interval = window.setInterval(tick, 250)

    const t1 = window.setTimeout(() => setStageIndex(1), 5000)
    const t2 = window.setTimeout(() => setStageIndex(2), 15000)

    return () => {
      window.clearInterval(interval)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [active])

  if (!active) return null

  const stage = STAGES[Math.min(stageIndex, STAGES.length - 1)]

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16">
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-neutral-900 shadow-xl ring-2 ring-blue-500/30">
        <span className="animate-pulse text-4xl select-none">✨</span>
      </div>
      <div className="space-y-2 text-center">
        <p className="text-lg font-semibold text-neutral-100">{stage.label}</p>
        <p className="text-sm text-neutral-500">全自动合成中，请勿关闭页面</p>
      </div>
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/80 px-6 py-3 font-mono text-sm text-neutral-400 shadow-xl">
        已等待 <span className="text-blue-400">{elapsedSec}</span> 秒
      </div>
    </section>
  )
}
