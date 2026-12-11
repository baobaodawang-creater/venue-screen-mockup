import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useMemo, useRef } from 'react'
import { useSceneStore } from '@/store/sceneStore'
import { SceneEnvironment } from './SceneEnvironment'
import { SceneRoot } from './SceneRoot'

export function SceneCanvas() {
  const camera = useSceneStore((s) => s.camera)
  const setCamera = useSceneStore((s) => s.setCamera)
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const target = useMemo(
    () => new THREE.Vector3(camera.target[0], camera.target[1], camera.target[2]),
    [camera.target[0], camera.target[1], camera.target[2]],
  )

  return (
    <div
      className="absolute inset-0"
      // Radial gradient: deep navy at top, slightly brighter near horizon — gives depth.
      style={{
        background:
          'radial-gradient(ellipse at 50% 110%, #2a3140 0%, #141821 45%, #0a0c12 100%)',
      }}
    >
      <Canvas
        shadows
        gl={{ alpha: true, antialias: true }}
        style={{ touchAction: 'none' }}
        className="h-full w-full"
      >
        <PerspectiveCamera makeDefault fov={camera.fov} position={camera.position} />
        <OrbitControls
          ref={controlsRef}
          dampingFactor={0.08}
          enableDamping
          target={target}
          onEnd={() => {
            const ctrl = controlsRef.current
            if (!ctrl) return
            const camObj = ctrl.object as THREE.PerspectiveCamera
            setCamera({
              fov: camObj.fov,
              position: [camObj.position.x, camObj.position.y, camObj.position.z],
              target: [ctrl.target.x, ctrl.target.y, ctrl.target.z],
            })
          }}
        />
        <SceneEnvironment />
        <SceneRoot />
      </Canvas>
    </div>
  )
}
