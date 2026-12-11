import { ContactShadows, Grid } from '@react-three/drei'
import { useSceneStore } from '@/store/sceneStore'

export function SceneEnvironment() {
  const select = useSceneStore((s) => s.select)

  return (
    <>
      {/* Studio-style three-point lighting (no HDR/CDN dependency). */}
      <ambientLight intensity={0.45} color="#a8b8d8" />
      <directionalLight
        castShadow
        intensity={1.3}
        position={[8, 12, 6]}
        color="#ffffff"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
      <directionalLight intensity={0.5} position={[-8, 6, -4]} color="#a0c8ff" />
      <directionalLight intensity={0.35} position={[0, 4, -10]} color="#ffd6b3" />

      {/* Distance fog softens the horizon and avoids the harsh black/grey seam. */}
      <fog attach="fog" args={['#0a0a0a', 25, 80]} />

      {/* Floor plane — also acts as the deselect target. */}
      <mesh
        receiveShadow
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation()
          select(null)
        }}
      >
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#1a1a1d" roughness={0.9} metalness={0.05} />
      </mesh>

      <Grid
        cellColor="#2c2c30"
        sectionColor="#4a4a52"
        fadeDistance={45}
        fadeStrength={1.5}
        infiniteGrid
        position={[0, 0.005, 0]}
        sectionSize={5}
        cellSize={1}
      />

      {/* Soft contact shadows under all objects — gives Demo objects "weight". */}
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.55}
        scale={40}
        blur={2.4}
        far={10}
        resolution={1024}
        color="#000000"
      />
    </>
  )
}
