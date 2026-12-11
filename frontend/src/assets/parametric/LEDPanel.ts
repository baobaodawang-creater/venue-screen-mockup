import * as THREE from 'three';

const CELL = 0.5; // 单元 500×500 mm

/**
 * LED 屏单元拼接：正视图为 cols×rows 格，整体厚度约 80mm；emissive 模拟点亮。
 */
export type LEDPanelParams = {
  /** 横向单元数 */
  cols?: number;
  /** 纵向单元数 */
  rows?: number;
  /** P3 / P4（影响发光强度档位，Phase 1 仅占位差异） */
  pitch?: 'P3' | 'P4';
  /** emissive / diffuse 主色 */
  color?: string;
};

export function LEDPanel(params: LEDPanelParams = {}): THREE.Group {
  const cols = Math.max(1, Math.floor(params.cols ?? 4));
  const rows = Math.max(1, Math.floor(params.rows ?? 3));
  const pitch = params.pitch ?? 'P3';
  const base = params.color ?? '#1a3a8a';

  const group = new THREE.Group();
  group.name = 'LEDPanel';

  const width = cols * CELL;
  const height = rows * CELL;
  const depth = 0.08;

  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({
      color: base,
      emissive: new THREE.Color(base),
      emissiveIntensity: pitch === 'P4' ? 1.15 : 1.45,
      roughness: 0.35,
      metalness: 0.15,
    }),
  );
  panel.castShadow = true;
  panel.receiveShadow = true;
  group.add(panel);

  const gridPlane = new THREE.PlaneGeometry(width * 0.998, height * 0.998, cols, rows);
  const wire = new THREE.WireframeGeometry(gridPlane);
  const lines = new THREE.LineSegments(
    wire,
    new THREE.LineBasicMaterial({ color: 0x030610, transparent: true, opacity: 0.28 }),
  );
  lines.position.z = depth / 2 + 0.002;
  group.add(lines);

  return group;
}
