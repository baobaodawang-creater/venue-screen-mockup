"""Small helpers for the image-edit pipeline.

Currently just base64 decoding and a Pillow probe. Perspective warp,
quad cropping, etc. can land here later if we decide to do client-side
warping before sending to Gemini.
"""
from __future__ import annotations

import base64
import io
from typing import Tuple

from PIL import Image


def decode_b64_to_bytes(b64: str) -> bytes:
    """Strip data: prefix if present, decode to raw bytes."""
    if b64.startswith("data:"):
        # e.g. 'data:image/jpeg;base64,XXXXX'
        _, payload = b64.split(",", 1)
        return base64.b64decode(payload)
    return base64.b64decode(b64)


def probe_image(img_bytes: bytes) -> Tuple[int, int, str]:
    """Return (width, height, mime) — used to sanity-check uploaded bytes."""
    with Image.open(io.BytesIO(img_bytes)) as im:
        fmt = (im.format or "").lower()
        mime = f"image/{'jpeg' if fmt == 'jpeg' else fmt or 'octet-stream'}"
        return im.width, im.height, mime
