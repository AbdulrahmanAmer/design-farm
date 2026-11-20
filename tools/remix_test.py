#!/usr/bin/env python3
"""Tests for tools/remix.py on drawn images (no reference image needed): python -I tools/remix_test.py"""
import importlib.util
import contextlib
import io
import json
import os
import shutil
import tempfile
import unittest

from PIL import Image, ImageDraw, ImageOps

HERE = os.path.dirname(os.path.realpath(__file__))
spec = importlib.util.spec_from_file_location("remix", os.path.join(HERE, "remix.py"))
remix = importlib.util.module_from_spec(spec)
spec.loader.exec_module(remix)

VIOLET, ORANGE, GREEN = (116, 102, 238), (226, 92, 20), (60, 200, 120)


def rail_and_cards(ground, card, accent, ink):
    """A left rail and a 3 x 2 card grid."""
    im = Image.new("RGB", (1360, 900), ground)
    d = ImageDraw.Draw(im)
    d.rectangle((40, 120, 130, 780), fill=accent)
    for r in range(2):
        for c in range(3):
            x, y = 190 + c * 380, 100 + r * 390
            d.rectangle((x, y, x + 340, y + 350), fill=card, outline=ink)
            d.rectangle((x + 24, y + 30, x + 200, y + 46), fill=ink)
            d.rectangle((x + 24, y + 290, x + 120, y + 322), fill=accent)
    return im


def bands(ground, line, accent, ink):
    """Full-width bands with a dial on the right: another skeleton."""
    im = Image.new("RGB", (1360, 900), ground)
    d = ImageDraw.Draw(im)
    for i in range(7):
        y = 90 + i * 110
        d.line((0, y, 1360, y), fill=line, width=2)
        d.rectangle((60, y + 30, 60 + 90 * (i + 2), y + 44), fill=ink)
    d.ellipse((930, 250, 1290, 610), outline=accent, width=26)
    d.rectangle((60, 30, 520, 70), fill=ink)
    return im


WHITE, CARD, INK = (247, 247, 251), (255, 255, 255), (21, 21, 59)
A = rail_and_cards(WHITE, CARD, VIOLET, INK)


