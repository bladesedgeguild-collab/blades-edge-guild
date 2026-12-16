#!/usr/bin/env python3
"""Convert site art to power-of-two TGA textures for the WoW addon."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "addon/BladesEdge/Textures"
OUT.mkdir(parents=True, exist_ok=True)

SOURCES = [
    (ROOT / "public/images/guild-crest.png", "crest", (32, 64, 128)),
    (
        ROOT / "public/images/BladesEdge_DiscordServerBanner.jpg",
        "banner",
        ((512, 128),),
    ),
    (
        ROOT / "public/images/GuildiesGroup.jpg",
        "header_scene",
        ((512, 128),),
    ),
]


def save_tga(img: Image.Image, path: Path) -> None:
    img.convert("RGBA").save(path)


def crop_center_cover(img: Image.Image, tw: int, th: int) -> Image.Image:
    w, h = img.size
    scale = max(tw / w, th / h)
    nw, nh = int(w * scale), int(h * scale)
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 2
    return resized.crop((left, top, left + tw, top + th))


for src, base, sizes in SOURCES:
    if not src.exists():
        print(f"skip missing {src}")
        continue
    img = Image.open(src).convert("RGBA")
    for size in sizes:
        if isinstance(size, tuple):
            tw, th = size
            out_img = crop_center_cover(img, tw, th)
            name = f"{base}_{tw}x{th}.tga"
        else:
            out_img = img.resize((size, size), Image.Resampling.LANCZOS)
            name = f"{base}_{size}.tga" if base == "crest" else f"{base}.tga"
        dest = OUT / name
        save_tga(out_img, dest)
        if base == "crest" and isinstance(size, int) and size == 32:
            save_tga(out_img, OUT / "crest.tga")
        if base == "banner" and isinstance(size, tuple):
            save_tga(out_img, OUT / "banner.tga")
        print(f"wrote {dest.name}")

print(f"Textures in {OUT}")