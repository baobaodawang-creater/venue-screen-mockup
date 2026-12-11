import { beforeEach, describe, expect, it } from "vitest";
import { useSceneStore } from "../sceneStore";
import type { Transform } from "../types";

const reset = () =>
  useSceneStore.setState({
    objects: [],
    selectedId: null,
    past: [],
    future: [],
    camera: { position: [8, 6, 8], target: [0, 1, 0], fov: 50 },
    render: { quality: "preview", outputSize: [1920, 1080] },
  });

describe("sceneStore", () => {
  beforeEach(reset);

  it("ships material library with 3 entries", () => {
    const lib = useSceneStore.getState().materialLibrary;
    expect(lib.length).toBe(3);
    expect(lib.map((m) => m.id).sort()).toEqual(["ledPanel", "stageBase", "truss400"]);
  });

  it("addObject creates an instance and selects it", () => {
    const id = useSceneStore.getState().addObject("stageBase");
    const s = useSceneStore.getState();
    expect(s.objects.length).toBe(1);
    expect(s.objects[0].type).toBe("stageBase");
    expect(s.objects[0].params).toEqual({ width: 6, depth: 3, height: 0.6 });
    expect(s.selectedId).toBe(id);
  });

  it("addObject applies defaultTransform from material def", () => {
    useSceneStore.getState().addObject("truss400");
    expect(useSceneStore.getState().objects[0].transform.position).toEqual([0, 3, 0]);
  });

  it("updateTransform replaces transform", () => {
    const id = useSceneStore.getState().addObject("truss400");
    const next: Transform = {
      position: [1, 2, 3],
      rotation: [0, Math.PI / 4, 0],
      scale: [1, 1, 1],
    };
    useSceneStore.getState().updateTransform(id, next);
    expect(useSceneStore.getState().objects[0].transform).toEqual(next);
  });

  it("updateParams shallow-merges params", () => {
    const id = useSceneStore.getState().addObject("ledPanel");
    useSceneStore.getState().updateParams(id, { cols: 10 });
    const params = useSceneStore.getState().objects[0].params;
    expect(params.cols).toBe(10);
    expect(params.rows).toBe(4); // unchanged
    expect(params.pitch).toBe("P3"); // unchanged
  });

  it("undo reverts last mutation", () => {
    const { addObject, undo } = useSceneStore.getState();
    addObject("stageBase");
    addObject("truss400");
    expect(useSceneStore.getState().objects.length).toBe(2);
    undo();
    expect(useSceneStore.getState().objects.length).toBe(1);
  });

  it("redo replays undone mutation", () => {
    const { addObject, undo, redo } = useSceneStore.getState();
    addObject("stageBase");
    undo();
    expect(useSceneStore.getState().objects.length).toBe(0);
    redo();
    expect(useSceneStore.getState().objects.length).toBe(1);
  });

  it("new mutation clears redo stack", () => {
    const { addObject, undo } = useSceneStore.getState();
    addObject("stageBase");
    undo();
    addObject("truss400");
    expect(useSceneStore.getState().future.length).toBe(0);
  });

  it("history capped at 20 steps", () => {
    const { addObject } = useSceneStore.getState();
    for (let i = 0; i < 25; i++) addObject("stageBase");
    expect(useSceneStore.getState().past.length).toBe(20);
  });

  it("removeObject deselects when removing selected", () => {
    const id = useSceneStore.getState().addObject("stageBase");
    useSceneStore.getState().removeObject(id);
    expect(useSceneStore.getState().selectedId).toBeNull();
    expect(useSceneStore.getState().objects.length).toBe(0);
  });

  it("setCamera and select do NOT push history", () => {
    const baseline = useSceneStore.getState().past.length;
    useSceneStore.getState().setCamera({ position: [1, 1, 1], target: [0, 0, 0], fov: 60 });
    useSceneStore.getState().select(null);
    expect(useSceneStore.getState().past.length).toBe(baseline);
  });

  it("exportSceneJSON returns wire format with required metadata", () => {
    const { addObject, exportSceneJSON } = useSceneStore.getState();
    addObject("stageBase");
    addObject("truss400");
    addObject("ledPanel");
    const json = exportSceneJSON();
    expect(json.version).toBe("0.1");
    expect(json.units).toBe("meters");
    expect(json.upAxis).toBe("Y");
    expect(json.rotationOrder).toBe("XYZ");
    expect(json.rotationUnit).toBe("radians");
    expect(json.fovUnit).toBe("degrees");
    expect(json.objects.length).toBe(3);
    expect(json.objects.map((o) => o.type).sort()).toEqual(["ledPanel", "stageBase", "truss400"]);
    expect(json.camera.fov).toBeGreaterThan(0);
    expect(json.render.quality).toBe("preview");
  });

  it("exportSceneJSON deep-copies (mutating result does not affect store)", () => {
    useSceneStore.getState().addObject("stageBase");
    const json = useSceneStore.getState().exportSceneJSON();
    json.objects[0].transform.position[0] = 999;
    expect(useSceneStore.getState().objects[0].transform.position[0]).toBe(0);
  });

  it("loadSceneJSON replaces state and clears history", () => {
    const { addObject, exportSceneJSON, loadSceneJSON, undo } = useSceneStore.getState();
    addObject("stageBase");
    const saved = exportSceneJSON();
    addObject("truss400");
    addObject("ledPanel");
    loadSceneJSON(saved);
    expect(useSceneStore.getState().objects.length).toBe(1);
    expect(useSceneStore.getState().past.length).toBe(0);
    expect(useSceneStore.getState().future.length).toBe(0);
    undo(); // no-op
    expect(useSceneStore.getState().objects.length).toBe(1);
  });

  it("clear removes all objects and is undoable", () => {
    const { addObject, clear, undo } = useSceneStore.getState();
    addObject("stageBase");
    addObject("truss400");
    clear();
    expect(useSceneStore.getState().objects.length).toBe(0);
    undo();
    expect(useSceneStore.getState().objects.length).toBe(2);
  });
});
