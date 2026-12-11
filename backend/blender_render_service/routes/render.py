"""Stub for POST /api/render — planned Blender Cycles pipeline (not built).

Intentionally not implemented here yet. Kept as a placeholder so the route
hierarchy is visible and the frontend can start wiring against it ahead
of the full 3D mode.
"""
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/render", tags=["render"])


@router.post("")
async def create_render() -> None:
    raise HTTPException(
        status_code=501,
        detail="3D render pipeline not implemented.",
    )
