"""Objective image-edit QC. OpenCV + SSIM; no LLM roundtrip.

Scoring rationale:
- resolution:   hard gate, 20% weight. Below min_width → bias overall down.
- text_clarity: Laplacian variance inside the screen quad. Blurry text
                usually means Gemini re-rendered at too-low resolution.
- preservation: SSIM between the scene photo and the result (result
                downsampled to the scene's size), averaged over the
                *non-screen* region only. Flags the "AI changed stuff
                outside the quad" failure mode.

An earlier version used MSE; it over-penalised white-balance drift and
resize artifacts, so it was replaced with SSIM (see DDR-009).
"""
from __future__ import annotations

import base64
import io
from typing import Iterable

import cv2
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim


def _decode_b64(b64: str) -> np.ndarray:
    """base64 → cv2 BGR array."""
    if b64.startswith("data:"):
        _, b64 = b64.split(",", 1)
    img_pil = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
    return cv2.cvtColor(np.array(img_pil), cv2.COLOR_RGB2BGR)


def _corners_to_pts(corners: Iterable[dict], w: int, h: int) -> np.ndarray:
    return np.array([[c["x"] * w, c["y"] * h] for c in corners], dtype=np.int32)


def _check_resolution(img: np.ndarray, min_width: int) -> tuple[bool, str]:
    h, w = img.shape[:2]
    if w < min_width:
        return False, f"resolution {w}x{h} below threshold {min_width}"
    return True, ""


def _measure_text_clarity(img: np.ndarray, corners: Iterable[dict]) -> float:
    h, w = img.shape[:2]
    pts = _corners_to_pts(corners, w, h)
    x, y, rw, rh = cv2.boundingRect(pts)
    screen = img[y:y + rh, x:x + rw]
    if screen.size == 0:
        return 0.0
    gray = cv2.cvtColor(screen, cv2.COLOR_BGR2GRAY)
    # Laplacian variance — a standard blur/sharpness proxy. Tuned so
    # that ~500 = crisp (Pro 2K output), ~100 = borderline, <50 = blurry.
    lap_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    return float(min(10.0, lap_var / 50.0))


def _measure_preservation(
    original: np.ndarray, result: np.ndarray, corners: Iterable[dict]
) -> float:
    """Non-screen-region preservation, measured in ORIGINAL resolution.

    DDR-009 (2026-04-18): the previous direction (resize original UP to
    result dims) poisoned Pro 2K outputs — bilinear upscaling of a
    1920x1080 input to 2752x1536 introduces enough per-pixel difference
    that MSE flagged even visually-perfect composites as "re-rendered".

    Fix: downsample the RESULT to the original's dims with INTER_AREA
    (the correct interp for downscaling — averages source pixels, no
    ringing). Now a faithful composite scores high regardless of whether
    Pro output was 1K or 2K.
    """
    h_orig, w_orig = original.shape[:2]
    h_res, w_res = result.shape[:2]

    if (w_res, h_res) != (w_orig, h_orig):
        result_aligned = cv2.resize(
            result, (w_orig, h_orig), interpolation=cv2.INTER_AREA
        )
    else:
        result_aligned = result

    pts = _corners_to_pts(corners, w_orig, h_orig)
    mask = np.full((h_orig, w_orig), 255, dtype=np.uint8)
    cv2.fillPoly(mask, [pts], 0)  # inside the quad = 0, outside = 255

    orig_gray = cv2.cvtColor(original, cv2.COLOR_BGR2GRAY)
    res_gray = cv2.cvtColor(result_aligned, cv2.COLOR_BGR2GRAY)

    # SSIM on the whole frame, then re-weight by the non-screen mask.
    # Rationale: SSIM tolerates brightness/contrast/resize artifacts in a
    # structurally meaningful way. Raw MSE was flagging WB drift + fill
    # of transparent edges as "re-render". scikit-image returns a per-pixel
    # similarity map via full=True; we average that inside the non-screen
    # region only.
    _, ssim_map = ssim(orig_gray, res_gray, data_range=255, full=True)
    non_screen = mask == 255
    if not non_screen.any():
        return 10.0
    mean_ssim = float(ssim_map[non_screen].mean())
    # mean_ssim is [-1, 1]; map perfectly-identical=1 to 10, worst=-1 to 0.
    return float(max(0.0, min(10.0, (mean_ssim + 1.0) * 5.0)))


def evaluate_quality(
    original_scene_b64: str,
    result_b64: str,
    corners: Iterable[dict],
    min_width: int = 1600,
) -> dict:
    """Main entry. `corners` is a list of {"x":..,"y":..} dicts."""
    warnings: list[str] = []
    original_img = _decode_b64(original_scene_b64)
    result_img = _decode_b64(result_b64)

    res_ok, res_msg = _check_resolution(result_img, min_width)
    if not res_ok:
        warnings.append(res_msg)

    text_score = _measure_text_clarity(result_img, corners)
    preserve_score = _measure_preservation(original_img, result_img, corners)

    # 20% resolution / 40% text / 40% preservation
    overall = (
        (10.0 if res_ok else 3.0) * 0.2
        + text_score * 0.4
        + preserve_score * 0.4
    )

    return {
        "resolution_ok": res_ok,
        "text_clarity_score": round(text_score, 2),
        "preservation_score": round(preserve_score, 2),
        "overall_score": round(overall, 2),
        "warnings": warnings,
    }
