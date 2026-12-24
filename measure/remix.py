#!/usr/bin/env python3
"""remix.py - the measuring half of remix mode (see docs/remix.md and .claude/skills/remix/SKILL.md).

A remix keeps a reference's principles and drops its surface. This tool measures the surface, from pixels,
on axes that do not share an answer with the designer who made the page:

  structure  where things are: edge map + ink map on a coarse grid, colour-blind, also tried mirrored,
             on the content box alone and half against half
  palette    which colours: weighted OKLab clusters, the accent (chromatic pixels) compared on its own
  character  accent share, accent hue families, quiet ground, tone (used by the KEEP checks)

  python -E -P measure/remix.py init <ref-id> <slug> [--image <path>]     scaffold remix/<NNN>-<slug>/
  python -E -P measure/remix.py fingerprint <image>                        numbers for one image
  python -E -P measure/remix.py distance <a> <b>                           structure and palette distance, verdict
  python -E -P measure/remix.py check <remix-dir> [--reference <image>]    every direction vs the reference, vs each
                                                                      other, KEEP metrics, contrast, role lint
                                                                      -> proof/numbers.json, proof/report.md
  python -E -P measure/remix.py sheet <remix-dir> [--reference <image>]    proof/sheet.png (our renders only); with
                                                                      --reference also proof/compare.local.png,
                                                                      the reference beside them (never committed)
  python -E -P measure/remix.py calibrate <pairs.json> [--root <farm>]     table for labelled pairs (thresholds)
  python -E -P measure/remix.py lint <css>...                              raw colours and [data-*] in role-only CSS, as JSON
  python -E -P measure/remix.py contrast <css>...                          WCAG ratio of the text and ground roles, as JSON

Needs Pillow only (requirements.txt). Exit code of check: 0 all measured checks pass, 1 otherwise.
"""
import functools
import json
import math
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))

# ---- thresholds: measured on labelled real pairs, see docs/remix.md "Calibration" ---------------------------
T_STRUCTURE = 0.60   # structure distance below this = same skeleton
T_ACCENT = 0.12      # accent distance (OKLab) below this = same accent colour
T_HUE = 30.0         # accent hue gap (degrees) below this = same hue family
T_SURFACE = 0.08     # ground distance, used only when the reference has no accent at all
CHROMA_MIN = 0.06    # OKLab chroma above which a pixel counts as coloured
QUIET_EDGE = 0.06    # a grid cell whose mean edge strength is below this is quiet ground

AW, AH = 192, 128    # analysis size; every image is stretched to it
VIEWPORTS = {"1360": (1360, 900), "390": (390, 844)}   # check measures first viewports only, never full pages
_LIN = [((v / 255) / 12.92) if v <= 10 else (((v / 255) + 0.055) / 1.055) ** 2.4 for v in range(256)]


def oklab(r, g, b):
    r, g, b = _LIN[r], _LIN[g], _LIN[b]
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


_oklab_of = functools.lru_cache(maxsize=None)(oklab)   # an image repeats its colours; same function, same values


def to_hex(lab):
    L, a, b = lab
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
           -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
           -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    out = []
    for v in rgb:
        v = max(0.0, min(1.0, v))
        v = 12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055
        out.append(round(max(0.0, min(1.0, v)) * 255))
    return "#%02x%02x%02x" % tuple(out)


def _read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def _load(path):
    return json.loads(_read(path))


def dist(p, q):
    return math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2)


def clusters(labs, top):
    """Coarse OKLab bins, the heaviest 'top' of them as (weight, mean colour); weights sum to 1."""
    bins = {}
    keys = {}
    for lab in labs:
        k = keys.get(lab)
        if k is None:
            L, a, b = lab
            k = keys[lab] = (int(L / 0.05), int(math.floor(a / 0.03)), int(math.floor(b / 0.03)))
        else:
            L, a, b = lab
        e = bins.get(k)
        if e is None:
            bins[k] = [1, L, a, b]
        else:
            e[0] += 1; e[1] += L; e[2] += a; e[3] += b
    best = sorted(bins.values(), key=lambda e: -e[0])[:top]
    total = sum(e[0] for e in best) or 1
    return [(e[0] / total, (e[1] / e[0], e[2] / e[0], e[3] / e[0])) for e in best]


def emd(A, B):
    """Greedy transport cost between two weighted colour sets (an upper bound of the earth mover's distance)."""
    if not A or not B:
        return 0.0 if not A and not B else 1.0
    ra, rb = [w for w, _ in A], [w for w, _ in B]
    pairs = sorted((dist(ca, cb), i, j) for i, (_, ca) in enumerate(A) for j, (_, cb) in enumerate(B))
    cost = 0.0
    for d, i, j in pairs:
        m = min(ra[i], rb[j])
        if m > 0:
            cost += m * d; ra[i] -= m; rb[j] -= m
    return cost


