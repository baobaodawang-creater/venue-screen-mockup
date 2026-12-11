"""HTTP-level tests. The model call is replaced; QC runs for real on
synthetic images."""
import cv2
import pytest
from fastapi.testclient import TestClient

import routes.image_edit as route
from main import app
from services.quality_check import evaluate_quality

client = TestClient(app)


@pytest.fixture
def payload(scene_img, design_img, corners, b64):
    return {
        "scene_image_base64": b64(scene_img, ".jpg"),
        "design_image_base64": b64(design_img, ".jpg"),
        "corners": corners,
    }


@pytest.fixture
def good_b64(good_result_img, b64):
    return b64(good_result_img)


@pytest.fixture
def poor_b64(good_result_img, b64):
    # Low-res and blurry: what a weak first attempt might look like.
    small = cv2.resize(good_result_img, (960, 540), interpolation=cv2.INTER_AREA)
    return b64(cv2.GaussianBlur(small, (21, 21), 0))


def _fake_model(outputs, calls):
    def fake(**kw):
        calls.append(kw["model_alias"])
        out = outputs[kw["model_alias"]]
        if isinstance(out, Exception):
            raise out
        return {"result_base64": out, "model_used": f"fake-{kw['model_alias']}", "tokens_used": 1, "elapsed_seconds": 0.0}
    return fake


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_render_is_not_implemented():
    assert client.post("/api/render").status_code == 501


def test_doubao_is_not_wired(payload):
    r = client.post("/api/image-edit", json={**payload, "model": "doubao"})
    assert r.status_code == 503


def test_bad_request_is_422(payload):
    r = client.post("/api/image-edit", json={**payload, "corners": payload["corners"][:3]})
    assert r.status_code == 422


def test_auto_stops_at_flash_when_threshold_met(monkeypatch, payload, good_b64):
    calls = []
    monkeypatch.setattr(route, "edit_image_with_gemini", _fake_model({"gemini-flash": good_b64, "gemini-pro": good_b64}, calls))
    r = client.post("/api/image-edit", json={**payload, "quality_threshold": 0.0}).json()
    assert r["success"] is True
    assert calls == ["gemini-flash"]
    assert r["model_used"] == "fake-gemini-flash"
    assert r["retry_count"] == 0


def test_auto_escalates_to_pro_on_low_score(monkeypatch, payload, scene_img, corners, good_b64, poor_b64, b64):
    q_poor = evaluate_quality(b64(scene_img, ".jpg"), poor_b64, corners)["overall_score"]
    q_good = evaluate_quality(b64(scene_img, ".jpg"), good_b64, corners)["overall_score"]
    assert q_good > q_poor
    threshold = (q_good + q_poor) / 2

    calls = []
    monkeypatch.setattr(route, "edit_image_with_gemini", _fake_model({"gemini-flash": poor_b64, "gemini-pro": good_b64}, calls))
    r = client.post("/api/image-edit", json={**payload, "quality_threshold": threshold}).json()
    assert calls == ["gemini-flash", "gemini-pro"]
    assert r["success"] is True
    assert r["model_used"] == "fake-gemini-pro"
    assert r["retry_count"] == 1
    assert r["quality"]["overall_score"] >= threshold


def test_auto_returns_best_candidate_with_warning_when_nothing_passes(monkeypatch, payload, good_b64, poor_b64):
    calls = []
    monkeypatch.setattr(route, "edit_image_with_gemini", _fake_model({"gemini-flash": good_b64, "gemini-pro": poor_b64}, calls))
    r = client.post("/api/image-edit", json={**payload, "quality_threshold": 10.0}).json()
    assert calls == ["gemini-flash", "gemini-pro"]
    assert r["success"] is True
    assert r["model_used"] == "fake-gemini-flash"  # the better of the two
    assert any("below threshold" in w for w in r["quality"]["warnings"])


def test_auto_falls_through_on_exception(monkeypatch, payload, good_b64):
    calls = []
    monkeypatch.setattr(route, "edit_image_with_gemini", _fake_model({"gemini-flash": RuntimeError("quota"), "gemini-pro": good_b64}, calls))
    r = client.post("/api/image-edit", json={**payload, "quality_threshold": 0.0}).json()
    assert calls == ["gemini-flash", "gemini-pro"]
    assert r["success"] is True and r["retry_count"] == 1


def test_all_attempts_failing_reports_error(monkeypatch, payload):
    calls = []
    monkeypatch.setattr(route, "edit_image_with_gemini", _fake_model({"gemini-flash": RuntimeError("boom-1"), "gemini-pro": RuntimeError("boom-2")}, calls))
    r = client.post("/api/image-edit", json=payload).json()
    assert r["success"] is False
    assert "boom-2" in r["error"]
    assert r["retry_count"] == 2


def test_explicit_model_is_single_attempt(monkeypatch, payload, poor_b64):
    calls = []
    monkeypatch.setattr(route, "edit_image_with_gemini", _fake_model({"gemini-pro": poor_b64}, calls))
    r = client.post("/api/image-edit", json={**payload, "model": "gemini-pro", "quality_threshold": 10.0}).json()
    assert calls == ["gemini-pro"]
    assert r["success"] is True


def test_without_credentials_route_fails_cleanly(payload):
    # No monkeypatch of the model call: the real service runs, finds no
    # credentials (conftest clears them) and the route reports failure
    # instead of crashing.
    r = client.post("/api/image-edit", json=payload).json()
    assert r["success"] is False
    assert "No credentials" in r["error"]
