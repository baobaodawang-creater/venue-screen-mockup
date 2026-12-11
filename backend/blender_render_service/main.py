"""FastAPI entry for stage_ai_v2 backend.

Run from this directory:
    uvicorn main:app --port 8001 --reload
"""
from __future__ import annotations

from dotenv import load_dotenv
load_dotenv()  # read .env before any module reads os.getenv

from fastapi import FastAPI  # noqa: E402  (load_dotenv must come first)
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402

from routes import image_edit, render  # noqa: E402

app = FastAPI(title="stage_ai_v2 backend")

app.add_middleware(
    CORSMiddleware,
    # Vite picks an open port when 5173 is taken; allowlist the current dev range.
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://localhost:5176",
        "http://localhost:5177",
    ],
    allow_origin_regex=r"https://.*\.ngrok(-free)?\.(app|io|dev)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(image_edit.router)
app.include_router(render.router)


@app.get("/health")
def health():
    return {"status": "ok"}
