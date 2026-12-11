import { useCallback } from 'react'
import { useSceneStore } from '@/store/sceneStore'
import type { MaterialType, Transform } from '@/store/types'
import { MaterialCard } from './MaterialCard'
import { SceneTemplatesPanel } from './SceneTemplatesPanel'

const DEFAULT_TRANSFORM: Transform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
}

const MATERIALS = [
  {
    id: 'stageBase' as const,
    name: '舞台底座',
    spec: '6×3×0.6m, 可调',
    category: '舞台',
  },
  {
    id: 'truss400' as const,
    name: '400mm 雷亚架',
    spec: '长度 4m, 可调',
    category: '桁架',
  },
  {
    id: 'ledPanel' as const,
    name: 'LED 屏幕',
    spec: '6×4 模块, P3',
    category: '屏幕',
  },
]

function spawnTransform(materialId: MaterialType): Transform {
  const def = useSceneStore.getState().materialLibrary.find((m) => m.id === materialId)
  if (!def) throw new Error(`Unknown material: ${materialId}`)
  const merged: Transform = {
    ...DEFAULT_TRANSFORM,
    ...def.defaultTransform,
  }
  const jitter = Math.random() * 4 - 2
  merged.position = [
    merged.position[0] + jitter,
    merged.position[1],
    merged.position[2],
  ]
  return merged
}

export function MaterialLibraryPanel() {
  const addObject = useSceneStore((s) => s.addObject)

  const handleAdd = useCallback(
    (materialId: MaterialType) => {
      addObject(materialId, { transform: spawnTransform(materialId) })
    },
    [addObject],
  )

  const categories = Array.from(new Set(MATERIALS.map((m) => m.category)))

  return (
    <div className="flex h-full min-h-0 flex-col bg-neutral-950">
      <SceneTemplatesPanel />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
        <header className="mb-3 shrink-0 border-b border-neutral-800 pb-2">
          <h2 className="text-sm font-semibold text-neutral-100">物料库</h2>
          <input
            type="search"
            placeholder="搜索 (敬请期待)"
            disabled
            className="mt-2 w-full cursor-not-allowed rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-xs text-neutral-500"
            aria-readonly
          />
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          {categories.map((cat) => (
            <section key={cat}>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">{cat}</h3>
              <div className="grid grid-cols-1 gap-2">
                {MATERIALS.filter((m) => m.category === cat).map((m) => (
                  <MaterialCard
                    key={m.id}
                    name={m.name}
                    spec={m.spec}
                    onAdd={() => handleAdd(m.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
