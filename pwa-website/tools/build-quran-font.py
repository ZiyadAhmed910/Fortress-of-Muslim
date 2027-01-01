"""Build and check the Uthmani web font with Python 3.12, fonttools[woff] and uharfbuzz.

Run build-quran-font.py [path/to/NotoNaskhArabic-v2.021.zip]. Without a
path the pinned official release is downloaded. No runtime text changes.
"""
import hashlib
import sys
import urllib.request
import zipfile
import io
import json
import re
from collections import defaultdict
from pathlib import Path

import uharfbuzz as hb
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
RELEASE = 'https://github.com/notofonts/arabic/releases/download/NotoNaskhArabic-v2.021/NotoNaskhArabic-v2.021.zip'
DIGEST = '6c050ab9bd087d69b733c505a7576e60c528c2f33cd7b91005a5bd7da4514032'
DATA = ROOT / 'pwa-website/data/quran'
OUTPUT = DATA / 'fortress-naskh-v1.woff2'
PAUSE = re.compile('[\u06d6-\u06db]')
SEPARATORS = {'space', 'uni200C'}


def readings():
    for surah in range(1, 115):
        for kind in ['surah', 'words']:
            data = json.loads((DATA / f'{kind}-{surah}.json').read_text(encoding='utf8'))
            for ayah in data['ayahs']:
                if kind == 'surah':
                    yield ayah['ar']
                    yield re.sub('<[^>]*>', '', ayah['tj'])
                else:
                    yield from (word for word, _ in ayah)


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
    choices = range(50, 276, 25) if spaced else range(-130, 181, 25)

    def floor(x):
        # All six resized signs fit between x-80 and x+310. Include 45 units of air.
        under = [top for left, right, top in ink if left < x + 355 and right > x - 125]
        return max([435, *under]) + 80

    target = 165 if spaced else 85
    # Anchor over the small ya itself in e.g. bi-idhnihi (2:255).
    if context[:2] == ("uni200C", "uni06E6"):
        target = 155
    x = min(choices, key=lambda dx: floor(dx) + 0.6 * abs(dx - target))
    return x, round((floor(x) - 1050) / 50) * 50


def add_positions(face, signs, contexts, source):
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
    rules.append('} mark;')
    # Compile separately, then append to Noto's mark feature. Replacing
    # the existing layout tables would lose the vowel and shadda anchors.
    extra = TTFont(io.BytesIO(source))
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


def prepare(face, signs):
    # Retain the rest of ccmp, particularly shadda + fathatan and dagger alif.
    pairs = {(a, b) for vowel in ('uni0650', 'uni064D')
             for a, b in [('uni0651', vowel), (vowel, 'uni0651')]}
    removed = []
    for lookup in face['GSUB'].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            for first, ligatures in list(getattr(sub, 'ligatures', {}).items()):
                for lig in ligatures[:]:
                    key = (first, *lig.Component)
                    if key in pairs:
                        ligatures.remove(lig)
                        removed.append(key)
                if not ligatures:
                    del sub.ligatures[first]
    assert sorted(removed) == sorted(pairs)

    # Replace only these six mark-to-base anchors. Noto otherwise positions
    # the same pause differently after a space, a letter and a non-joiner.
    for lookup in face['GPOS'].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            if lookup.LookupType != 4:
                continue
            for name in signs:
                if name in sub.MarkCoverage.glyphs:
                    index = sub.MarkCoverage.glyphs.index(name)
                    del sub.MarkCoverage.glyphs[index]
                    del sub.MarkArray.MarkRecord[index]


def harfbuzz(face):
    binary = io.BytesIO()
    face.save(binary)
    return hb.Font(hb.Face(binary.getvalue()))


