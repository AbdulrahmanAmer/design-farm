#!/usr/bin/env python3
"""Tests for measure/remix.py on drawn images (no reference image needed): python -E -P measure/remix_test.py"""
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
    PAGE_CSS = ".x{color:var(--ds-text-primary)}"
    FACETS_CSS = "[data-palette=t]{--ds-text-primary:#000000;--ds-bg-app:#ffffff;}"

    def run_check(self, pages, page_css=None, facets_css=None):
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
            put(os.path.join(d, "page.css"), page_css or self.PAGE_CSS)
            put(os.path.join(d, "facets.css"), facets_css or self.FACETS_CSS)
        return quiet_check(tmp), numbers(tmp), tmp

    NEW = staticmethod(lambda: bands((10, 18, 14), (40, 60, 50), GREEN, (215, 235, 225)))

    def test_control_new_direction_exits_0(self):   # the control for the four gates below
        code, n, _ = self.run_check({"bands": self.NEW()})
        self.assertEqual(code, 0)

    def test_failed_text_contrast_fails_the_gate(self):
        code, n, _ = self.run_check({"bands": self.NEW()},
                                    facets_css="[data-palette=t]{--ds-text-primary:#bbbbbb;--ds-bg-app:#ffffff;}")
        self.assertEqual(code, 1)
        self.assertEqual(n["directions"]["bands"]["status"], "FAIL")
        self.assertIn("contrast FAIL", remix._labels("bands", n["directions"]["bands"])[2])   # what the sheet shows

    def test_raw_colour_in_page_css_fails_the_gate(self):
        code, n, _ = self.run_check({"bands": self.NEW()}, page_css=".x{color:#123456}")
        self.assertEqual(code, 1)
        self.assertEqual(n["directions"]["bands"]["role_lint"][0]["found"], "#123456")

    def test_failed_measured_keep_fails_the_gate(self):
        two_hues = self.NEW()
        ImageDraw.Draw(two_hues).rectangle((60, 700, 900, 800), fill=ORANGE)
        code, n, _ = self.run_check({"bands": two_hues})
        self.assertEqual(code, 1)
        keep = {k["id"]: k for k in n["directions"]["bands"]["keep"]}
        self.assertFalse(keep["one-hue"]["ok"])

    def test_full_page_render_is_refused(self):
        # a recoloured reference above the fold of a tall page scores NEW once stretched; check must refuse the size
        tall = Image.new("RGB", (1360, 2700), (250, 250, 250))
        tall.paste(rail_and_cards((10, 18, 14), (22, 28, 25), GREEN, (215, 235, 225)), (0, 0))
        code, n, _ = self.run_check({"tall": tall})
        self.assertEqual(code, 1)
        self.assertEqual(n["directions"]["tall"]["status"], "WRONG SIZE")

    def test_sheet_writes_ours_and_keeps_the_reference_apart(self):
        code, n, tmp = self.run_check({"bands": self.NEW()})
        with contextlib.redirect_stdout(io.StringIO()):
            remix.cmd_sheet(tmp)
        self.assertTrue(os.path.isfile(os.path.join(tmp, "proof", "sheet.png")))
        self.assertFalse(os.path.exists(os.path.join(tmp, "proof", "compare.local.png")))
        with contextlib.redirect_stdout(io.StringIO()):
            remix.cmd_sheet(tmp, os.path.join(tmp, "reference.png"))
        with Image.open(os.path.join(tmp, "proof", "sheet.png")) as s, \
                Image.open(os.path.join(tmp, "proof", "compare.local.png")) as c:
            self.assertGreater(c.width, s.width)        # one more tile: the reference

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


class Init(unittest.TestCase):
    def test_scaffolds_and_refuses_to_overwrite(self):
        tmp = tempfile.mkdtemp(prefix="remix-init-", dir=os.environ.get("REMIX_TEST_TMP"))
        self.addCleanup(shutil.rmtree, tmp, True)
        old = remix.ROOT
        remix.ROOT = tmp
        self.addCleanup(setattr, remix, "ROOT", old)
        A.save(os.path.join(tmp, "ref.png"))
        with contextlib.redirect_stdout(io.StringIO()):
            remix.cmd_init("009-x", "slug", os.path.join(tmp, "ref.png"))
        cpath = os.path.join(tmp, "remix", "009-slug", "contract.json")
        with open(cpath, encoding="utf-8") as f:
            self.assertEqual(json.load(f)["id"], "009-slug")
        put(cpath, "{\"mine\": 1}")
        with self.assertRaises(SystemExit), contextlib.redirect_stdout(io.StringIO()):
            remix.cmd_init("009-x", "slug", os.path.join(tmp, "ref.png"))
        with open(cpath, encoding="utf-8") as f:
            self.assertEqual(json.load(f), {"mine": 1})


def recoloured():
    return rail_and_cards((12, 16, 14), (22, 28, 25), GREEN, (220, 230, 225))


