import { useCallback, useState } from 'react'
import type { Corner, ModelChoice, ScreenType } from '@/hooks/useImageEdit'
import { useImageEdit } from '@/hooks/useImageEdit'
import { PhotoPickCornersPanel } from './PhotoPickCornersPanel'
import { PhotoUploadSection } from './PhotoUploadSection'
import { ResultPhase } from './ResultPhase'
import type { Corners } from './ScreenCornerPicker'
import { SubmittingPhase } from './SubmittingPhase'

type Phase = 'upload' | 'pick_corners' | 'submitting' | 'show_result'

function cornersObjectToArray(c: Corners): Corner[] {
  return [c.tl, c.tr, c.br, c.bl]
}

export function PhotoModeEditor() {
  const [phase, setPhase] = useState<Phase>('upload')
  const [scene, setScene] = useState<string | null>(null)
  const [sceneMime, setSceneMime] = useState<string | null>(null)
  const [sceneName, setSceneName] = useState<string | null>(null)
  const [design, setDesign] = useState<string | null>(null)
  const [designMime, setDesignMime] = useState<string | null>(null)
  const [designName, setDesignName] = useState<string | null>(null)
  const [corners, setCorners] = useState<Corners | null>(null)
  const [screenType, setScreenType] = useState<ScreenType>('led_wall')
  const [model, setModel] = useState<ModelChoice>('gemini-pro')
  const [extraPrompt, setExtraPrompt] = useState('')
  const [pickerResetKey, setPickerResetKey] = useState(0)
  const [copyBusy, setCopyBusy] = useState(false)

  const { loading, error, result, submit, reset } = useImageEdit()

  const handleCornersChange = useCallback((c: Corners) => {
    setCorners(c)
  }, [])

  const bothReady = Boolean(scene && design)

  const runSubmit = useCallback(async () => {
    if (!scene || !design || !corners) return
    setPhase('submitting')
    const r = await submit({
      sceneImageBase64: scene,
      designImageBase64: design,
      corners: cornersObjectToArray(corners),
      screenType,
      model,
      extraPrompt: extraPrompt.trim() || undefined,
    })
    setPhase(r ? 'show_result' : 'pick_corners')
  }, [scene, design, corners, screenType, model, extraPrompt, submit])

  const resetAll = () => {
    setPhase('upload')
    setScene(null)
    setSceneMime(null)
    setSceneName(null)
    setDesign(null)
    setDesignMime(null)
    setDesignName(null)
    setCorners(null)
    setExtraPrompt('')
    setPickerResetKey((k) => k + 1)
    reset()
  }

  const handleRepick = () => {
    setPhase('pick_corners')
    reset()
  }

  const handleNewImages = () => {
    setPhase('upload')
    setScene(null)
    setSceneMime(null)
    setSceneName(null)
    setDesign(null)
    setDesignMime(null)
    setDesignName(null)
    setCorners(null)
    setPickerResetKey((k) => k + 1)
    reset()
  }

  const copyImage = async () => {
    if (!result?.base64) return
    setCopyBusy(true)
    try {
      const res = await fetch(`data:image/png;base64,${result.base64}`)
      const blob = await res.blob()
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
    } catch (e) {
      console.error(e)
    } finally {
      setCopyBusy(false)
    }
  }

  const downloadDataUrl = () => {
    if (!result?.base64) return
    const a = document.createElement('a')
    a.href = `data:image/png;base64,${result.base64}`
    a.download = 'stage_ai_v2_composite.png'
    a.click()
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-neutral-950 text-neutral-200">
      <header className="flex shrink-0 items-center gap-3 border-b border-neutral-800 px-6 py-3">
        <div>
          <h1 className="text-base font-semibold text-white">现场合成</h1>
          <p className="text-xs text-neutral-500">酒店现场 × 设计稿 · AI 透视贴合</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-md border border-neutral-700 bg-neutral-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setModel('gemini-pro')}
              disabled={loading}
              className={`rounded px-2.5 py-1 transition ${
                model === 'gemini-pro'
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              } disabled:cursor-not-allowed disabled:opacity-50`}
              title="高分辨率 2752×1536，约 50 秒。推荐用于演示和大屏。"
            >
              高清 Pro
            </button>
            <button
              type="button"
              onClick={() => setModel('auto')}
              disabled={loading}
              className={`rounded px-2.5 py-1 transition ${
                model === 'auto'
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              } disabled:cursor-not-allowed disabled:opacity-50`}
              title="自动：先用 Flash（约 30 秒，1376×768），分数低于阈值再升级 Pro。"
            >
              标准 Auto
            </button>
          </div>
          {phase !== 'upload' && (
            <button
              type="button"
              onClick={resetAll}
              className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 transition hover:bg-neutral-800"
            >
              从头开始
            </button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {phase === 'upload' && (
          <>
            <PhotoUploadSection
              sceneBase64={scene}
              sceneMime={sceneMime}
              sceneName={sceneName}
              designBase64={design}
              designMime={designMime}
              designName={designName}
              onScene={(p) => {
                setScene(p.base64)
                setSceneMime(p.mime)
                setSceneName(p.fileName)
              }}
              onDesign={(p) => {
                setDesign(p.base64)
                setDesignMime(p.mime)
                setDesignName(p.fileName)
              }}
              onClearScene={() => {
                setScene(null)
                setSceneMime(null)
                setSceneName(null)
              }}
              onClearDesign={() => {
                setDesign(null)
                setDesignMime(null)
                setDesignName(null)
              }}
            />
            <div className="flex shrink-0 justify-center border-t border-neutral-800 px-8 pb-8">
              <button
                type="button"
                disabled={!bothReady}
                onClick={() => setPhase('pick_corners')}
                className="rounded-lg bg-blue-600 px-8 py-3 text-sm font-semibold text-white shadow-xl transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一步：框选屏幕区域
              </button>
            </div>
          </>
        )}

        {phase === 'pick_corners' && scene && (
          <PhotoPickCornersPanel
            sceneBase64={scene}
            sceneMime={sceneMime}
            pickerResetKey={pickerResetKey}
            screenType={screenType}
            onScreenTypeChange={setScreenType}
            cornersReady={Boolean(corners)}
            loading={loading}
            onCornersChange={handleCornersChange}
            onResetCorners={() => {
              setPickerResetKey((k) => k + 1)
              setCorners(null)
            }}
            onConfirm={() => void runSubmit()}
          />
        )}

        {phase === 'submitting' && <SubmittingPhase active />}

        {phase === 'show_result' && result && (
          <div className="flex min-h-0 flex-1 overflow-hidden px-6 py-4">
            <ResultPhase
              result={result}
              extraPrompt={extraPrompt}
              onExtraPromptChange={setExtraPrompt}
              onRegenerate={() => void runSubmit()}
              regenerateBusy={loading}
              onDownload={downloadDataUrl}
              onCopyImage={() => void copyImage()}
              copyBusy={copyBusy}
              onRepickCorners={handleRepick}
              onNewImages={handleNewImages}
            />
          </div>
        )}
      </div>

      {error && (
        <div className="shrink-0 border-t border-red-900/60 bg-red-950/40 px-6 py-3 text-sm text-red-200">
          ❌ {error}
        </div>
      )}
    </div>
  )
}
