#!/usr/bin/env python3
import json
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

COLOURS = [(255, 40, 90), (0, 150, 255), (255, 170, 0), (0, 190, 110), (170, 80, 255)]
STRIP_BG, STRIP_FG, STRIP_DIM = (22, 22, 28), (255, 255, 255), (170, 176, 190)
MIN_CANVAS = 520


def font(size):
    for name in ("arial.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    try:
        return ImageFont.load_default(size)
    except TypeError:
        return ImageFont.load_default()


def wrap(draw, text, fnt, width):
    lines, line = [], ""
    for word in str(text).split(" "):
        trial = (line + " " + word).strip()
        if draw.textlength(trial, font=fnt) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    lines.append(line)
    out = []
    for ln in lines:
        while draw.textlength(ln, font=fnt) > width and len(ln) > 4:
            cut = len(ln)
            while cut > 1 and draw.textlength(ln[:cut], font=fnt) > width:
                cut -= 1
            out.append(ln[:cut])
            ln = ln[cut:]
        out.append(ln)
    return out


def region(boxes, pad, scale, size):
    x0 = min(b["x"] for b in boxes) - pad
    y0 = min(b["y"] for b in boxes) - pad
    x1 = max(b["x"] + b["w"] for b in boxes) + pad
    y1 = max(b["y"] + b["h"] for b in boxes) + pad
    px0, py0 = max(0, math.floor(x0 * scale)), max(0, math.floor(y0 * scale))
    px1, py1 = min(size[0], math.ceil(x1 * scale)), min(size[1], math.ceil(y1 * scale))
    if px1 <= px0 or py1 <= py0:
        raise ValueError("the boxes lie outside the picture (%dx%d px)" % size)
    return px0, py0, px1, py1


def cutout(im, job, scale, pad, up, max_side):
    boxes = [b for b in job["boxes"] if b["w"] >= 0 and b["h"] >= 0]
    if not boxes:
        raise ValueError("no boxes")
    px0, py0, px1, py1 = region(boxes, pad, scale, im.size)
    crop = im.crop((px0, py0, px1, py1)).convert("RGB")
    cw, ch = crop.size
    factor = float(up)
    if max(cw, ch) * factor > max_side:
        factor = max(1.0, math.floor(max_side / max(cw, ch)))
    if max(cw, ch) * factor > max_side:
        factor = max_side / max(cw, ch)
        big = crop.resize((max(1, round(cw * factor)), max(1, round(ch * factor))), Image.NEAREST)
    else:
        big = crop.resize((round(cw * factor), round(ch * factor)), Image.NEAREST)
    ow, oh = big.size
    k = scale * factor
    ox, oy = px0 * factor, py0 * factor

    def X(css):
        return css * k - ox

    def Y(css):
        return css * k - oy

    overlay = Image.new("RGBA", big.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    lab = font(11)
    css_x0, css_x1 = px0 / scale, px1 / scale
    css_y0, css_y1 = py0 / scale, py1 / scale
    gx = math.ceil(css_x0 / 4) * 4
    while gx <= css_x1:
        strong = gx % 16 == 0
        d.line([(X(gx), 0), (X(gx), oh)], fill=(90, 90, 110, 110 if strong else 48), width=1)
        if strong and factor >= 2:
            d.text((X(gx) + 2, 1), str(gx), fill=(90, 90, 110, 230), font=lab)
        gx += 4
    gy = math.ceil(css_y0 / 4) * 4
    while gy <= css_y1:
        strong = gy % 16 == 0
        d.line([(0, Y(gy)), (ow, Y(gy))], fill=(90, 90, 110, 110 if strong else 48), width=1)
        if strong and factor >= 2:
            d.text((2, Y(gy) + 1), str(gy), fill=(90, 90, 110, 230), font=lab)
        gy += 4
    for n, b in enumerate(boxes):
        c = COLOURS[n % len(COLOURS)]
        w = 2 if factor >= 2 else 1
        d.rectangle([X(b["x"]) - w, Y(b["y"]) - w, X(b["x"] + b["w"]) + w - 1, Y(b["y"] + b["h"]) + w - 1], outline=c + (255,), width=w)
    big = Image.alpha_composite(big.convert("RGBA"), overlay).convert("RGB")

    canvas_w = max(ow, MIN_CANVAS)
    probe = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    head, body = font(15), font(13)
    rows = [(t, head, STRIP_FG) for t in wrap(probe, job.get("title", ""), head, canvas_w - 20)]
    for line in job.get("lines", []):
        rows += [(t, body, STRIP_DIM if str(line).startswith("expected") else STRIP_FG) for t in wrap(probe, line, body, canvas_w - 20)]
    note = "cut-out %d,%d to %d,%d CSS px, %sx, grid 4 px" % (round(css_x0), round(css_y0), round(css_x1), round(css_y1), ("%g" % round(factor, 2)))
    rows.append((note, lab, STRIP_DIM))
    strip_h = 12 + sum(int(getattr(f, "size", 13)) + 5 for _, f, _ in rows)
    out = Image.new("RGB", (canvas_w, oh + strip_h), STRIP_BG)
    out.paste(big, (0, 0))
    dd = ImageDraw.Draw(out)
    y = oh + 8
    for text, f, colour in rows:
        dd.text((10, y), text, fill=colour, font=f)
        y += int(getattr(f, "size", 13)) + 5
    os.makedirs(os.path.dirname(os.path.abspath(job["out"])), exist_ok=True)
    out.save(job["out"])
    return {"out": job["out"], "width": out.size[0], "height": out.size[1], "up": round(factor, 3), "crop_css": [round(css_x0, 1), round(css_y0, 1), round(css_x1, 1), round(css_y1, 1)], "image_height": oh}


def run(spec):
    scale = float(spec.get("scale", 2))
    pad = float(spec.get("pad", 16))
    up = float(spec.get("up", 4))
    max_side = int(spec.get("max_side", 2400))
    files, ok = [], True
    with Image.open(spec["image"]) as im:
        im.load()
        for job in spec["jobs"]:
            try:
                files.append(cutout(im, job, scale, pad, up, max_side))
            except Exception as e:
                ok = False
                files.append({"out": job.get("out"), "error": str(e)})
    return {"ok": ok, "files": files}


def main(argv):
    if len(argv) != 2:
        print(json.dumps({"ok": False, "error": "usage: python -E -P measure/zoom.py <job.json>"}))
        return 2
    try:
        with open(argv[1], encoding="utf-8") as f:
            spec = json.load(f)
        result = run(spec)
    except Exception as e:
        print(json.dumps({"ok": False, "error": "%s: %s" % (type(e).__name__, e)}))
        return 1
    print(json.dumps(result))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