def put(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def numbers(tmp):
    with open(os.path.join(tmp, "proof", "numbers.json"), encoding="utf-8") as f:
        return json.load(f)


def quiet_check(tmp):
    with contextlib.redirect_stdout(io.StringIO()):
        return remix.cmd_check(tmp)


def verdict(a, b):
    return remix.distance(remix.fingerprint(a), remix.fingerprint(b))


class Distance(unittest.TestCase):
    def test_same_image_is_a_copy(self):
        d = verdict(A, A.resize((800, 530)))
        self.assertEqual(d["verdict"], "COPY")
        self.assertLess(d["structure"], 0.1)

    def test_recolour_is_a_reskin(self):
        d = verdict(A, rail_and_cards((250, 246, 240), CARD, ORANGE, (40, 20, 10)))
        self.assertEqual(d["verdict"], "RESKIN")
        self.assertGreaterEqual(d["hue_gap"], remix.T_HUE)

    def test_dark_recolour_is_a_reskin(self):
        d = verdict(A, rail_and_cards((12, 16, 14), (22, 28, 25), GREEN, (220, 230, 225)))
        self.assertEqual(d["verdict"], "RESKIN")

    def test_mirror_does_not_hide_a_copy(self):
        d = verdict(A, ImageOps.mirror(A))
        self.assertEqual(d["verdict"], "COPY")
        self.assertTrue(d["mirrored_closer"])

    def test_new_skeleton_with_the_old_paint_is_a_lift(self):
        d = verdict(A, bands(WHITE, (220, 220, 232), VIOLET, INK))
        self.assertEqual(d["verdict"], "PALETTE-LIFT")

    def test_new_skeleton_and_new_paint_is_new(self):
        d = verdict(A, bands((10, 18, 14), (40, 60, 50), GREEN, (215, 235, 225)))
        self.assertEqual(d["verdict"], "NEW")
        self.assertGreaterEqual(d["structure"], remix.T_STRUCTURE)

    def test_neighbour_hue_is_not_new_paint(self):
        blue = (70, 110, 240)   # violet's neighbour
        d = verdict(A, bands(WHITE, (220, 220, 232), blue, INK))
        self.assertFalse(d["palette_far"])


class Metrics(unittest.TestCase):
    def test_accent_share_and_one_hue_family(self):
        m = remix.fingerprint(A)["metrics"]
        self.assertEqual(m["accent_hues"], 1)
        self.assertTrue(0.03 < m["accent_share"] < 0.2, m)

    def test_two_hue_families_are_counted(self):
        im = A.copy()
        ImageDraw.Draw(im).rectangle((190, 20, 900, 80), fill=ORANGE)
        self.assertEqual(remix.fingerprint(im)["metrics"]["accent_hues"], 2)

    def test_metric_check_bounds(self):
        self.assertTrue(remix.check_metric({"metric": "quiet", "min": 0.2}, {"quiet": 0.3})["ok"])
        self.assertFalse(remix.check_metric({"metric": "quiet", "min": 0.2}, {"quiet": 0.1})["ok"])
        self.assertFalse(remix.check_metric({"metric": "accent_hues", "max": 1}, {"accent_hues": 2})["ok"])
        self.assertFalse(remix.check_metric({"metric": "missing", "max": 1}, {})["ok"])


class Rules(unittest.TestCase):
    def test_contrast(self):
        css = "[data-palette=x]{--ds-text-primary:#000000;--ds-bg-app:#ffffff;--ds-bg-surface:var(--ds-bg-app);--ds-text-secondary:#bbbbbb;}"
        rep = {(c["text"], c["ground"]): c for c in remix.contrast_report(css)}
        self.assertEqual(rep[("--ds-text-primary", "--ds-bg-app")]["ratio"], 21.0)
        self.assertEqual(rep[("--ds-text-primary", "--ds-bg-surface")]["ratio"], 21.0)
        self.assertFalse(rep[("--ds-text-secondary", "--ds-bg-app")]["ok"])
        self.assertIsNone(rep[("--ds-text-inverse", "--ds-bg-inverse")]["ok"])

    def test_role_lint(self):
        bad = remix.role_lint(".a{color:#fff}\n.b{color:var(--ds-text-primary)}\n[data-palette] .c{}\n/* #abc */\n.d{background:rgba(0,0,0,.2)}\n")
        self.assertEqual([b["line"] for b in bad], [1, 3, 5])
        self.assertEqual(remix.role_lint(".a{color:color-mix(in srgb, var(--ds-ink) 20%, transparent)}"), [])


class Check(unittest.TestCase):
    def run_check(self, pages):
        tmp = tempfile.mkdtemp(prefix="remix-test-", dir=os.environ.get("REMIX_TEST_TMP"))
        self.addCleanup(shutil.rmtree, tmp, True)
        A.save(os.path.join(tmp, "reference.png"))
        contract = {"id": "t", "reference": {"ref": "t", "image": "reference.png"}, "subject": "test",
                    "keep": [{"id": "one-hue", "principle": "", "why": "", "check": {"metric": "accent_hues", "max": 1}},
                             {"id": "seen", "principle": "", "why": "", "check": {"eye": "?"}}],
                    "drop": [{"id": "rail", "axis": "motif", "trait": ""}],
                    "directions": [{"id": k, "concept": "", "seat": {}} for k in pages]}
        put(os.path.join(tmp, "contract.json"), json.dumps(contract))
        for k, im in pages.items():
            d = os.path.join(tmp, "directions", k)
            os.makedirs(d)
            im.save(os.path.join(d, "shot-1360.png"))
            put(os.path.join(d, "page.css"), ".x{color:var(--ds-text-primary)}")
            put(os.path.join(d, "facets.css"), "[data-palette=t]{--ds-text-primary:#000000;--ds-bg-app:#ffffff;}")
        return quiet_check(tmp), numbers(tmp), tmp

    def test_new_direction_passes_and_waits_for_the_judge(self):
        code, n, tmp = self.run_check({"bands": bands((10, 18, 14), (40, 60, 50), GREEN, (215, 235, 225))})
        self.assertEqual(code, 0)
        self.assertEqual(n["directions"]["bands"]["status"], "MEASURED OK, UNJUDGED")
        put(os.path.join(tmp, "judgement.json"), json.dumps({
            "judge": "t", "keep": {"bands": {"seen": {"pass": True}}}, "drop": {"bands": {"rail": {"absent": True}}},
            "chosen": "bands", "why": "w", "ranking": ["bands"]}))
        quiet_check(tmp)
        self.assertEqual(numbers(tmp)["directions"]["bands"]["status"], "PASS")

    def test_a_judged_no_fails_the_direction(self):
        code, n, tmp = self.run_check({"bands": bands((10, 18, 14), (40, 60, 50), GREEN, (215, 235, 225))})
        put(os.path.join(tmp, "judgement.json"), json.dumps({
            "keep": {"bands": {"seen": {"pass": True}}}, "drop": {"bands": {"rail": {"absent": False, "evidence": "the rail is back"}}}}))
        quiet_check(tmp)
        self.assertEqual(numbers(tmp)["directions"]["bands"]["status"], "FAIL")

    def test_reskin_fails_the_gate(self):
        code, n, _ = self.run_check({"reskin": rail_and_cards((250, 246, 240), CARD, ORANGE, (40, 20, 10))})
        self.assertEqual(code, 1)
        self.assertEqual(n["directions"]["reskin"]["vs_reference"]["verdict"], "RESKIN")
        self.assertEqual(n["directions"]["reskin"]["status"], "FAIL")

    def test_two_directions_that_are_one_fail_as_a_pair(self):
        b1 = bands((10, 18, 14), (40, 60, 50), GREEN, (215, 235, 225))
        b2 = bands((16, 12, 10), (60, 44, 40), ORANGE, (240, 228, 220))
        code, n, _ = self.run_check({"one": b1, "two": b2})
        self.assertEqual(code, 1)
        self.assertFalse(n["pairs"][0]["distinct"])

    def test_missing_render_fails(self):
        code, n, tmp = self.run_check({"bands": bands((10, 18, 14), (40, 60, 50), GREEN, (215, 235, 225))})
        os.remove(os.path.join(tmp, "directions", "bands", "shot-1360.png"))
        self.assertEqual(quiet_check(tmp), 1)


if __name__ == "__main__":
    unittest.main(verbosity=1)
