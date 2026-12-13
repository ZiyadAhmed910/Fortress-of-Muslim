import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 60 Al-Mumtahanah: a brass balance standing level in an arched niche, soft light falling on one pan
// (the testing of hearts, fairness: 60:8-10).
const r = rng(600);
const pan = (x, y) => `<path d="M${x} 196 L${x - 46} ${y} M${x} 196 L${x + 46} ${y} M${x} 196 L${x - 14} ${y + 2} M${x} 196 L${x + 14} ${y + 2}" stroke="#8a6a32" stroke-width="1.6"/>
  <path d="M${x - 56} ${y} Q${x} ${y + 44} ${x + 56} ${y} Z" fill="url(#brass)"/>
  <ellipse cx="${x}" cy="${y}" rx="56" ry="7" fill="#e8c46a"/><ellipse cx="${x}" cy="${y}" rx="48" ry="4.5" fill="#b88a3a"/>
  <circle cx="${x}" cy="196" r="5" fill="#c89a4a"/>`;
export default () => frame(`
  <!-- stone wall with a deep arched niche -->
  ${Array.from({ length: 13 }, (_, row) => `<line x1="0" y1="${row * 40}" x2="${S}" y2="${row * 40}" stroke="#2a3040" stroke-width="2"/>${Array.from({ length: 6 }, (_, c) => `<line x1="${c * 96 + (row % 2) * 48}" y1="${row * 40}" x2="${c * 96 + (row % 2) * 48}" y2="${row * 40 + 40}" stroke="#2a3040" stroke-width="2"/>`).join('')}`).join('')}
  <path d="${archPath(96, 416, 470, 170, 66)}" fill="#1a2030"/>
  <path d="${archPath(96, 416, 470, 170, 66)}" fill="none" stroke="#5a6278" stroke-width="10"/>
  <!-- soft light from above falling on the right pan -->
  <clipPath id="niche"><path d="${archPath(96, 416, 470, 170, 66)}"/></clipPath>
  <g clip-path="url(#niche)"><path d="M320 40 L392 40 L430 340 L290 340 Z" fill="url(#beam)" filter="url(#bl)"/>
  <circle cx="356" cy="300" r="110" fill="url(#lit)"/></g>
  <!-- the balance -->
  <path d="M196 470 Q256 446 316 470 Z" fill="#a8803c"/>
  <rect x="206" y="456" width="100" height="16" rx="4" fill="url(#brass)"/>
  <path d="M250 458 L252 160 H260 L262 458 Z" fill="url(#brassV)"/>
  <circle cx="256" cy="150" r="13" fill="#e2b85a"/><circle cx="256" cy="150" r="5" fill="#8a6a32"/>
  <path d="M252 132 L256 116 L260 132 Z" fill="#e2b85a"/>
  <rect x="148" y="146" width="216" height="8" rx="4" fill="url(#brassV)"/>
  <path d="M148 150 Q142 150 142 158 L152 154 Z M364 150 Q370 150 370 158 L360 154 Z" fill="#c89a4a"/>
  <path d="M152 154 V196 M360 154 V196" stroke="#8a6a32" stroke-width="2"/>
  ${pan(152, 300)}${pan(360, 300)}
  <path d="M310 154 H364" stroke="#fff4c8" stroke-opacity="0.7" stroke-width="2"/>
`, { sky: ['#2c3446', '#2c3446', '#2c3446'], lattice: false, defs: `
  ${glow('lit', 0.5, 0.5, 0.5, '#fff0c0', 0.35)}
  <filter id="bl" x="-0.5" y="-0.2" width="2" height="1.4"><feGaussianBlur stdDeviation="8"/></filter><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c8" stop-opacity="0.35"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c066"/><stop offset="1" stop-color="#9a7030"/></linearGradient>
  <linearGradient id="brassV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8803c"/><stop offset="0.5" stop-color="#f0cc76"/><stop offset="1" stop-color="#a8803c"/></linearGradient>` });
