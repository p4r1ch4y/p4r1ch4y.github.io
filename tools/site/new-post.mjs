#!/usr/bin/env node
/* Publishes a post: writes posts/<slug>.html from post-template.html, then adds it to
   blog.html (inside its topic) and sitemap.xml. Run "npm run cards" afterwards. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { SITE } from './cards.config.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const BLOG = fs.readFileSync(path.join(ROOT, 'blog.html'), 'utf8');
const topics = () => [...BLOG.matchAll(/data-topic="([\w-]+)"/g)].map((m) => m[1]);
const USAGE = `Usage (from tools/site):

  node new-post.mjs <slug> --title "..." --category "Android / Privacy" --topic apps --desc "..."
       --topic is one of the groups on the blog page: ${topics().join(", ")}
       [--excerpt "..."]    text on the blog page (default: the description)
       [--body FILE.html]   article HTML (default: a short outline to fill in)
       [--date 2026-12-28]  default: today

Then: npm run cards`;

const { values: v, positionals: [slug] } = parseArgs({ allowPositionals: true, options: Object.fromEntries(
  ['title', 'category', 'topic', 'desc', 'excerpt', 'body', 'date'].map((k) => [k, { type: 'string' }])) });
const fail = (m) => { console.error(m); process.exit(1); };
if (!slug || !v.title || !v.category || !v.desc) fail(USAGE);
if (!topics().includes(v.topic)) fail(`--topic must be one of: ${topics().join(', ')}`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail('The slug may only use lowercase letters, digits and hyphens.');
const date = v.date ?? new Date().toLocaleDateString('en-CA');
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) fail('--date must look like 2026-12-28');
const file = path.join(ROOT, 'posts', `${slug}.html`);
if (fs.existsSync(file)) fail(`posts/${slug}.html already exists. Edit it directly.`);
if (v.desc.length > 160) console.warn(`Note: the description is ${v.desc.length} characters; search results cut it near 160.`);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const longDate = new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const body = v.body ? fs.readFileSync(v.body, 'utf8').trimEnd() : '                <p class="blog-post-tldr">TL;DR: </p>\n\n                <h2>The problem</h2>\n                <p></p>\n\n                <h2>What I did</h2>\n                <p></p>\n\n                <h2>What is not proven</h2>\n                <p></p>';
const fields = { SLUG: slug, TITLE: esc(v.title), DESC: esc(v.desc), CATEGORY: esc(v.category), DATE: longDate, BODY: body, SITE };
const post = fs.readFileSync(path.join(HERE, 'post-template.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => fields[k]);

/* Work out every edit before writing, so a failure leaves nothing half done. */
const insert = (name, anchor, addition, before) => {
  const p = path.join(ROOT, name), s = fs.readFileSync(p, 'utf8');
  if (!s.includes(anchor)) fail(`Could not find ${JSON.stringify(anchor)} in ${name}. Nothing was written.`);
  return [p, s.replace(anchor, () => (before ? addition + anchor : anchor + addition))];
};
/* A series grows at the end, every other topic shows the newest post first. */
const grid = BLOG.match(new RegExp(`<div class="blog-grid" data-topic="${v.topic}"[^>]*>[\\s\\S]*?\\n            </div>`))[0];
const anchor = grid.includes('data-order="series"') ? grid.slice(0, grid.lastIndexOf('</article>') + 10) : grid.slice(0, grid.indexOf('>') + 1);
const edits = [
  insert('blog.html', anchor, `
            <article class="blog-card">
                <span class="blog-date">${longDate}</span>
                <h3 class="blog-title">${esc(v.title)}</h3>
                <p class="blog-excerpt">
                    ${esc(v.excerpt ?? v.desc)}
                </p>
                <a href="posts/${slug}.html" class="read-more">Read Article <i
                        class="fas fa-arrow-right"></i></a>
            </article>`),
  insert('sitemap.xml', '</urlset>', `  <url>
    <loc>${SITE}/posts/${slug}.html</loc>
    <lastmod>${date}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.5</priority>
  </url>
`, true),
  [file, post],
];
edits.forEach(([p, s]) => fs.writeFileSync(p, s));
console.log(`Created posts/${slug}.html and listed it in blog.html and sitemap.xml.\nNext: npm run cards`);
