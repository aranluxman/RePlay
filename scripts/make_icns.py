#!/usr/bin/env python3
"""Turns a 1024x1024 PNG into a macOS .icns file. Needs Pillow (pip install pillow).

Usage: python3 scripts/make_icns.py Resources/AppIcon.png Resources/AppIcon.icns

The icon itself is drawn in Resources/AppIcon.svg. To change it, edit the SVG, export it
as a 1024x1024 PNG (any SVG tool or browser works), then run this script.
"""
import io
import struct
import sys

from PIL import Image

# icns entry type -> pixel size. Every entry holds PNG data, which macOS 10.7+ reads.
ENTRIES = [
    ("icp4", 16), ("icp5", 32), ("ic11", 32), ("ic12", 64),
    ("ic07", 128), ("ic13", 256), ("ic08", 256), ("ic14", 512),
    ("ic09", 512), ("ic10", 1024),
]


def main(src: str, dst: str) -> None:
    master = Image.open(src).convert("RGBA")
    if master.size != (1024, 1024):
        sys.exit(f"error: {src} is {master.size[0]}x{master.size[1]}, it must be 1024x1024")

    chunks = b""
    for kind, size in ENTRIES:
        buf = io.BytesIO()
        master.resize((size, size), Image.LANCZOS).save(buf, format="PNG", optimize=True)
        data = buf.getvalue()
        chunks += kind.encode("ascii") + struct.pack(">I", len(data) + 8) + data

    with open(dst, "wb") as f:
        f.write(b"icns" + struct.pack(">I", len(chunks) + 8) + chunks)
    print(f"wrote {dst} ({len(chunks) + 8} bytes, {len(ENTRIES)} sizes)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
