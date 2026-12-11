import { useCallback, useState, type ComponentProps } from 'react'
import type { ImageEditResult } from '@/hooks/useImageEdit'
import { ResultQualitySidebar } from './ResultQualitySidebar'

export interface ResultPhaseProps extends Omit<ComponentProps<typeof ResultQualitySidebar>, 'result'> {
  result: ImageEditResult
}

export function ResultPhase({ result, ...sidebar }: ResultPhaseProps) {
  const [lightbox, setLightbox] = useState(false)
  const src = `data:image/png;base64,${result.base64}`

  const triggerDownload = useCallback(() => {
    const a = document.createElement('a')
    a.href = src
    a.download = 'stage_ai_v2_composite.png'
    a.click()
  }, [src])

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      <div className="relative min-h-0 w-full lg:w-[60%]">
        <button
          type="button"
          onClick={() => setLightbox(true)}
          className="group relative block h-full min-h-[280px] w-full overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 shadow-xl"
        >
          <img
            src={src}
            alt="AI 合成结果"
            className="max-h-[72vh] w-full object-contain transition duration-200 group-hover:opacity-95"
          />
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-neutral-950/80 px-2 py-1 text-xs text-neutral-400">
            点击放大
          </span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            triggerDownload()
          }}
          className="absolute right-4 bottom-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xl transition hover:bg-blue-500"
        >
          下载高清
        </button>
      </div>

      <div className="min-h-0 w-full min-w-0 lg:w-[40%] lg:max-w-md">
        <ResultQualitySidebar result={result} {...sidebar} />
      </div>

      {lightbox ? (
        <button
          type="button"
          className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-black/90 p-6"
          onClick={() => setLightbox(false)}
          aria-label="关闭预览"
        >
          <img src={src} alt="" className="max-h-full max-w-full object-contain shadow-2xl" />
        </button>
      ) : null}
    </section>
  )
}
