import type { ScreenType } from '@/hooks/useImageEdit'
import { ScreenCornerPicker, type Corners } from './ScreenCornerPicker'

export interface PhotoPickCornersPanelProps {
  sceneBase64: string
  sceneMime: string | null
  pickerResetKey: number
  screenType: ScreenType
  onScreenTypeChange: (t: ScreenType) => void
  cornersReady: boolean
  loading: boolean
  onCornersChange: (c: Corners) => void
  onResetCorners: () => void
  onConfirm: () => void
}

export function PhotoPickCornersPanel({
  sceneBase64,
  sceneMime,
  pickerResetKey,
  screenType,
  onScreenTypeChange,
  cornersReady,
  loading,
  onCornersChange,
  onResetCorners,
  onConfirm,
}: PhotoPickCornersPanelProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-6 py-4">
      <div className="rounded-lg border border-blue-500/30 bg-blue-950/40 px-4 py-3 text-sm text-blue-100 shadow-xl">
        拖动 4 个角点，框选屏幕区域（顺序：左上 → 右上 → 右下 → 左下）。数字 1–4 对应各角。
      </div>

      <div className="flex min-h-0 flex-1 justify-center overflow-auto">
        <ScreenCornerPicker
          key={pickerResetKey}
          imageBase64={sceneBase64}
          imageMime={sceneMime ?? 'image/jpeg'}
          onChange={onCornersChange}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-neutral-800 pt-4">
        <label className="text-xs text-neutral-400">
          屏幕类型
          <select
            value={screenType}
            onChange={(e) => onScreenTypeChange(e.target.value as ScreenType)}
            className="ml-2 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-100"
          >
            <option value="led_wall">LED 屏</option>
            <option value="projection">投影幕</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-neutral-800 pt-4">
        <button
          type="button"
          onClick={onResetCorners}
          className="rounded-md border border-neutral-600 bg-neutral-900 px-4 py-2 text-sm transition hover:bg-neutral-800"
        >
          重置框选
        </button>
        <button
          type="button"
          disabled
          title="敬请期待"
          className="cursor-not-allowed rounded-md border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm text-neutral-600"
        >
          自动识别屏幕（敬请期待）
        </button>
        <button
          type="button"
          disabled={!cornersReady || loading}
          onClick={onConfirm}
          className="ml-auto rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xl transition hover:bg-blue-500 disabled:opacity-40"
        >
          确认框选 → 开始合成
        </button>
      </div>
    </div>
  )
}
