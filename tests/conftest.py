"""Shared fixtures. Every test runs with cloud credentials removed and the
google-genai client constructor replaced, so no test can reach a real
model endpoint."""
from __future__ import annotations

import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(__file__))

from synthetic import (  # noqa: E402
    SCREEN_CORNERS,
    composite,
    make_design,
    make_scene,
    to_b64,
)

_CLOUD_ENV = (
    "USE_VERTEX_AI",
    "GOOGLE_CLOUD_PROJECT",
    "GOOGLE_CLOUD_LOCATION",
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "GOOGLE_APPLICATION_CREDENTIALS",
)


@pytest.fixture(autouse=True)
def _no_cloud(monkeypatch):
    for k in _CLOUD_ENV:
        monkeypatch.delenv(k, raising=False)

    import services.gemini_image as gi

    def _blocked(*_a, **_kw):
        raise RuntimeError("real genai.Client is disabled in tests")

    monkeypatch.setattr(gi.genai, "Client", _blocked)
    yield


@pytest.fixture(scope="session")
def scene_img():
    return make_scene()


@pytest.fixture(scope="session")
def design_img():
    return make_design()


@pytest.fixture(scope="session")
def good_result_img(scene_img, design_img):
    return composite(scene_img, design_img)


@pytest.fixture(scope="session")
def corners():
    return [dict(c) for c in SCREEN_CORNERS]


@pytest.fixture(scope="session")
def b64():
    return to_b64
