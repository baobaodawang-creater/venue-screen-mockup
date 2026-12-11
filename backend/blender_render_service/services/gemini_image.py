"""Gemini 2.5/3 Image composite call (Vertex AI / AI Studio).

SDK: google-genai (unified, see DDR-006).
Auth: Vertex AI by default (DDR-007), AI Studio key as fallback via
      USE_VERTEX_AI env toggle.
Region: Vertex uses GOOGLE_CLOUD_LOCATION (default 'global').

Model aliasing: routes pass short tokens ("gemini-flash" / "gemini-pro"),
this module resolves them to full Vertex IDs. Route-level retries/chain
replaces an earlier in-service PRIMARY→FALLBACK loop.
"""
from __future__ import annotations

import base64
import logging
import os
import time
from typing import List, Optional

from google import genai
from google.genai import types

from models.image_edit_models import Corner, ScreenType
from utils.image_utils import decode_b64_to_bytes, probe_image

logger = logging.getLogger(__name__)

# Short alias → real Vertex publisher model id.
MODEL_ALIAS = {
    "gemini-flash": "gemini-3.1-flash-image-preview",
    "gemini-pro": "gemini-3-pro-image-preview",
}


def _screen_type_guidance(st: ScreenType) -> str:
    if st == ScreenType.LED_WALL:
        return """
SCREEN TYPE: LED video wall (active emissive display).
- The design should appear bright and self-illuminated; LEDs emit light.
- Colors vibrant, saturated, but NOT over-boosted.
- Emission should create a soft color bleed onto nearby surfaces (stage floor in front, podium edge, side frames), subtle — not dramatic.
"""
    return """
SCREEN TYPE: Projection screen (passive reflective surface).
- The design should look projected: slightly softer contrast than LED.
- Ambient room light slightly washes out the image edges.
- NO emission glow. The surface reflects light, it does not emit. Preserve any room shadow cast onto the screen.
"""


def build_edit_prompt(
    corners: List[Corner],
    screen_type: ScreenType = ScreenType.LED_WALL,
    extra: Optional[str] = None,
) -> str:
    """Prompt framed as 'pixel-preserving inpaint into a quad'."""
    corner_str = ", ".join(f"({c.x:.3f}, {c.y:.3f})" for c in corners)

    base = f"""You are editing a photograph of a real event venue (hotel ballroom, conference room).

There are TWO images in this request:
1. FIRST image — the VENUE PHOTO. It contains a large LED or projection screen.
2. SECOND image — the DESIGN GRAPHIC to display on that screen.

TASK:
Composite the design graphic onto the screen in the venue photo, producing a photorealistic result that looks as if the screen were actually displaying the graphic during the event.

SCREEN LOCATION:
The screen's four corners in the VENUE PHOTO are at normalized coordinates (origin top-left, axes in [0, 1]):
top-left, top-right, bottom-right, bottom-left = {corner_str}

HARD REQUIREMENTS:
1. The text, logos, and fine details of the DESIGN GRAPHIC must remain pixel-perfect and fully legible. Do NOT regenerate, re-render, re-stylize, or re-letter the design. Treat it as sacred content to be perspective-warped into the quad.
2. Perspective must match the screen in the venue photo exactly. If the screen is tilted, the design tilts the same way.
3. Match the composited screen's look to the screen type (see below).
4. EVERYTHING else in the venue photo must stay completely unchanged — walls, carpet, furniture, decorations, door frames, lighting fixtures, people. Same camera, same exposure, same white balance.
5. Output image must be the same aspect ratio and resolution as the VENUE PHOTO.

CRITICAL CONSTRAINT — NO ADDED LIGHTING EFFECTS:
Do NOT add any lighting effects that are not in the original photo. This includes: spotlight beams from above, volumetric light shafts, glowing auras around the screen, cinematic lighting, god rays, or any dramatic illumination. The ONLY acceptable light change is a soft even glow from the screen itself (if it's an emissive LED). No stage spotlights. No beam shafts. No added drama. Preserve all original ceiling lights, wall sconces, and overhead lighting exactly as shown.

CRITICAL CONSTRAINT — OUTPUT RESOLUTION:
Output at 1920x1080 pixels or higher, matching the original photo's resolution. Do NOT downscale. Preserve all fine details from the original photo (podium logo, spring festival couplets 春联, water bottles, table cloth texture, carpet pattern) at full native fidelity.

CRITICAL CONSTRAINT — DESIGN FIT:
Fit the design inside the screen area with a small inner margin (2-3% padding on all sides). Do NOT crop or cut off any text, logos, or artwork from the design. Artistic city-silhouette or gradient text at the bottom of the design MUST be fully visible, not truncated at the screen's bottom edge.
"""

    return (
        base
        + _screen_type_guidance(screen_type)
        + (f"\n\nAdditional user instruction: {extra}\n" if extra else "")
        + "\nOutput ONLY the final composited image. No text, no explanation."
    )


