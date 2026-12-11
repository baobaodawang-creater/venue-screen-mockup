import { useCallback, useRef, useState } from 'react'

export interface ImageDropZoneProps {
  label: string
  icon: string
  hint: string
  accept?: string
  /** Raw base64 without data URL prefix */
  value: string | null
  mimeHint: string | null
  fileName: string | null
  onPick: (payload: { base64: string; mime: string; fileName: string }) => void
  onClear: () => void
}

/** FileReader → base64 without `data:image/...;base64,` prefix */
export function readFileAsBase64Payload(file: File): Promise<{ base64: string; mime: string; fileName: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error('read failed'))
    reader.onload = () => {
      const src = reader.result as string
      const comma = src.indexOf(',')
      const raw = comma >= 0 ? src.slice(comma + 1) : src
      const mime = file.type || 'image/jpeg'
      resolve({ base64: raw, mime, fileName: file.name })
    }
    reader.readAsDataURL(file)
  })
}

export function ImageDropZone({
  label,
  icon,
  hint,
  accept = 'image/jpeg,image/png',
  value,
  mimeHint,
  fileName,
  onPick,
  onClear,
}: ImageDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const previewSrc =
    value != null ? `data:${mimeHint ?? 'image/jpeg'};base64,${value}` : null

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const f = files?.[0]
      if (!f || !f.type.startsWith('image/')) return
      try {
        const payload = await readFileAsBase64Payload(f)
        onPick(payload)
      } catch (e) {
        console.error(e)
      }
    },
    [onPick],
  )

  return (
    <div
      role="presentation"
      onDragOver={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragOver(true)
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        setDragOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        void handleFiles(e.dataTransfer.files)
      }}
      className={`flex min-h-[220px] flex-col rounded-lg border-2 border-dashed transition-all duration-200 shadow-xl ${
        dragOver
          ? 'border-blue-500 bg-blue-950/30 ring-2 ring-blue-500/40'
          : 'border-neutral-700 bg-neutral-900/80 hover:border-blue-500/60'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files)
          e.target.value = ''
        }}
      />

      {!value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center transition-all duration-200"
        >
          <span className="text-5xl">{icon}</span>
          <div className="text-sm font-semibold text-neutral-100">{label}</div>
          <div className="max-w-[240px] text-xs text-neutral-500">{hint}</div>
          <span className="rounded-md bg-neutral-800 px-3 py-1.5 text-xs font-medium text-blue-400 transition hover:bg-neutral-700">
            点击或拖拽上传
          </span>
        </button>
      ) : (
        <div className="relative flex flex-1 flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-neutral-400">{label}</div>
              <div className="truncate text-sm text-neutral-100" title={fileName ?? ''}>
                {fileName ?? '已上传'}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onClear()
              }}
              className="shrink-0 rounded-md border border-neutral-600 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 transition hover:border-red-500 hover:bg-red-950/50 hover:text-red-200"
            >
              删除
            </button>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="relative overflow-hidden rounded-md border border-neutral-700 bg-neutral-950"
          >
            <img src={previewSrc ?? ''} alt="" className="mx-auto max-h-[200px] w-full object-contain" />
          </button>
        </div>
      )}
    </div>
  )
}
