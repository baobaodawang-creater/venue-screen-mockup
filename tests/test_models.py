import pytest
from pydantic import ValidationError

from models.image_edit_models import ImageEditRequest, ScreenType

CORNERS = [{"x": 0.1, "y": 0.1}, {"x": 0.9, "y": 0.1}, {"x": 0.9, "y": 0.9}, {"x": 0.1, "y": 0.9}]


def _req(**kw):
    base = {"scene_image_base64": "AAAA", "design_image_base64": "BBBB", "corners": CORNERS}
    base.update(kw)
    return ImageEditRequest(**base)


def test_defaults():
    r = _req()
    assert r.model == "auto"
    assert r.screen_type is ScreenType.LED_WALL
    assert r.quality_threshold == 7.5
    assert r.extra_prompt is None


@pytest.mark.parametrize("n", [3, 5])
def test_requires_exactly_four_corners(n):
    corners = (CORNERS * 2)[:n]
    with pytest.raises(ValidationError):
        _req(corners=corners)


@pytest.mark.parametrize("bad", [{"x": -0.01, "y": 0.5}, {"x": 0.5, "y": 1.01}])
def test_corners_must_be_normalized(bad):
    with pytest.raises(ValidationError):
        _req(corners=[bad] + CORNERS[1:])


def test_unknown_model_rejected():
    with pytest.raises(ValidationError):
        _req(model="some-other-model")


@pytest.mark.parametrize("t", [-0.1, 10.1])
def test_quality_threshold_range(t):
    with pytest.raises(ValidationError):
        _req(quality_threshold=t)


def test_projection_screen_type():
    assert _req(screen_type="projection").screen_type is ScreenType.PROJECTION
