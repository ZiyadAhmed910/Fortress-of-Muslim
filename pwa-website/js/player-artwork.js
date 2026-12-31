// The picture the lock screen and the notification shade show behind the Quran player.
//
// Every surah has its own picture (assets/surah-art/NNN.jpg, about 25KB each), drawn from its title
// or its theme; the drawings are in tools/surah-art. They are not part of the installed app: a
// surah's picture is fetched the first time it plays, or when its audio is downloaded, and kept in
// its own cache that survives updates, so after that it shows offline too.
//
// When a surah's picture cannot be had, the lock screen shows the surah's name card instead: its
// Arabic name in a gold frame, drawn here on a canvas, so there is nothing to download. It is drawn
// only then, because drawing Arabic for the first time can hold a phone up just as the recitation is
// starting. For the moment before the picture arrives, where there is no canvas, or while the
// surah's name is not known, the app icon is shown.
const appIcon = () => [
  { src: 'icons/icon-192.png?v=build-dev', sizes: '192x192', type: 'image/png' },
  { src: 'icons/icon-512.png?v=build-dev', sizes: '512x512', type: 'image/png' },
];

const CARD_SIZE = 512;
// A few recent cards are kept, not all 114: each is a data: URL of some tens of kilobytes.
const KEEP_CARDS = 4;
const cards = new Map();

// Raise this when a picture is redrawn, so phones that already saved the old one fetch it again.
export const SURAH_ART_VERSION = 1;
// Not keyed by build, like the Quran audio caches: a deploy must not throw the saved pictures away.
export const SURAH_ART_CACHE = 'fortress-surah-art-v1';
export const surahPictureUrl = (number) =>
  `assets/surah-art/${String(number).padStart(3, '0')}.jpg?v=${SURAH_ART_VERSION}`;
const PICTURE_SIZE = 512;
// Pictures ready to hand to the lock screen, as data: URLs; a few recent ones, like the cards.
const pictures = new Map();
const loading = new Map();
// A picture that could not be fetched (offline, say) is tried again after this long, not on every
// ayah: the lock screen is refreshed at each one.
const RETRY_AFTER_MS = 60_000;
const failedAt = new Map();

// The fonts the reader already uses for Arabic. Nothing is downloaded for the card: on Android,
// Noto Naskh Arabic is the system's own Arabic font.
const ARABIC_FONT = '"Noto Naskh Arabic", "Scheherazade New", "Traditional Arabic", serif';

/** The eight-point star of the dua cards' lattice, centred on (x, y). */
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.6;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}

/**
 * Draws a surah's name card and returns it as a data: URL, or null where there is no canvas.
 * A data: URL rather than a blob: one because it is the form every media notification reads.
 */
