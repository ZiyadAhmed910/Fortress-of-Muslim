"""Build just the web face. Run with Python 3.12, fonttools[woff] and uharfbuzz.

The original Amiri Quran sets all pause signs above the tallest stack. Build
OpenType positions from the actual ink under each sign, like settlePauses in
apps/pdf/src/layout.js. No runtime measurement, DOM splitting or text edits.
"""
import io
import json
import re
from collections import defaultdict
from pathlib import Path

import uharfbuzz as hb
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'apps/pdf/fonts/AmiriQuran.ttf'
DATA = ROOT / 'pwa-website/data/quran'
OUTPUT = DATA / 'amiri-quran-v1.woff2'  # stable offline URL, updated by versions.json
PAUSE = re.compile('[\u06d6-\u06db]')
SEPARATORS = {'space', 'zerowidthnonjoiner'}


def readings():
    for surah in range(1, 115):
        for kind in ['surah', 'words']:
            data = json.loads((DATA / f'{kind}-{surah}.json').read_text(encoding='utf8'))
            for ayah in data['ayahs']:
                if kind == 'surah':
                    yield re.sub('<[^>]*>', '', ayah['tj'])
                else:
                    yield from (word for word, _ in ayah if PAUSE.search(word))


def shape(font, names, text):
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    # Inspect the non-joiner by name before HarfBuzz hides it at paint time.
    buffer.flags = hb.BufferFlags.PRESERVE_DEFAULT_IGNORABLES
    hb.shape(font, buffer)
    pen = 0
    for glyph, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
        assert glyph.codepoint, text
        box = font.get_glyph_extents(glyph.codepoint)
        left = pen + pos.x_offset + box.x_bearing
        top = pos.y_offset + box.y_bearing
        yield (names[glyph.codepoint], pen, left, left + box.width, top, top + box.height)
        pen += pos.x_advance


def neighbours(line, index):
    x = line[index][1]
    for j, (name, _, left, right, top, _) in enumerate(line):
        if j != index and name not in SEPARATORS and right > left and left < x + 800 and right > x - 600:
            yield left - x, right - x, top


def position(context, ink):
    # Units are thousandths of an em. Allow a little lateral movement to
    # avoid piling a sign on an adjacent fatha or dagger alif. Word chips
    # have an extra space, so their anchor is farther right.
    spaced = context[0] == 'space'
    if context[:3] == ('space', 'seenabove-ar', 'space'):
        return -25, -620  # 36:52, beside the small seen, never stacked on it
    choices = range(125, 276, 25) if spaced else range(-115, 61, 25)

    def floor(x):
        # All six resized signs fit between x-80 and x+310. Include 45 units of air.
        under = [top for left, right, top in ink if left < x + 355 and right > x - 125]
        return max([530, *under]) + 90

    target = 235 if spaced else 10
    x = min(choices, key=lambda dx: floor(dx) + 0.6 * abs(dx - target))
    return x, round((floor(x) - 1300) / 50) * 50


