// The lock screen's picture for a dua: one for each kind of moment, shared by the duas said in it. The
// drawings are in tools/dua-art. A picture is fetched the first time one of its duas plays, and kept.

// Raise this when a picture is redrawn, so phones that saved the old one fetch it again.
const DUA_ART_VERSION = 1;
const pictureUrl = (name) => `assets/dua-art/${name}.jpg?v=${DUA_ART_VERSION}`;

/** Which duas (by number, as in dua-027) each picture is for. */
export const THEMES = {};

const themeOf = new Map(Object.entries(THEMES).flatMap(([theme, duas]) => duas.map((n) => [n, theme])));

/** The picture's address, or null for the app icon. */
export function duaPictureUrl(uid) {
  const theme = themeOf.get(Number(uid.replace(/\D/g, '')));
  return theme ? pictureUrl(theme) : null;
}

/** For a quiz question that asks which surah is being recited: it must not give the answer away. */
export const LISTENING_PICTURE = null;
