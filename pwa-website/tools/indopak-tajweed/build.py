"""Step 2 of the tajweed colours for the IndoPak writing style: writes data/quran/indopak-tajweed-v1/.

    python3 tools/indopak-tajweed/build.py <script.json> <out of run-digitalkhatt.mjs> [report.json]

Except for the moved standing alif, a colour is written only where two sources that know nothing of each other agree on the rule at the same
letter: this site's own marking of the Uthmani text (data/quran/surah-N.json), and DigitalKhatt's rules
read off the IndoPak text itself (run-digitalkhatt.mjs). The class names and so the colours are the site's.
Where they do not agree the letter is left plain, and the report says why. The makers' IndoPak text is not
touched: a colour is only a place in it. test/quran-indopak-tajweed.test.js then checks every one of them a
third way, against the letters it stands on.

How the two texts are matched. Both write the same recitation, so an ayah has the same consonants in the
same order in each (test/quran-writing-style.test.js). A place is "after the nth consonant", which needs no
guess about how either style spells alif, waw, ya or hamza.

Each file is a list of ayahs, each a flat list of numbers: letters skipped since the last colour, letters
coloured, and the class's place in RULES, which js/on-demand/quran-indopak.js repeats. A corrected set
replaces these files in place: phones that saved the old ones fetch the changed ones again by themselves
(correctSavedQuran in sw.js).
"""

import collections
import difflib
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / 'data' / 'quran'
OUT = DATA / 'indopak-tajweed-v1'
RULES = ['ham_wasl', 'laam_shamsiyah', 'slnt', 'madda_normal', 'madda_permissible', 'madda_obligatory', 'madda_necessary',
         'ghunnah', 'idgham_ghunnah', 'idgham_wo_ghunnah', 'idgham_shafawi', 'idgham_mutajanisayn', 'idgham_mutaqaribayn',
         'ikhafa', 'ikhafa_shafawi', 'iqlab', 'qalaqah']

# The font's own characters that stand for ordinary letters. Never coloured, except the plain alif.
WASL_ALEF = '\uf61f'
PRIVATE = {'\uf664': 'نثي', '\uf665': 'نثي', '\uf667': 'ل', '\uf658': 'لتلطف', '\uf668': 'ف', '\uf666': 'ثلث', '\uf669': 'ك', WASL_ALEF: 'ا'}
SAME = {'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ٲ': 'ا', 'ٮ': 'ا', 'ٳ': 'ا', 'ؤ': 'و', 'ئ': 'ي', 'ی': 'ي', 'ى': 'ي',
        'ک': 'ك', 'ڪ': 'ك', 'ہ': 'ه', 'ە': 'ه', 'ھ': 'ه', 'ۀ': 'ه', 'ۃ': 'ة'}
SPELT_DIFFERENTLY = set('اءوي')
TANWEEN, VOWELS, SHADDA, SUKUN = '\u064b\u064c\u064d', '\u064e\u064f\u0650', '\u0651', '\u0652'
SMALL_MEEM = '\u06e2\u06ed'
MEEM_SIGNS = SMALL_MEEM + '\uf65d\uf64a\uf66d\uf64b'  # the IndoPak font's own small meems too
MADDAH = '\u0653\u06e4'
SMALL_VOWELS = '\u0670\u0656\u0657\u06e5\u06e6\u06e7'
MADD = {'madda_normal': 'red1', 'madda_permissible': 'red2', 'madda_obligatory': 'red3', 'madda_necessary': 'red4'}
AT_THE_LETTER = {'ghunnah': ('green',), 'qalaqah': ('lkalkala',), 'laam_shamsiyah': ('lgray',),
                 'idgham_mutajanisayn': ('lgray', 'tafkim'), 'idgham_mutaqaribayn': ('lgray',)}


def is_letter(char):
    return ('\u0621' <= char <= '\u064a' and char != '\u0640') or '\u0671' <= char <= '\u06d3' or char in PRIVATE


def is_consonant(letter):
    return letter['is'] not in SPELT_DIFFERENTLY


def letters_of(text):
    """The letters of a text, each with where it is, its marks, and how many consonants have gone by."""
    letters = []
    word = 0
    for at, char in enumerate(text):
        if char.isspace():
            word += 1
        elif is_letter(char):
            for one in PRIVATE.get(char, char):
                letters.append({'is': SAME.get(one, one), 'at': at, 'word': word, 'marks': [], 'private': char in PRIVATE and char != WASL_ALEF,
                                'colour': None, 'mark_colours': []})
        elif letters and char != '\u0640' and letters[-1]['word'] == word:
            letters[-1]['marks'].append((at, char))
    return count(letters)


