// The list a tajweed teacher checks: every sentence, letter, example and source of the guide, with a box to tick.
// Written as Markdown and as a page to print.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTIONS, RULES } from './corrections.mjs';

// What the sources leave open, or say differently. A teacher's word settles these.
const QUESTIONS = [
  ['The length of the hum', 'The guide says “about 2 counts”, and that some teachers give no number. Two sources give two counts. The third says that ikhfa can’t be given a count. Is “about 2 counts” right for a beginner?'],
  ['The lips in ikhfa shafawi and iqlab', 'One source closes them, one says they meet lightly, one says that they don’t close completely. The guide says so and sends people to their teacher. Which wording do you prefer?'],
  ['The separated madd', 'The guide teaches 4 or 5 counts, by the way of ash-Shatibiyyah, and mentions that 2 counts is also passed down from Hafs by another way. Is that enough?'],
  ['يَـٰٓأَيُّهَا and هَـٰٓؤُلَآءِ', 'Here يا and ها are written joined to a word that begins with a hamza. Should the guide teach this as a separated madd, as many books do? Until you say, no example or question uses such a word. The colour in the Quran is the same red either way.'],
  ['The connected madd at a stop', 'The guide says that 6 counts is also allowed when the hamza is the last letter and you stop on it. Is that right for this way?'],
  ['Ayn in Maryam 19:1 and Ash-Shura 42:2', 'The guide says 4 or 6 counts, 6 preferred.'],
  ['ق into ك in Al-Mursalat 77:20', 'The guide only says that the first letter goes into the second. Should it mention that some keep a trace of the heavy ق?'],
  ['ط into ت, as in 5:28 and 27:22', 'The site doesn’t colour this merge and the guide leaves it out. Should it be added?'],
  ['Letters the site leaves uncoloured', 'The guide tells people that the natural madd on full letters, the last alif of ana, and the ل in the name of Allah have no colour on the site.'],
  ['Two patterns left as they came in the Quran reader', 'The silent ل in words like لِلنَّاسِ has no colour (128 times). In شَىْءٍ the ي takes the colour of the tanween after it when that is hidden or merged (131 times). The second mushaf we compared shows that ل grey and that ي plain, where we looked. Should the site do the same?'],
];

// Found by comparing the site's colouring with rules.mjs over the whole Quran, then looked up one by one.
const corrected = Object.entries(RULES).map(([id, rule]) => {
  const list = CORRECTIONS.filter((entry) => entry.rule === id);
  return [list.map(({ at, word }) => `${at} ${word}`).join(', '), `Was ${rule.was}. Now ${rule.now}. ${rule.why}`];
});

