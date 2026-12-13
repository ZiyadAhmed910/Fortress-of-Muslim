// The picture the lock screen and the notification shade show behind the Quran player.
//
// A trial, so three looks can be compared side by side on a real phone before one is chosen:
//   - Al-Fatihah and Al-Baqarah: a designed picture, an open mushaf under a lamp-lit arch
//     (icons/player-mushaf.jpg, drawn by tools/build-player-art.mjs).
//   - Aal-i-Imran: a name card, the surah's Arabic name drawn here, so every surah could have its
//     own picture with nothing to download.
//   - Every other surah: the app icon, as before.
// Once one is picked, the two sets below go and the chosen look applies to every surah.
const PICTURE_SURAHS = new Set([1, 2]);
const NAME_CARD_SURAHS = new Set([3]);

const appIcon = () => [
  { src: 'icons/icon-192.png?v=build-dev', sizes: '192x192', type: 'image/png' },
  { src: 'icons/icon-512.png?v=build-dev', sizes: '512x512', type: 'image/png' },
];

const CARD_SIZE = 512;
const cards = new Map();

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

/** What MediaMetadata.artwork should be for this surah. */
export function artworkFor(surah, doc) {
  const number = surah?.number;
  if (PICTURE_SURAHS.has(number)) {
    return [{ src: 'icons/player-mushaf.jpg?v=build-dev', sizes: '512x512', type: 'image/jpeg' }];
  }
  if (NAME_CARD_SURAHS.has(number) && surah.nameArabic) {
    if (!cards.has(number)) cards.set(number, drawNameCard(surah, doc));
    const card = cards.get(number);
    if (card) return [{ src: card, sizes: `${CARD_SIZE}x${CARD_SIZE}`, type: 'image/jpeg' }];
  }
  return appIcon();
}
