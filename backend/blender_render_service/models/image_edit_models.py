"""Pydantic schemas for /api/image-edit.

Shared between the route and the frontend contract — any change here
propagates: frontend/src/hooks/useImageEdit.ts must update too.
"""
from __future__ import annotations

from enum import Enum
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class Corner(BaseModel):
    """Normalized [0,1] corner coordinate. 0,0 = top-left of source image."""
    x: float = Field(..., ge=0.0, le=1.0)
    y: float = Field(..., ge=0.0, le=1.0)


class ScreenType(str, Enum):
    LED_WALL = "led_wall"        # Active emissive LED video wall (main case)
    PROJECTION = "projection"    # Passive reflective projection screen


class ImageEditRequest(BaseModel):
    scene_image_base64: str = Field(
        ..., description="Hotel/venue photo, base64 without data: prefix"
    )
    design_image_base64: str = Field(
        ..., description="Design graphic (logo/KV/poster), base64 without data: prefix"
    )
    corners: List[Corner] = Field(
        ...,
        min_length=4,
        max_length=4,
        description="Screen quad corners, normalized [0,1], order: TL, TR, BR, BL",
    )
    # Model dispatch: 'auto' = flash-then-pro chain with quality gating.
    model: Literal["auto", "gemini-flash", "gemini-pro", "doubao"] = "auto"
    screen_type: ScreenType = ScreenType.LED_WALL
    extra_prompt: Optional[str] = Field(
        None, description="User addendum, e.g. '把屏幕亮度提高一点'"
    )
    quality_threshold: float = Field(
        # Raised from 7.0 to 7.5 after the SSIM change (DDR-009). Flash on easy scenes
        # lands ~7.0-7.5 (DDR-007 + SSIM-based preservation); 7.5 tilts the
        # auto chain toward Pro when it's a borderline call, at the cost of
        # an extra Pro invocation (~40s, a few credits). Set lower to stay on
        # Flash more often.
        7.5,
        ge=0.0,
        le=10.0,
        description="Below this overall_score the auto chain escalates to the next model",
    )


class QualityMetrics(BaseModel):
    """Backend-side objective QC. OpenCV + SSIM, no LLM roundtrip."""
    resolution_ok: bool
    text_clarity_score: float      # 0-10, Laplacian variance normalized
    preservation_score: float      # 0-10, non-screen SSIM normalized
    overall_score: float           # weighted sum (see quality_check.py)
    warnings: List[str] = []


class ImageEditResponse(BaseModel):
    success: bool
    result_image_base64: Optional[str] = None
    error: Optional[str] = None
    model_used: str
    tokens_used: Optional[int] = None
    elapsed_seconds: float
    retry_count: int = 0
    quality: Optional[QualityMetrics] = None
