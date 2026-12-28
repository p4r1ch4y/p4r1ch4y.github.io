#!/usr/bin/env node
/* Card and QR generator for the site. Run "node cards.mjs" for usage. No browser needed.
   satori lays the card out, resvg turns it into a PNG, jsqr reads every QR code back. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import QRCode from 'qrcode';
import jsqr from 'jsqr';
import { SITE, CONTACT, PAGES, ART } from './cards.config.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SOCIAL = path.join(ROOT, 'assets/social');
const HANDLE = '@iamcsubrata';

/* ---------- look (values from index.html) ---------- */
const THEMES = {
  dark: { bg: '#12100d', ink: '#f0ece4', soft: '#b3aa9c', accent: '#e0ab4f', panel: '#faf8f4', edge: '#faf8f4',
    levels: ['rgba(240,236,228,.05)', 'rgba(224,171,79,.28)', 'rgba(224,171,79,.5)', 'rgba(224,171,79,.76)', '#ffd27a'] },
  light: { bg: '#faf8f4', ink: '#1c1917', soft: '#57534e', accent: '#8a5a15', panel: '#ffffff', edge: '#d9d4cb', levels: [] },
};
const font = (pkg, weight) => fs.readFileSync(path.join(HERE, `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`));
const FONTS = [
  { name: 'Mono', weight: 400, data: font('jetbrains-mono', 400) },
  { name: 'Mono', weight: 500, data: font('jetbrains-mono', 500) },
  { name: 'Mono', weight: 600, data: font('jetbrains-mono', 600) },
  { name: 'Serif', weight: 700, data: font('playfair-display', 700) },
];

