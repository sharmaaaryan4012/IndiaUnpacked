// Renders the favicon PNGs and the Open Graph image with local headless Chrome.
// Run after `astro build`: the OG image uses the real Lok Sabha seat map from dist/.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'iu-img-'));
const shot = (html, w, h, out) => {
  const f = join(tmp, `${w}x${h}.html`);
  writeFileSync(f, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${w},${h}`, `--screenshot=${resolve(out)}`, `file://${f}`], { stdio: 'ignore' });
};

const icon = readFileSync('public/favicon.svg', 'utf8');
const iconPage = (s) => `<html><body style="margin:0;background:#0d1116">${icon.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body></html>`;
shot(iconPage(32), 32, 32, 'public/favicon-32.png');
shot(iconPage(180), 180, 180, 'public/apple-touch-icon.png');

const page = readFileSync('dist/parliament/index.html', 'utf8');
const svg = page.match(/<figure class="hemi[^>]*id="hemi-ls"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1];
const css = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => readFileSync(join('dist', m[1]), 'utf8')).join('\n');
const og = `<html><head><style>${css}
body{margin:0;width:1200px;height:630px;background:#0d1116;font-family:'Avenir Next','Helvetica Neue',sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:56px 64px;box-sizing:border-box;border-bottom:8px solid #f08a4b}
h1{font-size:64px;margin:0;color:#eee7db;font-weight:800;letter-spacing:-0.02em;line-height:1.05}
p{font:26px/1.35 'Helvetica Neue',Arial,sans-serif;color:#c3baad;margin:14px 0 0;max-width:none}
circle.vacant{fill:#0d1116;stroke:#3b4753;stroke-width:1}.row{display:flex;align-items:flex-end;gap:40px}.row .hemi{width:560px;flex:none}.brand{font-size:22px;color:#f08a4b;font-family:Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;font-family:'Helvetica Neue',Arial,sans-serif}
</style></head><body><div><div class="brand">India Unpacked</div><h1>Who actually picks<br>who runs India?</h1><p>Parliament seat by seat, every committee,<br>every state, each link cited to the law.</p></div>
<div class="row"><div class="hemi">${svg}</div><p style="font-size:22px">The Lok Sabha by party, from the<br>Lok Sabha Secretariat's own list.</p></div></body></html>`;
shot(og, 1200, 630, 'public/og.png');
console.log('Wrote public/favicon-32.png, public/apple-touch-icon.png, public/og.png');
