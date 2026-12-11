import { useCallback, useEffect } from 'react'
import { useSceneStore } from '@/store/sceneStore'
import type { Transform } from '@/store/types'

export function PropertiesPanel() {
  const selectedId = useSceneStore((s) => s.selectedId)
  const updateTransform = useSceneStore((s) => s.updateTransform)
  const removeObject = useSceneStore((s) => s.removeObject)
  const selected = useSceneStore((s) =>
    selectedId ? s.objects.find((o) => o.id === selectedId) : undefined,
  )
  const materialLibrary = useSceneStore((s) => s.materialLibrary)

  const applyPositionAxis = useCallback(
    (axis: 0 | 1 | 2, value: number) => {
      const id = useSceneStore.getState().selectedId
      if (!id) return
      const obj = useSceneStore.getState().objects.find((o) => o.id === id)
      if (!obj) return
      const next: Transform = {
        ...obj.transform,
        position: [...obj.transform.position] as Transform['position'],
      }
      next.position[axis] = value
      updateTransform(id, next)
    },
    [updateTransform],
  )

  const applyRotationAxis = useCallback(
    (axis: 0 | 1 | 2, value: number) => {
      const id = useSceneStore.getState().selectedId
      if (!id) return
      const obj = useSceneStore.getState().objects.find((o) => o.id === id)
      if (!obj) return
      const next: Transform = {
        ...obj.transform,
        rotation: [...obj.transform.rotation] as Transform['rotation'],
      }
      next.rotation[axis] = value
      updateTransform(id, next)
    },
    [updateTransform],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete') return
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') return
      const id = useSceneStore.getState().selectedId
      if (!id) return
      e.preventDefault()
      removeObject(id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [removeObject])

  if (!selectedId || !selected) {
    return (
      <div className="flex h-full items-start p-4 text-sm text-neutral-500">
        请选择一个物件
      </div>
    )
  }

  const label =
    materialLibrary.find((m) => m.id === selected.type)?.displayName ?? selected.type

  return (
    <div key={selected.id} className="flex h-full flex-col gap-3 p-3 text-neutral-200">
      <div className="border-b border-neutral-800 pb-2">
        <div className="text-xs text-neutral-500">类型</div>
        <div className="text-sm font-medium text-white">{label}</div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs text-neutral-500">位置 (m)</legend>
        {(['X', 'Y', 'Z'] as const).map((axis, i) => (
          <label key={axis} className="flex items-center gap-2 text-xs">
            <span className="w-6 text-neutral-400">{axis}</span>
            <input
              type="number"
              step="any"
              defaultValue={selected.transform.position[i]}
              className="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-neutral-100"
              onBlur={(e) => {
                const v = parseFloat(e.target.value)
                if (Number.isNaN(v)) return
                applyPositionAxis(i as 0 | 1 | 2, v)
              }}
            />
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-xs text-neutral-500">旋转 (弧度)</legend>
        {(['X', 'Y', 'Z'] as const).map((axis, i) => (
          <label key={`r${axis}`} className="flex items-center gap-2 text-xs">
            <span className="w-6 text-neutral-400">{axis}</span>
            <input
              type="number"
              step="any"
              defaultValue={Number(selected.transform.rotation[i]).toFixed(3)}
              className="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-neutral-100"
              onBlur={(e) => {
                const v = parseFloat(e.target.value)
                if (Number.isNaN(v)) return
                applyRotationAxis(i as 0 | 1 | 2, v)
              }}
            />
          </label>
        ))}
      </fieldset>

      <button
        type="button"
        className="mt-auto rounded bg-red-900/80 px-3 py-2 text-sm text-red-100 hover:bg-red-800"
        onClick={() => removeObject(selected.id)}
      >
        删除物件
      </button>
    </div>
  )
}
