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
const iconPage = (s) => `<html><body style="margin:0;background:#ebe2d1">${icon.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body></html>`;
shot(iconPage(32), 32, 32, 'public/favicon-32.png');
shot(iconPage(180), 180, 180, 'public/apple-touch-icon.png');

const page = readFileSync('dist/parliament/index.html', 'utf8');
const svg = page.match(/<figure class="hemi[^>]*id="hemi-ls"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1];
const css = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => readFileSync(join('dist', m[1]), 'utf8')).join('\n');
const og = `<html><head><style>${css}
body{margin:0;width:1200px;height:630px;background:#f3ecdf;font-family:Georgia,serif;display:flex;flex-direction:column;justify-content:space-between;padding:56px 64px;box-sizing:border-box;border-bottom:10px double #94523d}
h1{font-size:60px;margin:0;color:#2b241f;font-weight:400;line-height:1.1}
p{font:26px/1.35 'Helvetica Neue',Arial,sans-serif;color:#554a40;margin:14px 0 0;max-width:none}
circle.vacant{fill:#f3ecdf;stroke:#b39b7c;stroke-width:1}.row{display:flex;align-items:flex-end;gap:40px}.row .hemi{width:560px;flex:none}.brand{font-size:24px;color:#94523d;letter-spacing:.12em;text-transform:uppercase;font-family:'Helvetica Neue',Arial,sans-serif}
</style></head><body><div><div class="brand">India Unpacked</div><h1>Who appoints whom<br>in India</h1><p>Parliament seat by seat, every committee,<br>every state, each link cited to the law.</p></div>
<div class="row"><div class="hemi">${svg}</div><p style="font-size:22px">The Lok Sabha by party, from the<br>Lok Sabha Secretariat's own list.</p></div></body></html>`;
shot(og, 1200, 630, 'public/og.png');
console.log('Wrote public/favicon-32.png, public/apple-touch-icon.png, public/og.png');