def add_positions(face, signs, contexts):
    # Group equal moves into reusable SinglePos lookups. Longer suffixes
    # take priority. The input run is RTL, OpenType rules use logical order.
    groups = defaultdict(set)
    for context, ink in contexts.items():
        groups[position(context, ink), context[:-1]].add(context[-1])
    shifts = sorted({move for move, _ in groups})
    rules = ['@pause = [' + ' '.join(signs) + '];']
    for i, (x, y) in enumerate(shifts):
        rules.append(f'lookup p{i} {{ pos @pause <{x} {y} 0 0>; }} p{i};')
    rules.append('feature mark {')
    for (move, suffix), previous in sorted(groups.items(), key=lambda item: -len(item[0][1])):
        prefix = '[' + ' '.join(sorted(previous)) + '] ' + ' '.join(reversed(suffix))
        rules.append(f"pos {prefix} @pause' lookup p{shifts.index(move)};")
    # Word data for 36:52 has two spaced signs. Put the small seen over
    # the alif as in the reader, leaving the pause just to its left.
    rules.append("pos space seenabove-ar' <80 -460 0 0> space qafLamAlefMaksuraabove-ar;")
    rules.append('} mark;')
    # Compile separately, then append to Amiri's mark feature. Replacing
    # the existing layout tables would lose the vowel and shadda anchors.
    extra = TTFont(SOURCE)
    addOpenTypeFeaturesFromString(extra, '\n'.join(rules), tables=['GPOS'])
    original = face['GPOS'].table
    added = extra['GPOS'].table
    offset = len(original.LookupList.Lookup)
    for lookup in added.LookupList.Lookup:
        assert lookup.LookupType in (1, 8)
        if lookup.LookupType == 8:
            for sub in lookup.SubTable:
                assert sub.Format == 3
                for record in sub.PosLookupRecord:
                    record.LookupListIndex += offset
    original.LookupList.Lookup.extend(added.LookupList.Lookup)
    for feature in original.FeatureList.FeatureRecord:
        if feature.FeatureTag == 'mark':
            indices = added.FeatureList.FeatureRecord[0].Feature.LookupListIndex
            feature.Feature.LookupListIndex.extend(offset + i for i in indices)


def build():
    face = TTFont(SOURCE, recalcTimestamp=False)
    original = hb.Font(hb.Face(SOURCE.read_bytes()))
    assert original.face.upem == 1000
    names = face.getGlyphOrder()
    signs = [face.getBestCmap()[n] for n in range(0x6d6, 0x6dc)]
    contexts = defaultdict(list)
    lines = []
    for text in readings():
        if not PAUSE.search(text):
            continue
        line = list(shape(original, names, text))
        lines.append((text, line))
        for i, (name, *_) in enumerate(line):
            if name in signs:
                # Up to three preceding glyphs plus an optional separator.
                count = 4 if line[i+1][0] in SEPARATORS else 3
                context = tuple(g[0] for g in line[i+1:i+1+count])
                contexts[context].extend(neighbours(line, i))

    # Preserve every letter and vowel at full size. Only scale the six
    # pause outlines to fit between the lines. All advances stay zero.
    for name in signs:
        glyph = face['glyf'][name]
        for i, (x, y) in enumerate(glyph.coordinates):
            glyph.coordinates[i] = round((x - glyph.xMin) * 0.78) - 80, round((y - glyph.yMin) * 0.78) + 1300
        glyph.recalcBounds(face['glyf'])
        face['hmtx'][name] = (0, glyph.xMin)
    add_positions(face, signs, contexts)
    for key, value in {1: 'Fortress Quran', 3: '1.001;FortressQuran-Regular',
                       4: 'Fortress Quran Regular', 5: 'Version 1.001', 6: 'FortressQuran-Regular'}.items():
        face['name'].setName(value, key, 3, 1, 0x409)
    face.flavor = 'woff2'
    out = io.BytesIO()
    face.save(out)

    # Test the actual compressed deliverable after a WOFF2 round trip.
    check = TTFont(out)
    check.flavor = None
    binary = io.BytesIO()
    check.save(binary)
    updated = hb.Font(hb.Face(binary.getvalue()))
    total = 0
    for text, before in lines:
        after = list(shape(updated, names, text))
        for i, (old, new) in enumerate(zip(before, after, strict=True)):
            name, x, left, right, top, bottom = new
            if name == 'seenabove-ar' and ' ۜ ۗ' in text:
                assert new[2] == old[2] + 80 and top == old[4] - 460
                continue
            if name not in signs:
                assert old == new, (text, old, new)
                continue
            assert old[:2] == new[:2] and top < 1800, (text, new)
            assert all(r <= left - x - 35 or l >= right - x + 35 or y <= bottom - 35
                       for l, r, y in neighbours(after, i)), (text, new)
            total += 1
    assert total == 2 * 4359, total
    OUTPUT.write_bytes(out.getvalue())
    print(f'Checked {total} pause signs across reader and word data.')


if __name__ == '__main__':
    build()
