"""Build the Latin webfont from the bundled Thermal Sans Mono v0.2 BDF.

Requires fonttools[woff]. Run from the repository root:
    python scripts/build-thermal-font.py
The original bitmap source and GPLv2+ notice are shipped with the font.
"""

from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "public/font-sources/thermal-sans-mono-24.bdf"
OUTPUT = ROOT / "public/thermal-sans-mono-24.woff2"
DOT = 40


def read_glyphs(text):
    result = {}
    for section in text.split("STARTCHAR ")[1:]:
        lines = section.split("ENDCHAR", 1)[0].splitlines()
        code = int(next(line.split()[1] for line in lines if line.startswith("ENCODING ")))
        if not (32 <= code <= 126 or 160 <= code <= 255):
            continue
        width, height, x_offset, y_offset = map(
            int, next(line[4:] for line in lines if line.startswith("BBX ")).split()
        )
        advance = int(next(line.split()[1] for line in lines if line.startswith("DWIDTH ")))
        bitmap_index = next(index for index, line in enumerate(lines) if line.strip() == "BITMAP")
        rows = lines[bitmap_index + 1:bitmap_index + 1 + height]
        pen = TTGlyphPen(None)
        for row_index, row in enumerate(rows):
            bits = f"{int(row, 16):0{len(row.strip()) * 4}b}"[:width]
            x = 0
            while x < width:
                if bits[x] != "1":
                    x += 1
                    continue
                end = x + 1
                while end < width and bits[end] == "1":
                    end += 1
                left = (x_offset + x) * DOT
                right = (x_offset + end) * DOT
                bottom = (y_offset + height - row_index - 1) * DOT
                pen.moveTo((left, bottom))
                pen.lineTo((left, bottom + DOT))
                pen.lineTo((right, bottom + DOT))
                pen.lineTo((right, bottom))
                pen.closePath()
                x = end
        result[code] = (pen.glyph(), advance * DOT)
    return result


text = SOURCE.read_text()
glyphs = read_glyphs(text)
assert all(code in glyphs for code in range(32, 127)), "Missing ASCII glyphs"
names = {code: f"uni{code:04X}" for code in glyphs}
font = FontBuilder(24 * DOT, isTTF=True)
font.setupGlyphOrder([".notdef", *names.values()])
font.setupCharacterMap(names)
font.setupGlyf({".notdef": TTGlyphPen(None).glyph(), **{names[code]: item[0] for code, item in glyphs.items()}})
font.setupHorizontalMetrics({".notdef": (12 * DOT, 0), **{names[code]: (item[1], 0) for code, item in glyphs.items()}})
font.setupHorizontalHeader(ascent=24 * DOT, descent=0)
font.setupNameTable({
    "familyName": "Studio Thermal Sans Mono 24",
    "styleName": "Regular",
    "uniqueFontIdentifier": "StudioThermalSansMono24-v0.2-latin",
    "fullName": "Studio Thermal Sans Mono 24",
    "psName": "StudioThermalSansMono24",
    "version": "Version 0.2",
    "copyright": next(line for line in text.splitlines() if line.startswith("COPYRIGHT "))[11:-1],
    "licenseDescription": "GPL version 2 or later with the GNU Font Embedding Exception. See bundled source and license.",
})
font.setupOS2(sTypoAscender=24 * DOT, sTypoDescender=0, sTypoLineGap=0, usWinAscent=24 * DOT, usWinDescent=0)
font.setupPost(isFixedPitch=1)
font.setupMaxp()
font.font.flavor = "woff2"
font.save(OUTPUT)
print(f"Built {OUTPUT.name}: {len(glyphs)} glyphs, original 12x24 bitmap grid.")
