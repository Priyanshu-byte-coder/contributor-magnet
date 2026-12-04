// Generates the contributor-magnet logo files in this folder.
//   node assets/brand/make-brand.mjs
//
// The mark: a magnet pulling contributors (the dots) in. Green is the "Magnet" grade color
// used on the report card; the ink switches with the background.
import { writeFileSync } from 'node:fs';

const GREEN = '#3fb950';
const INK = { dark: '#e6edf3', light: '#1f2328' }; // dark = for dark backgrounds
const BG = '#0d1117';

const markBody = (ink, dots = true) => `<path d="M34 50 V78 a30 30 0 0 0 60 0 V50" fill="none" stroke="${GREEN}" stroke-width="18" stroke-linecap="round"/>
  <path d="M34 50 V58 M94 50 V58" stroke="${ink}" stroke-width="18" stroke-linecap="round"/>${dots ? `
  <circle cx="64" cy="54" r="9" fill="${ink}"/>
  <circle cx="64" cy="28" r="6.5" fill="${ink}" opacity=".6"/>
  <circle cx="64" cy="10" r="4.5" fill="${ink}" opacity=".3"/>` : ''}`;

const svg = (w, h, body, label = 'contributor-magnet') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">\n  ${body}\n</svg>\n`;

const files = {
  // Mark alone, transparent background
  'mark-dark.svg': svg(128, 128, markBody(INK.dark)),
  'mark-light.svg': svg(128, 128, markBody(INK.light)),
  // App-icon style: rounded dark tile (avatars, social, favicons)
  // The mark spans y 5.5–117; scaled to 80% and centred so it clears the tile's corners.
  'icon.svg': svg(128, 128, `<rect width="128" height="128" rx="28" fill="${BG}"/>\n  <g transform="translate(12.8 15) scale(0.8)">${markBody(INK.dark)}</g>`),
  // Below 24px the dots turn to noise
  'icon-small.svg': svg(128, 128, `<rect width="128" height="128" rx="28" fill="${BG}"/>\n  <g transform="translate(12.8 8) scale(0.8)">${markBody(INK.dark, false)}</g>`),
};

// Wordmark: mark + name. The name is text, so it uses the viewer's UI font.
for (const [mode, ink] of Object.entries(INK)) {
  files[`wordmark-${mode}.svg`] = svg(
    620,
    128,
    `<g>${markBody(ink)}</g>
  <text x="148" y="80" fill="${ink}" font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="52" font-weight="700" letter-spacing="-1">contributor<tspan fill="${GREEN}">-</tspan>magnet</text>`,
  );
}

for (const [name, text] of Object.entries(files)) writeFileSync(new URL(`./${name}`, import.meta.url), text);
console.log(Object.keys(files).join('\n'));
