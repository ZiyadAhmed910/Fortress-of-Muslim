// What the Others menu holds. Plain data with no DOM, because three things read it: the menu itself
// (js/others.js), the Worker that decides which /others/... addresses exist (edge/worker.js), and
// the tests.
//
// A feature is one block here plus its own files, and nothing else in the shell:
//   js/others/<id>.js     exports mount(root, ctx)
//   css/others/<id>.css   when css is true
//   data/others/<id>/     whatever it reads
// None of them is in the service worker's install list or in index.html's preloads. They arrive the
// first time someone opens the feature, which is what keeps the app light as this list grows, and
// test/others.test.js holds that line.
//
//   ready    false hides the tile and makes the address a 404. Turn it on with the feature's own
//            pull request, so no site ever shows a tile that leads nowhere.
//   online   the feature cannot work without a connection. Offline, the shell says so before running it.
//   files    everything else the feature needs offline (paths from pwa-website/). Saved on first open, and
//            fetched again by an update: sw.js reads them out of this file, so each is written out in full.
export const OTHERS = [
  {
    id: '99-names',
    name: '99 Names',
    summary: 'The names of Allah, their meanings and a dua for each',
    ready: true,
    online: false,
    css: true,
    files: [
      'data/others/99-names/names.json',
      'data/others/99-names/calligraphy.json',
      'data/others/99-names/about.json',
      'data/others/99-names/details-1.json',
      'data/others/99-names/details-2.json',
      'data/others/99-names/details-3.json',
      'data/others/99-names/details-4.json',
      'data/others/99-names/details-5.json',
      'data/others/99-names/details-6.json',
      'data/others/99-names/details-7.json',
      'data/others/99-names/details-8.json',
      'data/others/99-names/details-9.json',
      'data/others/99-names/details-10.json',
    ],
    tint: 'gold',
    icon: '<rect x="5.4" y="5.4" width="13.2" height="13.2" rx="1.2"/><path d="m12 2.6 9.4 9.4-9.4 9.4L2.6 12Z"/><circle cx="12" cy="12" r="1.9"/>',
  },
  {
    id: 'how-to-pray',
    name: 'How to pray',
    summary: 'Wudu and the prayer, one step at a time',
    ready: true,
    online: false,
    css: true,
    files: [
      'js/on-demand/dua-artwork.js',
      'js/on-demand/sound.js',
      'js/others/how-to-pray-words.js',
      'js/others/shared-picture-viewer.js',
      'data/others/how-to-pray/guide.json',
      'data/others/how-to-pray/pictures/stand.svg',
      'data/others/how-to-pray/pictures/takbir.svg',
      'data/others/how-to-pray/pictures/qiyam.svg',
      'data/others/how-to-pray/pictures/ruku.svg',
      'data/others/how-to-pray/pictures/sujud.svg',
      'data/others/how-to-pray/pictures/sit.svg',
      'data/others/how-to-pray/pictures/tashahhud.svg',
      'data/others/how-to-pray/pictures/last-sitting.svg',
      'data/others/how-to-pray/pictures/salam-right.svg',
      'data/others/how-to-pray/pictures/salam-left.svg',
      'data/others/how-to-pray/pictures/wudu-hands.svg',
      'data/others/how-to-pray/pictures/wudu-mouth.svg',
      'data/others/how-to-pray/pictures/wudu-nose.svg',
      'data/others/how-to-pray/pictures/wudu-face.svg',
      'data/others/how-to-pray/pictures/wudu-arms.svg',
      'data/others/how-to-pray/pictures/wudu-head.svg',
      'data/others/how-to-pray/pictures/wudu-ears.svg',
      'data/others/how-to-pray/pictures/wudu-feet.svg',
      'data/others/how-to-pray/pictures/wudu-after.svg',
    ],
    tint: 'teal',
    icon: '<path d="M6 4.5h12v15H6z"/><path d="M8.8 16.5v-5.2c0-1.9 1.7-2.5 3.2-4 1.5 1.5 3.2 2.1 3.2 4v5.2Z"/><path d="M7.5 2.5v2M10.5 2.5v2M13.5 2.5v2M16.5 2.5v2M7.5 19.5v2M10.5 19.5v2M13.5 19.5v2M16.5 19.5v2"/>',
  },
  {
    id: 'tajweed',
    name: 'Tajweed',
    summary: 'What each colour in the Quran means, with practice',
    ready: true,
    online: false,
    css: true,
    files: ['js/on-demand/sound.js', 'js/others/tajweed-practice.js', 'data/others/tajweed/guide.json'],
    tint: 'green',
    icon: '<path d="M12 6.8C9.8 5 6.9 4.5 3.5 5v13.2c3.4-.5 6.3 0 8.5 1.8 2.2-1.8 5.1-2.3 8.5-1.8V5c-3.4-.5-6.3 0-8.5 1.8Z"/><path d="M12 6.8V20"/><path d="M6.3 9.3c1.2 0 2.2.2 3.2.7M6.3 12.8c1.2 0 2.2.2 3.2.7"/><circle cx="16" cy="11.5" r="1.9"/>',
  },
  {
    id: 'quiz',
    name: 'Quiz',
    summary: 'A few questions every day, and topics to practise',
    ready: true,
    online: true,
    css: true,
    files: [],
    tint: 'violet',
    icon: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8"/><path d="M12 16.6h.01"/>',
  },
  {
    id: 'classroom',
    name: 'Class quiz',
    summary: 'A live quiz that a whole class joins with a code',
    ready: true,
    online: true,
    css: true,
    files: [],
    tint: 'rose',
    icon: '<path d="M4 20v-5.5h5V20"/><path d="M9 20V9.5h6V20"/><path d="M15 20v-7.5h5V20"/><path d="M3 20h18"/><path d="m12 2.8.9 1.7 1.9.3-1.4 1.3.3 1.9L12 7.1 10.3 8l.3-1.9-1.4-1.3 1.9-.3.9-1.7Z"/>',
  },
  {
    id: 'pdf-books',
    name: 'PDF books',
    summary: 'The whole Quran and all the duas, to save or print',
    ready: true,
    online: true,
    css: true,
    files: [],
    tint: 'green',
    icon: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6m-2.5-2.5L12 17l2.5-2.5"/>',
  },
];

export const readyOthers = () => OTHERS.filter((entry) => entry.ready);
export const findOther = (id) => OTHERS.find((entry) => entry.id === id && entry.ready) ?? null;

/** /others, /others/<id> and /others/<id>/<part>/... -- or null for any other address. */
export function parseOthersPath(pathname) {
  const match = /^\/others(?:\/([a-z0-9-]+)((?:\/[A-Za-z0-9-]+){0,4}))?\/?$/.exec(pathname);
  if (!match) return null;
  return { id: match[1] ?? null, parts: match[2] ? match[2].slice(1).split('/') : [] };
}
