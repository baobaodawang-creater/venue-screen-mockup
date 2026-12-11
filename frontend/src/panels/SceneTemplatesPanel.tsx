import { useSceneStore } from '@/store/sceneStore'
import type { MaterialParams, Transform } from '@/store/types'
import { SCENE_TEMPLATES } from '@/templates/sceneTemplates'

const BASE_TRANSFORM: Transform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
}

export function SceneTemplatesPanel() {
  const addObject = useSceneStore((s) => s.addObject)
  const clear = useSceneStore((s) => s.clear)

  const loadTemplate = (templateId: string) => {
    const tpl = SCENE_TEMPLATES.find((t) => t.id === templateId)
    if (!tpl) return

    if (
      !window.confirm(`加载「${tpl.name}」模板将清空当前场景，确定？`)
    ) {
      return
    }

    clear()

    tpl.objects.forEach((obj) => {
      addObject(obj.type, {
        ...(obj.params ? { params: obj.params as MaterialParams } : {}),
        transform: {
          ...BASE_TRANSFORM,
          position: obj.position,
          rotation: obj.rotation ?? BASE_TRANSFORM.rotation,
          scale: BASE_TRANSFORM.scale,
        },
      })
    })
  }

  return (
    <div className="mb-4 shrink-0 border-b border-neutral-800 pb-4">
      <h2 className="px-4 py-3 text-sm font-semibold text-neutral-200">场景模板</h2>
      <div className="space-y-2 px-4">
        {SCENE_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => loadTemplate(tpl.id)}
            className="group w-full rounded-md border border-neutral-700 bg-neutral-800 p-3 text-left transition hover:border-blue-500 hover:bg-neutral-700"
          >
            <div className="mb-1 flex items-center gap-2">
              <span className="text-xl">{tpl.preview}</span>
              <span className="text-sm font-semibold text-white">{tpl.name}</span>
            </div>
            <div className="text-xs text-neutral-400 group-hover:text-neutral-300">
              {tpl.description}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
