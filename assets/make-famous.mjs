// Generates assets/famous-repos.svg: the "how ready are famous repos" chart in the README.
//   node assets/make-famous.mjs
//
// Scores come from one audit run each (see the date below); re-run audit.mjs --repo to refresh.
// Owner avatars (or a project's own org, where the owner's is generic) are fetched from GitHub and embedded, so the SVG works as a plain <img>.
import { writeFileSync } from 'node:fs';

const DATE = '4 Dec 2026';
const ROWS = [
  ['microsoft', 'vscode', 67, 'good first issues all assigned'],
  ['facebook', 'react', 63, 'setup steps live outside the repo', 'reactjs'], // the facebook org avatar is a generic pattern
  ['freeCodeCamp', 'freeCodeCamp', 60, 'no open good first issue'],
  ['rust-lang', 'rust', 58, 'E-easy is invisible to GitHub discovery'],
  ['excalidraw', 'excalidraw', 56, 'no issue forms, PR template or CoC'],
  ['fastapi', 'fastapi', 42, 'no open good first issue'],
];

const W = 1200, H = 675, X0 = 64, BAR_X = 470, BAR_W = 300, ROW_Y = 230, ROW_H = 62;
const C = { bg: '#0d1117', ink: '#e6edf3', muted: '#8b949e', track: '#21262d', bar: '#3fb950' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

async function avatar(owner) {
  const res = await fetch(`https://github.com/${owner}.png?size=96`);
  if (!res.ok) throw new Error(`avatar ${owner}: ${res.status}`);
  const type = res.headers.get('content-type') || 'image/png';
  return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
}

const rows = await Promise.all(
  ROWS.map(async ([owner, repo, score, gap, logo = owner], i) => {
    const y = ROW_Y + i * ROW_H;
    const href = await avatar(logo);
    return `
  <clipPath id="a${i}"><rect x="${X0}" y="${y - 4}" width="40" height="40" rx="10"/></clipPath>
  <rect x="${X0}" y="${y - 4}" width="40" height="40" rx="10" fill="#ffffff"/>
  <image href="${href}" x="${X0}" y="${y - 4}" width="40" height="40" clip-path="url(#a${i})"/>
  <text x="${X0 + 56}" y="${y + 23}" class="name">${esc(owner)}/<tspan font-weight="700">${esc(repo)}</tspan></text>
  <rect x="${BAR_X}" y="${y + 2}" width="${BAR_W}" height="28" rx="14" fill="${C.track}"/>
  <rect x="${BAR_X}" y="${y + 2}" width="${(BAR_W * score) / 100}" height="28" rx="14" fill="${C.bar}"/>
  <text x="${BAR_X + BAR_W + 18}" y="${y + 25}" class="score">${score}</text>
  <text x="${BAR_X + BAR_W + 66}" y="${y + 23}" class="gap">${esc(gap)}</text>`;
  }),
);

const mark = `<g transform="translate(${X0} 44) scale(0.42)">
    <path d="M34 50 V78 a30 30 0 0 0 60 0 V50" fill="none" stroke="#3fb950" stroke-width="18" stroke-linecap="round"/>
    <path d="M34 50 V58 M94 50 V58" stroke="${C.ink}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="64" cy="54" r="9" fill="${C.ink}"/><circle cx="64" cy="28" r="6.5" fill="${C.ink}" opacity=".6"/><circle cx="64" cy="10" r="4.5" fill="${C.ink}" opacity=".3"/>
  </g>`;

const scores = ROWS.map(([o, r, s]) => `${o}/${r} ${s}`).join(', ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Contributor-Readiness scores out of 100 on ${DATE}: ${scores}.">
  <style>
    text { font-family: -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; }
    .name { fill: ${C.ink}; font-size: 23px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
    .score { fill: ${C.ink}; font-size: 26px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
    .gap { fill: ${C.muted}; font-size: 19px; }
  </style>
  <rect width="${W}" height="${H}" rx="16" fill="${C.bg}"/>
  ${mark}
  <text x="${X0 + 66}" y="78" fill="${C.muted}" font-size="22" font-family="ui-monospace, SFMono-Regular, Consolas, monospace">contributor-magnet audit</text>
  <text x="${X0}" y="140" fill="${C.ink}" font-size="44" font-weight="700">How ready are famous repos for a newcomer?</text>
  <text x="${X0}" y="178" fill="${C.muted}" font-size="22">Contributor-Readiness score out of 100, and the biggest thing a newcomer runs into</text>
  ${rows.join('\n')}
  <text x="${X0}" y="${H - 34}" fill="${C.muted}" font-size="17">One run each, ${DATE}. Scores what a stranger finds on GitHub itself, not a ranking. Avatars belong to their owners.</text>
</svg>
`;

writeFileSync(new URL('./famous-repos.svg', import.meta.url), svg);
console.log(`famous-repos.svg ${(svg.length / 1024).toFixed(0)} KB`);
