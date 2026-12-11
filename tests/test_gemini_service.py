"""Service-layer tests with a fake client. Nothing here talks to Google."""
import base64
from types import SimpleNamespace

import pytest

import services.gemini_image as gi
from models.image_edit_models import Corner, ScreenType

CORNERS = [Corner(x=0.25, y=0.15), Corner(x=0.75, y=0.15), Corner(x=0.75, y=0.6), Corner(x=0.25, y=0.6)]


def test_prompt_contains_corners_and_screen_guidance():
    p = gi.build_edit_prompt(CORNERS, ScreenType.LED_WALL)
    assert "(0.250, 0.150), (0.750, 0.150), (0.750, 0.600), (0.250, 0.600)" in p
    assert "LED video wall" in p
    assert "Additional user instruction" not in p

    p2 = gi.build_edit_prompt(CORNERS, ScreenType.PROJECTION, extra="make it brighter")
    assert "Projection screen" in p2
    assert "NO emission glow" in p2
    assert "Additional user instruction: make it brighter" in p2


def test_image_config_size_depends_on_model():
    assert gi._build_image_config(gi.MODEL_ALIAS["gemini-pro"]).image_size == "2K"
    assert gi._build_image_config(gi.MODEL_ALIAS["gemini-flash"]).image_size == "1K"


def test_get_client_requires_credentials(monkeypatch):
    with pytest.raises(RuntimeError, match="No credentials"):
        gi._get_client()
    monkeypatch.setenv("USE_VERTEX_AI", "true")
    with pytest.raises(RuntimeError, match="GOOGLE_CLOUD_PROJECT is not set"):
        gi._get_client()


def test_unknown_alias_rejected_before_any_client():
    with pytest.raises(RuntimeError, match="Unknown model alias"):
        gi.edit_image_with_gemini("x", "y", CORNERS, model_alias="nope")


class _FakeModels:
    def __init__(self, response):
        self.response = response
        self.calls = []

    def generate_content(self, **kw):
        self.calls.append(kw)
        return self.response


def _response_with(parts, tokens=123):
    return SimpleNamespace(
        candidates=[SimpleNamespace(content=SimpleNamespace(parts=parts))],
        usage_metadata=SimpleNamespace(total_token_count=tokens),
    )


def test_edit_returns_image_from_fake_client(monkeypatch, scene_img, design_img, good_result_img, b64):
    out_bytes = base64.b64decode(b64(good_result_img))
    fake = _FakeModels(_response_with([SimpleNamespace(text=None, inline_data=SimpleNamespace(data=out_bytes))]))
    monkeypatch.setattr(gi, "_get_client", lambda: SimpleNamespace(models=fake))

    r = gi.edit_image_with_gemini(b64(scene_img, ".jpg"), b64(design_img, ".jpg"), CORNERS, model_alias="gemini-flash")

    assert base64.b64decode(r["result_base64"]) == out_bytes
    assert r["model_used"] == gi.MODEL_ALIAS["gemini-flash"]
    assert r["tokens_used"] == 123
    call = fake.calls[0]
    assert call["model"] == gi.MODEL_ALIAS["gemini-flash"]
    assert len(call["contents"]) == 3  # scene, design, prompt
    assert isinstance(call["contents"][2], str)


def test_edit_raises_when_model_returns_no_image(monkeypatch, scene_img, design_img, b64):
    fake = _FakeModels(_response_with([SimpleNamespace(text="I cannot do that", inline_data=None)]))
    monkeypatch.setattr(gi, "_get_client", lambda: SimpleNamespace(models=fake))
    with pytest.raises(RuntimeError, match="did not return an image part.*I cannot do that"):
        gi.edit_image_with_gemini(b64(scene_img, ".jpg"), b64(design_img, ".jpg"), CORNERS)
