/* ==========================================================================
   Reader tools for the blog. Loaded by blog.html and every post, after
   theme-switch.js. Adds:
     - Auto / Day / Evening, kept in step with the site's own theme toggle
       (same `theme` storage key and `data-theme` attribute)
     - Sans / Serif, and A- / A+ text size
     - "About N min to read" on articles (pages with .blog-post-body)
     - article search on the listing (pages with .blog-grid)
   Choices are saved in localStorage under reader-mode, reader-font, reader-size.
   ========================================================================== */
(function () {
    var root = document.documentElement;
    function get(k, v) { try { return localStorage.getItem(k) || v; } catch (e) { return v; } }
    function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }

    var article = document.querySelector('.blog-post-body');
    var grid = document.querySelector('.blog-grid');
    var host = article ? (document.querySelector('.paper-content') || document.querySelector('.content-wrapper')) : document.querySelector('.blog-container');
    if (!host) return;

    var current = function () { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; };
    var mode = get('reader-mode', current());   // 'auto' | 'light' | 'dark'
    var font = get('reader-font', '');          // '' keeps the page default
    var size = parseInt(get('reader-size', '0'), 10) || 0;
    var internal = false;

    function resolve() {
        if (mode !== 'auto') return mode;
        var h = new Date().getHours();
        var dark = h >= 19 || h < 7 || matchMedia('(prefers-color-scheme: dark)').matches;
        return dark ? 'dark' : 'light';
    }

    var bar = document.createElement('div');
    bar.className = 'reader-tools';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Reading settings');
    bar.innerHTML =
        '<span class="rt-time" aria-live="polite"></span>' +
        '<span class="rt-grp"><button type="button" data-mode="auto" title="Evening colours from 19:00 to 07:00, or when your device is dark">Auto</button>' +
        '<button type="button" data-mode="light">Day</button><button type="button" data-mode="dark">Evening</button></span>' +
        '<span class="rt-grp"><button type="button" data-font="sans">Sans</button><button type="button" data-font="serif">Serif</button></span>' +
        '<span class="rt-grp"><button type="button" data-size="-1" aria-label="Smaller text">A\u2212</button>' +
        '<button type="button" data-size="1" aria-label="Larger text">A+</button></span>';

    function markPressed() {
        var effFont = font || (article ? 'serif' : 'sans');
        bar.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
        bar.querySelectorAll('[data-font]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.font === effFont)); });
    }

    function setTheme(t, origin) {
        if (t === current()) { markPressed(); return; }
        var apply = function () {
            internal = true;
            root.setAttribute('data-theme', t);
            put('theme', t);
            internal = false;
        };
        if (origin && window.themeSwitch) window.themeSwitch(origin, apply); else apply();
    }

    function applyAll(origin) {
        if (font) root.setAttribute('data-reader-font', font);
        root.style.fontSize = size ? (100 + size * 8) + '%' : '';
        setTheme(resolve(), origin);
        markPressed();
    }

    bar.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.mode) { mode = b.dataset.mode; put('reader-mode', mode); }
        if (b.dataset.font) { font = b.dataset.font; put('reader-font', font); }
        if (b.dataset.size) { size = Math.max(-2, Math.min(4, size + parseInt(b.dataset.size, 10))); put('reader-size', String(size)); }
        applyAll(b.dataset.mode ? b : null);
    });

    // The site's own toggle changed the theme: follow it as an explicit choice.
    new MutationObserver(function () {
        if (internal) return;
        mode = current();
        put('reader-mode', mode);
        markPressed();
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    // Place the toolbar
    var anchor = article ? host.firstElementChild : (host.querySelector('.blog-header') || host.firstElementChild);
    host.insertBefore(bar, anchor);

    if (article) {
        var words = (article.innerText || article.textContent || '').trim().split(/\s+/).length;
        bar.querySelector('.rt-time').textContent = 'About ' + Math.max(1, Math.round(words / 200)) + ' min to read';
    } else {
        bar.querySelector('.rt-time').textContent = '';
    }

    // Article search (listing)
    if (grid) {
        var list = document.getElementById('topics') || grid;
        var cards = Array.prototype.slice.call(list.querySelectorAll('.blog-card'));
        var wrap = document.createElement('div');
        wrap.className = 'reader-search-wrap';
        wrap.innerHTML = '<input id="reader-q" class="reader-search" type="search" placeholder="Search articles" aria-label="Search articles" autocomplete="off">';
        var none = document.createElement('p');
        none.className = 'reader-none reader-hide';
        none.setAttribute('role', 'status');
        none.textContent = 'No articles match. Try a shorter word.';
        list.parentNode.insertBefore(wrap, list.parentNode.querySelector('.topic-board') || list);
        list.parentNode.insertBefore(none, list.nextSibling);
        var q = wrap.querySelector('input');
        function filter() {
            var needle = q.value.trim().toLowerCase(), shown = 0;
            cards.forEach(function (c) {
                var hit = !needle || c.textContent.toLowerCase().indexOf(needle) !== -1;
                c.classList.toggle('reader-hide', !hit);
                if (hit) shown++;
            });
            // A topic with no match disappears; the overview makes no sense while searching
            document.querySelectorAll('.topic').forEach(function (t) {
                t.classList.toggle('reader-hide', !t.querySelector('.blog-card:not(.reader-hide)'));
            });
            document.querySelectorAll('.topic-board').forEach(function (b) { b.classList.toggle('reader-hide', !!needle); });
            none.classList.toggle('reader-hide', shown > 0);
        }
        q.addEventListener('input', filter);
        var initial = new URLSearchParams(location.search).get('q');
        if (initial) { q.value = initial; filter(); }
    }

    applyAll(null);
})();
