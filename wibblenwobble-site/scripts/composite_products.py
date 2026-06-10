#!/usr/bin/env python3
"""Composite the official Wibble N Wobble logo onto product mockups."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / "images"
LOGO_SRC = IMAGES / "logo-official.png"

def is_checker_pixel(rgb):
    r, g, b = rgb
    if abs(r - g) > 6 or abs(g - b) > 6:
        return False
    # Typical export checkerboard: light gray and white tiles only.
    return r >= 188


def remove_checkerboard(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size
    visited = [[False] * width for _ in range(height)]
    stack = []

    for x in range(width):
        stack.append((x, 0))
        stack.append((x, height - 1))
    for y in range(height):
        stack.append((0, y))
        stack.append((width - 1, y))

    while stack:
        x, y = stack.pop()
        if x < 0 or y < 0 or x >= width or y >= height or visited[y][x]:
            continue
        visited[y][x] = True
        r, g, b, a = pixels[x, y]
        if a == 0 or not is_checker_pixel((r, g, b)):
            continue
        pixels[x, y] = (r, g, b, 0)
        stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

    return rgba


def prepare_logo(max_width: int) -> Image.Image:
    logo = Image.open(LOGO_SRC)
    logo = remove_checkerboard(logo)

    bbox = logo.getbbox()
    if bbox:
        logo = logo.crop(bbox)

    ratio = max_width / logo.width
    new_size = (max_width, max(1, int(logo.height * ratio)))
    return logo.resize(new_size, Image.LANCZOS)


def composite_product(base_name: str, out_name: str, logo_width_ratio: float, y_ratio: float):
    base = Image.open(IMAGES / base_name).convert("RGBA")
    logo = prepare_logo(int(base.width * logo_width_ratio))

    x = (base.width - logo.width) // 2
    y = int(base.height * y_ratio) - logo.height // 2

    composed = base.copy()
    composed.alpha_composite(logo, (x, y))
    composed.convert("RGB").save(IMAGES / out_name, quality=92, optimize=True)
    print(f"Wrote {out_name}")


def export_header_logo():
    header = prepare_logo(420)
    header.save(IMAGES / "logo-hero.png", optimize=True)
    print("Wrote logo-hero.png")

    banner = prepare_logo(560)
    banner.save(IMAGES / "logo-hero-banner.png", optimize=True)
    print("Wrote logo-hero-banner.png")


def main():
    export_header_logo()
    composite_product("base-hat-khaki.png", "product-hat-khaki.png", 0.34, 0.42)
    composite_product("base-hat-navy.png", "product-hat-navy.png", 0.34, 0.42)
    composite_product("base-hoodie-navy.png", "product-hoodie-navy.png", 0.30, 0.46)
    composite_product("base-hoodie-grey.png", "product-hoodie-grey.png", 0.30, 0.46)


if __name__ == "__main__":
    main()
