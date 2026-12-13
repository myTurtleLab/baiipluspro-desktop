"""Draw the app icon (own design: a small calculator in the Original Night theme colours).
Run: python tools/gen_icon.py  ->  praccalc_fin/assets/app.ico (16-256 px) and app-256.png.
Uses Pillow (development only; not shipped). (c) 2026 Law Sir."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
S = 1024


def draw() -> Image.Image:
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((96, 40, 928, 984), radius=150, fill="#23263A", outline="#3A3F64", width=28)
    d.rounded_rectangle((176, 130, 848, 340), radius=48, fill="#0E211D")
    # LCD "segments": a value bar
    d.rounded_rectangle((470, 230, 790, 290), radius=22, fill="#8FF0C0")
    d.rounded_rectangle((230, 250, 330, 290), radius=16, fill="#7FD3AD")
    cols = [176, 352, 528, 704]
    rows = [410, 560, 710, 860 - 20]
    colours = [["#5B40D6", "#5B40D6", "#5B40D6", "#F0A22A"],
               ["#3A3F5F", "#2B3049", "#2B3049", "#F0A22A"],
               ["#3A3F5F", "#2B3049", "#2B3049", "#F0A22A"],
               ["#F4B740", "#2B3049", "#2B3049", "#4E37B8"]]
    for r, y in enumerate(rows):
        for c, x in enumerate(cols):
            d.rounded_rectangle((x, y, x + 144, y + 116), radius=30, fill=colours[r][c])
    return im


def main():
    big = draw()
    out = ROOT / "praccalc_fin" / "assets"
    out.mkdir(parents=True, exist_ok=True)
    sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
    big.resize((256, 256), Image.LANCZOS).save(out / "app-256.png")
    big.resize((256, 256), Image.LANCZOS).save(out / "app.ico", sizes=[(s, s) for s in sizes])
    print("wrote", out / "app.ico")


if __name__ == "__main__":
    main()
