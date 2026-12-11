import { create } from "zustand";
import type {
  CameraState,
  MaterialDef,
  MaterialParams,
  MaterialType,
  RenderConfig,
  RenderQuality,
  SceneJSON,
  SceneObject,
  SceneSnapshot,
  Transform,
} from "./types";

// ---------- Constants ----------

// Per-material defaults. Param shapes here are the contract for the parametric
// generators
// — the geometry function in frontend/src/assets/parametric/*.ts MUST accept
// exactly these keys.
const MATERIAL_LIBRARY: MaterialDef[] = [
  {
    id: "stageBase",
    displayName: "舞台底座",
    category: "A",
    defaultParams: { width: 6, depth: 3, height: 0.6 },
  },
  {
    id: "truss400",
    displayName: "400mm 雷亚架",
    category: "A",
    defaultParams: { length: 4, segments: 4, color: "#888888" },
    defaultTransform: { position: [0, 3, 0] },
  },
  {
    id: "ledPanel",
    displayName: "LED 屏 (P3)",
    category: "A",
    defaultParams: { cols: 6, rows: 4, pitch: "P3" },
    defaultTransform: { position: [0, 1.8, -1.5] },
  },
];

const HISTORY_LIMIT = 20;

const DEFAULT_TRANSFORM: Transform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
};

const DEFAULT_CAMERA: CameraState = {
  position: [0, 4, 14],
  target: [0, 2, -1],
  fov: 50,
};

const DEFAULT_RENDER: RenderConfig = {
  quality: "preview",
  outputSize: [1920, 1080],
};

// ---------- Store shape ----------

interface State {
  objects: SceneObject[];
  selectedId: string | null;
  materialLibrary: MaterialDef[];
  camera: CameraState;
  render: RenderConfig;
  past: SceneSnapshot[];
  future: SceneSnapshot[];
}

interface Actions {
  /** Add a material instance. Returns the new object's id. Auto-selects it. Pushes history. */
  addObject: (materialId: MaterialType, overrides?: Partial<Pick<SceneObject, "params" | "transform">>) => string;
  /** Remove by id. No-op if id not found. Pushes history. Deselects if selected. */
  removeObject: (id: string) => void;
  /** Replace transform on an object. Whole-object setter (not partial) to avoid merge bugs from gizmo drags. */
  updateTransform: (id: string, transform: Transform) => void;
  /** Patch params on an object (shallow merge). Pushes history. */
  updateParams: (id: string, params: Partial<MaterialParams>) => void;
  /** Set selected id. Pass null to deselect. Does NOT push history. */
  select: (id: string | null) => void;
  /** Persist OrbitControls camera. Does NOT push history (would explode on every drag frame). */
  setCamera: (camera: CameraState) => void;
  setRenderQuality: (quality: RenderQuality) => void;
  setOutputSize: (size: [number, number]) => void;
  /** Undo last scene mutation. 20-step depth. */
  undo: () => void;
  /** Redo last undone mutation. Cleared by any new mutation. */
  redo: () => void;
  /** Remove all objects. Pushes history. */
  clear: () => void;
  /** Serialize scene to the backend wire format (SceneJSON in types.ts). */
  exportSceneJSON: () => SceneJSON;
  /** Replace state from wire format. Clears history. */
  loadSceneJSON: (json: SceneJSON) => void;
}

// ---------- Helpers ----------

function snapshot(s: State): SceneSnapshot {
  // structuredClone deep-copies nested params/transform.
  return { objects: structuredClone(s.objects), selectedId: s.selectedId };
}

function pushHistory(s: State, mutator: (next: State) => Partial<State>): Partial<State> {
  const past = [...s.past, snapshot(s)];
  if (past.length > HISTORY_LIMIT) past.shift();
  return { ...mutator(s), past, future: [] };
}

// ---------- Store ----------

export const useSceneStore = create<State & Actions>()((set, get) => ({
  objects: [],
  selectedId: null,
  materialLibrary: MATERIAL_LIBRARY,
  camera: DEFAULT_CAMERA,
  render: DEFAULT_RENDER,
  past: [],
  future: [],

  addObject(materialId, overrides) {
    const def = MATERIAL_LIBRARY.find((m) => m.id === materialId);
    if (!def) throw new Error(`Unknown material: ${materialId}`);
    const id = crypto.randomUUID();
    const obj: SceneObject = {
      id,
      type: materialId,
      params: { ...def.defaultParams, ...overrides?.params },
      transform: {
        ...DEFAULT_TRANSFORM,
        ...def.defaultTransform,
        ...overrides?.transform,
      },
    };
    set((s) => pushHistory(s, () => ({ objects: [...s.objects, obj], selectedId: id })));
    return id;
  },

  removeObject(id) {
    set((s) => {
      if (!s.objects.some((o) => o.id === id)) return {};
      return pushHistory(s, () => ({
        objects: s.objects.filter((o) => o.id !== id),
        selectedId: s.selectedId === id ? null : s.selectedId,
      }));
    });
  },

  updateTransform(id, transform) {
    set((s) => {
      const idx = s.objects.findIndex((o) => o.id === id);
      if (idx === -1) return {};
      const objects = [...s.objects];
      objects[idx] = { ...objects[idx], transform };
      return pushHistory(s, () => ({ objects }));
    });
  },

  updateParams(id, params) {
    set((s) => {
      const idx = s.objects.findIndex((o) => o.id === id);
      if (idx === -1) return {};
      const objects = [...s.objects];
      objects[idx] = {
        ...objects[idx],
        params: { ...objects[idx].params, ...params } as MaterialParams,
      };
      return pushHistory(s, () => ({ objects }));
    });
  },

  select(id) {
    set({ selectedId: id });
  },

  setCamera(camera) {
    set({ camera });
  },

  setRenderQuality(quality) {
    set((s) => ({ render: { ...s.render, quality } }));
  },

  setOutputSize(size) {
    set((s) => ({ render: { ...s.render, outputSize: size } }));
  },

  undo() {
    set((s) => {
      if (s.past.length === 0) return {};
      const prev = s.past[s.past.length - 1];
      return {
        objects: prev.objects,
        selectedId: prev.selectedId,
        past: s.past.slice(0, -1),
        future: [...s.future, snapshot(s)],
      };
    });
  },

  redo() {
    set((s) => {
      if (s.future.length === 0) return {};
      const next = s.future[s.future.length - 1];
      return {
        objects: next.objects,
        selectedId: next.selectedId,
        past: [...s.past, snapshot(s)],
        future: s.future.slice(0, -1),
      };
    });
  },

  clear() {
    set((s) => {
      if (s.objects.length === 0) return {};
      return pushHistory(s, () => ({ objects: [], selectedId: null }));
    });
  },

  exportSceneJSON() {
    const s = get();
    return {
      version: "0.1",
      units: "meters",
      upAxis: "Y",
      rotationOrder: "XYZ",
      rotationUnit: "radians",
      fovUnit: "degrees",
      objects: structuredClone(s.objects),
      camera: { ...s.camera },
      render: { ...s.render },
    };
  },

  loadSceneJSON(json) {
    set({
      objects: structuredClone(json.objects),
      selectedId: null,
      camera: { ...json.camera },
      render: { ...json.render },
      past: [],
      future: [],
    });
  },
}));