/* ---------- small building blocks ---------- */
const box = (style, ...children) => ({ type: 'div', props: { style: { display: 'flex', boxSizing: 'border-box', ...style }, children: children.flat().filter(Boolean) } });
const text = (style, value) => ({ type: 'div', props: { style, children: value } });
const image = (svg, width, height, style = {}) => ({ type: 'img', props: { src: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'), width, height, style } });
const cells = (rows, size, gap, levels, sizeY = size) => {
  const w = rows[0].length * (size + gap) - gap, h = rows.length * (sizeY + gap) - gap;
  const rects = rows.flatMap((row, y) => [...row].map((c, x) => c === ' ' ? '' :
    `<rect x="${x * (size + gap)}" y="${y * (sizeY + gap)}" width="${size}" height="${sizeY}" rx="${Math.min(size, sizeY) * 0.22}" fill="${levels[c === '.' ? 0 : +c]}"/>`));
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${rects.join('')}</svg>`, w, h };
};
const MOON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="m" gradientUnits="userSpaceOnUse" cx="34" cy="30" r="96">
<stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="#eceef6"/><stop offset=".55" stop-color="#c9cde0"/><stop offset=".85" stop-color="#8d93b5"/><stop offset="1" stop-color="#5c6290"/></radialGradient></defs>
<circle cx="50" cy="50" r="50" fill="url(#m)"/><g fill="#6e749e"><circle cx="62" cy="38" r="6" opacity=".5"/><circle cx="30" cy="60" r="8" opacity=".45"/><circle cx="56" cy="72" r="4.8" opacity=".4"/><circle cx="74" cy="62" r="3.8" opacity=".4"/><circle cx="42" cy="22" r="4.2" opacity=".35"/></g></svg>`;

/* ---------- rendering ---------- */
async function png(node, width, height, scale = 1) {
  const svg = await satori(node, { width, height, fonts: FONTS });
  return new Resvg(svg, { fitTo: { mode: 'width', value: width * scale }, font: { loadSystemFonts: false } }).render();
}
/* Largest title size that fits the space, measured with the same layout engine. */
async function fitTitle(title, width, maxHeight) {
  const size = async (value, px, w) => {
    const svg = await satori(text({ fontFamily: 'Serif', fontWeight: 700, fontSize: px, lineHeight: 1.12, letterSpacing: '-0.01em' }, value), { ...(w ? { width: w } : { height: 200 }), fonts: FONTS });
    const [, sw, sh] = svg.match(/<svg width="([\d.]+)" height="([\d.]+)"/);
    return { w: +sw, h: +sh };
  };
  const longest = title.split(/\s+/).sort((a, b) => b.length - a.length)[0];
  for (let px = 84; px > 36; px -= 2) if ((await size(title, px, width)).h <= maxHeight && (await size(longest, px)).w <= width) return px;
  throw new Error(`Title too long for a card: "${title}"`);
}
async function qrSvg(value, dark = '#12100d') {
  return QRCode.toString(value, { type: 'svg', errorCorrectionLevel: 'Q', margin: 0, color: { dark, light: '#0000' } });
}
/* A code that cannot be read back is never written to disk. */
function assertReads(image, expected) {
  const got = jsqr(new Uint8ClampedArray(image.pixels), image.width, image.height)?.data;
  if (got !== expected) throw new Error(`QR check failed: expected "${expected}", read "${got ?? 'nothing'}"`);
}

/* ---------- the cards ---------- */
async function postCard({ title, meta, part, parts, art }) {
  const t = THEMES.dark, grid = cells(art, 27, 6, t.levels);
  const px = await fitTitle(title, 620, 370);
  const marks = part && cells([Array.from({ length: parts }, (_, i) => (i + 1 === part ? 4 : 1)).join('')], 22, 6, t.levels);
  return png(box({ width: 1200, height: 630, background: t.bg, color: t.ink, fontFamily: 'Mono', padding: '60px 56px 60px 64px', justifyContent: 'space-between', alignItems: 'center' },
    box({ flexDirection: 'column', justifyContent: 'space-between', width: 620, height: 510 },
      box({ alignItems: 'center', fontSize: 25, fontWeight: 500 }, image(MOON, 40, 40, { marginRight: 16 }), text({}, 'Subrata Choudhury')),
      text({ fontFamily: 'Serif', fontWeight: 700, fontSize: px, lineHeight: 1.12, letterSpacing: '-0.01em', textWrap: 'balance' }, title),
      box({ alignItems: 'center', fontSize: 24, color: t.soft },
        marks && image(marks.svg, marks.w, marks.h, { marginRight: 16 }),
        part && text({ marginRight: 28 }, `Part ${part} of ${parts}`), text({}, meta))),
    image(grid.svg, grid.w, grid.h)), 1200, 630);
}

/* The strip is the real OpenForge activity from activity-graph.js, not decoration. */
function activityRows() {
  const src = fs.readFileSync(path.join(ROOT, 'activity-graph.js'), 'utf8');
  const days = JSON.parse(src.match(/OPENFORGE = (\{.*?\})/s)[1]);
  const year = +Object.keys(days).sort().at(-1).slice(0, 4);
  const rows = Array.from({ length: 7 }, () => '');
  const d = new Date(Date.UTC(year, 0, 1)); d.setUTCDate(1 - d.getUTCDay());
  for (let i = 0; d.getUTCFullYear() <= year || i % 7; i++, d.setUTCDate(d.getUTCDate() + 1)) {
    const n = days[d.toISOString().slice(0, 10)] || 0;
    rows[i % 7] += d.getUTCFullYear() > year ? ' ' : n >= 7 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n ? 1 : '.';
  }
  return rows;
}
async function homeCard() {
  const t = THEMES.dark, rows = activityRows(), n = rows[0].length, strip = cells(rows, (1072 - 4 * (n - 1)) / n, 4, t.levels, 24.5);
  const at = (style) => ({ position: 'absolute', ...style });
  return png(box({ width: 1200, height: 630, background: t.bg, color: t.ink, fontFamily: 'Mono' },
    text(at({ left: 66, top: 64, fontSize: 26, color: t.soft }), SITE.replace('https://', '')),
    text(at({ left: 64, top: 150, fontSize: 76, fontWeight: 600, letterSpacing: '-0.045em' }), CONTACT.title),
    text(at({ left: 66, top: 258, fontSize: 34, color: t.accent }), CONTACT.subtitle),
    box(at({ right: 72, top: 64, width: 170, height: 170, borderRadius: 85, boxShadow: '0 0 80px rgba(170,178,240,.35)' }), image(MOON, 170, 170)),
    image(strip.svg, strip.w, strip.h, at({ left: 64, bottom: 60 }))), 1200, 630);
}
async function infoCard({ title, subtitle, rows = [], url, caption }, theme = 'dark') {
  const t = THEMES[theme], label = url?.replace(/^https?:\/\/(www\.)?/, '').replace(/^mailto:/, '').replace(/\/$/, '');
  const left = url ? 530 : 930;
  const out = await png(box({ width: 1050, height: 600, background: t.bg, color: t.ink, fontFamily: 'Mono', padding: 60, justifyContent: 'space-between' },
    box({ flexDirection: 'column', justifyContent: 'space-between', width: left },
      box({ flexDirection: 'column' }, text({ fontSize: 46, fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.2 }, title), subtitle && text({ fontSize: 24, color: t.accent, marginTop: 10 }, subtitle)),
      box({ flexDirection: 'column' }, rows.map(([k, v]) => box({ flexDirection: 'column', marginTop: 20 }, text({ fontSize: 17, color: t.soft }, k), text({ fontSize: 23, marginTop: 4 }, v))))),
    url && box({ flexDirection: 'column', alignItems: 'center', width: 372 },
      box({ width: 372, height: 372, borderRadius: 18, background: t.panel, border: `2px solid ${t.edge}`, alignItems: 'center', justifyContent: 'center' }, image(await qrSvg(url), 288, 288)),
      caption && text({ fontSize: 20, color: t.soft, marginTop: 20 }, caption),
      label.length <= 25 && text({ fontSize: 24, fontWeight: 500, marginTop: 8 }, label))), 1050, 600, 2);
  if (url) assertReads(out, url);
  return out;
}

/* ---------- pages and their tags ---------- */
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (s) => decode(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const tagRe = (name) => new RegExp(`^([ \\t]*)<meta (?:property|name)="${name}"\\s+content="([^"]*)"\\s*/?>`, 'm');

function targets() {
  const posts = fs.readdirSync(path.join(ROOT, 'posts')).filter((f) => f.endsWith('.html')).sort().map((f) => {
    const file = `posts/${f}`, html = read(file), title = html.match(tagRe('og:title'))?.[2], id = f.slice(0, -5);
    if (!title) throw new Error(`${file} has no og:title tag`);
    const part = html.match(/<span>Part (\d+) of (\d+)<\/span>/);
    return { file, id, title: decode(title), meta: decode(html.match(/Category:\s*([^<]+)</)?.[1].trim() ?? 'Blog'), part: part && +part[1], parts: part && +part[2] };
  });
  return [...PAGES, ...posts].map((p) => ({ ...p, art: ART[p.id] ?? ART.blog }));
}
const render = (p) => (p.id === 'home' ? homeCard() : postCard(p));

function withTags(html, p) {
  const url = `${SITE}/assets/social/${p.id}.png`;
  const alt = attr(p.id === 'home' ? `${CONTACT.title}, ${CONTACT.subtitle}, above a grid of daily activity` : p.title);
  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  const set = (kind, name, value, after) => {
    const now = html.match(tagRe(name));
    if (now) { html = html.replace(tagRe(name), () => `${now[1]}<meta ${kind}="${name}" content="${value}">`); return; }
    const anchor = html.match(tagRe(after));
    if (!anchor) throw new Error(`${p.file} has no ${after} tag to place ${name} after`);
    html = html.replace(anchor[0], () => `${anchor[0]}${nl}${anchor[1]}<meta ${kind}="${name}" content="${value}">`);
  };
  set('property', 'og:image', url, 'og:url');
  set('property', 'og:image:type', 'image/png', 'og:image');
  set('property', 'og:image:width', '1200', 'og:image:type');
  set('property', 'og:image:height', '630', 'og:image:width');
  set('property', 'og:image:alt', alt, 'og:image:height');
  set('property', 'og:site_name', CONTACT.title, 'og:image:alt');
  set('name', 'twitter:card', 'summary_large_image', 'og:site_name');
  set('name', 'twitter:site', HANDLE, 'twitter:card');
  set('name', 'twitter:creator', HANDLE, 'twitter:site');
  set('name', 'twitter:image', url, 'twitter:creator');
  set('name', 'twitter:image:alt', alt, 'twitter:image');
  return html;
}

/* sync writes what is out of date; check only reports it. */
async function sync(write) {
  const problems = [], done = new Set(), sitemap = read('sitemap.xml');
  const put = (file, data, now) => {
    if (now && Buffer.compare(now, data) === 0) return;
    problems.push(`${file} ${now ? 'is out of date' : 'is missing'}`);
    if (write) fs.writeFileSync(path.join(ROOT, file), data);
  };
  const current = (file) => (fs.existsSync(path.join(ROOT, file)) ? fs.readFileSync(path.join(ROOT, file)) : null);
  if (write) fs.mkdirSync(path.join(SOCIAL, 'art'), { recursive: true });
  for (const p of targets()) {
    const card = `assets/social/${p.id}.png`;
    if (!done.has(p.id)) { done.add(p.id); put(card, (await render(p)).asPng(), current(card)); }
    if (p.file.startsWith('posts/')) { const f = `assets/social/art/${p.id}.svg`; put(f, Buffer.from(cells(p.art, 27, 6, THEMES.dark.levels).svg), current(f)); }
    put(p.file, Buffer.from(withTags(read(p.file), p)), current(p.file));
    if (p.file.startsWith('posts/')) {
      if (!sitemap.includes(`<loc>${SITE}/${p.file}</loc>`)) problems.push(`sitemap.xml does not list ${p.file} (add it by hand)`);
      if (!read('blog.html').includes(`href="${p.file}"`)) problems.push(`blog.html does not link ${p.file} (add it by hand)`);
    }
  }
  for (const theme of ['dark', 'light']) { const f = `assets/social/contact-card-${theme}.png`; put(f, (await infoCard(CONTACT, theme)).asPng(), current(f)); }
  problems.forEach((p) => console.log((write && !p.includes('by hand') ? 'updated: ' : 'problem: ') + p));
  if (!problems.length) console.log('All cards and tags are up to date.');
  if (problems.some((p) => !write || p.includes('by hand'))) { if (!write) console.log('\nFix: cd tools/site && npm run cards, then commit the changes.'); process.exitCode = 1; }
}

/* ---------- command line ---------- */
const USAGE = `Usage (from tools/site, after "npm install"):

  node cards.mjs sync                      Remake every card and the page tags that point to them
  node cards.mjs check                     Report anything out of date, change nothing (used by CI)
  node cards.mjs contact [--out DIR]       Your QR contact card, dark and light
  node cards.mjs qr <text or url>          A plain QR code
       [--out FILE.png|FILE.svg] [--size 1024] [--color #12100d]
  node cards.mjs info --title "..."        Any info card, with a QR code if --url is given
       [--subtitle "..."] [--row "Label=Value"]... [--url URL] [--caption "..."]
       [--theme dark|light] [--out FILE.png]

Without --out, files go to tools/site/out/ (not tracked by git).`;

const { values: v, positionals: [cmd, arg] } = parseArgs({ allowPositionals: true, options: {
  out: { type: 'string' }, size: { type: 'string', default: '1024' }, color: { type: 'string', default: '#12100d' }, theme: { type: 'string', default: 'dark' },
  title: { type: 'string' }, subtitle: { type: 'string' }, row: { type: 'string', multiple: true, default: [] }, url: { type: 'string' }, caption: { type: 'string' } } });
const save = (file, data) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, data); console.log('wrote ' + path.resolve(file)); };
const outDir = path.join(HERE, 'out');

try {
  if (cmd === 'sync' || cmd === 'check') await sync(cmd === 'sync');
  else if (cmd === 'contact') for (const theme of ['dark', 'light']) save(path.join(v.out ?? outDir, `contact-card-${theme}.png`), (await infoCard(CONTACT, theme)).asPng());
  else if (cmd === 'qr' && arg) {
    const size = +v.size, file = v.out ?? path.join(outDir, 'qr.png');
    if (!(size >= 100 && size <= 8000)) throw new Error('--size must be between 100 and 8000');
    if (!/^#[0-9a-f]{6}$/i.test(v.color)) throw new Error('--color must look like #12100d');
    const svg = await QRCode.toString(arg, { type: 'svg', errorCorrectionLevel: 'Q', margin: 4, color: { dark: v.color, light: '#ffffff' } });
    const img = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render();
    assertReads(img, arg);
    save(file, file.endsWith('.svg') ? svg : img.asPng());
  } else if (cmd === 'info' && v.title) {
    if (!THEMES[v.theme]) throw new Error('--theme must be dark or light');
    const rows = v.row.map((r) => { const i = r.indexOf('='); if (i < 1) throw new Error(`--row needs "Label=Value", got "${r}"`); return [r.slice(0, i), r.slice(i + 1)]; });
    save(v.out ?? path.join(outDir, 'info-card.png'), (await infoCard({ ...v, rows }, v.theme)).asPng());
  } else { console.log(USAGE); process.exitCode = cmd ? 1 : 0; }
} catch (e) { console.error('Error: ' + e.message); process.exitCode = 1; }
