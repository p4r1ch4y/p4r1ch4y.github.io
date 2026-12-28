# Site tools

Small scripts for social preview cards, QR codes, info cards and new blog posts.
They run on your machine and are not part of the published site.

## Set up once

Needs Node 20 or later.

```sh
cd tools/site
npm install
```

## Commands

Run these from `tools/site`.

| I want to | Command |
| --- | --- |
| Remake all preview cards and page tags | `npm run cards` |
| See what is out of date, change nothing | `npm run check` |
| Make my QR contact card, dark and light | `npm run contact` |
| Make a plain QR code | `npm run qr -- "https://example.com"` |
| Make an info card | `npm run info -- --title "SpendLens" --row "Platform=Android" --url "https://p4r1ch4y.github.io/SpendLens/"` |
| Start a blog post | `npm run new-post -- my-post-slug --title "Title" --category "Android" --topic apps --desc "One sentence."` |

`qr` and `info` write to `tools/site/out/` unless you pass `--out FILE`. That folder is not tracked by git.
Every QR code is read back before it is saved, so a code that does not scan is never written.
Run `node cards.mjs` to see every option.

## Add a blog post

1. `npm run new-post -- <slug> --title "..." --category "..." --topic apps --desc "..."` creates the page, its card in the right topic of `blog.html` and its `sitemap.xml` entry. Add `--body FILE` to insert ready-made HTML.
2. Write the post in `posts/<slug>.html`.
3. Optional: draw 13x13 pixel art for it in `cards.config.mjs`. Without art it gets the general blog picture.
4. `npm run cards`, then commit the page, `blog.html`, `sitemap.xml` and the new image in `assets/social/`.

## Blog topics

The groups on the blog page are the `<section class="topic">` blocks in `blog.html`. To move a post, move its
`<article>` to another section. To add a topic, copy a section, give it a new `id` and `data-topic`, and add a colour
for it in `blog-topics.css`. The overview at the top and the counts are built from these sections by `blog-topics.js`.

## Featured article

The Writing section of `portfolio.html` shows the post named in `data-featured` on `<div id="topics">` in `blog.html`.
Change that name to feature another post. The home page shows the newest post, and picks the featured one when several
share the newest date. Both are filled by `latest-post.js`.

## Change your details

Your email, links and QR address are in `CONTACT` in `cards.config.mjs`. Run `npm run cards` afterwards.
The home card draws the real numbers from `activity-graph.js`, so run it after updating those too.

## Automation

`.github/workflows/cards.yml` runs `check` on every pull request. If a card or tag is out of date it fails and names the file.
You can also start it by hand from the Actions tab: it then remakes the cards and offers them as a download.

Images are compared byte by byte with what Linux produces. If you make them on a Mac or Windows PC and the check
reports a difference, use the download from that manual run.