def pool(grid, w, h, cw, ch):
    """Mean-pool a w*h list into (w/cw)*(h/ch) cells."""
    gw, gh = w // cw, h // ch
    out = [0.0] * (gw * gh)
    for y in range(gh * ch):
        row = y * w
        oy = (y // ch) * gw
        for x in range(gw * cw):
            out[oy + x // cw] += grid[row + x]
    n = cw * ch
    return [v / n for v in out], gw, gh


def corr(a, b):
    n = len(a)
    if n < 4:
        return 0.0
    ma, mb = sum(a) / n, sum(b) / n
    va = sum((x - ma) ** 2 for x in a); vb = sum((y - mb) ** 2 for y in b)
    if va < 1e-12 or vb < 1e-12:
        return 1.0 if va < 1e-12 and vb < 1e-12 else 0.0
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / math.sqrt(va * vb)


def corr_shift(a, b, gw, gh, reach=1):
    """Best correlation of two gw*gh grids over shifts of up to 'reach' cells (a copy nudged sideways stays a copy)."""
    best = -1.0
    for dy in range(-reach, reach + 1):
        for dx in range(-reach, reach + 1):
            xa, xb = [], []
            for y in range(max(0, dy), min(gh, gh + dy)):
                for x in range(max(0, dx), min(gw, gw + dx)):
                    xa.append(a[y * gw + x]); xb.append(b[(y - dy) * gw + (x - dx)])
            best = max(best, corr(xa, xb))
    return best


def mirror(g, gw, gh):
    return [g[y * gw + (gw - 1 - x)] for y in range(gh) for x in range(gw)]


def _pixels(im):
    im = im.convert("RGB").resize((AW, AH), Image.LANCZOS)
    return list(getattr(im, "get_flattened_data", im.getdata)())


def _structure_maps(labs):
    """Edge map (relative to the image's own strong edges) and ink map (distance from the ground colour), pooled."""
    n = len(labs)
    Ls = [l[0] for l in labs]
    mag = [0.0] * n
    for y in range(1, AH - 1):
        i = y * AW + 1
        j = i + AW - 2
        mag[i:j] = [abs(r - l) + abs(d - u) for r, l, d, u in zip(Ls[i + 1:j + 1], Ls[i - 1:j - 1], Ls[i + AW:j + AW], Ls[i - AW:j - AW])]
    ref = max(0.02, sorted(mag)[int(n * 0.95)])
    edges = [min(1.0, m / ref) for m in mag]
    ground = clusters(labs, 1)[0][1]
    inks = {}
    ink = [inks[l] if l in inks else inks.setdefault(l, min(1.0, dist(l, ground) / 0.25)) for l in labs]
    maps = {}
    for name, g in (("edges", edges), ("ink", ink)):
        fine, fw, fh = pool(g, AW, AH, 8, 8)       # 24 x 16
        mid, mw, mh = pool(g, AW, AH, 16, 16)      # 12 x 8
        maps[name] = {"fine": [round(v, 4) for v in fine], "mid": [round(v, 4) for v in mid]}
    return maps, ink, Ls


def _content_box(ink):
    """Where the content is, as fractions (x0, y0, x1, y1); None when it fills the frame or is too small to trust."""
    cols = [sum(1 for y in range(AH) if ink[y * AW + x] > 0.2) / AH for x in range(AW)]
    rows = [sum(1 for x in range(AW) if ink[y * AW + x] > 0.2) / AW for y in range(AH)]
    xs = [x for x, v in enumerate(cols) if v >= 0.015]
    ys = [y for y, v in enumerate(rows) if v >= 0.015]
    if not xs or not ys:
        return None
    x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    if x1 - x0 < AW * 0.25 or y1 - y0 < AH * 0.25:
        return None
    if x1 - x0 >= AW * 0.94 and y1 - y0 >= AH * 0.94:
        return None
    return x0 / AW, y0 / AH, x1 / AW, y1 / AH


def fingerprint(path):
    """path: an image file, or an already opened PIL image (calibration variants)."""
    im = path if isinstance(path, Image.Image) else Image.open(path)
    path = getattr(im, "filename", "") or "(variant)"
    size = im.size
    px = _pixels(im)
    labs = [_oklab_of(r, g, b) for r, g, b in px]
    n = len(labs)

    surface = clusters(labs, 12)
    chroma = [(L, a, b) for L, a, b in labs if math.hypot(a, b) > CHROMA_MIN]
    accent_share = len(chroma) / n
    accent = clusters(chroma, 6) if accent_share >= 0.002 else []

    # hue families: 30-degree bins of the coloured pixels; a family is a run of neighbouring bins
    bins, vec = [0] * 12, [[0.0, 0.0] for _ in range(12)]
    for L, a, b in chroma:
        i = int((math.degrees(math.atan2(b, a)) % 360) // 30) % 12
        c = math.hypot(a, b)
        bins[i] += 1; vec[i][0] += a / c; vec[i][1] += b / c
    tot = sum(bins) or 1
    share = [v / tot for v in bins]
    families = []
    if chroma:
        start = next((i for i in range(12) if share[i] < 0.04), 0)
        run = []
        for k in range(1, 13):
            i = (start + k) % 12
            if share[i] >= 0.04:
                run.append(i)
            elif run:
                families.append(run); run = []
        if run:
            families.append(run)
    fam = []
    for run in families:
        w = sum(share[i] for i in run)
        sx = sum(vec[i][0] for i in run)      # circular mean of the pixels' own hues
        sy = sum(vec[i][1] for i in run)
        fam.append({"share": round(w, 3), "hue": round(math.degrees(math.atan2(sy, sx)) % 360, 1)})
    fam.sort(key=lambda f: -f["share"])
    major = [f for f in fam if f["share"] >= 0.2]

    # structure maps of the whole frame, and of the content box alone ("tight"): a copy shrunk inside a border or
    # given wide margins has the same content box as the original
    maps, ink, Ls = _structure_maps(labs)
    box = _content_box(ink)
    if box:
        w, h = im.size
        crop = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
        tight = _structure_maps([_oklab_of(r, g, b) for r, g, b in _pixels(crop)])[0]
    else:
        tight = maps
    quiet = sum(1 for v in maps["edges"]["fine"] if v < QUIET_EDGE) / len(maps["edges"]["fine"])
    sl = sorted(Ls)

    return {
        "image": os.path.basename(path), "size": list(size),
        "metrics": {
            "tone": round(sum(Ls) / n, 3),
            "contrast_span": round(sl[int(n * 0.95)] - sl[int(n * 0.05)], 3),
            "accent_share": round(accent_share, 4),
            "accent_hues": len(major),
            "accent_hue": major[0]["hue"] if major else (fam[0]["hue"] if fam else None),
            "quiet": round(quiet, 3),
        },
        "hue_families": fam,
        "surface": [{"w": round(w, 3), "hex": to_hex(c), "lab": [round(v, 4) for v in c]} for w, c in surface],
        "accent": [{"w": round(w, 3), "hex": to_hex(c), "lab": [round(v, 4) for v in c]} for w, c in accent],
        "maps": maps,
        "tight": tight,
    }


def _pal(fp, key):
    return [(e["w"], tuple(e["lab"])) for e in fp[key]]


def _halves(g, split):
    """The two halves of a 24 x 16 grid: left/right ("lr") or top/bottom ("tb")."""
    if split == "lr":
        return [[g[y * 24 + x] for y in range(16) for x in range(x0, x0 + 12)] for x0 in (0, 12)]
    return [g[y0 * 24:(y0 + 8) * 24] for y0 in (0, 8)]


def _block_sim(a, b):
    """Half against half: a copy cut in two and reassembled in another order still matches block by block."""
    best = -1.0
    for split in ("lr", "tb"):
        ha, hb = _halves(a, split), _halves(b, split)
        best = max(best, sum(max(corr(x, y) for y in hb) for x in ha) / 2)
    return best


WHOLE = (("maps", "maps"),)
HARDENED = (("maps", "maps"), ("tight", "tight"), ("maps", "tight"), ("tight", "maps"))


def _struct_sim(fa, fb, flip, hardened):
    """[edges, ink] similarity. Whole frame always; with 'hardened' also content box and half-by-half."""
    sims = []
    for name in ("edges", "ink"):
        best = -1.0
        for ka, kb in (HARDENED if hardened else WHOLE):
            a, b = fa[ka][name], fb[kb][name]
            bf, bm = b["fine"], b["mid"]
            if flip:
                bf, bm = mirror(bf, 24, 16), mirror(bm, 12, 8)
            best = max(best, 0.5 * corr_shift(a["fine"], bf, 24, 16) + 0.5 * corr(a["mid"], bm))
            if hardened and ka == kb:
                best = max(best, _block_sim(a["fine"], bf))
        sims.append(best)
    return sims


def distance(fa, fb, hardened=True):
    """fa is the reference side. Returns the numbers and a verdict: NEW, RESKIN, PALETTE-LIFT or COPY.

    hardened=True (against a reference): the structure test also compares the content box alone and half against
    half, which catches a copy that was framed, given margins or cut and rearranged. Those tricks need the
    reference's pixels, so between two directions (hardened=False) only the whole frame is compared: the extra
    comparisons would turn away honest pages that merely share a column of rows."""
    sp, sf = _struct_sim(fa, fb, False, hardened), _struct_sim(fa, fb, True, hardened)
    plain, flipped = max(sp), max(sf)     # either map calling it similar is enough
    sim = max(plain, flipped)
    structure = round(1 - max(0.0, min(1.0, sim)), 3)
    surface = round(emd(_pal(fa, "surface"), _pal(fb, "surface")), 3)
    ha, hb = fa["metrics"]["accent_hue"], fb["metrics"]["accent_hue"]
    if fa["accent"] and fb["accent"]:
        accent = round(emd(_pal(fa, "accent"), _pal(fb, "accent")), 3)
        gap = abs(ha - hb) % 360
        hue_gap = round(min(gap, 360 - gap), 1)
        palette_far = accent >= T_ACCENT and hue_gap >= T_HUE
    elif fa["accent"] or fb["accent"]:
        accent, hue_gap, palette_far = 1.0, None, True      # one side has no colour at all
    else:
        accent, hue_gap, palette_far = 0.0, None, surface >= T_SURFACE
    structure_far = structure >= T_STRUCTURE
    verdict = ("NEW" if structure_far and palette_far else "PALETTE-LIFT" if structure_far
               else "RESKIN" if palette_far else "COPY")
    best = sf if flipped > plain else sp
    return {"structure": structure, "edges_sim": round(best[0], 3), "ink_sim": round(best[1], 3),
            "mirrored_closer": flipped > plain, "accent": accent, "hue_gap": hue_gap,
            "surface": surface, "structure_far": structure_far, "palette_far": palette_far, "verdict": verdict}


def pixel_diff(pa, pb):
    """Mean absolute pixel difference, 0..1. Kept only to show why it was rejected as the anti-copy measure."""
    a = _pixels(pa if isinstance(pa, Image.Image) else Image.open(pa))
    b = _pixels(pb if isinstance(pb, Image.Image) else Image.open(pb))
    return round(sum(abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2]) for x, y in zip(a, b)) / (AW * AH * 765), 3)


# ---- contrast and role lint (the farm's own rules, checked from the direction's files) ----------------------
def _hex_rgb(v):
    v = v.strip().lower()
    m = re.fullmatch(r"#([0-9a-f]{3}|[0-9a-f]{6})", v)
    if not m:
        return None
    h = m.group(1)
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _lum(rgb):
    r, g, b = (_LIN[c] for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def wcag(fg, bg):
    a, b = _lum(fg), _lum(bg)
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)


CONTRAST_PAIRS = [  # (text role, ground role, minimum, must)
    ("--ds-text-primary", "--ds-bg-app", 4.5, True), ("--ds-text-primary", "--ds-bg-surface", 4.5, True),
    ("--ds-text-secondary", "--ds-bg-app", 4.5, True), ("--ds-text-secondary", "--ds-bg-surface", 4.5, True),
    ("--ds-text-inverse", "--ds-bg-inverse", 4.5, True), ("--ds-text-on-accent", "--ds-bg-accent", 4.5, True),
    ("--ds-text-accent", "--ds-bg-app", 4.5, False), ("--ds-text-muted", "--ds-bg-app", 3.0, False),
]


def contrast_report(facets_css):
    roles = {}
    for name, value in re.findall(r"(--ds-[a-z0-9-]+)\s*:\s*([^;]+);", facets_css):
        roles.setdefault(name, value.strip())

    def resolve(name, depth=0):
        v = roles.get(name)
        m = re.fullmatch(r"var\((--ds-[a-z0-9-]+)\)", v or "")
        return resolve(m.group(1), depth + 1) if m and depth < 5 else v

    out = []
    for fg, bg, minimum, must in CONTRAST_PAIRS:
        a, b = _hex_rgb(resolve(fg) or ""), _hex_rgb(resolve(bg) or "")
        if a is None or b is None:
            out.append({"text": fg, "ground": bg, "ratio": None, "min": minimum, "must": must, "ok": None})
        else:
            r = round(wcag(a, b), 2)
            out.append({"text": fg, "ground": bg, "ratio": r, "min": minimum, "must": must, "ok": r >= minimum})
    return out


RAW = re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(|\[data-")


def role_lint(page_css):
    """Farm rule: component CSS reads only --ds-* roles. Returns the offending lines."""
    bad = []
    text = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), page_css, flags=re.S)
    for i, line in enumerate(text.splitlines(), 1):
        m = RAW.search(line)
        if m:
            bad.append({"line": i, "found": m.group(0), "text": line.strip()[:120]})
    return bad


# ---- commands -------------------------------------------------------------------------------------------------
def check_metric(check, metrics):
    v = metrics.get(check["metric"])
    ok = v is not None and ("min" not in check or v >= check["min"]) and ("max" not in check or v <= check["max"])
    return {"metric": check["metric"], "value": v, "min": check.get("min"), "max": check.get("max"), "ok": ok}


def find_reference(contract, remix_dir, override):
    cands = [override] if override else []
    img = contract["reference"]["image"]
    cands += [img, os.path.join(ROOT, img), os.path.join(remix_dir, img)]
    if os.environ.get("DESIGN_FARM_REFS"):
        cands.append(os.path.join(os.environ["DESIGN_FARM_REFS"], *img.replace("\\", "/").split("/")[1:]))
    for c in cands:
        if c and os.path.isfile(c):
            return c
    sys.exit("reference image not found (it is local-only). Pass --reference <image> or set DESIGN_FARM_REFS. Tried: "
             + ", ".join(str(c) for c in cands))


def cmd_check(remix_dir, override=None, width="1360"):
    contract = _load(os.path.join(remix_dir, "contract.json"))
    jpath = os.path.join(remix_dir, "judgement.json")
    judgement = _load(jpath) if os.path.isfile(jpath) else {}
    ref_fp = fingerprint(find_reference(contract, remix_dir, override))
    ids = [d["id"] for d in contract["directions"]]
    fps, result, failed = {}, {}, False

    for did in ids:
        ddir = os.path.join(remix_dir, "directions", did)
        shot = os.path.join(ddir, "shot-%s.png" % width)
        if not os.path.isfile(shot):
            result[did] = {"status": "NOT RENDERED", "missing": os.path.relpath(shot, remix_dir)}
            failed = True
            continue
        # The measure stretches every image to one frame, so a full-page or wider render hides a copy in a corner
        # (a recoloured reference above the fold of a 3x-tall page scored NEW): only the viewport is measured.
        with Image.open(shot) as im:
            shot_size = im.size
        want = VIEWPORTS.get(str(width))
        if shot_size[0] != int(width) or (want and shot_size != want):
            result[did] = {"status": "WRONG SIZE", "size": list(shot_size),
                           "want": list(want) if want else [int(width), None]}
            failed = True
            continue
        fp = fps[did] = fingerprint(shot)
        vs_ref = distance(ref_fp, fp)
        keep = []
        for k in contract["keep"]:
            c = k["check"]
            if "metric" in c:
                keep.append({"id": k["id"], "kind": "measured", **check_metric(c, fp["metrics"])})
            else:
                j = judgement.get("keep", {}).get(did, {}).get(k["id"])
                keep.append({"id": k["id"], "kind": "eye", "question": c["eye"],
                             "ok": None if j is None else bool(j.get("pass")), "evidence": (j or {}).get("evidence")})
        drop = []
        for d in contract["drop"]:
            j = judgement.get("drop", {}).get(did, {}).get(d["id"])
            drop.append({"id": d["id"], "ok": None if j is None else bool(j.get("absent")), "evidence": (j or {}).get("evidence")})
        facets = os.path.join(ddir, "facets.css")
        page = os.path.join(ddir, "page.css")
        contrast = contrast_report(_read(facets)) if os.path.isfile(facets) else []
        lint = role_lint(_read(page)) if os.path.isfile(page) else []
        measured_ok = (vs_ref["verdict"] == "NEW" and all(k["ok"] for k in keep if k["kind"] == "measured")
                       and not any(c["must"] and c["ok"] is False for c in contrast) and not lint)
        eye = [k["ok"] for k in keep if k["kind"] == "eye"] + [d["ok"] for d in drop]
        status = ("FAIL" if not measured_ok or any(e is False for e in eye)
                  else "MEASURED OK, UNJUDGED" if any(e is None for e in eye) else "PASS")
        failed = failed or not measured_ok
        result[did] = {"status": status, "metrics": fp["metrics"], "vs_reference": vs_ref, "keep": keep, "drop": drop,
                       "contrast": contrast, "role_lint": lint,
                       "accent": [a["hex"] for a in fp["accent"][:3]], "ground": fp["surface"][0]["hex"]}

    pairs = []
    done = [d for d in ids if d in fps]
    for i, a in enumerate(done):
        for b in done[i + 1:]:
            d = distance(fps[a], fps[b], hardened=False)
            distinct = d["verdict"] == "NEW"
            failed = failed or not distinct
            pairs.append({"a": a, "b": b, **d, "distinct": distinct})

    numbers = {"remix": contract["id"], "reference": contract["reference"]["ref"],
               "thresholds": {"structure": T_STRUCTURE, "accent": T_ACCENT, "hue": T_HUE, "surface": T_SURFACE},
               "reference_metrics": ref_fp["metrics"], "reference_accent": [a["hex"] for a in ref_fp["accent"][:3]],
               "directions": result, "pairs": pairs,
               "chosen": judgement.get("chosen"), "ranking": judgement.get("ranking"), "why": judgement.get("why"),
               "judge": judgement.get("judge")}
    proof = os.path.join(remix_dir, "proof")
    os.makedirs(proof, exist_ok=True)
    with open(os.path.join(proof, "numbers.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(numbers, f, indent=2, ensure_ascii=False); f.write("\n")
    with open(os.path.join(proof, "report.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_report(contract, numbers))
    print(render_report(contract, numbers))
    return 1 if failed else 0


def _yn(v):
    return "yes" if v is True else "NO" if v is False else "unjudged"


def render_report(contract, n):
    L = ["# Remix proof: %s" % contract["id"], "",
         "Reference: %s. Subject: %s" % (n["reference"], contract["subject"]), "",
         "Thresholds: structure >= %(structure)s, accent >= %(accent)s and hue gap >= %(hue)s degrees." % n["thresholds"],
         "Reference metrics: %s, accent %s." % (json.dumps(n["reference_metrics"]), ", ".join(n["reference_accent"]) or "none"), "",
         "## Each direction against the reference", "",
         "| direction | structure | accent | hue gap | verdict | status |", "|---|---|---|---|---|---|"]
    for did, r in n["directions"].items():
        if "vs_reference" not in r:
            L.append("| %s | - | - | - | - | %s |" % (did, r["status"])); continue
        v = r["vs_reference"]
        L.append("| %s | %s%s | %s | %s | %s | %s |" % (did, v["structure"], " (mirrored)" if v["mirrored_closer"] else "",
                                                      v["accent"], v["hue_gap"], v["verdict"], r["status"]))
    L += ["", "## The directions against each other", "", "| pair | structure | accent | hue gap | distinct |", "|---|---|---|---|---|"]
    for p in n["pairs"]:
        L.append("| %s / %s | %s | %s | %s | %s |" % (p["a"], p["b"], p["structure"], p["accent"], p["hue_gap"], _yn(p["distinct"])))
    L += ["", "## KEEP: the principles", ""]
    for did, r in n["directions"].items():
        if "keep" not in r:
            continue
        L.append("**%s** (ground %s, accent %s)" % (did, r["ground"], ", ".join(r["accent"]) or "none"))
        for k in r["keep"]:
            if k["kind"] == "measured":
                rng = " ".join(x for x in ("min %s" % k["min"] if k["min"] is not None else "", "max %s" % k["max"] if k["max"] is not None else "") if x)
                L.append("- %s: %s = %s (%s) -> %s" % (k["id"], k["metric"], k["value"], rng, _yn(k["ok"])))
            else:
                L.append("- %s: by eye -> %s%s" % (k["id"], _yn(k["ok"]), ". " + k["evidence"] if k.get("evidence") else ""))
        L.append("- DROP absent: " + "; ".join("%s %s" % (d["id"], _yn(d["ok"])) for d in r["drop"]))
        bad = [c for c in r["contrast"] if c["ok"] is False]
        worst = min((c for c in r["contrast"] if c["ratio"]), key=lambda c: c["ratio"] / c["min"], default=None)
        L.append("- contrast: %s%s" % ("all pairs hold" if not bad else "; ".join("%s on %s = %s (needs %s)" % (c["text"], c["ground"], c["ratio"], c["min"]) for c in bad),
                                       ", tightest %s on %s = %s" % (worst["text"], worst["ground"], worst["ratio"]) if worst else ""))
        L.append("- role lint (page.css reads roles only): %s" % ("clean" if not r["role_lint"] else "; ".join("line %s %s" % (b["line"], b["found"]) for b in r["role_lint"])))
        L.append("")
    if n.get("chosen"):
        L += ["## Chosen: %s" % n["chosen"], "", n.get("why") or "", "",
              "Ranking: %s. Judge: %s." % (", ".join(n.get("ranking") or []), n.get("judge") or "not recorded"), ""]
    else:
        L += ["## Chosen", "", "Not judged yet: write judgement.json and run check again.", ""]
    return "\n".join(L) + "\n"


def _font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:                      # Pillow < 10.1
        return ImageFont.load_default()


def _tile(path, first_viewport=True):
    im = Image.open(path).convert("RGB")
    if first_viewport:                     # our renders: the judged 1360 x 900 viewport; a reference is shown whole
        im = im.crop((0, 0, im.width, min(im.height, round(im.width * 900 / 1360))))
    im.thumbnail((680, 510))
    return im


def _pair(a, b, width=680, tallest=1500):
    """Two images at one scale and one height, so a thing at the same place sits at the same place."""
    out = []
    for p in (a, b):
        im = Image.open(p).convert("RGB")
        out.append(im.resize((width, max(1, round(im.height * width / im.width)))))
    h = min(out[0].height, out[1].height, tallest)
    return [im.crop((0, 0, width, h)) for im in out]


def _labels(did, r):
    v = r.get("vs_reference")
    if not v:
        return [did, r.get("status", "not measured"), ""]
    keep, drop = r["keep"], r["drop"]
    judged = [k for k in keep if k["ok"] is not None]
    contrast_bad = [c for c in r["contrast"] if c["must"] and c["ok"] is False]
    return ["%s: %s" % (did, r["status"]),
            "anti-copy: %s  (structure %s, accent %s, hue gap %s)" % (v["verdict"], v["structure"], v["accent"], v["hue_gap"]),
            "keep %d/%d  drop absent %d/%d  contrast %s  roles %s" % (
                sum(1 for k in judged if k["ok"]), len(keep), sum(1 for d in drop if d["ok"]), len(drop),
                "ok" if not contrast_bad else "FAIL", "clean" if not r["role_lint"] else "RAW COLOUR")]


def _compose(tiles, out, quiet=False):
    pad, bar, f = 20, 76, _font(17)
    W = pad + sum(t[0].width + pad for t in tiles)
    H = pad + bar + max(t[0].height for t in tiles) + pad
    sheet = Image.new("RGB", (W, H), (244, 244, 242))
    draw = ImageDraw.Draw(sheet)
    x = pad
    for im, lines in tiles:
        for i, line in enumerate(lines):
            draw.text((x, pad + i * 23), line, fill=(18, 18, 18) if i == 0 else (70, 70, 70), font=f)
        sheet.paste(im, (x, pad + bar))
        x += im.width + pad
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out)
    if not quiet:
        print(out, "%dx%d" % sheet.size)


def cmd_sheet(remix_dir, reference=None):
    contract = _load(os.path.join(remix_dir, "contract.json"))
    npath = os.path.join(remix_dir, "proof", "numbers.json")
    numbers = _load(npath) if os.path.isfile(npath) else {"directions": {}}
    tiles = []
    for d in contract["directions"]:
        p = os.path.join(remix_dir, "directions", d["id"], "shot-1360.png")
        if os.path.isfile(p):
            lines = _labels(d["id"], numbers["directions"].get(d["id"], {}))
            if numbers.get("chosen") == d["id"]:
                lines[0] += "  (chosen)"
            tiles.append((_tile(p), lines))
    if not tiles:
        sys.exit("no renders found")
    _compose(tiles, os.path.join(remix_dir, "proof", "sheet.png"))
    if reference:
        ref = (_tile(find_reference(contract, remix_dir, reference), False),
               ["reference: %s" % contract["reference"]["ref"], "third-party work: this sheet stays on this machine", ""])
        _compose([ref] + tiles, os.path.join(remix_dir, "proof", "compare.local.png"))


def cmd_init(ref_id, slug, image=None):
    num = ref_id.split("-")[0]
    rdir = os.path.join(ROOT, "remix", "%s-%s" % (num, slug))
    cpath = os.path.join(rdir, "contract.json")
    if os.path.exists(cpath):
        sys.exit("refusing to overwrite %s" % cpath)
    if image is None:
        reg = _load(os.path.join(ROOT, "registry.json"))
        ref = next((r for r in reg["refs"] if r["id"] == ref_id), None)
        if ref is None:
            sys.exit("reference %s is not in registry.json; harvest or register it first, or pass --image" % ref_id)
        image = ref["file"]
    path = image if os.path.isfile(image) else os.path.join(ROOT, image)
    fp = fingerprint(path) if os.path.isfile(path) and not path.endswith(".html") else None
    contract = {
        "id": "%s-%s" % (num, slug), "created": "", "reference": {"ref": ref_id, "image": image.replace("\\", "/")},
        "subject": "TODO: the screen to design and its job, with real content.",
        "keep": [{"id": "TODO", "principle": "TODO: what the reference does", "why": "TODO: why it works",
                  "check": {"metric": "accent_share", "min": 0.0, "max": 1.0}},
                 {"id": "TODO-2", "principle": "TODO", "why": "TODO", "check": {"eye": "TODO: a yes/no question a judge answers from the render"}}],
        "drop": [{"id": "TODO", "axis": "palette | structure | motif | type | shape", "trait": "TODO: a recognisable surface trait that must not come along"}],
        "directions": [{"id": "TODO", "concept": "TODO: one line",
                        "seat": {"tone": "", "hue": "", "archetype": "", "depth": "", "shape": "", "type": "", "density": ""}}],
    }
    os.makedirs(os.path.join(rdir, "directions"), exist_ok=True)
    with open(cpath, "w", encoding="utf-8", newline="\n") as f:
        json.dump(contract, f, indent=2); f.write("\n")
    print("created", cpath)
    if fp:
        print("reference metrics:", json.dumps(fp["metrics"]))
        print("reference accent:", ", ".join(a["hex"] for a in fp["accent"][:4]) or "none", "| ground:", fp["surface"][0]["hex"])
    else:
        print("reference image not found locally (%s): fingerprint it later with: python -E -P measure/remix.py fingerprint <image>" % image)


def variant(im, kind):
    """A known transformation of an image, to label a pair without a second file."""
    im = im.convert("RGB")
    if kind == "mirror":
        return ImageOps.mirror(im)
    if kind == "invert":
        return ImageOps.invert(im)
    if kind == "small":
        return im.resize((int(im.width * 0.6), int(im.height * 0.6)))
    if kind == "cropshift":
        return im.crop((int(im.width * 0.03), int(im.height * 0.03), im.width, im.height))
    if kind.startswith("hue"):
        h, s, v = im.convert("HSV").split()
        turn = 43 if kind == "hue60" else 106
        out = Image.merge("HSV", (h.point(lambda x: (x + turn) % 256), s, v)).convert("RGB")
        w, hh = out.size
        if kind.endswith("mirror"):
            return ImageOps.mirror(out)
        if kind.endswith("framed"):          # shrunk to half size inside a black border
            framed = Image.new("RGB", (w, hh), (0, 0, 0))
            framed.paste(out.resize((w // 2, hh // 2)), (w // 4, hh // 4))
            return framed
        if kind.endswith("margin"):          # shrunk to 60 % on its own ground colour
            ground = out.getpixel((2, 2))
            wide = Image.new("RGB", (w, hh), ground)
            wide.paste(out.resize((int(w * 0.6), int(hh * 0.6))), (int(w * 0.2), int(hh * 0.2)))
            return wide
        if kind.endswith("swap-lr"):
            sw = Image.new("RGB", (w, hh))
            sw.paste(out.crop((w // 2, 0, w, hh)), (0, 0)); sw.paste(out.crop((0, 0, w // 2, hh)), (w - w // 2, 0))
            return sw
        if kind.endswith("swap-tb"):
            sw = Image.new("RGB", (w, hh))
            sw.paste(out.crop((0, hh // 2, w, hh)), (0, 0)); sw.paste(out.crop((0, 0, w, hh // 2)), (0, hh - hh // 2))
            return sw
        return out
    sys.exit("unknown variant %s" % kind)


def cmd_calibrate(pairs_file, root=None):
    base = root or ROOT
    pairs = _load(pairs_file)
    cache, wrong, strict, skipped = {}, 0, 0, 0

    def fp(p):
        key = json.dumps(p)
        if key not in cache:
            src = p["of"] if isinstance(p, dict) else p
            if not os.path.isabs(src):       # --root first (where the local images live), then this checkout
                src = next((c for c in (os.path.join(base, src), os.path.join(ROOT, src)) if os.path.isfile(c)), src)
            if not os.path.isfile(src):
                cache[key] = None
            else:
                im = Image.open(src)
                im = variant(im, p["variant"]) if isinstance(p, dict) else im
                cache[key] = (fingerprint(im), im)
        return cache[key]
    print("| pair | expect | structure | edges sim | ink sim | accent | hue gap | surface | pixel diff | verdict |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for p in pairs:
        A, B = fp(p["a"]), fp(p["b"])
        if A is None or B is None:
            skipped += 1
            print("| %s | %s | image not on this machine | | | | | | | SKIPPED |" % (p["name"], p["expect"])); continue
        (fa, pa), (fb, pb) = A, B
        d = distance(fa, fb)
        expect = p["expect"] if isinstance(p["expect"], list) else [p["expect"]]
        ok = d["verdict"] in expect or expect == ["INFO"]
        accepted = d["verdict"] == "NEW" and "NEW" not in expect and expect != ["INFO"]
        wrong += 1 if accepted else 0
        strict += 1 if (not ok and not accepted) else 0
        mark = "" if ok else " **FALSE ACCEPT**" if accepted else " (strict reject)"
        print("| %s | %s | %s%s | %s | %s | %s | %s | %s | %s | %s%s |" % (p["name"], " or ".join(expect), d["structure"], " (m)" if d["mirrored_closer"] else "",
              d["edges_sim"], d["ink_sim"], d["accent"], d["hue_gap"], d["surface"], pixel_diff(pa, pb), d["verdict"], mark))
    print("\n%d pairs: %d false accepts (a copy or reskin passed as NEW; must be 0), %d strict rejects (new work turned away), %d skipped"
          % (len(pairs), wrong, strict, skipped))
    return 1 if wrong else 0


def main(argv):
    def opt(name):
        if name in argv:
            i = argv.index(name); v = argv[i + 1]; del argv[i:i + 2]; return v
        return None
    if len(argv) < 2:
        print(__doc__); return 2
    cmd = argv[1]
    if cmd == "fingerprint" and len(argv) >= 3:
        fp = fingerprint(argv[2]); fp.pop("maps"); fp.pop("tight")
        print(json.dumps(fp, indent=2)); return 0
    sheet = opt("--sheet")
    if cmd == "distance" and len(argv) >= 4:
        d = distance(fingerprint(argv[2]), fingerprint(argv[3])); d["pixel_diff"] = pixel_diff(argv[2], argv[3])
        d["thresholds"] = {"structure": T_STRUCTURE, "accent": T_ACCENT, "hue_gap": T_HUE, "surface": T_SURFACE}
        if sheet:
            ta, tb = _pair(argv[2], argv[3])
            _compose([(ta, ["a: %s" % os.path.basename(argv[2]), "both at one scale, cut to the shorter of the two", ""]),
                      (tb, ["b: %s  %s" % (os.path.basename(argv[3]), d["verdict"]),
                                        "structure %s (far from %s)  accent %s  hue gap %s" % (d["structure"], T_STRUCTURE, d["accent"], d["hue_gap"]),
                                        "surface %s  pixel diff %s" % (d["surface"], d["pixel_diff"])])], sheet, quiet=True)
        print(json.dumps(d, indent=2)); return 0
    if cmd == "check" and len(argv) >= 3:
        both = "--with-sheet" in argv  # the numbers and the sheet in one start of Python
        if both:
            argv.remove("--with-sheet")
        ref = opt("--reference"); width = opt("--width") or "1360"
        code = cmd_check(argv[2], ref, width)
        if both:
            cmd_sheet(argv[2], ref)
        return code
    if cmd == "sheet" and len(argv) >= 3:
        ref = opt("--reference")
        cmd_sheet(argv[2], ref); return 0
    if cmd == "init" and len(argv) >= 4:
        image = opt("--image")
        cmd_init(argv[2], argv[3], image); return 0
    if cmd == "lint" and len(argv) >= 3:
        out = [dict(f, file=p) for p in argv[2:] for f in role_lint(_read(p))]
        print(json.dumps(out, indent=2)); return 1 if out else 0
    if cmd == "contrast" and len(argv) >= 3:
        out = contrast_report("\n".join(_read(p) for p in argv[2:]))
        print(json.dumps(out, indent=2)); return 0 if all(p["ok"] is not False for p in out if p["must"]) else 1
    if cmd == "calibrate" and len(argv) >= 3:
        root = opt("--root")
        return cmd_calibrate(argv[2], root)
    print(__doc__); return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
