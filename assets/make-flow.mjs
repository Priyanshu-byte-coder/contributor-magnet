// Generates assets/how-it-works.svg: the /magnet pipeline shown in the README.
//   node assets/make-flow.mjs
import { writeFileSync } from 'node:fs';

const STEPS = [
  ['Audit', 'Score out of 100,', 'biggest fixes first', 'magnet-audit'],
  ['Setup', 'Docs, forms, labels', 'from your real setup', 'magnet-setup'],
  ['Bots', '/assign, unassign idle,', 'welcome, thanks', 'magnet-bots'],
  ['Issues', 'Good first issues', 'written from your code', 'magnet-issues'],
  ['Programs', '50+ programs that', 'send contributors', 'magnet-programs'],
  ['Review', 'PR queue, merge bar,', 'shoutouts', 'magnet-review'],
];
// Small line icons, drawn in a 24x24 box
const ICONS = [
  '<circle cx="12" cy="12" r="9"/><path d="M12 12 L17 7"/><path d="M12 3 V5 M3 12 H5 M19 12 H21"/>',
  '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8 H15 M9 12 H15 M9 16 H13"/>',
  '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4 V8"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="14" r="1.2"/><circle cx="15" cy="14" r="1.2"/>',
  '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/>',
  '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10 H21 M8 3 V7 M16 3 V7"/>',
  '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M6 8 V16 M18 16 V10 a4 4 0 0 0 -4 -4 H11"/><path d="M13 4 L11 6 L13 8"/>',
];

const W = 1200, H = 260, PAD = 24, GAP = 28;
const CW = (W - PAD * 2 - GAP * (STEPS.length - 1)) / STEPS.length;
const C = { bg: '#0d1117', card: '#161b22', line: '#30363d', ink: '#e6edf3', muted: '#8b949e', green: '#3fb950' };

const cards = STEPS.map(([title, l1, l2, skill], i) => {
  const x = PAD + i * (CW + GAP);
  const cx = x + CW / 2;
  const arrow = i < STEPS.length - 1
    ? `<path d="M${x + CW + 6} 118 H${x + CW + GAP - 6} M${x + CW + GAP - 11} 113 L${x + CW + GAP - 6} 118 L${x + CW + GAP - 11} 123" stroke="${C.muted}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';
  return `
  <rect x="${x}" y="40" width="${CW}" height="160" rx="14" fill="${C.card}" stroke="${C.line}"/>
  <g transform="translate(${cx - 18} 58) scale(1.5)" fill="none" stroke="${C.green}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[i]}</g>
  <text x="${cx}" y="124" text-anchor="middle" class="t">${title}</text>
  <text x="${cx}" y="152" text-anchor="middle" class="d">${l1}</text>
  <text x="${cx}" y="172" text-anchor="middle" class="d">${l2}</text>
  <text x="${cx}" y="228" text-anchor="middle" class="s">${skill}</text>
  ${arrow}`;
}).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="How /magnet works: ${STEPS.map((s) => s[0]).join(', then ')}.">
  <style>
    text { font-family: -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; }
    .t { fill: ${C.ink}; font-size: 22px; font-weight: 700; }
    .d { fill: ${C.muted}; font-size: 15px; }
    .s { fill: ${C.muted}; font-size: 14px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
  </style>
  <rect width="${W}" height="${H}" rx="16" fill="${C.bg}"/>
  <text x="${PAD}" y="26" fill="${C.green}" font-size="16" font-weight="700">What one /magnet run does</text>${cards}
</svg>
`;
writeFileSync(new URL('./how-it-works.svg', import.meta.url), svg);
console.log('how-it-works.svg');
