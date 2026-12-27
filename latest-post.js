/* ==========================================================================
   "Latest from the Blog" card on index.html.
   Reads the cards in blog.html (same origin), picks the one with the newest
   date, and fills #latest-post. Adding a new card to blog.html is all it takes.
   If the fetch fails, the card keeps its static text and links to the blog.
   ========================================================================== */
(function () {
    var card = document.getElementById('latest-post');
    if (!card) return;
    var q = function (id) { return document.getElementById(id); };

    fetch('blog.html', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (html) {
            var doc = new DOMParser().parseFromString(html, 'text/html');
            var best = null, bestTime = -Infinity;
            doc.querySelectorAll('.blog-card').forEach(function (c) {
                var dateEl = c.querySelector('.blog-date'), link = c.querySelector('a.read-more');
                var t = dateEl ? Date.parse(dateEl.textContent.trim() + ' 12:00 UTC') : NaN;
                if (!link || isNaN(t)) return;
                if (t > bestTime) { bestTime = t; best = c; }
            });
            if (!best) return;
            var href = best.querySelector('a.read-more').getAttribute('href');
            if (!/^[\w\-./]+\.html$/.test(href)) return; // same-site post pages only
            var title = best.querySelector('.blog-title'), excerpt = best.querySelector('.blog-excerpt');
            q('latest-date').textContent = best.querySelector('.blog-date').textContent.trim();
            q('latest-title').textContent = title ? title.textContent.trim() : 'Latest post';
            q('latest-title').setAttribute('href', href);
            q('latest-link').setAttribute('href', href);
            if (excerpt) { q('latest-excerpt').textContent = excerpt.textContent.replace(/\s+/g, ' ').trim(); q('latest-excerpt').classList.remove('latest-skel'); }
        })
        .catch(function () { /* keep the static fallback */ });
})();
