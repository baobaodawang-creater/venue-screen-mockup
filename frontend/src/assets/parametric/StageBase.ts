import * as THREE from 'three';

/**
 * 舞台底座：简单盒体台基，坐标原点在台子底面中心 (x/z 居中，y=0 为地面)。
 */
export type StageBaseParams = {
  /** 舞台宽度 (m)，默认 6 */
  width?: number;
  /** 舞台进深 (m)，默认 3 */
  depth?: number;
  /** 台面离地高度 / 台体厚度方向尺寸 (m)，默认 0.6 */
  height?: number;
  /** 台面主色（CSS 颜色串），默认深灰金属 */
  color?: string;
};

export function StageBase(params: StageBaseParams = {}): THREE.Group {
  const width = params.width ?? 6;
  const depth = params.depth ?? 3;
  const height = params.height ?? 0.6;
  const color = params.color ?? '#2a2a2e';

  const group = new THREE.Group();
  group.name = 'StageBase';

  const geom = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.3,
    roughness: 0.7,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = height / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}
