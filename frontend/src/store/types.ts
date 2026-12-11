// Shared types for sceneStore. Also the source of truth for the
// frontend↔backend wire format (see SceneJSON below — the planned
// server-side renderer would read this; it is not implemented).

export type MaterialType = "truss400" | "ledPanel" | "stageBase";

export type Vec3 = [number, number, number];

export interface Transform {
  position: Vec3;
  // Euler angles, XYZ order, radians (Three.js default).
  rotation: Vec3;
  scale: Vec3;
}

// Per-material params. Phase 1 is loose Record; Phase 2 can tighten to a
// discriminated union if it pays for itself.
export type MaterialParams = Record<string, number | string>;

export interface SceneObject {
  id: string;
  type: MaterialType;
  params: MaterialParams;
  transform: Transform;
}

export interface MaterialDef {
  id: MaterialType;
  displayName: string;
  category: "A" | "B" | "C";
  defaultParams: MaterialParams;
  // Optional spawn pose. Useful so a 3m-tall truss doesn't appear inside the floor.
  defaultTransform?: Partial<Transform>;
}

export interface CameraState {
  position: Vec3;
  target: Vec3;
  fov: number; // degrees
}

export type RenderQuality = "draft" | "preview" | "final";

export interface RenderConfig {
  quality: RenderQuality;
  outputSize: [number, number]; // [width, height] pixels
}

// History snapshot — only fields that should round-trip on undo/redo.
// Camera and render config are deliberately excluded.
export interface SceneSnapshot {
  objects: SceneObject[];
  selectedId: string | null;
}

// Wire format intended for a server-side (Blender) renderer. That renderer
// is not implemented; /api/render currently returns 501.
// All metadata fields are explicit so the Blender side never has to guess.
export interface SceneJSON {
  version: "0.1";
  units: "meters";
  upAxis: "Y"; // Three.js convention. Blender script must convert to Z-up.
  rotationOrder: "XYZ";
  rotationUnit: "radians";
  fovUnit: "degrees";
  objects: SceneObject[];
  camera: CameraState;
  render: RenderConfig;
}