export function drawNameCard(surah, doc = globalThis.document) {
  const canvas = doc?.createElement?.('canvas');
  const ctx = canvas?.getContext?.('2d');
  if (!ctx || typeof canvas.toDataURL !== 'function') return null;
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const mid = CARD_SIZE / 2;

  const sky = ctx.createLinearGradient(0, 0, CARD_SIZE * 0.3, CARD_SIZE);
  sky.addColorStop(0, '#05261f');
  sky.addColorStop(0.55, '#0c4a3e');
  sky.addColorStop(1, '#127a62');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);

  ctx.strokeStyle = 'rgba(233, 255, 246, 0.09)';
  ctx.lineWidth = 1.2;
  for (let y = 64; y < CARD_SIZE + 56; y += 112) {
    for (let x = 88; x < CARD_SIZE + 56; x += 112) star(ctx, x, y, 48);
  }

  const glow = ctx.createRadialGradient(mid, mid * 0.84, 0, mid, mid * 0.84, mid);
  glow.addColorStop(0, 'rgba(255, 226, 166, 0.28)');
  glow.addColorStop(1, 'rgba(255, 226, 166, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);

  // A gold frame like the ornament round a surah's heading in a printed mushaf, kept well inside
  // the edges: Android crops the sides of the picture to fit its player.
  ctx.strokeStyle = 'rgba(214, 178, 106, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, 124, CARD_SIZE - 192, 220);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(106, 134, CARD_SIZE - 212, 200);
  ctx.fillStyle = 'rgba(214, 178, 106, 0.9)';
  for (const [x, y] of [[96, 124], [CARD_SIZE - 96, 124], [96, 344], [CARD_SIZE - 96, 344]]) {
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = 'rgba(243, 222, 176, 0.85)';
  ctx.font = `32px ${ARABIC_FONT}`;
  ctx.fillText('سورة', mid, 172);
  ctx.fillStyle = '#fbf3df';
  // Long names (Al-Mumtahanah, Al-Munafiqun) are shrunk to fit inside the frame.
  let size = 84;
  ctx.font = `bold ${size}px ${ARABIC_FONT}`;
  while (size > 40 && ctx.measureText(surah.nameArabic).width > CARD_SIZE - 250) {
    size -= 4;
    ctx.font = `bold ${size}px ${ARABIC_FONT}`;
  }
  ctx.fillText(surah.nameArabic, mid, 258);

  try {
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
}

const remember = (map, key, value) => {
  map.delete(key);
  map.set(key, value);
  while (map.size > KEEP_CARDS) map.delete(map.keys().next().value);
};

function toDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * The surah's picture from its cache, fetched and saved first if it is not there yet. Resolves to
 * the cached response, or null when it cannot be had (no Cache API, offline, or the fetch failed).
 */
export async function saveSurahPicture(number) {
  if (!Number.isInteger(number) || number < 1 || number > 114) return null;
  return savePicture(surahPictureUrl(number));
}

async function savePicture(url) {
  if (typeof caches === 'undefined') return null;
  const cache = await caches.open(SURAH_ART_CACHE);
  const saved = await cache.match(url);
  if (saved) return saved;
  const response = await fetch(url);
  if (!response.ok || !(response.headers.get('content-type') || '').startsWith('image/')) return null;
  await cache.put(url, response.clone());
  return response;
}

/**
 * Gets the surah's picture ready for the lock screen. Resolves to true once it is, false when it
 * cannot be had now. Asking again while a fetch is under way waits for that same fetch.
 */
export function loadSurahPicture(number) {
  return loadPicture(number, () => saveSurahPicture(number));
}

// `key` is a surah's number, or the address of any other picture.
function loadPicture(key, save) {
  if (pictures.has(key)) return Promise.resolve(true);
  if (loading.has(key)) return loading.get(key);
  const attempt = (async () => {
    try {
      const response = await save();
      if (!response) throw new Error('not available');
      remember(pictures, key, await toDataUrl(await response.blob()));
      failedAt.delete(key);
      return true;
    } catch {
      failedAt.set(key, Date.now());
      return false;
    } finally {
      loading.delete(key);
    }
  })();
  loading.set(key, attempt);
  return attempt;
}

function readyPicture(key, save, onReady) {
  if (pictures.has(key)) return [{ src: pictures.get(key), sizes: `${PICTURE_SIZE}x${PICTURE_SIZE}`, type: 'image/jpeg' }];
  if (!loading.has(key) && Date.now() - (failedAt.get(key) ?? -Infinity) >= RETRY_AFTER_MS) {
    loadPicture(key, save).then(() => onReady?.(key));
  }
  return null;
}

/** Any other picture of the app's for the lock screen, kept with the surahs' own: the app icon until it is here. onReady is called once it is, or cannot be had. */
export const pictureOr = (url, onReady) => (url && readyPicture(url, () => savePicture(url), onReady)) || appIcon();

/**
 * What MediaMetadata.artwork should be for this surah: its picture where it is ready, the app icon
 * while it is being fetched, and its name card when it cannot be had. onPictureReady is called when
 * the fetch is over, either way, so the player can ask again.
 */
export function artworkFor(surah, doc, onPictureReady) {
  const number = surah?.number;
  const picture = number && readyPicture(number, () => saveSurahPicture(number), onPictureReady);
  if (picture) return picture;
  if (!number || !surah.nameArabic || loading.has(number)) return appIcon();
  if (!cards.has(number)) remember(cards, number, drawNameCard(surah, doc));
  const card = cards.get(number);
  if (!card) return appIcon();
  return [{ src: card, sizes: `${CARD_SIZE}x${CARD_SIZE}`, type: 'image/jpeg' }];
}
