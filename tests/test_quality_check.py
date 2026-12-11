import cv2
import numpy as np

from services.quality_check import evaluate_quality


def test_identical_image_scores_full_preservation(scene_img, corners, b64):
    s = b64(scene_img)
    q = evaluate_quality(s, s, corners)
    assert q["preservation_score"] == 10.0
    assert q["resolution_ok"] is True
    assert q["warnings"] == []


def test_faithful_composite_beats_rerendered_scene(scene_img, good_result_img, corners, b64):
    good = evaluate_quality(b64(scene_img), b64(good_result_img), corners)
    # Simulate a model that also "re-rendered" the room: shifted, recoloured
    # and blurred outside the screen.
    bad_img = cv2.GaussianBlur(np.roll(good_result_img, 25, axis=1), (15, 15), 0)
    bad_img = cv2.convertScaleAbs(bad_img, alpha=0.7, beta=40)
    bad = evaluate_quality(b64(scene_img), b64(bad_img), corners)
    assert good["preservation_score"] > 9.0
    assert bad["preservation_score"] < good["preservation_score"]
    assert good["overall_score"] > bad["overall_score"]


def test_preservation_scale_is_compressed(scene_img, good_result_img, corners, b64):
    # Documented limitation: SSIM in [-1, 1] is mapped linearly to 0-10, so
    # even a colour-inverted room keeps a preservation score well above 5.
    # The score is useful for ranking candidates, not as an absolute grade.
    inv = evaluate_quality(b64(scene_img), b64(255 - good_result_img), corners)
    assert 5.0 < inv["preservation_score"] < 9.0


def test_sharp_screen_scores_higher_text_clarity(scene_img, good_result_img, corners, b64):
    blurred = good_result_img.copy()
    blurred = cv2.GaussianBlur(blurred, (31, 31), 0)
    sharp_q = evaluate_quality(b64(scene_img), b64(good_result_img), corners)
    blur_q = evaluate_quality(b64(scene_img), b64(blurred), corners)
    assert sharp_q["text_clarity_score"] > blur_q["text_clarity_score"]


def test_low_resolution_is_flagged(scene_img, good_result_img, corners, b64):
    small = cv2.resize(good_result_img, (1280, 720), interpolation=cv2.INTER_AREA)
    q = evaluate_quality(b64(scene_img), b64(small), corners)
    assert q["resolution_ok"] is False
    assert any("below threshold" in w for w in q["warnings"])


def test_larger_result_is_downsampled_not_penalised(scene_img, good_result_img, corners, b64):
    # A 2K-style output of the same composite should still preserve well
    # (DDR-009: result is downsampled to the scene size before SSIM).
    big = cv2.resize(good_result_img, (2752, 1548), interpolation=cv2.INTER_CUBIC)
    q = evaluate_quality(b64(scene_img), b64(big), corners)
    assert q["preservation_score"] > 9.0
    assert q["resolution_ok"] is True


def test_scores_are_bounded(scene_img, corners, b64):
    noise = np.random.default_rng(1).integers(0, 256, size=scene_img.shape, dtype=np.uint8)
    q = evaluate_quality(b64(scene_img), b64(noise), corners)
    for k in ("text_clarity_score", "preservation_score", "overall_score"):
        assert 0.0 <= q[k] <= 10.0
