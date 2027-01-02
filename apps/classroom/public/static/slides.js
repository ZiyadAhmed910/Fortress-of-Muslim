// The quiz as a PowerPoint file, made in the teacher's browser and sent nowhere. Two slides for each
// question: the question, then the same slide with the answer shown. Loaded only when it is asked for.
//
// A .pptx is a zip of XML files. The few parts PowerPoint needs are written out here, which is a
// hundredth of the size of a library that can write any presentation.

import { BY, byline, saw, seen } from './common.js';

const W = 13.333;
const H = 7.5;
const NIGHT = '0B3139';
const GOLD = 'E7C581';
const GLOW = 'FFF0C5';
const CREAM = 'FBF4E3';
const INK = '12292E';
const SOFT = 'B4D0CC';
const BADGES = [['star8', '1C6B68'], ['round2SameRect', '93482A'], ['ellipse', '5A4889'], ['hexagon', '7D6015'], ['roundRect', '26578D']];

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const esc = (text) => String(text ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udfff]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const emu = (inches) => Math.round(inches * 914400);
const fill = (color) => (color ? `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>` : '<a:noFill/>');
const place = ({ x, y, w, h }) => `<a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/>`;

// ---------------------------------------------------------------- shapes

/** Whether a teacher's own words begin in Arabic or Urdu, and so start from the right. */
const fromRight = (text) => /^[^\p{L}]*[\p{Script=Arabic}]/u.test(text);

/** One line of text. Arabic runs right to left in a font PowerPoint has everywhere. */
function para({ text, size, color, bold = false, align = 'l', arabic = false, own = false }) {
  const rtl = arabic || (own && fromRight(text));
  if (own && rtl && align === 'l') align = 'r';
  const font = arabic ? '<a:latin typeface="Arial"/><a:cs typeface="Traditional Arabic"/>' : '<a:latin typeface="Segoe UI"/><a:cs typeface="Segoe UI"/>';
  return `<a:p><a:pPr algn="${align}"${rtl ? ' rtl="1"' : ''}/><a:r><a:rPr lang="${rtl ? 'ar-SA' : 'en-US'}" sz="${size * 100}"${bold ? ' b="1"' : ''} dirty="0">${fill(color)}${font}</a:rPr><a:t>${esc(text)}</a:t></a:r></a:p>`;
}

