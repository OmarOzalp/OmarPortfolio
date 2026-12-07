"""Neutral textures for the turntable model: record label, idle screen, now-playing screen.

Usage: python3 tools/turntable/make_textures.py --fonts <font dir> --work <dir>
Writes projects/turntable/{label,cover,playing}.jpg and <work>/label.png (1024 px RGBA, for Blender).
"""
import argparse
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'projects', 'turntable')

COBALT = (58, 102, 216)
CREAM = (241, 238, 230)
NAVY = (13, 27, 61)
CORAL = (255, 107, 90)


def font(fonts, name, size, weight=None):
    f = ImageFont.truetype(os.path.join(fonts, name), size)
    if weight is not None:
        try:
            axes = f.get_variation_axes()
            f.set_variation_by_axes([weight if a.get('name', b'') in (b'Weight', 'Weight') else a['default'] for a in axes])
        except (OSError, AttributeError):
            pass
    return f


def centred(d, cx, y, text, f, fill):
    w = d.textlength(text, font=f)
    d.text((cx - w / 2, y), text, font=f, fill=fill)


def make_label(fonts, size=1024):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c, r = size / 2, size / 2 - 4
    d.ellipse((c - r, c - r, c + r, c + r), fill=COBALT + (255,))
    ring = r * 0.86
    d.ellipse((c - ring, c - ring, c + ring, c + ring), outline=CREAM + (150,), width=max(2, size // 300))
    hole = size * 0.028
    d.ellipse((c - hole, c - hole, c + hole, c + hole), fill=(16, 17, 20, 255))
    side = font(fonts, 'BricolageGrotesque-Variable.ttf', int(size * 0.11), weight=700)
    rpm = font(fonts, 'JetBrainsMono-Variable.ttf', int(size * 0.05), weight=500)
    centred(d, c, c - size * 0.25, 'SIDE A', side, CREAM + (255,))
    centred(d, c, c + size * 0.14, '33 1/3 RPM', rpm, CREAM + (230,))
    return im


def art(size):
    """Abstract album art: cobalt-to-coral gradient with soft circles."""
    base = Image.new('RGB', (size, size))
    px = base.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            px[x, y] = tuple(int(COBALT[i] * (1 - t) + CORAL[i] * t) for i in range(3))
    glow = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    for cx, cy, r, a in ((0.3, 0.35, 0.22, 90), (0.72, 0.62, 0.3, 70), (0.55, 0.2, 0.12, 110)):
        g.ellipse(((cx - r) * size, (cy - r) * size, (cx + r) * size, (cy + r) * size), fill=(255, 255, 255, a))
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.06))
    return Image.alpha_composite(base.convert('RGBA'), glow).convert('RGB')


def make_cover(fonts, w=800, h=480):
    im = Image.new('RGB', (w, h), NAVY)
    d = ImageDraw.Draw(im)
    mono = font(fonts, 'JetBrainsMono-Variable.ttf', 15, weight=500)
    serif = font(fonts, 'InstrumentSerif-Regular.ttf', 74)
    d.text((48, 64), 'SIDE A', font=mono, fill=(170, 186, 230))
    d.text((48, 120), 'Lift the arm', font=serif, fill=CREAM)
    d.text((48, 196), 'to play', font=serif, fill=CREAM)
    d.text((48, 392), '▶  33 1/3 RPM', font=mono, fill=(170, 186, 230))
    s = 250
    x0, y0 = w - s - 64, (h - s) // 2
    disc = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse((0, 0, s - 1, s - 1), fill=(16, 17, 20, 255))
    im.paste(disc, (x0 + 56, y0), disc)
    im.paste(art(s), (x0, y0))
    return im


def make_playing(fonts, w=800, h=480):
    """Same look as the cover, without the call to action: centred art and a now-playing band."""
    im = Image.new('RGB', (w, h), NAVY)
    d = ImageDraw.Draw(im)
    mono_s = font(fonts, 'JetBrainsMono-Variable.ttf', 15, weight=500)
    d.text((48, 48), 'SIDE A', font=mono_s, fill=(170, 186, 230))
    s = 260
    x0, y0 = (w - s) // 2 - 40, 60
    disc = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse((0, 0, s - 1, s - 1), fill=(16, 17, 20, 255))
    im.paste(disc, (x0 + 80, y0), disc)
    im.paste(art(s), (x0, y0))
    band = Image.new('RGBA', (w, 96), (8, 16, 38, 235))
    im.paste(band, (0, h - 96), band)
    mono = font(fonts, 'JetBrainsMono-Variable.ttf', 13, weight=600)
    sans = font(fonts, 'BricolageGrotesque-Variable.ttf', 30, weight=600)
    d.text((48, h - 80), 'NOW PLAYING', font=mono, fill=(170, 186, 230))
    d.text((48, h - 58), 'Track 01', font=sans, fill=CREAM)
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fonts', required=True)
    ap.add_argument('--work', required=True)
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(a.work, exist_ok=True)

    label = make_label(a.fonts)
    label.save(os.path.join(a.work, 'label.png'))
    flat = Image.new('RGB', label.size, (16, 17, 20))
    flat.paste(label, (0, 0), label)
    flat.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'label.jpg'), quality=85)

    cover = make_cover(a.fonts)
    cover.save(os.path.join(OUT, 'cover.jpg'), quality=85)
    make_playing(a.fonts).save(os.path.join(OUT, 'playing.jpg'), quality=85)
    print('wrote', OUT, 'and', os.path.join(a.work, 'label.png'))


if __name__ == '__main__':
    main()