def check_vowels(font, names, cmap):
    """Check actual shaped ink relative to the baseline in each affected cluster."""
    counts = defaultdict(int)
    for text in readings():
        assert all(ord(c) in cmap for c in text), text
        pairs = list(re.finditer('[ّ][ٍِ]|[ٍِ][ّ]', text))
        if not pairs:
            continue
        buffer = hb.Buffer()
        buffer.add_str(text)
        buffer.guess_segment_properties()
        hb.shape(font, buffer)
        clusters = defaultdict(dict)
        for glyph, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
            box = font.get_glyph_extents(glyph.codepoint)
            top = pos.y_offset + box.y_bearing
            clusters[glyph.cluster][names[glyph.codepoint]] = (top, top + box.height)
        for pair in pairs:
            marks = clusters[max(i for i in clusters if i <= pair.start())]
            vowel = cmap[0x650 if 'ِ' in pair[0] else 0x64d]
            assert marks[vowel][0] < 0 < marks[cmap[0x651]][1], (text, marks)
            counts[vowel] += 1
    # Reader, word chips and plain Arabic respectively.
    assert sum(counts.values()) == 4285 + 4285 + 2299, counts
    print('Checked below-baseline vowels with shadda:', dict(counts))


def build():
    archive = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urllib.request.urlopen(RELEASE).read()
    if hashlib.sha256(archive).hexdigest() != DIGEST:
        raise ValueError('Expected the official Noto Naskh Arabic 2.021 release')
    with zipfile.ZipFile(io.BytesIO(archive)) as bundle:
        source = bundle.read('NotoNaskhArabic/unhinted/ttf/NotoNaskhArabic-Regular.ttf')
        licence = bundle.read('OFL.txt')
    face = TTFont(io.BytesIO(source), recalcTimestamp=False)
    names = face.getGlyphOrder()
    cmap = face.getBestCmap()
    signs = [cmap[n] for n in range(0x6d6, 0x6dc)]
    prepare(face, signs)
    original = harfbuzz(face)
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
                count = 4 if line[i + 1][0] in SEPARATORS else 3
                context = tuple(g[0] for g in line[i + 1:i + 1 + count])
                contexts[context].extend(neighbours(line, i))

    # Preserve every letter and vowel at full size. Only scale the six
    # pause outlines to fit between the lines. All advances stay zero.
    for name in signs:
        glyph = face['glyf'][name]
        for i, (x, y) in enumerate(glyph.coordinates):
            glyph.coordinates[i] = round((x - glyph.xMin) * 0.78) - 80, round((y - glyph.yMin) * 0.78) + 1050
        glyph.recalcBounds(face['glyf'])
        face['hmtx'][name] = (0, glyph.xMin)
    add_positions(face, signs, contexts, source)
    for key, value in {1: 'Fortress Naskh', 3: '2.022;FortressNaskh-Regular',
                       4: 'Fortress Naskh Regular', 5: 'Version 2.022', 6: 'FortressNaskh-Regular'}.items():
        face['name'].setName(value, key, 3, 1, 0x409)
    face.flavor = 'woff2'
    out = io.BytesIO()
    face.save(out)

    # Test the actual compressed deliverable after a WOFF2 round trip.
    check = TTFont(out)
    check.flavor = None
    updated = harfbuzz(check)
    check_vowels(updated, names, check.getBestCmap())
    total = 0
    for text, before in lines:
        after = list(shape(updated, names, text))
        for i, (old, new) in enumerate(zip(before, after, strict=True)):
            name, x, left, right, top, bottom = new
            if name not in signs:
                assert old == new, (text, old, new)
                continue
            assert old[:2] == new[:2] and top < 1800, (text, new)
            assert all(r <= left - x - 35 or l >= right - x + 35 or y <= bottom - 35
                       for l, r, y in neighbours(after, i)), (text, new)
            total += 1
    assert total == 2 * 4359, total
    (DATA / 'fortress-naskh-OFL.txt').write_bytes(re.sub(rb" +\n", b"\n", licence))
    OUTPUT.write_bytes(out.getvalue())
    print(f'Checked {total} pause signs across reader and word data.')


if __name__ == '__main__':
    build()
