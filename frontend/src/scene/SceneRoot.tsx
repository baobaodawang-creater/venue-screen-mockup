import { useSceneStore } from '@/store/sceneStore'
import { SceneObject } from './SceneObject'

export function SceneRoot() {
  const objects = useSceneStore((s) => s.objects)

  return (
    <>
      {objects.map((object) => (
        <SceneObject key={object.id} object={object} />
      ))}
    </>
  )
}