def count(letters, skip=()):
    passed = 0
    for letter in letters:
        passed += is_consonant(letter) and id(letter) not in skip
        letter['after'] = passed
    return letters


def carries(letter, signs):
    return any(char in signs for _, char in letter['marks'])


def read_uthmani(markup):
    plain, spans, open_tags = '', [], []
    for part in re.split(r'(<[^>]+>)', re.sub(r'<span class=end>.*?</span>', '', markup)):
        if part.startswith('<tajweed'):
            open_tags.append((re.search(r'class=(\w+)', part)[1], len(plain)))
        elif part == '</tajweed>':
            rule, start = open_tags.pop()
            spans.append((rule, start, len(plain)))
        else:
            plain += part
    # The waw of as-salat carries the small alif itself, so the Uthmani text can only show the long a's colour on it.
    # The IndoPak print writes that alif on the letter before, and the waw stands alone and silent.
    spans += [('slnt', waw.start(), waw.start() + 1) for waw in re.finditer('و(?=\u0670)', plain)]
    return plain, letters_of(plain), sorted(spans, key=lambda span: span[1])


def read_indopak(text, words, colours):
    """The makers' letters with DigitalKhatt's colours, carried over from their spelling of the same words."""
    ours = letters_of(text)
    theirs = []
    for word, coloured in zip(words, colours):
        coloured = dict(coloured)
        for letter in letters_of(word):
            letter['colour'] = coloured.get(letter['at'])
            letter['mark_colours'] = [(char, coloured.get(at)) for at, char in letter['marks']]
            theirs.append(letter)
    same = difflib.SequenceMatcher(None, [x['is'] for x in ours], [x['is'] for x in theirs], autojunk=False)
    for i, j, size in same.get_matching_blocks():
        for mine, other in zip(ours[i:i + size], theirs[j:j + size]):
            if not mine['private']:
                mine['colour'], mine['mark_colours'] = other['colour'], other['mark_colours']
    return ours


def line_up(indopak, uthmani):
    """72:16 writes 'an law' apart in one style and joined in the other: the extra letter is not counted."""
    a, b = ([x for x in side if is_consonant(x)] for side in (indopak, uthmani))
    if [x['is'] for x in a] == [x['is'] for x in b]:
        return
    steps = difflib.SequenceMatcher(None, [x['is'] for x in a], [x['is'] for x in b], autojunk=False).get_opcodes()
    count(indopak, {id(a[i]) for kind, start, end, _, _ in steps if kind != 'equal' for i in range(start, end)})
    assert indopak[-1]['after'] == len(b)


