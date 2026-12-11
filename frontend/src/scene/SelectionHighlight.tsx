import { useHelper } from '@react-three/drei'
import type { RefObject } from 'react'
import { BoxHelper, type Object3D } from 'three'

/** 选中时黄色 BoxHelper（Phase 1 占位） */
export function SelectionOutline({
  enabled,
  groupRef,
}: {
  enabled: boolean
  groupRef: RefObject<Object3D | null>
}) {
  useHelper(
    enabled ? (groupRef as RefObject<Object3D>) : false,
    BoxHelper,
    '#ffff00',
  )
  return null
}
