import { useEffect } from 'react'
import { MaterialLibraryPanel } from '@/panels/MaterialLibraryPanel'
import { PropertiesPanel } from '@/panels/PropertiesPanel'
import { SceneCanvas } from '@/scene/SceneCanvas'
import { useSceneStore } from '@/store/sceneStore'

export function SceneModeRoot() {
  const addObject = useSceneStore((s) => s.addObject)
  const select = useSceneStore((s) => s.select)
  const objects = useSceneStore((s) => s.objects)

  useEffect(() => {
    if (objects.length > 0) return
    addObject('stageBase')
    select(null)
  }, [addObject, select, objects.length])

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-neutral-950 text-neutral-200">
      <aside className="flex w-[300px] shrink-0 flex-col border-r border-neutral-800 bg-neutral-900">
        <MaterialLibraryPanel />
      </aside>
      <main className="relative min-h-0 min-w-0 flex-1">
        <SceneCanvas />
        {objects.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="rounded-lg border border-neutral-700/60 bg-neutral-900/70 px-5 py-3 text-sm text-neutral-300 shadow-xl backdrop-blur-md">
              ← 从左侧物料库选择开始搭建
            </div>
          </div>
        ) : null}
      </main>
      <aside className="flex w-[300px] shrink-0 flex-col border-l border-neutral-800 bg-neutral-900">
        <PropertiesPanel />
      </aside>
    </div>
  )
}