def colour_ayah(text, words, colours, markup):
    """[(start, end, rule)] in the makers' text, and [(rule, why not, where)]."""
    plain, uthmani, spans = read_uthmani(markup)
    indopak = read_indopak(text, words, colours)
    line_up(indopak, uthmani)
    after = collections.defaultdict(list)
    for i, letter in enumerate(indopak):
        after[letter['after']].append(i)
    kept, left, used = [], [], set()

    def through(i, signs):
        """The end of a letter, with those of `signs` that stand straight after it."""
        end = indopak[i]['at'] + 1
        for at, char in indopak[i]['marks']:
            if at != end or char not in signs:
                break
            end += 1
        return end

    for rule, start, stop in spans:
        def leave(why):
            left.append((rule, why, plain[max(0, start - 10):stop + 6]))

        inside = [n for n, letter in enumerate(uthmani) if start <= letter['at'] < stop]
        before = max((n for n, letter in enumerate(uthmani) if letter['at'] < start), default=None)
        first = uthmani[inside[0]] if inside else uthmani[before]
        near = after[first['after']]

        if rule in MADD:
            colour, hit = MADD[rule], None
            for i in near:
                letter = indopak[i]
                if letter['colour'] == colour and (i, 0) not in used and (not is_consonant(letter) or rule == 'madda_necessary'):
                    hit = (i, 0)
                elif colour in [c for _, c in letter['mark_colours']] and (i, 1) not in used and not str(letter['colour']).startswith('red'):
                    hit = (i, 1)
                if hit:
                    break
            # A standing alif can move from waw to the preceding letter. Use the Uthmani
            # length only at the same consonant position, with a confirmed silent waw.
            if not hit and rule == 'madda_normal' and plain[start:stop] == 'وٰ':
                for i in near:
                    at = indopak[i]['at']
                    if (i and text[at - 1:at + 1] == 'ٰو' and indopak[i]['colour'] == 'lgray'
                            and (i - 1, 1) not in used and carries(indopak[i - 1], 'ٰ')):
                        hit = (i - 1, 1)
                        break
            if not hit:
                leave('the rules read off the IndoPak text do not give this lengthening here')
                continue
            letter = indopak[hit[0]]
            if rule in ('madda_obligatory', 'madda_necessary') and not carries(letter, MADDAH):
                leave('the letter it falls on has no madd sign in the IndoPak text')
                continue
            used.add(hit)
            if hit[1] == 0:
                # A letter read by its name (Alif Lam Meem) has its vowel between the shadda and the madd sign.
                named = VOWELS if is_consonant(letter) else ''
                kept.append((letter['at'], through(hit[0], SUKUN + SHADDA + MADDAH + SMALL_VOWELS + named), rule))
            else:
                # A small sign on the letter (a standing alif), or on a joining line after it (al-aana, 2:71).
                signs = [at for at, char in letter['marks'] if char in SMALL_VOWELS + MADDAH]
                line = text.rfind('\u0640', letter['at'], signs[0])
                kept.append((letter['at'] if line < 0 else line, signs[-1] + 1, rule))
        elif rule in AT_THE_LETTER:
            i = near[0]
            if indopak[i]['is'] != first['is'] or indopak[i]['colour'] not in AT_THE_LETTER[rule]:
                leave('the rules read off the IndoPak text do not give it here')
                continue
            kept.append((indopak[i]['at'], through(i, SHADDA if rule == 'ghunnah' else SUKUN), rule))
        elif rule == 'ham_wasl':
            # An alif that begins a word with no vowel is how the IndoPak print itself says "not read here".
            alefs = [i for i in near if indopak[i]['is'] == 'ا' and i not in used
                     and (i == 0 or indopak[i - 1]['word'] != indopak[i]['word'] or indopak[i]['colour'] == 'lgray' or i == near[-1])]
            i = alefs[-1] if alefs else None
            if i is None or indopak[i]['marks']:
                leave('the IndoPak print gives this alif a vowel, for starting after the stop')
                continue
            if indopak[i]['colour'] != 'lgray' and i and indopak[i - 1]['word'] == indopak[i]['word']:
                leave('the rules read off the IndoPak text do not give it here')
                continue
            used.add(i)
            kept.append((indopak[i]['at'], indopak[i]['at'] + 1, rule))
        elif rule == 'slnt':
            grey = [i for i in near if not is_consonant(indopak[i]) and indopak[i]['colour'] == 'lgray' and i not in used]
            i = next((i for i in grey if indopak[i]['is'] == first['is']), grey[0] if len(grey) == 1 else None)
            if i is None:
                leave('the rules read off the IndoPak text do not give it here')
                continue
            if carries(indopak[i], VOWELS):
                leave('the IndoPak text has a vowel sign on it')  # 27:21, the extra one asked about in the makers' file
                continue
            used.add(i)
            kept.append((indopak[i]['at'], indopak[i]['at'] + 1, rule))
        else:
            # The rules of noon, tanween and meem: a letter that changes, and the letter it meets.
            met = uthmani[inside[-1]]
            signs = TANWEEN + (SMALL_MEEM if rule == 'iqlab' else '')
            tanween = None
            if not rule.endswith('shafawi'):
                tanween = next((uthmani[n] for n in ([] if before is None else [before]) + inside if uthmani[n] is not met and carries(uthmani[n], signs)
                                and (rule != 'iqlab' or uthmani[n]['is'] != 'ن' or carries(uthmani[n], VOWELS))), None)
            if tanween:
                i = next((i for i in after[tanween['after']] if carries(indopak[i], TANWEEN)), None)
            else:
                i = next((i for i in near if indopak[i]['is'] == first['is']), None)
            if i is None:
                leave('not found in the IndoPak text')
                continue
            letter, j = indopak[i], i + 1
            # Past the alif or ya a tanween is written on, and past an alif that is not read.
            while tanween and j < len(indopak) and indopak[j]['word'] == letter['word'] and indopak[j]['is'] in 'اي':
                j += 1
            while j < len(indopak) and indopak[j]['is'] == 'ا' and not indopak[j]['marks']:
                j += 1
            if j == len(indopak) or indopak[j]['is'] != met['is']:
                leave('not found in the IndoPak text')
                continue
            other = indopak[j]
            if letter['private'] or other['private']:
                leave('the IndoPak font draws this letter together with others, as one sign')
                continue
            colour = next((c for char, c in letter['mark_colours'] if char in TANWEEN + SMALL_MEEM), None) if tanween else letter['colour']
            meem = any(char in SMALL_MEEM and c == 'green' for x in indopak[i:j] for char, c in x['mark_colours'])
            agreed = {
                'ikhafa': colour == 'green',
                'ikhafa_shafawi': colour == 'green',
                'iqlab': meem,
                'idgham_ghunnah': other['colour'] == 'green' and (colour == 'lgray' or (letter['is'] == other['is'] and carries(other, SHADDA))),
                'idgham_shafawi': other['colour'] == 'green' and carries(other, SHADDA),
                'idgham_wo_ghunnah': colour == 'lgray' and carries(other, SHADDA),
            }[rule]
            if not agreed:
                leave('the IndoPak print stops here, or its rules do not give it')
                continue
            if letter['word'] == other['word']:
                kept.append((letter['at'], through(j, SHADDA), rule))
            else:
                end = max(at for x in indopak if x['word'] == letter['word']
                          for at in [x['at'], *(at for at, char in x['marks'] if '\u064b' <= char <= '\u0652' or char in MEEM_SIGNS + '\u0670')])
                kept += [(letter['at'], end + 1, rule), (other['at'], through(j, SHADDA), rule)]

    return whole_letters(text, indopak, kept, left), left


