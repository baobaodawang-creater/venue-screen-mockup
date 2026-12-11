import { ImageDropZone } from './ImageDropZone'

export interface PhotoUploadSectionProps {
  sceneBase64: string | null
  sceneMime: string | null
  sceneName: string | null
  designBase64: string | null
  designMime: string | null
  designName: string | null
  onScene: (payload: { base64: string; mime: string; fileName: string }) => void
  onDesign: (payload: { base64: string; mime: string; fileName: string }) => void
  onClearScene: () => void
  onClearDesign: () => void
}

export function PhotoUploadSection({
  sceneBase64,
  sceneMime,
  sceneName,
  designBase64,
  designMime,
  designName,
  onScene,
  onDesign,
  onClearScene,
  onClearDesign,
}: PhotoUploadSectionProps) {
  return (
    <div className="grid flex-1 grid-cols-1 gap-6 p-8 lg:grid-cols-2">
      <ImageDropZone
        label="酒店现场照片"
        icon="📸"
        hint="拖拽或点击上传 JPG / PNG — 尽量包含完整屏幕区域"
        value={sceneBase64}
        mimeHint={sceneMime}
        fileName={sceneName}
        onPick={onScene}
        onClear={onClearScene}
      />
      <ImageDropZone
        label="设计稿"
        icon="🎨"
        hint="拖拽或点击上传主视觉 / KV，建议 16:9"
        value={designBase64}
        mimeHint={designMime}
        fileName={designName}
        onPick={onDesign}
        onClear={onClearDesign}
      />
    </div>
  )
}
