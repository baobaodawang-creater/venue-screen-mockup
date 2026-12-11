# Architecture

This describes the code as it exists in this repository. Items marked
"planned" were designed but not built.

## Components

```
frontend/ (Vite + React + TypeScript, Tailwind)
  photo-mode/      upload two images, pick 4 screen corners, show result + QC
  hooks/           useImageEdit: the only client of POST /api/image-edit
  scene/, panels/, store/, templates/, assets/parametric/
                   3D scene editor (react-three-fiber + Zustand), "Beta"

backend/blender_render_service/ (FastAPI)
  main.py          app, CORS, /health
  routes/          /api/image-edit (model chain + quality gate), /api/render (501 stub)
  services/        gemini_image (google-genai call), quality_check (OpenCV/SSIM),
                   doubao_image (stub, not wired)
  models/          Pydantic request/response schemas
  utils/           base64 decode, Pillow probe
```

The backend directory name comes from the original plan (a Blender render
service). In practice the implemented endpoint is image editing; the
Blender route is a stub.

## Photo mode request flow

1. The browser reads the venue photo and the design graphic as base64.
2. The user drags four handles onto the screen in the venue photo
   (`ScreenCornerPicker.tsx`; corners are normalized to [0, 1], order
   TL, TR, BR, BL, with a check that rejects self-intersecting quads).
3. `POST /api/image-edit` with both images, the corners, `screen_type`
   (`led_wall` or `projection`), `model`, an optional free-text addendum and
   a `quality_threshold`.
4. `routes/image_edit.py` builds a model chain: `auto` = flash then pro;
   an explicit model = one attempt; `doubao` = HTTP 503.
5. For each model, `services/gemini_image.py` sends both images plus a
   text prompt (corner coordinates, "keep everything outside the quad
   unchanged", "no added lighting effects", screen-type guidance) and
   extracts the returned image part.
6. `services/quality_check.py` scores the result locally:
   - resolution: width >= 1600 px (20 % weight; 10 if ok, 3 if not)
   - text clarity: Laplacian variance inside the screen's bounding box,
     scaled to 0-10 (40 %)
   - preservation: SSIM between the original photo and the result
     (result downsampled to the photo's size), averaged over pixels
     outside the screen quad, mapped from [-1, 1] to 0-10 (40 %)
7. If `overall_score >= quality_threshold` the result is returned
   immediately; otherwise the next model is tried. If nothing passes, the
   best-scoring candidate is returned with a warning. If every call raises,
   the response has `success: false` and the last error.

There is no database, no queue, no user accounts and no server-side image
storage; results are returned inline as base64.

## 3D scene mode (Beta)

- `store/sceneStore.ts`: Zustand store with objects, selection, camera,
  render settings and a 20-step undo/redo history; `exportSceneJSON()` /
  `loadSceneJSON()` define a JSON wire format (`types.ts`, Y-up, meters).
- `assets/parametric/`: three code-generated objects returning
  `THREE.Group` (400 mm truss, stage deck, LED panel wall).
- `templates/sceneTemplates.ts`: three preset layouts built from those
  objects.
- planned, not built: server-side Blender Cycles rendering of the scene
  JSON (`/api/render` returns 501), AI-generated 3D props, bill-of-materials
  export.

## Design decisions

Numbered as in the original notes; code comments refer to these numbers.
Gaps in the numbering are notes that only concerned the private
development setup.

- **DDR-001 Tailwind v3.** Pinned to `tailwindcss@^3.4`; v4's tooling was
  not settled when the project started.
- **DDR-005 `as MaterialParams` in `updateParams`.** A shallow merge of a
  `Record<string, number | string>` widens to include `undefined` under
  TypeScript 6; the store uses a type assertion. A discriminated union per
  material type would be the proper fix once there are more material types.
- **DDR-006 `google-genai`, not `google-generativeai`.** The older SDK is
  deprecated. The new client supports both API-key and Vertex AI modes with
  the same call (`genai.Client(vertexai=True, project=..., location=...)`).
- **DDR-007 Vertex AI by default for image models.** At the time of
  writing, the AI Studio free tier had an image-generation quota of 0 for
  the Gemini image models, so the default path is Vertex AI with
  `USE_VERTEX_AI=true`; a billed API key works via `USE_VERTEX_AI=false`.
  The 3.x image preview models were served from the `global` location;
  `us-central1` returned 404 for them.
- **DDR-009 SSIM instead of MSE for preservation.** The first version
  resized the original up to the result's size and used MSE. That punished
  2K outputs for interpolation differences and white-balance drift.
  The fix was twofold: downsample the result to the original's size with
  `INTER_AREA`, and score with SSIM (`skimage.metrics.structural_similarity`)
  restricted to the non-screen region. The default threshold was raised from
  7.0 to 7.5 at the same time.

## Known issues

- Preservation scores are compressed: because SSIM's [-1, 1] range is
  mapped linearly to 0-10, a heavily altered room can still score 7+
  (a test in `tests/test_quality_check.py` demonstrates this). Treat the
  score as a ranking signal between candidates.
- Text clarity uses the screen's axis-aligned bounding box, so strongly
  angled screens include background pixels and tend to score lower.
- The prompt asks for 16:9 output (`ImageConfig(aspect_ratio="16:9")`)
  regardless of the venue photo's aspect ratio.
- `npm run lint` reports 3 errors and 6 warnings from the React Hooks
  plugin's newer rules (see README); `npm run build` passes.
