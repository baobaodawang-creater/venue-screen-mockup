import type { Group } from 'three'
import { useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { LEDPanel } from '@/assets/parametric/LEDPanel'
import type { LEDPanelParams } from '@/assets/parametric/LEDPanel'
import { StageBase } from '@/assets/parametric/StageBase'
import type { StageBaseParams } from '@/assets/parametric/StageBase'
import { Truss400 } from '@/assets/parametric/Truss400'
import type { Truss400Params } from '@/assets/parametric/Truss400'
import { useSceneStore } from '@/store/sceneStore'
import type { SceneObject as SceneObjectType } from '@/store/types'
import { SelectionOutline } from './SelectionHighlight'

export function SceneObject({ object }: { object: SceneObjectType }) {
  const select = useSceneStore((s) => s.select)
  const selectedId = useSceneStore((s) => s.selectedId)
  const isSelected = selectedId === object.id
  const groupRef = useRef<Group>(null)

  const group = useMemo(() => {
    switch (object.type) {
      case 'stageBase':
        return StageBase(object.params as StageBaseParams)
      case 'truss400':
        return Truss400(object.params as Truss400Params)
      case 'ledPanel':
        return LEDPanel(object.params as LEDPanelParams)
      default:
        console.warn(`Unknown type: ${object.type}`)
        return null
    }
  }, [object.type, JSON.stringify(object.params)])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    select(object.id)
  }

  if (!group) return null

  return (
    <>
      <primitive
        ref={groupRef}
        object={group}
        position={object.transform.position}
        rotation={object.transform.rotation}
        scale={object.transform.scale}
        userData={{ sceneObjectId: object.id }}
        onClick={onClick}
      />
      <SelectionOutline enabled={isSelected} groupRef={groupRef} />
    </>
  )
}
