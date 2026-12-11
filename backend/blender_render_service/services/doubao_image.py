"""Doubao (豆包) image-editing 4.0 — backup path, not yet wired.

Reason this is a stub: the prototype was validated with Gemini first. If Gemini
output quality or availability proves inadequate, flesh this out using
Volcengine ARK API. The request/response shape of image_edit_models.py
should remain identical from the route's perspective.
"""
from __future__ import annotations

from typing import List, Optional

from models.image_edit_models import Corner


def edit_image_with_doubao(
    scene_base64: str,
    design_base64: str,
    corners: List[Corner],
    extra_prompt: Optional[str] = None,
) -> dict:
    raise NotImplementedError(
        "Doubao image-edit 4.0 integration pending — use gemini-nano-banana for now."
    )