class Attacks(unittest.TestCase):
    """Copies that try to hide from a whole-frame comparison (review of 2026-11-20). None may come out NEW."""

    def test_recoloured_copy_shrunk_inside_a_border_is_not_new(self):
        framed = Image.new("RGB", (1360, 900), (0, 0, 0))
        framed.paste(recoloured().resize((680, 450)), (340, 225))
        d = verdict(A, framed)
        self.assertNotEqual(d["verdict"], "NEW", d)

    def test_recoloured_copy_with_wide_margins_is_not_new(self):
        wide = Image.new("RGB", (1360, 900), (12, 16, 14))
        wide.paste(recoloured().resize((816, 540)), (272, 180))
        d = verdict(A, wide)
        self.assertNotEqual(d["verdict"], "NEW", d)

    def test_recoloured_copy_with_halves_swapped_is_not_new(self):
        # a lopsided page, so that a swap cannot pass for a mirror or a small shift
        def lopsided(ground, accent, ink):
            im = Image.new("RGB", (1360, 900), ground)
            d = ImageDraw.Draw(im)
            d.rectangle((60, 60, 560, 380), fill=ink)                       # hero block, top left
            d.ellipse((120, 520, 420, 820), fill=accent)                    # disc, bottom left
            for i in range(9):                                              # a list, right side, upper part
                d.rectangle((760, 70 + i * 44, 760 + 60 * (9 - i), 92 + i * 44), fill=ink)
            d.rectangle((700, 640, 1300, 660), fill=accent)                 # one rule, bottom right
            return im
        ref = lopsided(WHITE, VIOLET, INK)
        src = lopsided((12, 16, 14), GREEN, (220, 230, 225))
        lr = Image.new("RGB", (1360, 900))
        lr.paste(src.crop((680, 0, 1360, 900)), (0, 0)); lr.paste(src.crop((0, 0, 680, 900)), (680, 0))
        tb = Image.new("RGB", (1360, 900))
        tb.paste(src.crop((0, 450, 1360, 900)), (0, 0)); tb.paste(src.crop((0, 0, 1360, 450)), (0, 450))
        for name, sw in (("left/right", lr), ("top/bottom", tb)):
            d = verdict(ref, sw)
            self.assertNotEqual(d["verdict"], "NEW", (name, d))


def article(ground, accent, ink):
    """A narrow centred column of text rows with wide empty margins."""
    im = Image.new("RGB", (1360, 900), ground)
    d = ImageDraw.Draw(im)
    d.rectangle((440, 70, 760, 110), fill=accent)
    for i in range(14):
        d.rectangle((440, 160 + i * 50, 440 + (480 if i % 3 else 380), 178 + i * 50), fill=ink)
    return im


def table(ground, accent, ink):
    """Full-width table rows under a header bar."""
    im = Image.new("RGB", (1360, 900), ground)
    d = ImageDraw.Draw(im)
    d.rectangle((40, 40, 1320, 96), fill=accent)
    for i in range(14):
        y = 130 + i * 54
        for x0, x1 in ((60, 300), (380, 560), (700, 980), (1100, 1290)):
            d.rectangle((x0, y, x1, y + 16), fill=ink)
        d.line((40, y + 36, 1320, y + 36), fill=ink, width=1)
    return im


class BetweenDirections(unittest.TestCase):
    """Two honest pages are compared on the whole frame only (review round 2: the content box made a centred
    article and a table one page)."""

    def test_whole_frame_only_between_directions(self):
        a = remix.fingerprint(article((250, 246, 240), ORANGE, (40, 20, 10)))
        b = remix.fingerprint(table((10, 18, 14), GREEN, (215, 235, 225)))
        whole, hard = remix.distance(a, b, hardened=False), remix.distance(a, b, hardened=True)
        self.assertEqual(whole["verdict"], "NEW", whole)
        self.assertLess(hard["structure"], whole["structure"])

    def test_check_uses_the_whole_frame_for_pairs(self):
        calls = []
        real = remix.distance

        def spy(fa, fb, hardened=True):
            calls.append(hardened)
            return real(fa, fb, hardened)
        remix.distance = spy
        self.addCleanup(setattr, remix, "distance", real)
        tmp = tempfile.mkdtemp(prefix="remix-test-", dir=os.environ.get("REMIX_TEST_TMP"))
        self.addCleanup(shutil.rmtree, tmp, True)
        A.save(os.path.join(tmp, "reference.png"))
        pages = {"article": article((250, 246, 240), ORANGE, (40, 20, 10)), "table": table((10, 18, 14), GREEN, (215, 235, 225))}
        put(os.path.join(tmp, "contract.json"), json.dumps({
            "id": "t", "reference": {"ref": "t", "image": "reference.png"}, "subject": "test", "keep": [], "drop": [],
            "directions": [{"id": k, "concept": "", "seat": {}} for k in pages]}))
        for k, im in pages.items():
            os.makedirs(os.path.join(tmp, "directions", k))
            im.save(os.path.join(tmp, "directions", k, "shot-1360.png"))
        quiet_check(tmp)
        self.assertEqual(calls, [True, True, False])     # two against the reference, then the pair
        self.assertTrue(numbers(tmp)["pairs"][0]["distinct"])


class KnownLimits(unittest.TestCase):
    """A false accept that is still open (docs/remix.md, Limits). expectedFailure: a fix shows up as an unexpected success."""

    @unittest.expectedFailure
    def test_recoloured_copy_zoomed_to_its_centre_is_not_new(self):
        d = verdict(A, recoloured().crop((340, 225, 1020, 675)))     # the middle half, shown at twice the size
        self.assertNotEqual(d["verdict"], "NEW", d)


if __name__ == "__main__":
    unittest.main(verbosity=1)
