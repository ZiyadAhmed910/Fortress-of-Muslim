// The lock screen's picture for a dua: one for each kind of moment, shared by the duas said in it. The
// drawings are in tools/dua-art. A picture is fetched the first time one of its duas plays, and kept.

// Raise this when a picture is redrawn, so phones that saved the old one fetch it again.
const DUA_ART_VERSION = 2;
const pictureUrl = (name) => `assets/dua-art/${name}.jpg?v=${DUA_ART_VERSION}`;

/** Which duas (by number, as in dua-027) each picture is for. */
export const THEMES = {
  waking: [1, 110],
  clothes: [2, 3, 4, 5],
  washing: [6, 7, 8, 9],
  home: [10, 11, 80, 81],
  mosque: [12, 13, 14, 15],
  prayer: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 32, 33, 42],
  day: [27],
  sleep: [28, 29, 30, 31, 111],
  refuge: [36, 37, 38, 39, 40, 45, 82, 88, 92, 94, 125, 126, 128],
  ease: [34, 35, 41, 43, 46, 53, 83, 106],
  newborn: [47, 48],
  illness: [49, 50, 51, 52, 124],
  graves: [54, 55, 56, 57, 58, 59, 60],
  storm: [61, 62],
  rain: [63, 64, 65, 66],
  moon: [67],
  food: [68, 69, 70, 71, 72, 73, 74, 75, 76],
  gathering: [77, 78, 79, 84, 85, 86, 87, 89, 90, 91, 93, 108, 109, 112, 113, 114, 122, 123, 132],
  travel: [95, 96, 97, 99, 100, 101, 102, 103, 104, 105],
  market: [98],
  hajj: [115, 116, 117, 118, 119, 120, 121, 127],
  remembrance: [44, 107, 129, 130, 131],
};

const themeOf = new Map(Object.entries(THEMES).flatMap(([theme, duas]) => duas.map((n) => [n, theme])));

/** The picture's address, or null for the app icon. */
export function duaPictureUrl(uid) {
  const theme = themeOf.get(Number(uid.replace(/\D/g, '')));
  return theme ? pictureUrl(theme) : null;
}

/** For a quiz question that asks which surah is being recited: it must not give the answer away. */
export const LISTENING_PICTURE = pictureUrl('listening');
