"""
Generate Hagid's app icons from one vector description.

The mark is a compass needle that also reads as an H: "hagid" means guidance in
Somali, so the glyph points rather than decorates. Keeping it here as code means
the icons can be regenerated at any size without hunting for a source file.

Run: python3 scripts/make-icons.py
"""

from PIL import Image, ImageDraw

NAVY = (11, 31, 58, 255)
AMBER = (245, 158, 11, 255)
TRANSPARENT = (0, 0, 0, 0)

# The needle, drawn on a 24x24 grid so it matches the in-app SVG exactly.
STEM = [(12, 3), (12, 10)]
NEEDLE = [(12, 10), (18, 21), (12, 17.5), (6, 21)]


def draw_mark(size: int, bg, fg, inset: float = 0.19):
    """One icon: optional background, then the mark centred at `inset` padding."""
    # Supersample and downscale — PIL has no antialiased polygon fill.
    scale = 4
    canvas = Image.new("RGBA", (size * scale, size * scale), bg)
    draw = ImageDraw.Draw(canvas)

    box = size * scale
    glyph = box * (1 - 2 * inset)
    offset = box * inset
    unit = glyph / 24.0

    def pt(p):
        return (offset + p[0] * unit, offset + p[1] * unit)

    # The stem is drawn heavier than the SVG's stroke so the mark still reads as
    # one glyph at 48px in a browser tab, where a hairline disappears.
    draw.line([pt(p) for p in STEM], fill=fg, width=max(1, int(3.4 * unit)), joint="curve")
    draw.polygon([pt(p) for p in NEEDLE], fill=fg)
    # Round the needle's corners the way the SVG's stroke linejoin does.
    draw.line(
        [pt(p) for p in NEEDLE] + [pt(NEEDLE[0])],
        fill=fg,
        width=max(1, int(2.5 * unit)),
        joint="curve",
    )

    return canvas.resize((size, size), Image.LANCZOS)


def rounded(image: Image.Image, radius_ratio: float = 0.22) -> Image.Image:
    """iOS applies its own mask, but a square source looks wrong everywhere else."""
    size = image.size[0]
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size * 4 - 1, size * 4 - 1], radius=int(size * 4 * radius_ratio), fill=255
    )
    out = image.copy()
    out.putalpha(mask.resize((size, size), Image.LANCZOS))
    return out


if __name__ == "__main__":
    # Store icon: full bleed, square. Apple and Google mask it themselves.
    draw_mark(1024, NAVY, AMBER).save("assets/icon.png")

    # Android adaptive foreground: the mark alone, inset far enough that the
    # system's circular mask cannot clip it.
    draw_mark(1024, TRANSPARENT, AMBER, inset=0.27).save("assets/adaptive-icon.png")

    # Splash: the mark on transparent; Expo paints the navy behind it.
    draw_mark(512, TRANSPARENT, AMBER, inset=0.16).save("assets/splash.png")

    # Favicon: rounded, because a browser tab shows it unmasked.
    rounded(draw_mark(64, NAVY, AMBER)).save("assets/favicon.png")

    print("Wrote icon.png, adaptive-icon.png, splash.png, favicon.png")
