import { frame, glow, archPath, S, C } from './common.mjs';
// 1 Al-Fatihah: a door of light opening in an arch, a straight path leading through it.
const leaf = (x0, x1) => {
  const d = x1 > x0 ? 1 : -1;
  return `<path d="M${x0} 430 V238 L${x1} 252 V446 Z" fill="#1a5242" stroke="#d6b26a" stroke-opacity="0.55" stroke-width="1.5"/>
  <path d="M${x0 + 8 * d} 300 L${x1 - 6 * d} 306 V370 L${x0 + 8 * d} 366 Z M${x0 + 8 * d} 384 L${x1 - 6 * d} 390 V432 L${x0 + 8 * d} 428 Z" fill="none" stroke="#d6b26a" stroke-opacity="0.35" stroke-width="1.2"/>`;
};
export default () => frame(`
  <path d="M0 0 H${S} V430 H0 Z" fill="#06342a" fill-opacity="0.5"/>
  <rect width="${S}" height="${S}" fill="url(#halo)"/>
  <path d="${archPath(144, 368, 430, 228, 84)}" fill="#0a3f33"/>
  <path d="${archPath(144, 368, 430, 228, 84)}" fill="none" stroke="#d6b26a" stroke-opacity="0.8" stroke-width="3"/>
  <path d="${archPath(152, 360, 430, 232, 98)}" fill="none" stroke="#d6b26a" stroke-opacity="0.35" stroke-width="1.2"/>
  <path d="${archPath(166, 346, 430, 238, 118)}" fill="url(#door)"/>
  <g fill="#fff3d2" opacity="0.12"><path d="M${C} 290 L196 430 H316 Z"/></g>
  ${leaf(166, 124)}${leaf(346, 388)}
  <path d="M0 430 H${S} V${S} H0 Z" fill="#0b3b30"/>
  <ellipse cx="${C}" cy="440" rx="190" ry="34" fill="url(#spill)"/>
  <path d="M234 430 L278 430 L346 512 L166 512 Z" fill="url(#path)"/>
  <path d="M234 430 L166 512 M278 430 L346 512" stroke="#d6b26a" stroke-opacity="0.6" stroke-width="2"/>
  <g stroke="#fff3d2" stroke-opacity="0.45" stroke-width="1.6">
    <line x1="${C}" y1="440" x2="${C}" y2="450"/><line x1="${C}" y1="462" x2="${C}" y2="476"/><line x1="${C}" y1="490" x2="${C}" y2="512"/>
  </g>
`, { defs: `
  ${glow('halo', 0.5, 0.5, 0.5, '#ffe2a6', 0.5)}
  ${glow('spill', 0.5, 0.2, 0.7, '#ffe6a8', 0.55)}
  <linearGradient id="door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaea"/><stop offset="0.65" stop-color="#ffe6a8"/><stop offset="1" stop-color="#f0c066"/></linearGradient>
  <linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b4" stop-opacity="0.95"/><stop offset="1" stop-color="#c9a25a" stop-opacity="0.4"/></linearGradient>` });
