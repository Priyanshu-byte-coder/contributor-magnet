// Generates assets/demo.svg, the animated terminal demo at the top of the README.
//   node assets/make-demo.mjs
import { writeFileSync } from 'node:fs';
// [text segments], each segment [text, class]; t = second it appears
const L = [
  [0.3, [['$ ', 'dim'], ['claude', 'fg']]],
  [1.2, [['> ', 'acc'], ['/magnet', 'fg']]],
  [2.4, [['● ', 'red'], ['Audit    ', 'b'], ['acme/tinyurl-cli  ', 'fg'], ['6/100 · Quiet', 'red']]],
  [3.0, [['  +5  CONTRIBUTING guide with setup steps', 'dim']]],
  [3.3, [['  +4  Issue forms', 'dim']]],
  [3.6, [['  +4  Copy-paste setup commands', 'dim']]],
  [3.9, [['  +3  Open source license', 'dim']]],
  [5.0, [['? ', 'acc'], ['How many PRs a week can you review? Is AI-assisted code OK?', 'fg']]],
  [6.2, [['> ', 'acc'], ['about 10 a week, AI is fine if they can explain it', 'fg']]],
  [7.4, [['✓ ', 'grn'], ['Setup    ', 'b'], ['CONTRIBUTING, issue forms, PR template, CoC, SECURITY', 'fg']]],
  [8.1, [['✓ ', 'grn'], ['Labels   ', 'b'], ['30 labels: ', 'fg'], ['good first issue', 'acc'], [', help wanted, 3 difficulty levels', 'fg']]],
  [8.8, [['✓ ', 'grn'], ['Bots     ', 'b'], ['/assign claims · idle unassign · welcome · thanks · stale', 'fg']]],
  [9.5, [['✓ ', 'grn'], ['Issues   ', 'b'], ['12 good first issues from your code ', 'fg'], ['(dry run first)', 'dim']]],
  [10.2, [['✓ ', 'grn'], ['README   ', 'b'], ['first PR in 15 minutes, contributors wall', 'fg']]],
  [10.9, [['✓ ', 'grn'], ['Programs ', 'b'], ['3 programs taking projects now that fit 10 PRs a week', 'fg']]],
  [12.2, [['● ', 'grn'], ['Re-audit ', 'b'], ['acme/tinyurl-cli  ', 'fg'], ['100/100 · Magnet', 'grnb']]],
];
const TOTAL = 18, W = 920, LH = 28, TOP = 78;
const H = TOP + L.length * LH + 30;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let css = '', body = '';
L.forEach(([t, segs], i) => {
  const p = ((t / TOTAL) * 100).toFixed(2), q = (((t + 0.25) / TOTAL) * 100).toFixed(2);
  css += `@keyframes k${i}{0%,${p}%{opacity:0}${q}%,94%{opacity:1}100%{opacity:0}}.l${i}{animation:k${i} ${TOTAL}s linear infinite}\n`;
  body += `<text x="28" y="${TOP + i * LH}" class="l${i}">${segs.map(([s, c]) => `<tspan class="${c}">${esc(s)}</tspan>`).join('')}</text>\n`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Demo: /magnet audits acme/tinyurl-cli at 6 out of 100, asks the maintainer two questions, adds docs, labels, bots, issues and a README section, and re-audits at 100 out of 100.">
<style>
text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace;font-size:16px;white-space:pre}
.fg{fill:#e6edf3}.dim{fill:#8b949e}.acc{fill:#d2a8ff}.red{fill:#f85149}.grn{fill:#3fb950}.grnb{fill:#3fb950;font-weight:700}.b{fill:#e6edf3;font-weight:700}
@media (prefers-reduced-motion:reduce){text{animation:none!important;opacity:1!important}}
${css}</style>
<rect width="${W}" height="${H}" rx="12" fill="#0d1117"/>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="none" stroke="#30363d"/>
<circle cx="26" cy="24" r="6" fill="#ff5f57"/><circle cx="46" cy="24" r="6" fill="#febc2e"/><circle cx="66" cy="24" r="6" fill="#28c840"/>
<text x="${W / 2}" y="29" text-anchor="middle" class="dim" style="font-size:13px">contributor-magnet</text>
${body}</svg>
`;
writeFileSync(process.argv[2] || new URL('./demo.svg', import.meta.url), svg);
console.log(W, H);
