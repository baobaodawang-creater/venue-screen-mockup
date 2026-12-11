import base64

from utils.image_utils import decode_b64_to_bytes, probe_image


def test_decode_plain_and_data_url(scene_img, b64):
    raw = b64(scene_img, ".jpg")
    a = decode_b64_to_bytes(raw)
    b = decode_b64_to_bytes("data:image/jpeg;base64," + raw)
    assert a == b == base64.b64decode(raw)


def test_probe_image_reports_size_and_mime(design_img, b64):
    w, h, mime = probe_image(decode_b64_to_bytes(b64(design_img, ".png")))
    assert (w, h) == (design_img.shape[1], design_img.shape[0])
    assert mime == "image/png"
    _, _, mime_jpg = probe_image(decode_b64_to_bytes(b64(design_img, ".jpg")))
    assert mime_jpg == "image/jpeg"