export function writeReview(guide, folder) {
  mkdirSync(folder, { recursive: true });
  const text = (example) => example.p.map((part, i) => (i % 2 ? `[${part}]` : part)).join('');
  const where = (example) => `${example.n} ${example.k}, word ${example.w}`;
  const md = [];
  const html = [];
  const esc = (value) => String(value).replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);
  const box = '<span class="box"></span>';
  const h = (level, value) => { md.push('', `${'#'.repeat(level)} ${value}`, ''); html.push(`<h${level}>${esc(value)}</h${level}>`); };
  const p = (value) => { md.push(value, ''); html.push(`<p>${esc(value)}</p>`); };
  const check = (label, value) => { md.push(`- [ ] **${label}:** ${value}`); html.push(`<p class="check">${box}<span><b>${esc(label)}:</b> ${esc(value)}</span></p>`); };
  const examples = (list) => {
    list.forEach(([label, example]) => md.push(`- [ ] ${label ? `${label}: ` : ''}${text(example)} (${where(example)})`));
    html.push(`<div class="grid">${list.map(([label, example]) => `<div>${box}${label ? `<b class="ar">${esc(label)}</b>` : ''}<span class="ar">${example.p.map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('')}</span><small>${esc(where(example))}</small></div>`).join('')}</div>`);
  };

  h(1, 'Tajweed guide: list for a teacher to check');
  p('This is everything the tajweed guide on fortressofmuslim.org says, in the order people see it. The recitation is Hafs from Asim, by the way of ash-Shatibiyyah. Tick what is right and write next to what is not.');
  p(`${guide.lessons.length} rules, ${guide.ex.length} examples. The letters a rule falls on are marked. The Arabic is copied from the site’s own Quran text, and every example was found by two separate checks, but no person has checked it yet.`);
  h(2, 'Questions for you');
  QUESTIONS.forEach(([label, value]) => check(label, value));
  h(2, 'Colours corrected in the Quran reader');
  p('These are in the Quran reader, not in the guide. The coloured text the site uses had a colour here that teaches a wrong sound. Each was checked against a second coloured mushaf and a tajweed text. Only colours changed, never a letter or a sign. Please say if you disagree with any.');
  corrected.forEach(([label, value]) => check(label, value));

  guide.colours.forEach((colour) => {
    h(2, `${colour.name}: ${colour.does.toLowerCase()}`);
    guide.lessons.filter((lesson) => lesson.colour === colour.id).forEach((lesson) => {
      h(3, `${lesson.name} (${lesson.term}, ${lesson.ar})`);
      check('In short', lesson.short);
      check('What happens', lesson.what);
      lesson.how.forEach((line, i) => check(`Step ${i + 1}`, line));
      check('Tip', lesson.tip);
      check('Length', lesson.length.label);
      if (lesson.onSite) check('On this site', lesson.onSite);
      if (lesson.differ) check('Good to know', lesson.differ);
      examples(lesson.ex.map((n) => ['', guide.ex[n]]));
      for (const group of [lesson.letters, lesson.more]) {
        if (!group || Object.keys(group.by).length < 2) continue;
        h(4, group.title);
        if (group.text) check('Text', group.text);
        examples(Object.entries(group.by).map(([letter, n]) => [letter, guide.ex[n]]));
      }
      if (lesson.pairs) { h(4, 'The pairs'); examples(lesson.pairs.map((n) => [`${guide.ex[n].p[1]} ← ${guide.ex[n].l}`, guide.ex[n]])); }
      p(`Sources: ${lesson.src.map((source) => source.t).join('; ')}`);
    });
  });

  h(2, guide.basics.title);
  check('Introduction', guide.basics.intro);
  guide.basics.words.forEach((word) => check(word.name, word.text));
  h(2, 'About this guide');
  guide.about.forEach((part) => check(part.title, part.text.join(' ')));
  h(2, 'Practice: find the letters');
  p('In each of these ayahs people are asked to tap every word where the rule falls. The words that count are listed.');
  const byRule = Object.groupBy(guide.find, (find) => find.r);
  Object.entries(byRule).forEach(([rule, finds]) => {
    const lesson = guide.lessons.find((entry) => entry.rules.includes(rule));
    h(4, `${lesson.name} (${lesson.term})`);
    finds.forEach((find) => {
      const words = find.m.filter((_, i) => i % 2 === 0).join('').split(' ');
      md.push(`- [ ] ${find.k}: ${words.map((word, i) => (find.f.includes(i) ? `[${word}]` : word)).join(' ')}`);
      html.push(`<p class="line">${box}<span class="ar">${words.map((word, i) => (find.f.includes(i) ? `<mark>${esc(word)}</mark>` : esc(word))).join(' ')}</span><small>${find.k}</small></p>`);
    });
  });

  writeFileSync(join(folder, 'tajweed-review.md'), `${md.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`);
  writeFileSync(join(folder, 'tajweed-review.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Tajweed guide: list for a teacher to check</title>
<style>
@page{size:A4;margin:16mm 15mm}body{font:10.5pt/1.5 Arial,sans-serif;color:#1a1a1a}h1{font-size:20pt;margin:0 0 4mm}h2{font-size:14pt;margin:9mm 0 2mm;padding-top:2mm;border-top:2px solid #8f6410;break-after:avoid}h3{font-size:12pt;margin:6mm 0 1mm;break-after:avoid}h4{margin:4mm 0 1mm;break-after:avoid}p{margin:0 0 2mm}
.check,.line{display:flex;gap:3mm;align-items:baseline;break-inside:avoid}.box{flex:none;display:inline-block;width:3.6mm;height:3.6mm;border:1px solid #555;border-radius:.6mm}
.ar{font-family:"Noto Naskh Arabic",serif;font-size:17pt;line-height:1.9;direction:rtl;unicode-bidi:isolate}mark{background:#f3dfae;color:#8a1c14}small{color:#555}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1.5mm 4mm;margin:2mm 0}.grid>div{display:flex;flex-wrap:wrap;align-items:center;gap:0 3mm;border-bottom:1px solid #ddd;break-inside:avoid}.grid small{flex-basis:100%}.line .ar{flex:1;text-align:right}
</style>${html.join('\n')}</html>`);
  console.log(`Review list written to ${folder}`);
}