def _get_client() -> genai.Client:
    """Vertex AI (default) or AI Studio API key, switched by USE_VERTEX_AI."""
    use_vertex = os.getenv("USE_VERTEX_AI", "false").strip().lower() in ("1", "true", "yes")
    if use_vertex:
        project = os.getenv("GOOGLE_CLOUD_PROJECT")
        if not project:
            raise RuntimeError(
                "USE_VERTEX_AI=true but GOOGLE_CLOUD_PROJECT is not set. "
                "See backend/blender_render_service/.env.example."
            )
        location = os.getenv("GOOGLE_CLOUD_LOCATION", "global")
        return genai.Client(vertexai=True, project=project, location=location)

    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError(
            "No credentials: set USE_VERTEX_AI=true + GOOGLE_CLOUD_PROJECT, "
            "or set GEMINI_API_KEY. See backend/blender_render_service/.env.example."
        )
    return genai.Client(api_key=api_key)


def _build_image_config(model_name: str) -> types.ImageConfig:
    """Pro supports 2K/4K; Flash silently caps at ~1K and ignores image_size."""
    return types.ImageConfig(
        aspect_ratio="16:9",
        image_size="2K" if "pro" in model_name else "1K",
    )


def _extract_image_bytes(response) -> Optional[bytes]:
    try:
        for cand in response.candidates or []:
            for part in cand.content.parts or []:
                inline = getattr(part, "inline_data", None)
                if inline and getattr(inline, "data", None):
                    return inline.data
    except (AttributeError, IndexError):
        return None
    return None


def _extract_text(response) -> str:
    try:
        for cand in response.candidates or []:
            for part in cand.content.parts or []:
                text = getattr(part, "text", None)
                if text:
                    return text
    except (AttributeError, IndexError):
        pass
    return ""


def edit_image_with_gemini(
    scene_base64: str,
    design_base64: str,
    corners: List[Corner],
    model_alias: str = "gemini-pro",
    screen_type: ScreenType = ScreenType.LED_WALL,
    extra_prompt: Optional[str] = None,
) -> dict:
    """Single-model call. Route does chain/retry; this function is loud on failure."""
    if model_alias not in MODEL_ALIAS:
        raise RuntimeError(
            f"Unknown model alias '{model_alias}'. Valid: {list(MODEL_ALIAS)}"
        )
    model_name = MODEL_ALIAS[model_alias]

    client = _get_client()
    scene_bytes = decode_b64_to_bytes(scene_base64)
    design_bytes = decode_b64_to_bytes(design_base64)

    scene_w, scene_h, _ = probe_image(scene_bytes)
    design_w, design_h, _ = probe_image(design_bytes)
    logger.info(
        "gemini edit: model=%s screen_type=%s scene=%dx%d design=%dx%d",
        model_name, screen_type, scene_w, scene_h, design_w, design_h,
    )

    prompt = build_edit_prompt(corners, screen_type, extra_prompt)

    t0 = time.time()
    response = client.models.generate_content(
        model=model_name,
        contents=[
            types.Part.from_bytes(data=scene_bytes, mime_type="image/jpeg"),
            types.Part.from_bytes(data=design_bytes, mime_type="image/jpeg"),
            prompt,
        ],
        config=types.GenerateContentConfig(
            response_modalities=["TEXT", "IMAGE"],
            image_config=_build_image_config(model_name),
        ),
    )
    elapsed = time.time() - t0

    image_bytes = _extract_image_bytes(response)
    if image_bytes is None:
        text_preview = _extract_text(response)[:300] or "<no text available>"
        raise RuntimeError(
            f"Gemini did not return an image part. Model={model_name}. Text preview: {text_preview}"
        )

    result_b64 = base64.b64encode(image_bytes).decode("ascii")

    tokens = None
    try:
        tokens = getattr(response.usage_metadata, "total_token_count", None)
    except AttributeError:
        pass

    return {
        "result_base64": result_b64,
        "elapsed_seconds": elapsed,
        "tokens_used": tokens,
        "model_used": model_name,
    }
