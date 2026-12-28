/* ==========================================================================
   Topics on blog.html.
   Builds the overview (one tile per topic, like a browser's tab groups) from the
   <section class="topic"> blocks, and the "Topics / Newest" switch.
   Without this script the page still shows every topic and article.
   ========================================================================== */
(function () {
    'use strict';
    var root = document.getElementById('topics');
    if (!root) return;
    var topics = Array.prototype.slice.call(root.querySelectorAll('.topic'));
    var all = Array.prototype.slice.call(root.querySelectorAll('.blog-card'));
    var home = all.map(function (c) { return c.parentNode; });
    var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    var link = function (card) { return card.querySelector('a.read-more').getAttribute('href'); };
    var when = function (card) { return Date.parse(card.querySelector('.blog-date').textContent.trim() + ' 12:00 UTC') || 0; };

    /* Overview */
    var board = el('nav', 'topic-board');
    board.setAttribute('aria-label', 'Topics');
    topics.forEach(function (t) {
        var cards = t.querySelectorAll('.blog-card'), n = cards.length;
        var tile = el('a', 'topic-tile');
        tile.href = '#' + t.id;
        tile.dataset.topic = t.querySelector('.blog-grid').dataset.topic;
        var head = el('span', 'topic-tile-head');
        head.append(el('span', 'topic-dot'), el('span', 'topic-name', t.querySelector('h2').textContent), el('span', 'topic-count', n + (n === 1 ? ' post' : ' posts')));
        var tabs = el('span', 'topic-tabs');
        for (var i = 0; i < 4; i++) {
            var tab = el('span', 'topic-tab');
            if (i === 3 && n > 4) tab.textContent = '+' + (n - 3);
            else if (cards[i]) {
                var img = el('img');
                img.src = link(cards[i]).replace(/^posts\/(.+)\.html$/, 'assets/social/art/$1.svg');
                img.alt = ''; img.width = img.height = 60;
                tab.append(img);
            }
            tabs.append(tab);
        }
        tile.append(head, tabs);
        board.append(tile);
    });
    root.parentNode.insertBefore(board, root);

    /* Topics / Newest */
    var bar = el('div', 'topic-view'), flat = el('div', 'blog-grid topic-flat');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Arrange articles');
    flat.hidden = true;
    var buttons = [['topics', 'By topic'], ['newest', 'Newest first']].map(function (v) {
        var b = el('button', '', v[1]);
        b.type = 'button';
        b.addEventListener('click', function () { show(v[0]); try { localStorage.setItem('blog-view', v[0]); } catch (e) { /* private mode */ } });
        b.dataset.view = v[0];
        bar.append(b);
        return b;
    });
    root.prepend(bar, flat);

    function show(view) {
        var newest = view === 'newest';
        if (newest) all.slice().sort(function (a, b) { return when(b) - when(a); }).forEach(function (c) { flat.append(c); });
        else all.forEach(function (c, i) { home[i].append(c); });
        flat.hidden = !newest;
        topics.forEach(function (t) { t.hidden = newest; });
        board.hidden = newest;
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
        var q = document.getElementById('reader-q'); // apply the current search to the new arrangement
        if (q) q.dispatchEvent(new Event('input'));
    }
    var saved = null;
    try { saved = localStorage.getItem('blog-view'); } catch (e) { /* private mode */ }
    show(saved === 'newest' && !/^#topic-/.test(location.hash) ? 'newest' : 'topics');
    if (/^#topic-[\w-]+$/.test(location.hash)) { var target = document.getElementById(location.hash.slice(1)); if (target) target.scrollIntoView(); }
})();