function shape(id, name, box, { geom = 'rect', adjust = '', color = null, line = null, lineWidth = 0, text = [], anchor = 'ctr', inset = [0.1, 0.05, 0.1, 0.05] } = {}) {
  const [l, t, r, b] = inset.map(emu);
  const outline = line ? `<a:ln w="${Math.round(lineWidth * 12700)}">${fill(line)}</a:ln>` : '<a:ln><a:noFill/></a:ln>';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${esc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm>${place(box)}</a:xfrm><a:prstGeom prst="${geom}"><a:avLst>${adjust}</a:avLst></a:prstGeom>${fill(color)}${outline}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${l}" tIns="${t}" rIns="${r}" bIns="${b}" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${text.length ? text.map(para).join('') : '<a:p><a:endParaRPr lang="en-US"/></a:p>'}</p:txBody></p:sp>`;
}

const picture = (id, alt, box) => `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Picture" descr="${esc(alt)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm>${place(box)}</a:xfrm><a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 7000"/></a:avLst></a:prstGeom></p:spPr></p:pic>`;

const slide = (shapes) => `${HEAD}<p:sld ${NS}><p:cSld><p:bg><p:bgPr>${fill(NIGHT)}<a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;

function questionSlide(q, n, total, answered) {
  const out = [];
  const add = (make, ...rest) => out.push(make(out.length + 2, ...rest));
  const width = q.image ? 8.9 : W - 1.2;
  const own = q.own === true;
  const packed = own && q.arabic && q.prompt.length > 75;
  add(shape, 'Number', { x: 0.6, y: 0.3, w: 5, h: 0.45 }, { text: [{ text: `Question ${n} of ${total}`, size: 16, color: GOLD, bold: true }], inset: [0, 0, 0, 0] });
  if (own) add(shape, 'Who wrote it', { x: W - 4.6, y: 0.3, w: 4, h: 0.45 }, { text: [{ text: BY, size: 14, color: SOFT, align: 'r' }], inset: [0, 0, 0, 0] });
  add(shape, 'Question', { x: 0.6, y: 0.8, w: width, h: q.arabic ? 1.15 : 2.2 }, { text: [{ text: q.prompt, size: packed ? 22 : q.prompt.length > 75 ? 30 : 38, color: 'FFFFFF', bold: true, own }], inset: [0, 0, 0, 0] });
  if (q.arabic) add(shape, 'Arabic', { x: 0.6, y: 1.95, w: width, h: 1.15 }, { text: [{ text: q.arabic, size: q.arabic.length > 220 ? 18 : q.arabic.length > 120 ? 24 : q.arabic.length > 60 ? 32 : 44, color: GLOW, align: 'ctr', arabic: true }], inset: [0, 0, 0, 0] });
  if (q.arabic && q.ref) add(shape, 'Where it is from', { x: 0.6, y: 3.05, w: width, h: 0.27 }, { text: [{ text: `Quran ${q.ref}`, size: 12, color: SOFT, align: 'ctr' }], inset: [0, 0, 0, 0] });
  if (q.image) add(picture, q.image.alt, { x: W - 3.35, y: 0.4, w: 2.75, h: 2.75 });
  // Keep the same space above the explanation. E fills the last row on its own.
  const five = q.options.length === 5;
  const badge = five ? 0.58 : 0.75;
  q.options.forEach((text, i) => {
    const box = {
      x: i % 2 ? 6.78 : 0.6, y: 3.35 + Math.floor(i / 2) * (five ? 0.95 : 1.45),
      w: i === 4 ? W - 1.2 : 5.95, h: five ? 0.8 : 1.25,
    };
    const right = answered && i === q.answer;
    const color = !answered ? CREAM : right ? GOLD : '7F918F';
    add(shape, `Answer ${'ABCDE'[i]}`, box, {
      geom: 'roundRect', color, line: right ? GLOW : null, lineWidth: 6, inset: [five ? 0.9 : 1.2, 0.05, 0.2, 0.05],
      text: [{ text, size: five ? (text.length > 30 ? 16 : 21) : text.length > 42 ? 20 : 26, color: INK, bold: true, own }],
    });
    const [geom, tint] = BADGES[i];
    add(shape, `Letter ${'ABCDE'[i]}`, { x: box.x + (five ? 0.15 : 0.25), y: box.y + (box.h - badge) / 2, w: badge, h: badge }, { geom, color: tint, inset: [0, 0, 0, 0], text: [{ text: 'ABCDE'[i], size: five ? 16 : 20, color: 'FFFFFF', bold: true, align: 'ctr' }] });
  });
  if (answered && (q.explain || q.source)) {
    add(shape, 'Good to know', { x: 0.6, y: 6.2, w: W - 1.2, h: 1.05 }, {
      inset: [0, 0, 0, 0],
      text: [...(q.explain ? [{ text: q.explain, size: q.explain.length > 150 ? 16 : 20, color: CREAM, own }] : []), ...(q.source ? [{ text: q.source, size: 14, color: SOFT }] : [])],
    });
  }
  return slide(out);
}

function plainSlide(title, lines, own = false) {
  return slide([
    shape(2, 'Title', { x: 1, y: 2.3, w: W - 2, h: 1.5 }, { anchor: 'b', text: [{ text: title, size: title.length > 40 ? 36 : 54, color: GLOW, bold: true, align: 'ctr', own }] }),
    shape(3, 'Text', { x: 1, y: 3.95, w: W - 2, h: 1.6 }, { anchor: 't', text: lines.map((text) => ({ text, size: 22, color: SOFT, align: 'ctr' })) }),
  ]);
}

// ---------------------------------------------------------------- the parts around the slides

const rels = (list) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type.startsWith('http') ? type : `${REL}/${type}`}" Target="${target}"/>`).join('')}</Relationships>`;
const TREE = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree>';
const solid = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const stroke = `<a:ln w="9525">${solid}</a:ln>`;
const effect = '<a:effectStyle><a:effectLst/></a:effectStyle>';
const swatch = (name, color) => `<a:${name}><a:srgbClr val="${color}"/></a:${name}>`;
const font = (name) => `<a:${name}><a:latin typeface="Segoe UI"/><a:ea typeface=""/><a:cs typeface=""/></a:${name}>`;
const THEME = `${HEAD}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Class quiz"><a:themeElements><a:clrScheme name="Class quiz">${[['dk1', INK], ['lt1', 'FFFFFF'], ['dk2', NIGHT], ['lt2', CREAM], ['accent1', '1C6B68'], ['accent2', '93482A'], ['accent3', '5A4889'], ['accent4', '7D6015'], ['accent5', GOLD], ['accent6', SOFT], ['hlink', GOLD], ['folHlink', SOFT]].map(([n, c]) => swatch(n, c)).join('')}</a:clrScheme><a:fontScheme name="Class quiz">${font('majorFont')}${font('minorFont')}</a:fontScheme><a:fmtScheme name="Class quiz"><a:fillStyleLst>${solid.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${stroke.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${effect.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${solid.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
const MASTER = `${HEAD}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr>${fill(NIGHT)}<a:effectLst/></p:bgPr></p:bg>${TREE}</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`;
const LAYOUT = `${HEAD}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank">${TREE}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

/** Every file in the presentation, by name. `pictures` maps a picture's address to its bytes (JPEG).
 *  `title` is the name of a teacher's own quiz. */
export function parts(questions, topics, pictures, title = '') {
  const files = {};
  const total = questions.length;
  const slides = [{ xml: title ? plainSlide(title, [byline(questions.every((q) => q.own) ? 'all' : 'some'), total === 1 ? '1 question' : `${total} questions`], true) : plainSlide('Class quiz', [topics.length ? topics.join(', ') : 'A mix of topics', `${total} questions`]) }];
  questions.forEach((q, i) => {
    const shown = q.image && pictures.has(q.image.src) ? q : { ...q, image: undefined };
    for (const answered of [false, true]) slides.push({ xml: questionSlide(shown, i + 1, total, answered), image: shown.image?.src });
  });
  slides.push({ xml: plainSlide('Ma sha Allah, well done everyone', ['More quizzes at fortressofmuslim.org/class/about']) });

  const media = [...new Set(slides.map((s) => s.image).filter(Boolean))];
  media.forEach((src, i) => { files[`ppt/media/image${i + 1}.jpg`] = pictures.get(src); });
  slides.forEach((s, i) => {
    files[`ppt/slides/slide${i + 1}.xml`] = s.xml;
    files[`ppt/slides/_rels/slide${i + 1}.xml.rels`] = rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ...(s.image ? [['rId2', 'image', `../media/image${media.indexOf(s.image) + 1}.jpg`]] : [])]);
  });
  const now = `${new Date().toISOString().slice(0, 19)}Z`;
  const type = (name, kind) => `<Override PartName="/${name}" ContentType="application/vnd.openxmlformats-${kind}+xml"/>`;
  const main = 'officedocument.presentationml';
  return {
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>${type('ppt/presentation.xml', `${main}.presentation.main`)}${type('ppt/slideMasters/slideMaster1.xml', `${main}.slideMaster`)}${type('ppt/slideLayouts/slideLayout1.xml', `${main}.slideLayout`)}${type('ppt/theme/theme1.xml', 'officedocument.theme')}${slides.map((_, i) => type(`ppt/slides/slide${i + 1}.xml`, `${main}.slide`)).join('')}${type('docProps/core.xml', 'package.core-properties')}${type('docProps/app.xml', 'officedocument.extended-properties')}</Types>`,
    '_rels/.rels': rels([['rId1', 'officeDocument', 'ppt/presentation.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'extended-properties', 'docProps/app.xml']]),
    'docProps/core.xml': `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title || 'Class quiz')}</dc:title><dc:creator>Fortress of Muslim</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`,
    'docProps/app.xml': `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Office PowerPoint</Application><Slides>${slides.length}</Slides></Properties>`,
    'ppt/presentation.xml': `${HEAD}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${emu(W)}" cy="${emu(H)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    'ppt/_rels/presentation.xml.rels': rels([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'theme', 'theme/theme1.xml'], ...slides.map((_, i) => [`rId${i + 3}`, 'slide', `slides/slide${i + 1}.xml`])]),
    'ppt/theme/theme1.xml': THEME,
    'ppt/slideMasters/slideMaster1.xml': MASTER,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels': rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']]),
    'ppt/slideLayouts/slideLayout1.xml': LAYOUT,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels': rels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]),
    ...files,
  };
}

// ---------------------------------------------------------------- the zip

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip with nothing compressed: the pictures are JPEGs already and the rest is small. */
export function zip(files) {
  const out = [];
  const index = [];
  let at = 0;
  const text = new TextEncoder();
  const push = (bytes) => { out.push(bytes); at += bytes.length; };
  for (const [name, content] of Object.entries(files)) {
    const data = typeof content === 'string' ? text.encode(content) : new Uint8Array(content);
    const label = text.encode(name);
    const common = new DataView(new ArrayBuffer(26));
    // version 2.0, flags (UTF-8 names), stored, 1 January 1980, checksum, sizes, name length
    [[0, 20], [2, 0x800], [4, 0], [6, 0], [8, 33]].forEach(([o, v]) => common.setUint16(o, v, true));
    [[10, crc(data)], [14, data.length], [18, data.length]].forEach(([o, v]) => common.setUint32(o, v, true));
    common.setUint16(22, label.length, true);
    const start = at;
    push(Uint8Array.of(0x50, 0x4b, 3, 4));
    push(new Uint8Array(common.buffer));
    push(label);
    push(data);
    const where = new DataView(new ArrayBuffer(14));
    where.setUint32(10, start, true);
    index.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), new Uint8Array(common.buffer), new Uint8Array(where.buffer), label);
  }
  const start = at;
  index.forEach(push);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  const n = Object.keys(files).length;
  end.setUint16(8, n, true);
  end.setUint16(10, n, true);
  end.setUint32(12, at - start, true);
  end.setUint32(16, start, true);
  push(new Uint8Array(end.buffer));
  return new Blob(out, { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

// ---------------------------------------------------------------- asked for by the setup page

/** What to call the file. A teacher's title may hold signs that a computer does not take in a name. */
export function fileName(topics, title = '') {
  const safe = title.replace(/[^\p{L}\p{M}\p{N} _,()&'\u2019-]+/gu, ' ').replace(/ +/g, ' ').trim();
  const name = safe || (topics.length === 1 ? topics[0] : '');
  return `Class quiz${name ? ` - ${name}` : ''}.pptx`;
}

/** `own` says which of a teacher's quizzes, as OWN-QUIZZES.md has it. Throws the server's word for why not. */
export async function download(settings, topics, own = null) {
  const reply = await fetch('/class/api/questions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ settings, seen: seen(), ...(own ? { own } : {}) }) });
  const { questions, title, error } = await reply.json();
  if (!questions?.length) throw new Error(error ?? 'no questions');
  const pictures = new Map();
  await Promise.all(questions.filter((q) => q.image).map(async (q) => {
    const picture = await fetch(`/${q.image.src.replace(/^\/+/, '')}`);
    // A question about a picture is no question without it, so a missing one stops the whole file.
    if (!picture.ok) throw new Error('no picture');
    pictures.set(q.image.src, await picture.arrayBuffer());
  }));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(zip(parts(questions, topics, pictures, own ? title || 'My quiz' : '')));
  link.download = fileName(own ? [] : topics, own ? title : '');
  document.body.append(link);
  link.click();
  saw(...questions.filter((q) => !q.own).map((q) => q.id));
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
