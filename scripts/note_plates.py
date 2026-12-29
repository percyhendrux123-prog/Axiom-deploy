#!/usr/bin/env python3
"""Turn the note engravings and three older slides to stone on ink. Run before scripts/note-pictures.mjs.

  python3 scripts/note_plates.py OUT_DIR      (needs Pillow; public-domain scans in ~/Desk/Axiom/Notes)

Engravings: the scan is inverted, then tinted ink #121316 to stone #F1EDE4. Large solid blacks in the plate become a
mid grey instead of a slab of stone, so the lines still carry the picture. The slides are read from the last commit
that had the tan originals, so running this twice gives the same files.
"""
import io, os, subprocess, sys
from PIL import Image, ImageChops, ImageFilter, ImageOps
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTES = os.path.expanduser("~/Desk/Axiom/Notes")
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
OLD = "5baea75"
INK, STONE = (18, 19, 22), (241, 237, 228)


def old(path):
    return Image.open(io.BytesIO(subprocess.check_output(["git", "-C", ROOT, "show", f"{OLD}:{path}"]))).convert("RGB")


def scan(path, box, width, lo=0, hi=255):
    im = Image.open(os.path.join(NOTES, path)).convert("L")
    w, h = im.size
    im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    im = ImageOps.autocontrast(im, cutoff=1).point(lambda v: max(0, min(255, int((v - lo) * 255 / (hi - lo)))))
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def engraving(im, solid=1.0, er=9):
    im = im.convert("L").point(lambda v: max(0, min(255, int((v - 18) * 255 / 212))))  # paper all the way to ink
    inv = ImageOps.invert(im)
    if solid < 1:
        mass = inv.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MinFilter(er)).filter(ImageFilter.MaxFilter(er))
        mass = mass.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))
        inv = ImageChops.multiply(inv, mass.point(lambda v: int(255 - (1 - solid) * v)))
    return ImageOps.colorize(inv, black=INK, white=STONE)


def flip(im, paper):
    """Light slide to dark: paper becomes ink, black becomes stone, everything between keeps its order."""
    im = im.convert("L").point(lambda v: max(0, min(255, int((paper - v) * 255 / (paper - 18)))))
    return ImageOps.colorize(im, black=INK, white=STONE)


def neutral(im, ground):
    """Slide that was already dark but had gold on it: same light and dark, no gold."""
    im = im.convert("L").point(lambda v: max(0, min(255, int((v - ground) * 255 / (236 - ground)))))
    return ImageOps.colorize(im, black=INK, white=STONE)


def save(im, path):
    p = os.path.join(ROOT, path)
    if p.endswith("jpg"):  # the note pictures have a 210 KB budget (tests/audit-fixes.test.mjs)
        for q in range(88, 50, -4):
            im.save(p, quality=q, optimize=True, progressive=True)
            if os.path.getsize(p) <= 205 * 1024:
                break
    else:
        im.save(p, optimize=True)
    print(path, im.size, os.path.getsize(p) // 1024, "KB")


for name, solid in (("left-foot-right-foot", .5), ("the-gathering", .5), ("the-outcome", .7)):
    save(engraving(old(f"assets/notes/{name}.jpg"), solid), f"assets/notes/{name}.jpg")
# the plates on the three share cards, same crops as the original carousel scripts
engraving(scan("02-left-foot-right-foot/carousel/plates/v2-274.png", (.156, .044, .812, .390), 888), .5).save(f"{OUT}/left-foot-right-foot.png")
engraving(scan("04-the-gathering/carousel/plates/pn-21576694.jpg", (.050, .162, .700, .452), 888, 25, 160), .5).save(f"{OUT}/the-gathering.png")
engraving(scan("05-the-outcome/carousel/plates/v3-346.png", (.20, .035, .76, .50), 600)).save(f"{OUT}/the-outcome.png")
save(flip(old("assets/axiom-explained-poster.jpg"), 238), "assets/axiom-explained-poster.jpg")
save(neutral(old("assets/notes/fig1-one-tempo.png"), 17), "assets/notes/fig1-one-tempo.png")
save(neutral(old("assets/notes/the-gap-is-the-user-fig2.jpg"), 21), "assets/notes/the-gap-is-the-user-fig2.jpg")
