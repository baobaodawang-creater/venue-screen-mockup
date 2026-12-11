import * as THREE from 'three';

const SPAN = 0.4; // 400mm 外廓
const MEMBER = 0.04;

/**
 * 400mm 雷亚架简模：沿 +X，横截面约 0.4m 方；四弦杆 + 每个节位置的矩形闭口框。
 */
export type Truss400Params = {
  /** 总长度 (m)，默认 1 (= 单体示例，最小集可调 4) */
  length?: number;
  /** 节数，默认 4 */
  segments?: number;
  color?: string;
};

function member(
  group: THREE.Group,
  mat: THREE.MeshStandardMaterial,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function Truss400(params: Truss400Params = {}): THREE.Group {
  const length = Math.max(0.1, params.length ?? 1);
  const segments = Math.max(1, Math.floor(params.segments ?? 4));
  const color = params.color ?? '#5c6470';

  const group = new THREE.Group();
  group.name = 'Truss400';

  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.35,
  });

  const half = SPAN / 2;
  const bay = length / segments;
  const ys = [-half, half];
  const zs = [-half, half];

  // 四弦杆（沿 X，中心在 length/2）
  for (const y of ys) {
    for (const z of zs) {
      member(group, mat, length, MEMBER, MEMBER, length / 2, y, z);
    }
  }

  // 每个节位置的竖向棱边（闭合矩形截面）
  for (let i = 0; i <= segments; i++) {
    const x = i * bay;
    const e = SPAN - MEMBER;
    member(group, mat, MEMBER, e, MEMBER, x, 0, -half);
    member(group, mat, MEMBER, e, MEMBER, x, 0, half);
    member(group, mat, MEMBER, MEMBER, e, x, -half, 0);
    member(group, mat, MEMBER, MEMBER, e, x, half, 0);
  }

  // 底部落位：弦杆中心在 y=±half，使下弦约贴 y=0
  group.position.y = half;

  return group;
}
