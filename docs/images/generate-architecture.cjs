// Generates docs/images/architecture.svg in a hand-drawn (Excalidraw-like) style.
// Usage: npm install && npm run diagram
const rough = require('roughjs/bundled/rough.cjs.js');

const gen = rough.generator();
const FONT = "'Comic Sans MS', 'Segoe Print', 'Bradley Hand', 'Marker Felt', cursive";

let svgParts = [];

function roundedRectPath(x, y, w, h, r) {
  return `M${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} L${x + r},${y + h} Q${x},${y + h} ${x},${y + h - r} L${x},${y + r} Q${x},${y} ${x + r},${y} Z`;
}

function drawPathsToSvg(drawable) {
  const paths = gen.toPaths(drawable);
  return paths.map(p => {
    const attrs = [];
    if (p.stroke && p.stroke !== 'none') attrs.push(`stroke="${p.stroke}"`);
    if (p.strokeWidth) attrs.push(`stroke-width="${p.strokeWidth}"`);
    if (p.fill && p.fill !== 'none') attrs.push(`fill="${p.fill}"`);
    else attrs.push(`fill="none"`);
    const dash = drawable.options && drawable.options.strokeLineDash;
    if (dash && p.stroke && p.stroke !== 'none' && !(p.fill && p.fill !== 'none')) {
      attrs.push(`stroke-dasharray="${dash.join(' ')}"`);
    }
    return `<path d="${p.d}" ${attrs.join(' ')} stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('\n');
}

function box(x, y, w, h, fill, stroke, roughness = 1.6, r = 14) {
  const d = roundedRectPath(x, y, w, h, r);
  const drawable = gen.path(d, {
    fill, fillStyle: 'hachure', hachureGap: 5, fillWeight: 1.4,
    stroke, strokeWidth: 2.2, roughness, bowing: 1.2, seed: Math.floor(x + y),
  });
  svgParts.push(drawPathsToSvg(drawable));
}

function escapeXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function text(x, y, str, opts = {}) {
  const {
    size = 17, weight = 'bold', color = '#1e1e2e', anchor = 'middle', italic = false,
  } = opts;
  const lines = str.split('\n');
  const lineHeight = size * 1.35;
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    svgParts.push(
      `<text x="${x}" y="${startY + i * lineHeight}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" ${italic ? 'font-style="italic"' : ''} fill="${color}" text-anchor="${anchor}" dominant-baseline="middle">${escapeXml(line)}</text>`
    );
  });
}

function arrowHead(x, y, angle, size = 12, color = '#1e1e2e') {
  const a1 = angle + Math.PI * 0.82;
  const a2 = angle - Math.PI * 0.82;
  const drawable = gen.polygon(
    [[x, y], [x + size * Math.cos(a1), y + size * Math.sin(a1)], [x + size * Math.cos(a2), y + size * Math.sin(a2)]],
    { fill: color, fillStyle: 'solid', stroke: color, strokeWidth: 1.5, roughness: 1.2, seed: Math.floor(x + y + 5) }
  );
  svgParts.push(drawPathsToSvg(drawable));
}

function arrowLine(x1, y1, x2, y2, opts = {}) {
  const { color = '#1e1e2e', dashed = false, curve = null, roughness = 1.5, sw = 2.2 } = opts;
  const common = {
    stroke: color, strokeWidth: sw, roughness, seed: Math.floor(x1 + y1 + 3),
    strokeLineDash: dashed ? [7, 6] : undefined,
  };
  const drawable = curve
    ? gen.curve(curve, { ...common, bowing: 1.5 })
    : gen.line(x1, y1, x2, y2, { ...common, bowing: 1 });
  svgParts.push(drawPathsToSvg(drawable));
  const endSeg = curve ? [curve[curve.length - 2], curve[curve.length - 1]] : [[x1, y1], [x2, y2]];
  const angle = Math.atan2(endSeg[1][1] - endSeg[0][1], endSeg[1][0] - endSeg[0][0]);
  arrowHead(endSeg[1][0], endSeg[1][1], angle, 12, color);
}

function groupPanel(x, y, w, h, fill, stroke, label, emoji) {
  const drawable = gen.path(roundedRectPath(x, y, w, h, 26), {
    fill, fillStyle: 'solid', stroke, strokeWidth: 3, roughness: 2.2, bowing: 2, seed: Math.floor(x),
  });
  svgParts.push(drawPathsToSvg(drawable));
  text(x + w / 2, y + 46, `${emoji}  ${label}`, { size: 26, color: stroke, weight: 'bold' });
}

// ---------- Canvas ----------
const W = 1500, H = 1060;

svgParts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#fbf9f4"/>`);
svgParts.push(`<text x="${W / 2}" y="46" font-family="${FONT}" font-size="34" font-weight="bold" fill="#1e1e2e" text-anchor="middle">Hefesto: how the skills are separated</text>`);
svgParts.push(`<text x="${W / 2}" y="80" font-family="${FONT}" font-size="18" fill="#57534e" text-anchor="middle">figure it out  →  build it  →  prove it works</text>`);

const panelY = 110, panelH = 840;
groupPanel(40, panelY, 460, panelH, '#eef2ff', '#6366f1', 'SPEC', '🧭');
groupPanel(530, panelY, 460, panelH, '#ecfdf5', '#10b981', 'BUILD', '🔨');
groupPanel(1020, panelY, 440, panelH, '#fff7ed', '#f97316', 'SENSOR', '📡');

// ---- SPEC column ----
const specX = 70, specW = 400;
box(specX, 170, specW, 66, '#c7d2fe', '#4338ca');
text(specX + specW / 2, 203, 'hefesto-setup\n(one-time repo setup)', { size: 16, color: '#312e81' });

box(specX, 256, specW, 66, '#c7d2fe', '#4338ca');
text(specX + specW / 2, 289, 'hefesto-start-task\n(the router)', { size: 16, color: '#312e81' });

box(specX, 342, specW, 66, '#e0e7ff', '#4338ca', 1.4);
text(specX + specW / 2, 375, 'hefesto-identify-repo\n(tracked tasks only)', { size: 14, color: '#312e81' });

box(specX, 428, specW, 74, '#c7d2fe', '#4338ca');
text(specX + specW / 2, 465, 'superpowers: brainstorming\n→ writing-plans  (human validates)', { size: 15, color: '#312e81' });

box(specX + 60, 528, specW - 120, 70, '#fef9c3', '#a16207', 1.8, 10);
text(specX + specW / 2, 563, '📄 PLAN.md\n(frozen plan file)', { size: 16, color: '#713f12' });

arrowLine(specX + specW / 2, 236, specX + specW / 2, 254, {});
arrowLine(specX + specW / 2, 322, specX + specW / 2, 340, {});
arrowLine(specX + specW / 2, 408, specX + specW / 2, 426, {});
arrowLine(specX + specW / 2, 502, specX + specW / 2, 526, {});

// ---- BUILD column ----
const buildX = 560, buildW = 400;
box(buildX, 170, buildW, 66, '#a7f3d0', '#047857');
text(buildX + buildW / 2, 203, 'hefesto-branch\n(git worktree wt/<work-id>)', { size: 15, color: '#064e3b' });

box(buildX, 262, buildW, 90, '#a7f3d0', '#047857');
text(buildX + buildW / 2, 307, 'superpowers: TDD /\nsubagent-driven-development', { size: 15, color: '#064e3b' });

box(buildX, 378, buildW, 66, '#a7f3d0', '#047857');
text(buildX + buildW / 2, 411, 'hefesto-branch\n(rename → feat/<work-id>)', { size: 15, color: '#064e3b' });

box(buildX, 470, buildW, 66, '#a7f3d0', '#047857');
text(buildX + buildW / 2, 503, 'hefesto-pr\n(checks green → push + open PR)', { size: 14, color: '#064e3b' });

arrowLine(buildX + buildW / 2, 236, buildX + buildW / 2, 260, {});
arrowLine(buildX + buildW / 2, 352, buildX + buildW / 2, 376, {});
arrowLine(buildX + buildW / 2, 444, buildX + buildW / 2, 468, {});

// PLAN.md -> hefesto-branch
arrowLine(specX + specW - 60, 563, buildX + 6, 200, {
  color: '#a16207',
  curve: [[specX + specW - 60, 563], [buildX - 60, 480], [buildX + 6, 200]],
});

// ---- SENSOR column ----
const sensX = 1050, sensW = 380;
box(sensX, 300, sensW, 108, '#fed7aa', '#c2410c');
text(sensX + sensW / 2, 354, '🧪 hefesto-build-feedback\n(runs the app for real:\nPlaywright / curl, red/green verdict)', { size: 14, color: '#7c2d12' });

box(sensX, 470, sensW, 66, '#fed7aa', '#c2410c');
text(sensX + sensW / 2, 503, '✍️ unslop\n(humanizes commit + PR text)', { size: 15, color: '#7c2d12' });

arrowLine(buildX + buildW, 320, sensX, 335, { color: '#1e1e2e' });

arrowLine(sensX + 10, 300, buildX + buildW + 4, 292, {
  color: '#dc2626',
  curve: [[sensX + 10, 300], [buildX + buildW + 90, 250], [buildX + buildW + 4, 292]],
});
text(buildX + buildW + 90, 230, 'red', { size: 13, color: '#dc2626', weight: 'bold' });

arrowLine(sensX, 388, buildX + buildW, 400, { color: '#047857' });
text((sensX + buildX + buildW) / 2, 420, 'green', { size: 13, color: '#047857', weight: 'bold' });

arrowLine(buildX + buildW, 503, sensX, 503, { color: '#1e1e2e' });

// hefesto-agents-analyze: standalone note
const noteX = 70, noteY = 620, noteW = specW, noteH = 74;
const noteDrawable = gen.path(roundedRectPath(noteX, noteY, noteW, noteH, 12), {
  fill: '#f5f5f4', fillStyle: 'hachure', hachureGap: 6, fillWeight: 1,
  stroke: '#78716c', strokeWidth: 2, roughness: 2, strokeLineDash: [6, 5], seed: 99,
});
svgParts.push(drawPathsToSvg(noteDrawable));
text(noteX + noteW / 2, noteY + 30, '🗂️ hefesto-agents-analyze', { size: 15, color: '#44403c', weight: 'bold' });
text(noteX + noteW / 2, noteY + 52, 'standalone: audits/bootstraps AGENTS.md on demand', { size: 12, color: '#57534e', weight: 'normal' });

// footer
svgParts.push(`<text x="${W / 2}" y="${H - 24}" font-family="${FONT}" font-size="14" fill="#78716c" text-anchor="middle">Thin user-invoked orchestrators coordinate · focused disciplines hold the reusable behaviour</text>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
${svgParts.join('\n')}
</svg>`;

require('fs').writeFileSync(process.argv[2] || `${__dirname}/architecture.svg`, svg);
console.log('wrote svg,', svgParts.length, 'parts');
