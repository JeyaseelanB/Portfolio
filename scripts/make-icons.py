#!/usr/bin/env python3
"""Author: Jeyaseelan B

Regenerates the whole application icon set from ONE source of truth: the "JB"
letterforms of Bahnschrift at wght=700, the closest geometric grotesque on a
Windows machine to the Space Grotesk the site sets its display type in.

    python scripts/make-icons.py

Writes public/icon.svg (baked outlines, no live text), public/favicon.ico
(16/32/48/64/128/256, each drawn at its own size rather than downsampled from
one big render, so the 16px strokes land on whole pixels), public/apple-icon.png
and the two manifest PNGs.

It replaced the Create React App leftovers — favicon.ico, logo192.png and
logo512.png were all still the React atom, which is what browsers were showing
in the tab.
"""
import io
import os
import struct

from PIL import Image, ImageDraw, ImageFont

FONT_CANDIDATES = [
    "C:/Windows/Fonts/bahnschrift.ttf",
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
]
TEXT = "JB"
INK = "#161616"
PAPER = "#fafafa"
FILL = 0.52       # share of the tile the cap height occupies
RADIUS = 12 / 64  # matches --r-xl at the 64 grid the mark is drawn on
SS = 8            # supersample factor

FONT = next((p for p in FONT_CANDIDATES if os.path.exists(p)), None)
if FONT is None:
    raise SystemExit("no suitable bold grotesque found; edit FONT_CANDIDATES")


def _load(size):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_axes([700])  # Bahnschrift defaults to Regular
    except Exception:
        pass
    return f


def draw_mark(px):
    n = px * SS
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, n - 1, n - 1], radius=n * RADIUS, fill=INK)

    # Fit by measurement, not by guess: cap height has no fixed ratio to point
    # size, so a guessed size leaves the mark floating or clipped.
    target = n * FILL
    size = int(target)
    for _ in range(40):
        f = _load(size)
        _, t, _, b = d.textbbox((0, 0), TEXT, font=f)
        if abs((b - t) - target) <= n * 0.01:
            break
        size = max(8, int(size * (target / max(b - t, 1))))
    f = _load(size)
    l, t, r, b = d.textbbox((0, 0), TEXT, font=f)
    # centre on the INK box; the em box carries the font's own ascender and
    # descender padding and would sit the letters visibly high
    d.text((n / 2 - (l + r) / 2, n / 2 - (t + b) / 2), TEXT, font=f, fill=PAPER)
    return im.resize((px, px), Image.LANCZOS)


def write_ico(path, sizes):
    """A multi-image ICO of PNG entries.

    Hand-built because PIL cannot do it: its `sizes=` argument resamples a
    single source image and `append_images` is ignored for ICO, so saving that
    way produced a one-entry file downsampled from the largest render.
    """
    blobs = []
    for s in sizes:
        buf = io.BytesIO()
        draw_mark(s).save(buf, format="PNG", optimize=True)
        blobs.append(buf.getvalue())

    offset = 6 + 16 * len(sizes)
    entries = data = b""
    for s, blob in zip(sizes, blobs):
        entries += struct.pack(
            "<BBBBHHII", s % 256, s % 256, 0, 0, 1, 32, len(blob), offset
        )
        offset += len(blob)
        data += blob
    with open(path, "wb") as fh:
        fh.write(struct.pack("<HHH", 0, 1, len(sizes)) + entries + data)


if __name__ == "__main__":
    write_ico("public/favicon.ico", [16, 32, 48, 64, 128, 256])
    print("public/favicon.ico")
    for px, name in [(180, "apple-icon.png"), (192, "logo192.png"), (512, "logo512.png")]:
        draw_mark(px).save(f"public/{name}", optimize=True)
        print(f"public/{name}")
    print("\npublic/icon.svg is generated separately — see the git history of")
    print("this file for the fontTools outline extraction.")