def whole_letters(text, letters, kept, left):
    """The places as a browser can draw them: from the start of a letter to the end of its signs.

    A letter and its signs are one drawing, and so are lam and the alif after it. A colour that began or ended
    inside one would not show, or would push a sign off its letter. A letter that two rules fall on keeps the first.
    """
    starts = [letter['at'] for letter in letters] + [at for at, char in enumerate(text) if char == '\u0640']
    ends = sorted({*starts, *(at for at, char in enumerate(text) if char.isspace()), len(text)})
    after_lam = {b['at']: a['at'] for a, b in zip(letters, letters[1:]) if a['is'] == 'ل' and b['is'] == 'ا' and a['word'] == b['word']}
    lam = {a: b for b, a in after_lam.items()}
    result = []
    for start, stop, rule in sorted(kept):
        if start in after_lam and rule in ('ham_wasl', 'slnt'):
            left.append((rule, 'IndoPak draws this alif as one with the lam before it, which is read', text[start:stop]))
            continue
        start = after_lam.get(start, start)
        last = max(at for at in starts if at < stop)
        stop = next(at for at in ends if at > lam.get(last, last))
        if result:
            start = max(start, result[-1][1])
        if start >= stop:
            left.append((rule, f'{result[-1][2]} is on the same letter', text[start - 1:stop]))
        else:
            result.append((start, stop, rule))
    return result


def ayahs_of(run):
    """DigitalKhatt's words by ayah. The sign inside 1:7 marks another count and ends nothing."""
    for surah, words in enumerate(run['surahs'], 1):
        ayah, current = 1, []
        for word in words:
            if run['words'][word].startswith('\u06dd'):
                yield surah, ayah, current
                ayah, current = ayah + 1, []
            else:
                current.append(word)
        assert not current


def main():
    script, run = (json.loads(Path(path).read_text(encoding='utf-8')) for path in sys.argv[1:3])
    files, reasons, total, written = collections.defaultdict(list), collections.defaultdict(list), collections.Counter(), collections.Counter()
    markup = {}
    for surah, ayah, words in ayahs_of(run):
        if ayah == 1:
            markup = {a['n']: a['tj'] for a in json.loads((DATA / f'surah-{surah}.json').read_text(encoding='utf-8'))['ayahs']}
        key = f'{surah}:{ayah}'
        kept, left = colour_ayah(script[key]['text'], [run['words'][w] for w in words], [run['colours'][w] for w in words], markup[ayah])
        total.update(re.findall(r'<tajweed class=(\w+)>', markup[ayah]))
        flat, last = [], 0
        for start, stop, rule in kept:
            assert not re.search(r'\s', script[key]['text'][start:stop]), key
            flat += [start - last, stop - start, RULES.index(rule)]
            last = stop
            written[rule] += 1
        files[surah].append(flat)
        for rule, why, where in left:
            reasons[f'{rule}: {why}'].append(f'{key} {where}')
    assert sum(map(len, files.values())) == 6236
    OUT.mkdir(exist_ok=True)
    for surah, ayahs in files.items():
        (OUT / f'{surah}.json').write_text(json.dumps(ayahs, separators=(',', ':')), encoding='utf-8')
    if len(sys.argv) > 3:
        Path(sys.argv[3]).write_text(json.dumps(reasons, ensure_ascii=False, indent=1), encoding='utf-8')
    plain = sum(map(len, reasons.values()))
    print(f'{sum(total.values())} colours in the Uthmani text: {sum(total.values()) - plain} kept, {plain} left plain.')
    for why, places in sorted(reasons.items(), key=lambda item: -len(item[1])):
        print(f'{len(places):6} {why}')


if __name__ == '__main__':
    main()
