"""Manual end-to-end smoke test for POST /api/image-edit against a running
backend. This DOES call the configured cloud image model, so it needs your
own credentials in backend/blender_render_service/.env and may cost money.

Usage:
    python tools/smoke_image_edit.py                      # synthetic images
    python tools/smoke_image_edit.py scene.jpg design.jpg \\
        --corners 0.25,0.15,0.75,0.15,0.75,0.60,0.25,0.60

Corners are normalized (0-1) x,y pairs in the order TL, TR, BR, BL.
Without image arguments it sends the synthetic scene/design from
tests/synthetic.py. The backend URL defaults to http://127.0.0.1:8001
(override with STAGE_AI_BACKEND). Output goes to ./out/.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))

BACKEND = os.getenv("STAGE_AI_BACKEND", "http://127.0.0.1:8001")


def _parse_corners(s: str) -> list[dict]:
    v = [float(x) for x in s.split(",")]
    if len(v) != 8:
        raise argparse.ArgumentTypeError("need 8 numbers: x,y for TL,TR,BR,BL")
    return [{"x": v[i], "y": v[i + 1]} for i in range(0, 8, 2)]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("scene", nargs="?")
    ap.add_argument("design", nargs="?")
    ap.add_argument("--corners", type=_parse_corners)
    ap.add_argument("--model", default=os.getenv("STAGE_AI_MODEL", "auto"))
    ap.add_argument("--screen-type", default="led_wall", choices=["led_wall", "projection"])
    args = ap.parse_args()

    if args.scene and args.design:
        scene_b64 = base64.b64encode(Path(args.scene).read_bytes()).decode("ascii")
        design_b64 = base64.b64encode(Path(args.design).read_bytes()).decode("ascii")
        if not args.corners:
            ap.error("--corners is required with your own images")
        corners = args.corners
    else:
        from synthetic import SCREEN_CORNERS, make_design, make_scene, to_b64

        scene_b64 = to_b64(make_scene(), ".jpg")
        design_b64 = to_b64(make_design(), ".jpg")
        corners = args.corners or SCREEN_CORNERS

    payload = {
        "scene_image_base64": scene_b64,
        "design_image_base64": design_b64,
        "corners": corners,
        "model": args.model,
        "screen_type": args.screen_type,
    }
    print(f"POST {BACKEND}/api/image-edit  model={args.model}  corners={json.dumps(corners)}")
    t0 = time.time()
    try:
        resp = requests.post(f"{BACKEND}/api/image-edit", json=payload, timeout=300)
    except requests.exceptions.ConnectionError as e:
        print(f"connection failed: {e}")
        return 3
    print(f"HTTP {resp.status_code}  (wall {time.time() - t0:.1f}s)")
    data = resp.json()
    if not data.get("success"):
        print(f"FAIL: {data.get('error') or data}")
        return 5

    out_dir = ROOT / "out"
    out_dir.mkdir(exist_ok=True)
    out_path = out_dir / "image_edit_smoke.png"
    out_path.write_bytes(base64.b64decode(data["result_image_base64"]))
    print(f"OK  model={data['model_used']}  elapsed={data['elapsed_seconds']:.1f}s  retries={data.get('retry_count', 0)}")
    print(f"    quality: {json.dumps(data.get('quality'))}")
    print(f"    output:  {out_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
