# venue-screen-mockup

A prototype tool for event staging mock-ups. Its main feature takes a photo of
a venue (for example a hotel ballroom with an LED wall), a design graphic
(the key visual meant for that screen) and four corner points marking the
screen, and asks a Gemini image model to composite the graphic onto the
screen so the result looks like a photo of the finished setup. The backend
then scores the output with local OpenCV/SSIM checks and, in `auto` mode,
retries with a stronger model when the score is below a threshold.

The working name in the code and UI is `stage_ai_v2`.

A second, unfinished mode is a small browser-based 3D stage editor
(react-three-fiber) with three parametric objects (truss, stage deck,
LED panel wall) and three preset layouts.

The UI text is in Chinese.

## Status

This is a prototype from April 2026. What the repository shows:

- Photo mode works end to end when a Gemini image model is reachable with
  your own Google Cloud / Gemini credentials. It was deployed once as a
  private demo on a single small VM (nginx in front of the FastAPI
  backend); that deployment and its configuration are not part of this
  repository. A generic example with placeholders is in
  `docs/deploy-example/`.
- The 3D mode is a Beta editor only. Server-side rendering
  (`POST /api/render`) returns HTTP 501. The alternative image provider
  (`model: "doubao"`) returns HTTP 503. AI-generated 3D props and a
  bill-of-materials export were planned and not built.
- There are no user accounts, no persistence and no rate limiting or cost
  controls.

## How it works

```
browser (Vite + React)                       FastAPI backend
------------------------------               -----------------------------------
upload venue photo + design   ── base64 ──▶  POST /api/image-edit
drag 4 corners on the screen                   model chain: auto = flash → pro
choose LED wall / projection                   ├─ google-genai call (Vertex AI or API key)
                                               ├─ local QC: resolution, Laplacian
                                               │  sharpness in the screen, SSIM outside it
show result + scores          ◀── base64 ──    └─ return first result over threshold,
re-run with an extra instruction                  else best candidate + warning
```

More detail, including the design decisions referenced in code comments
(DDR-xxx), is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requirements

- Python 3.12 (the tests were run with 3.12)
- Node.js 20.19+ and npm (checked with Node 26 / npm 11)
- To actually generate images: a Google Cloud project with Vertex AI enabled
  and Application Default Credentials, or a billed Gemini API key. None are
  included. Without them the app runs, and image requests fail with a clear
  "No credentials" error.

## Backend

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r backend/blender_render_service/requirements-dev.txt

# tests (no network, no credentials needed)
pytest

# run the API
cd backend/blender_render_service
cp .env.example .env        # then fill in your own project id or key
uvicorn main:app --port 8001
```

## Frontend

```bash
cd frontend
npm ci
npm test                    # vitest: scene store
npm run build               # tsc -b && vite build
npm run dev                 # http://127.0.0.1:5173, proxies /api to 127.0.0.1:8001
```

## Tests

- `tests/` (pytest, 35 tests): request validation, base64/image helpers,
  the quality checker, prompt building, the Gemini service with a fake
  client, and the HTTP routes including the flash → pro escalation logic.
  The model call is always replaced; `tests/conftest.py` also removes cloud
  credentials from the environment and disables the real `genai.Client`, so
  no test can reach Google.
- All test images are generated in code (`tests/synthetic.py`: flat colour
  blocks, stripes, a checkerboard and a dark rectangle as the "screen").
  No photographs are included in this repository.
- `frontend/src/store/__tests__/sceneStore.test.ts` (vitest, 15 tests):
  scene store add/update/undo/redo/export behaviour.
- `tools/smoke_image_edit.py` is a manual end-to-end check against a
  running backend. It calls the real model and needs your credentials, so
  it is not part of the automated tests.

## Known limitations

- `npm run lint` currently reports 3 errors and 6 warnings, all from
  `eslint-plugin-react-hooks` v7 rules (a `setState` inside an effect, a
  non-simple `useMemo` dependency, a mixed component/helper export).
  The build and the tests pass; these were left as found.
- The production bundle is a single ~1.1 MB chunk (three.js included);
  Vite warns about chunk size.
- The quality scores are heuristics. The preservation score is compressed
  (a heavily changed room can still score above 7/10), and the text
  clarity check uses the screen's bounding box, which penalises angled
  shots. See docs/ARCHITECTURE.md.
- Output aspect ratio is fixed at 16:9 in the model request.
- CORS allows local Vite ports and `*.ngrok*` origins, which were used for
  temporary demos. Tighten `main.py` before exposing the API.
- The backend folder is still called `blender_render_service` after the
  original plan, although the implemented endpoint is image editing.

## What was removed for the public version

This repository was extracted from a private working setup. Not included:
deployment scripts and server configuration, cloud project identifiers and
credential locations, demo and test photographs and generated result
images, design graphics, competitor notes, internal task lists and
progress logs, Windows helper scripts for the original workstation
(GPU/Blender checks, demo tunnel launcher, sync scripts), and screenshot
capture scripts. The Git history is not included.

Built with AI coding agents in the loop; design, review and acceptance by
the author.

## License

MIT, see [LICENSE](LICENSE).
