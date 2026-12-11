"""Synthetic test images generated in code (no photos are shipped).

- make_scene():  a flat "room" (gradient wall, striped floor, a few boxes)
                 with a dark rectangle standing in for an LED wall.
- make_design(): a "design graphic" made of colour blocks, a checkerboard
                 and line patterns, so it has sharp edges to measure.
- composite():   a local, deterministic stand-in for what the image model is
                 asked to do: perspective-warp the design into the screen quad.
"""
from __future__ import annotations

import base64

import cv2
import numpy as np

# Screen quad used throughout the tests, normalized TL, TR, BR, BL.
SCREEN_CORNERS = [
    {"x": 0.25, "y": 0.15},
    {"x": 0.75, "y": 0.15},
    {"x": 0.75, "y": 0.60},
    {"x": 0.25, "y": 0.60},
]


def make_scene(w: int = 1920, h: int = 1080, seed: int = 0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    img = np.zeros((h, w, 3), dtype=np.uint8)
    # Wall: vertical gradient.
    wall_h = int(h * 0.7)
    for y in range(wall_h):
        v = 90 + int(60 * y / wall_h)
        img[y, :] = (v, v - 10, v - 25)
    # Floor: stripes.
    for y in range(wall_h, h):
        img[y, :] = (60, 70, 80) if (y // 12) % 2 else (75, 85, 95)
    # Some furniture-like boxes and a doorway.
    cv2.rectangle(img, (int(w * 0.05), int(h * 0.30)), (int(w * 0.15), int(h * 0.70)), (40, 60, 90), -1)
    cv2.rectangle(img, (int(w * 0.82), int(h * 0.55)), (int(w * 0.95), int(h * 0.85)), (30, 30, 120), -1)
    cv2.rectangle(img, (int(w * 0.30), int(h * 0.75)), (int(w * 0.70), int(h * 0.82)), (140, 90, 40), -1)
    # Dark screen panel.
    x0, y0 = int(w * 0.25), int(h * 0.15)
    x1, y1 = int(w * 0.75), int(h * 0.60)
    cv2.rectangle(img, (x0, y0), (x1, y1), (20, 20, 22), -1)
    # Mild sensor-like noise so SSIM has texture to work with.
    noise = rng.integers(-4, 5, size=img.shape, dtype=np.int16)
    return np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)


def make_design(w: int = 1600, h: int = 900) -> np.ndarray:
    img = np.zeros((h, w, 3), dtype=np.uint8)
    img[:] = (160, 60, 20)  # blue-ish background (BGR)
    # Checkerboard block = lots of hard edges.
    cell = 40
    for yy in range(0, h // 2, cell):
        for xx in range(0, w // 2, cell):
            if (yy // cell + xx // cell) % 2 == 0:
                img[yy + h // 4: yy + h // 4 + cell, xx + w // 4: xx + w // 4 + cell] = (255, 255, 255)
    # Coloured bars and thin lines.
    cv2.rectangle(img, (40, 40), (w // 5, h // 6), (0, 200, 255), -1)
    for i in range(0, w, 16):
        cv2.line(img, (i, h - 80), (i, h - 20), (255, 255, 255), 2)
    cv2.putText(img, "SAMPLE 2026", (w // 4, h // 6), cv2.FONT_HERSHEY_SIMPLEX, 3, (255, 255, 255), 6)
    return img


def composite(scene: np.ndarray, design: np.ndarray, corners=SCREEN_CORNERS) -> np.ndarray:
    h, w = scene.shape[:2]
    dh, dw = design.shape[:2]
    src = np.float32([[0, 0], [dw, 0], [dw, dh], [0, dh]])
    dst = np.float32([[c["x"] * w, c["y"] * h] for c in corners])
    m = cv2.getPerspectiveTransform(src, dst)
    warped = cv2.warpPerspective(design, m, (w, h))
    mask = np.zeros((h, w), dtype=np.uint8)
    cv2.fillPoly(mask, [dst.astype(np.int32)], 255)
    out = scene.copy()
    out[mask == 255] = warped[mask == 255]
    return out


def to_b64(img: np.ndarray, ext: str = ".png") -> str:
    ok, buf = cv2.imencode(ext, img)
    assert ok
    return base64.b64encode(buf.tobytes()).decode("ascii")
