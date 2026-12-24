#!/usr/bin/env python3
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.realpath(__file__))
spec = importlib.util.spec_from_file_location("zoom", os.path.join(HERE, "zoom.py"))
zoom = importlib.util.module_from_spec(spec)
spec.loader.exec_module(zoom)

RED, WHITE = (220, 20, 20), (255, 255, 255)


def shot(tmp, w=400, h=300):
    im = Image.new("RGB", (w, h), WHITE)
    ImageDraw.Draw(im).rectangle((40, 40, 41, 41), fill=RED)
    path = os.path.join(tmp, "shot@2x.png")
    im.save(path)
    return path


def opened(path):
    with Image.open(path) as f:
        return f.convert("RGB")


def make(tmp, boxes, **extra):
    out = os.path.join(tmp, "zoom", "01-test.png")
    job = {"image": shot(tmp), "scale": 2, "jobs": [{"out": out, "boxes": boxes, "title": "grid4 | 390 | div.card", "lines": ["padding-left = 6", "expected: 4 or 8"]}]}
    job.update(extra)
    result = zoom.run(job)
    return out, result


class Cutout(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="zoom-test-", dir=os.environ.get("FARM_TEST_TMP") or None)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_nearest_neighbour_keeps_a_pixel_a_square(self):
        out, result = make(self.tmp, [{"x": 20, "y": 20, "w": 1, "h": 1}])
        self.assertTrue(result["ok"], result)
        f = result["files"][0]
        self.assertEqual(f["up"], 4)
        im = opened(out)
        for x, y in ((130, 130), (135, 135), (131, 133)):
            self.assertEqual(im.getpixel((x, y)), RED, (x, y))
        self.assertNotEqual(im.getpixel((136, 140)), RED)
        self.assertNotEqual(im.getpixel((127, 140)), RED)

    def test_cutout_is_the_boxes_plus_16_css_px_at_4x(self):
        out, result = make(self.tmp, [{"x": 20, "y": 20, "w": 10, "h": 5}])
        f = result["files"][0]
        self.assertEqual(f["crop_css"], [4, 4, 46, 41])
        self.assertEqual(f["image_height"], (41 - 4) * 2 * 4)
        self.assertEqual(opened(out).size[0], max(zoom.MIN_CANVAS, (46 - 4) * 2 * 4))

    def test_crop_is_kept_inside_the_picture(self):
        _, result = make(self.tmp, [{"x": 2, "y": 2, "w": 10, "h": 10}])
        self.assertEqual(result["files"][0]["crop_css"][:2], [0, 0])
        _, result = make(self.tmp, [{"x": 190, "y": 140, "w": 10, "h": 10}])
        self.assertEqual(result["files"][0]["crop_css"][2:], [200, 150])

    def test_a_large_region_is_magnified_less_and_never_past_max_side(self):
        out, result = make(self.tmp, [{"x": 0, "y": 0, "w": 200, "h": 150}], max_side=700)
        f = result["files"][0]
        self.assertLess(f["up"], 4)
        self.assertLessEqual(max(f["image_height"], opened(out).size[0]), 700 + 1)

    def test_the_grid_has_a_faint_line_every_4_css_px(self):
        out, _ = make(self.tmp, [{"x": 20, "y": 20, "w": 40, "h": 40}])
        im = opened(out)
        line, beside = im.getpixel((32, 20)), im.getpixel((36, 20))
        self.assertEqual(beside, WHITE)
        self.assertNotEqual(line, WHITE)
        self.assertGreater(min(line), 150, "the line is faint, not a bar")
        self.assertEqual(im.getpixel((48, 20)), WHITE)
        self.assertNotEqual(im.getpixel((64, 20)), WHITE)

    def test_boxes_are_outlined_in_colour_without_painting_over_the_box(self):
        out, _ = make(self.tmp, [{"x": 20, "y": 20, "w": 1, "h": 1}])
        im = opened(out)
        self.assertEqual(im.getpixel((126, 130)), zoom.COLOURS[0], "the outline sits just outside the box's left edge")
        self.assertEqual(im.getpixel((130, 130)), RED, "the box's own pixels are untouched")

    def test_the_numbers_are_written_in_a_strip_under_the_picture(self):
        out, result = make(self.tmp, [{"x": 20, "y": 20, "w": 10, "h": 5}])
        im = opened(out)
        top = result["files"][0]["image_height"]
        strip = im.crop((0, top, im.size[0], im.size[1]))
        colours = {strip.getpixel((x, y)) for x in range(strip.size[0]) for y in range(strip.size[1])}
        self.assertIn(zoom.STRIP_BG, colours)
        self.assertTrue(any(min(c) > 200 for c in colours), "light text pixels on the dark strip")
        self.assertGreater(strip.size[1], 60)

    def test_a_box_outside_the_picture_is_reported_and_the_rest_still_runs(self):
        out = os.path.join(self.tmp, "ok.png")
        bad = os.path.join(self.tmp, "bad.png")
        job = {"image": shot(self.tmp), "scale": 2, "jobs": [
            {"out": bad, "boxes": [{"x": 900, "y": 900, "w": 5, "h": 5}], "title": "x"},
            {"out": out, "boxes": [{"x": 20, "y": 20, "w": 5, "h": 5}], "title": "y"}]}
        result = zoom.run(job)
        self.assertFalse(result["ok"])
        self.assertIn("outside", result["files"][0]["error"])
        self.assertTrue(os.path.exists(out) and not os.path.exists(bad))

    def test_the_command_line_reads_one_json_and_answers_json(self):
        job = os.path.join(self.tmp, "job.json")
        out = os.path.join(self.tmp, "z.png")
        with open(job, "w", encoding="utf-8") as f:
            json.dump({"image": shot(self.tmp), "scale": 2, "jobs": [{"out": out, "boxes": [{"x": 20, "y": 20, "w": 5, "h": 5}], "title": "t"}]}, f)
        r = subprocess.run([sys.executable, "-E", "-P", os.path.join(HERE, "zoom.py"), job], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue(json.loads(r.stdout)["ok"])
        self.assertTrue(os.path.exists(out))
        r = subprocess.run([sys.executable, "-E", "-P", os.path.join(HERE, "zoom.py"), os.path.join(self.tmp, "nope.json")], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 1)
        self.assertFalse(json.loads(r.stdout)["ok"])


if __name__ == "__main__":
    unittest.main()
