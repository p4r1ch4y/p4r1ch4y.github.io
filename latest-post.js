/* ==========================================================================
   Blog post cards outside the blog: "Latest from the Blog" on index.html and
   the featured article on portfolio.html.
   Reads blog.html (same origin) and fills every [data-post-card]:
     data-post-card="latest"    the newest post
     data-post-card="featured"  the post named in <div id="topics" data-featured="slug">,
                                or the newest one if that post is gone
   If two posts share the newest date, the featured one wins.
   If the fetch fails, the card keeps its static text and links to the blog.
   ========================================================================== */
(function () {
    var cards = document.querySelectorAll('[data-post-card]');
    if (!cards.length) return;

    fetch('blog.html', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (html) {
            var doc = new DOMParser().parseFromString(html, 'text/html');
            var topics = doc.getElementById('topics');
            var wanted = topics && topics.getAttribute('data-featured');
            var text = function (el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
            var latest = null, featured = null;

            doc.querySelectorAll('.blog-card').forEach(function (c) {
                var link = c.querySelector('a.read-more'), date = text(c.querySelector('.blog-date'));
                var slug = link && (/^posts\/([\w-]+)\.html$/.exec(link.getAttribute('href')) || [])[1]; // same-site post pages only
                var time = Date.parse(date + ' 12:00 UTC');
                if (!slug || isNaN(time)) return;
                var post = { slug: slug, time: time, date: date, title: text(c.querySelector('.blog-title')), excerpt: text(c.querySelector('.blog-excerpt')) };
                if (slug === wanted) featured = post;
                if (!latest || time > latest.time || (time === latest.time && slug === wanted)) latest = post;
            });
            if (!latest) return;

            cards.forEach(function (card) {
                var post = card.getAttribute('data-post-card') === 'featured' && featured || latest;
                var each = function (name, fn) { card.querySelectorAll('[data-post="' + name + '"]').forEach(fn); };
                each('date', function (e) { e.textContent = post.date; });
                each('title', function (e) { e.textContent = post.title; });
                each('excerpt', function (e) { e.textContent = post.excerpt; });
                each('label', function (e) { e.textContent = post === featured ? 'Featured article' : 'Latest article'; });
                each('action', function (e) { e.textContent = 'Read this article'; });
                each('image', function (e) { e.src = 'assets/social/' + post.slug + '.png'; });
                card.querySelectorAll('[data-post-link]').forEach(function (e) { e.setAttribute('href', 'posts/' + post.slug + '.html'); });
            });
        })
        .catch(function () { /* keep the static fallback */ });
})();
