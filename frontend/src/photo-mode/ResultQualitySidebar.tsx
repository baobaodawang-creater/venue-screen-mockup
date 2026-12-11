import type { ImageEditResult } from '@/hooks/useImageEdit'
import { modelDisplayName } from './modelDisplayName'

function scoreTone(overall: number): string {
  if (overall >= 8) return 'text-emerald-400'
  if (overall >= 6) return 'text-amber-400'
  return 'text-red-400'
}

function Bar({ label, value01 }: { label: string; value01: number }) {
  const pct = Math.round(Math.min(100, Math.max(0, value01 * 100)))
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-neutral-400">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-800">
        <div
          className="h-full rounded-full bg-blue-500 transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export interface ResultQualitySidebarProps {
  result: ImageEditResult
  extraPrompt: string
  onExtraPromptChange: (v: string) => void
  onRegenerate: () => void
  regenerateBusy: boolean
  onDownload: () => void
  onCopyImage: () => void
  copyBusy: boolean
  onRepickCorners: () => void
  onNewImages: () => void
}

export function ResultQualitySidebar({
  result,
  extraPrompt,
  onExtraPromptChange,
  onRegenerate,
  regenerateBusy,
  onDownload,
  onCopyImage,
  copyBusy,
  onRepickCorners,
  onNewImages,
}: ResultQualitySidebarProps) {
  const q = result.quality
  const overall = q?.overallScore ?? 0
  const tone = scoreTone(overall)

  return (
    <div className="flex h-full min-h-0 flex-col gap-5 overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-900/90 p-5 shadow-xl">
      <section>
        <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-500">质量评分</h3>
        {q ? (
          <>
            <div className={`mb-4 text-4xl font-bold tabular-nums ${tone}`}>
              {overall.toFixed(1)}
              <span className="text-lg font-normal text-neutral-500"> / 10</span>
            </div>
            <div className="space-y-3">
              <Bar label="文字清晰度" value01={q.textClarityScore / 10} />
              <Bar label="保真度" value01={q.preservationScore / 10} />
              <Bar label="分辨率达标" value01={q.resolutionOk ? 1 : 0} />
            </div>
            {overall < 7.5 ? (
              <p className="mt-4 rounded-md border border-amber-600/40 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
                质量可用；建议重拍或微调角度后可达 9+ 分
              </p>
            ) : null}
            {q.warnings.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {q.warnings.map((w, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-red-500/50 bg-red-950/60 px-2 py-0.5 text-[11px] text-red-200"
                  >
                    {w}
                  </span>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-neutral-500">本次响应未附带 QC 明细（仍以合成图为准）</p>
        )}
      </section>

      <section className="rounded-md border border-neutral-800 bg-neutral-950/60 p-3 text-sm">
        <div className="font-medium text-neutral-200">
          使用模型：{modelDisplayName(result.modelUsed)}
        </div>
        <div className="mt-1 text-neutral-400">耗时：{result.elapsedSeconds.toFixed(1)} 秒</div>
        <div className="mt-2 font-mono text-[11px] text-neutral-600">
          {result.modelUsed} · {result.elapsedSeconds.toFixed(2)}s · retries={result.retryCount}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">追加指令</h3>
        <textarea
          value={extraPrompt}
          onChange={(e) => onExtraPromptChange(e.target.value)}
          placeholder="例如：屏幕亮度提高一点 / 改成夜晚氛围"
          rows={3}
          className="w-full resize-none rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="button"
          disabled={regenerateBusy}
          onClick={onRegenerate}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-500 disabled:opacity-40"
        >
          🔄 再生成一次
        </button>
      </section>

      <section className="mt-auto flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={onDownload}
          className="rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-500"
        >
          ⬇️ 下载合成图
        </button>
        <button
          type="button"
          disabled={copyBusy}
          onClick={onCopyImage}
          className="rounded-lg border border-neutral-600 bg-neutral-800 py-2 text-sm text-neutral-100 transition hover:bg-neutral-700 disabled:opacity-40"
        >
          📋 复制到剪贴板
        </button>
        <button
          type="button"
          onClick={onRepickCorners}
          className="rounded-lg border border-neutral-600 bg-neutral-800 py-2 text-sm text-neutral-100 transition hover:bg-neutral-700"
        >
          🔄 重新框选
        </button>
        <button
          type="button"
          onClick={onNewImages}
          className="rounded-lg border border-neutral-600 py-2 text-sm text-neutral-300 transition hover:border-neutral-500 hover:bg-neutral-800"
        >
          🆕 换一对图
        </button>
      </section>
    </div>
  )
}
