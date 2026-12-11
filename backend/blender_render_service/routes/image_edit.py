"""POST /api/image-edit — composite with auto retry + quality gate."""
from __future__ import annotations

import logging
import time

from fastapi import APIRouter, HTTPException

from models.image_edit_models import (
    ImageEditRequest,
    ImageEditResponse,
    QualityMetrics,
)
from services.gemini_image import edit_image_with_gemini
from services.quality_check import evaluate_quality

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/image-edit", tags=["image-edit"])


@router.post("", response_model=ImageEditResponse)
async def create_edit(req: ImageEditRequest) -> ImageEditResponse:
    """auto: try gemini-flash, gate on quality, escalate to gemini-pro on miss.
    explicit model: single attempt, no escalation.
    doubao: 503 until wired.
    """
    t0 = time.time()

    if req.model == "doubao":
        raise HTTPException(
            status_code=503,
            detail="Doubao image-edit not yet integrated; use 'auto', 'gemini-flash', or 'gemini-pro'.",
        )

    if req.model == "auto":
        model_chain = ["gemini-flash", "gemini-pro"]
    else:
        model_chain = [req.model]

    # Convert pydantic corners to plain dicts for the QC module.
    corner_dicts = [{"x": c.x, "y": c.y} for c in req.corners]

    best_result: dict | None = None
    best_quality: dict | None = None
    best_model_alias: str = model_chain[0]
    last_error: str | None = None
    retry_count = 0

    for model_alias in model_chain:
        try:
            result = edit_image_with_gemini(
                scene_base64=req.scene_image_base64,
                design_base64=req.design_image_base64,
                corners=req.corners,
                model_alias=model_alias,
                screen_type=req.screen_type,
                extra_prompt=req.extra_prompt,
            )
        except Exception as e:  # noqa: BLE001 — we'll retry with the next model
            logger.warning("%s failed: %s", model_alias, e)
            last_error = f"{model_alias}: {e}"
            retry_count += 1
            continue

        quality = evaluate_quality(
            req.scene_image_base64,
            result["result_base64"],
            corner_dicts,
        )
        logger.info("%s quality: %s", model_alias, quality)

        # Threshold met → ship immediately.
        if quality["overall_score"] >= req.quality_threshold:
            return ImageEditResponse(
                success=True,
                result_image_base64=result["result_base64"],
                model_used=result["model_used"],
                tokens_used=result.get("tokens_used"),
                elapsed_seconds=time.time() - t0,
                retry_count=retry_count,
                quality=QualityMetrics(**quality),
            )

        # Below threshold — hold onto the best candidate and try the next model.
        if (
            best_quality is None
            or quality["overall_score"] > best_quality["overall_score"]
        ):
            best_result = result
            best_quality = quality
            best_model_alias = model_alias
        retry_count += 1

    # Chain exhausted. Ship the best candidate if we got one; otherwise bubble the error.
    if best_result is not None and best_quality is not None:
        warn = best_quality["warnings"] + [
            f"best_score {best_quality['overall_score']} below threshold {req.quality_threshold} "
            "after trying " + " -> ".join(model_chain)
        ]
        best_quality = {**best_quality, "warnings": warn}
        return ImageEditResponse(
            success=True,
            result_image_base64=best_result["result_base64"],
            model_used=best_result["model_used"],
            tokens_used=best_result.get("tokens_used"),
            elapsed_seconds=time.time() - t0,
            retry_count=retry_count,
            quality=QualityMetrics(**best_quality),
        )

    return ImageEditResponse(
        success=False,
        error=last_error or "all attempts failed",
        model_used=best_model_alias,
        elapsed_seconds=time.time() - t0,
        retry_count=retry_count,
    )
