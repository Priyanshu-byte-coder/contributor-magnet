// Shareable report card: a 1200x630 SVG (the social preview size) with the score and category bars.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const THEMES = {
  dark: { bg: '#0d1117', title: '#e6edf3', sub: '#8b949e', label: '#c9d1d9', track: '#21262d', skipped: '#30363d', foot: '#6e7681', mark: '#e6edf3' },
  light: { bg: '#ffffff', title: '#1f2328', sub: '#59636e', label: '#1f2328', track: '#d1d9e0', skipped: '#d1d9e0', foot: '#818c98', mark: '#1f2328' },
};

export function renderCard({ name, report, date = new Date().toISOString().slice(0, 10), theme = 'dark' }) {
  const t = THEMES[theme] || THEMES.dark;
  const { score, grade, categories, partial } = report;
  const W = 1200;
  const H = 630;
  const color = `#${grade.color}`;
  const barX = 560;
  const barW = 520;
  const rows = categories
    .map((c, i) => {
      const y = 150 + i * 56;
      const pct = c.skipped || !c.possible ? 0 : c.earned / c.possible;
      const label = c.skipped ? 'not measured' : `${c.earned}/${c.possible}`;
      const fill = c.skipped ? t.skipped : pct >= 0.75 ? '#3fb950' : pct >= 0.5 ? '#d29922' : '#f85149';
      return `
    <text x="${barX}" y="${y}" class="label">${esc(c.title)}</text>
    <text x="${barX + barW}" y="${y}" class="value" text-anchor="end">${label}</text>
    <rect x="${barX}" y="${y + 12}" width="${barW}" height="10" rx="5" fill="${t.track}"/>
    <rect x="${barX}" y="${y + 12}" width="${Math.max(pct * barW, c.skipped ? 0 : 6)}" height="10" rx="5" fill="${fill}"/>`;
    })
    .join('');

  // Score ring
  const r = 150;
  const cx = 260;
  const cy = 300;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Contributor-Readiness score for ${esc(name)}: ${score} out of 100">
  <style>
    .title { font: 600 30px system-ui, -apple-system, 'Segoe UI', sans-serif; fill: ${t.title}; }
    .sub { font: 400 20px system-ui, -apple-system, 'Segoe UI', sans-serif; fill: ${t.sub}; }
    .score { font: 700 112px system-ui, -apple-system, 'Segoe UI', sans-serif; fill: ${t.title}; }
    .out { font: 500 24px system-ui, -apple-system, 'Segoe UI', sans-serif; fill: ${t.sub}; }
    .grade { font: 700 28px system-ui, -apple-system, 'Segoe UI', sans-serif; }
    .label { font: 500 20px system-ui, -apple-system, 'Segoe UI', sans-serif; fill: ${t.label}; }
    .value { font: 600 20px ui-monospace, 'SFMono-Regular', Consolas, monospace; fill: ${t.sub}; }
    .foot { font: 500 18px ui-monospace, 'SFMono-Regular', Consolas, monospace; fill: ${t.foot}; }
  </style>
  <rect width="${W}" height="${H}" fill="${t.bg}"/>
  <text x="60" y="76" class="title">${esc(name)}</text>
  <text x="60" y="108" class="sub">Contributor-Readiness score${partial ? ' (partial: some checks need GitHub data)' : ''}</text>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.track}" stroke-width="22"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="22" stroke-linecap="round"
    stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
  <text x="${cx}" y="${cy + 30}" class="score" text-anchor="middle">${score}</text>
  <text x="${cx}" y="${cy + 70}" class="out" text-anchor="middle">out of 100</text>
  <text x="${cx}" y="${cy + 210}" class="grade" text-anchor="middle" fill="${color}">${esc(grade.name)}</text>
  ${rows}
  <g transform="translate(60 ${H - 64}) scale(0.28)">
    <path d="M34 50 V78 a30 30 0 0 0 60 0 V50" fill="none" stroke="#3fb950" stroke-width="18" stroke-linecap="round"/>
    <path d="M34 50 V58 M94 50 V58" stroke="${t.mark}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="64" cy="54" r="9" fill="${t.mark}"/><circle cx="64" cy="28" r="6.5" fill="${t.mark}" opacity=".6"/><circle cx="64" cy="10" r="4.5" fill="${t.mark}" opacity=".3"/>
  </g>
  <text x="104" y="${H - 36}" class="foot">contributor-magnet · /magnet-audit · ${esc(date)}</text>
</svg>
`;
}

// A partial score (file checks only) says so on the badge, so an offline 100 can't pass for a full one.
export function badgeMarkdown(score, grade, { partial = false, link = 'https://github.com/Priyanshu-byte-coder/contributor-magnet' } = {}) {
  const value = `${score}%2F100${partial ? '%20%28files%20only%29' : ''}`;
  const url = `https://img.shields.io/badge/contributor%20magnet-${value}-${grade.color}`;
  return `[![Contributor Magnet score: ${score}/100${partial ? ' (files only)' : ''}](${url})](${link})`;
}
