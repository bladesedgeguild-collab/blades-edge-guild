#!/usr/bin/env python3
"""Convert guild crest PNG to power-of-two TGA textures for the WoW addon."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/images/guild-crest.png"
OUT = ROOT / "addon/BladesEdge/Textures"
OUT.mkdir(parents=True, exist_ok=True)

img = Image.open(SRC).convert("RGBA")
for size in (32, 64, 128):
    resized = img.resize((size, size), Image.Resampling.LANCZOS)
    # WoW expects uncompressed TGA; PIL writes compatible uncompressed RGBA.
    resized.save(OUT / f"crest_{size}.tga")
    if size == 32:
        resized.save(OUT / "crest.tga")

print(f"Wrote TGA crest textures to {OUT}")