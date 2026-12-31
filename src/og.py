"""OG image + touch icon for The Jukebox: walnut, an arch of colored light, a 45."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("JUKEBOX_OUT", "/home/claude/jukebox"); F = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", int(s))
S = 2; W, HH = 1200 * S, 630 * S; im = Image.new("RGB", (W, HH), "#1a0b0c"); d = ImageDraw.Draw(im)
cx, cy = 905 * S, 640 * S
for r, c in ((470, "#e23a2f"), (440, "#ffb52e"), (410, "#7c5cff"), (380, "#2bb7a3"), (350, "#ffb52e"), (320, "#2a1210")): d.ellipse((cx - r * S, cy - r * S * 1.16, cx + r * S, cy + r * S * 1.16), fill=c)
d.ellipse((cx - 190 * S, 250 * S, cx + 190 * S, 630 * S), fill="#050303"); d.ellipse((cx - 78 * S, 362 * S, cx + 78 * S, 518 * S), fill="#fff6df"); d.ellipse((cx - 34 * S, 406 * S, cx + 34 * S, 474 * S), fill="#2a1210")
f = F("fugaz-one-latin-400-normal", 128 * S)
for i, s in enumerate(("The", "Jukebox")):
    x, y = 84 * S, (92 + i * 132) * S
    for k, c in ((12, "#0e0506"), (6, "#e23a2f"), (0, "#ffb52e")): d.text((x + k * S, y + k * S), s, font=f, fill=c)
m = F("ibm-plex-mono-latin-600-normal", 23 * S); g = F("source-serif-4-latin-600-normal", 34 * S); n = sys.argv[1] if len(sys.argv) > 1 else ""
d.text((88 * S, 420 * S), "Who owned it, how it worked,", font=g, fill="#ffeccb"); d.text((88 * S, 464 * S), "and who got paid.", font=g, fill="#ffeccb")
d.text((88 * S, 548 * S), "COLD.FYI DEEP DIVE NO. 45" + (f"  -  {n} SOURCES" if n else ""), font=m, fill="#ffb52e")
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = Image.new("RGB", (720, 720), "#1a0b0c"); d = ImageDraw.Draw(ic); d.ellipse((50, 50, 670, 670), fill="#050303"); d.ellipse((170, 170, 550, 550), fill="#ffb52e")
d.text((360, 352), "45", font=F("fugaz-one-latin-400-normal", 230), fill="#2a1210", anchor="mm"); ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")
