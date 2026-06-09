// Announcements engine — single source of truth: ΑΝΑΚΟΙΝΩΣΕΙΣ.md
// Renders the homepage cards + filtering, and the single-article view (arthro.html).
(function() {
    const grid = document.querySelector('.posts-grid');
    const article = document.getElementById('arthro');
    if (!grid && !article) return;

    const CAT_KEY = { 'Εκδηλώσεις': 'event', 'Ανακοινώσεις': 'news', 'Δραστηριότητες': 'activity' };
    const CAT_LABEL = { event: 'Εκδηλώσεις', news: 'Ανακοινώσεις', activity: 'Δραστηριότητες' };
    const MONTHS_GEN = ['', 'Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου',
        'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
    const MONTHS_NOM = ['', 'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος',
        'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }
    function displayDate(iso) {
        if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso;
        const p = iso.split('-');
        return (+p[2]) + ' ' + MONTHS_GEN[+p[1]] + ' ' + p[0];
    }
    function monthKey(iso) { return /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7) : ''; }

    // Greek → Latin for auto-generating a URL slug from the title
    function translit(s) {
        const m = { 'α':'a','ά':'a','β':'v','γ':'g','δ':'d','ε':'e','έ':'e','ζ':'z','η':'i','ή':'i',
            'θ':'th','ι':'i','ί':'i','ϊ':'i','ΐ':'i','κ':'k','λ':'l','μ':'m','ν':'n','ξ':'x','ο':'o','ό':'o',
            'π':'p','ρ':'r','σ':'s','ς':'s','τ':'t','υ':'y','ύ':'y','ϋ':'y','ΰ':'y','φ':'f','χ':'ch','ψ':'ps','ω':'o','ώ':'o' };
        return s.toLowerCase().replace(/./g, function(c) { return m[c] !== undefined ? m[c] : c; });
    }
    function slugify(s) {
        return translit(s || '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'anakoinosi';
    }
    // Accept ISO (2026-06-05), DD/MM/YYYY, or "5 Ιουνίου 2026" / "5 Ιούνιος 2026"
    function normalizeDate(d) {
        d = (d || '').trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
        function yr(y) { return y.length === 2 ? '20' + y : y; }   // 26 → 2026
        let m = d.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
        if (m) return yr(m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        m = d.match(/(\d{1,2})\s+([^\d\s]+)\s+(\d{2,4})/);
        if (m) {
            let mi = MONTHS_GEN.indexOf(m[2]);
            if (mi < 1) mi = MONTHS_NOM.indexOf(m[2]);
            if (mi > 0) return yr(m[3]) + '-' + ('0' + mi).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        }
        return d;
    }
    function monthLabel(key) { const p = key.split('-'); return MONTHS_NOM[+p[1]] + ' ' + p[0]; }
    function stripTags(s) { return s.replace(/<[^>]+>/g, ''); }
    function excerpt(paras) {
        const t = stripTags(paras.join(' ')).replace(/\s+/g, ' ').trim();
        return t.length > 160 ? t.slice(0, 160).replace(/\s+\S*$/, '') + '…' : t;
    }

    function parse(text) {
        const out = [];
        text.split(/\r?\n/).join('\n').split(/\n===\s*\n?/).forEach(function(block) {
            if (block.indexOf('---') === -1) return;            // skip header/comment block
            const head = block.split(/\n---\n?/);
            if (head.length < 2) return;
            const meta = {};
            head[0].split(/\n/).forEach(function(line) {
                const i = line.indexOf(':');
                if (i === -1) return;
                meta[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
            });
            const title = meta['τίτλος'] || meta['title'] || '';
            const catLabel = meta['κατηγορία'] || meta['category'] || 'Ανακοινώσεις';
            if (!title) return;
            const paras = head.slice(1).join('\n---\n').trim().split(/\n\s*\n/).map(function(p) { return p.trim(); }).filter(Boolean);
            out.push({
                slug: meta['slug'] || slugify(title),            // slug auto-generated if omitted
                title: title,
                iso: normalizeDate(meta['ημερομηνία'] || meta['date'] || ''),
                cat: CAT_KEY[catLabel] || 'news',
                catLabel: catLabel,
                image: meta['εικόνα'] || meta['image'] || '',
                paras: paras
            });
        });
        out.sort(function(a, b) { return a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0; });
        return out;
    }

    fetch(encodeURI('ΑΝΑΚΟΙΝΩΣΕΙΣ.md'), { cache: 'no-store' })
        .then(function(r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function(text) {
            const items = parse(text);
            if (!items.length) return;
            if (grid) renderHome(items);
            if (article) renderArticle(items);
        })
        .catch(function() { /* keep static fallback */ });

    /* ---------- HOMEPAGE ---------- */
    function renderHome(items) {
        grid.innerHTML = items.map(function(a, i) {
            const featured = i === 0;
            return '<article class="post-card' + (featured ? '--featured' : '') + '">' +
                '<div class="card-top-bar"></div><div class="card-body">' +
                '<div class="card-meta"><span class="cat-tag cat-' + a.cat + '">' + esc(a.catLabel) + '</span>' +
                '<span class="card-date">' + esc(displayDate(a.iso)) + '</span></div>' +
                '<h2 class="card-title"><a href="arthro.html?id=' + encodeURIComponent(a.slug) + '">' + esc(a.title) + '</a></h2>' +
                '<p class="card-excerpt">' + esc(excerpt(a.paras)) + '</p>' +
                '<a href="arthro.html?id=' + encodeURIComponent(a.slug) + '" class="read-more">Διαβάστε περισσότερα →</a>' +
                '</div></article>';
        }).join('');

        // Recent list
        const recent = document.getElementById('recent-list');
        if (recent) {
            recent.innerHTML = items.slice(0, 5).map(function(a) {
                return '<li><a href="arthro.html?id=' + encodeURIComponent(a.slug) + '">' + esc(a.title) +
                    '</a><span>' + esc(displayDate(a.iso)) + '</span></li>';
            }).join('');
        }

        // Category counts
        const catCount = { event: 0, news: 0, activity: 0 };
        items.forEach(function(a) { catCount[a.cat]++; });
        document.querySelectorAll('.cat-list a[data-filter="cat"]').forEach(function(link) {
            const v = link.dataset.value;
            link.innerHTML = CAT_LABEL[v] + ' <span>' + (catCount[v] || 0) + '</span>';
        });

        // Archive list (built from real months present)
        const archive = document.querySelector('.archive-list');
        if (archive) {
            const monthCount = {};
            items.forEach(function(a) { const k = monthKey(a.iso); monthCount[k] = (monthCount[k] || 0) + 1; });
            const keys = Object.keys(monthCount).sort().reverse();
            archive.innerHTML = keys.map(function(k) {
                return '<li><a href="index.html?month=' + k + '" data-filter="month" data-value="' + k +
                    '">' + monthLabel(k) + ' <span>' + monthCount[k] + '</span></a></li>';
            }).join('');
        }

        setupFiltering();
    }

    /* ---------- FILTERING (homepage) ---------- */
    function setupFiltering() {
        const cards = Array.from(grid.querySelectorAll('article'));
        let banner = null;

        function showBanner(text) {
            if (!banner) {
                banner = document.createElement('div');
                banner.className = 'filter-banner';
                grid.parentNode.insertBefore(banner, grid);
            }
            banner.innerHTML = '<span></span><a href="#" class="filter-clear">✕ Όλα τα άρθρα</a>';
            banner.firstChild.textContent = text;
            banner.querySelector('.filter-clear').addEventListener('click', function(e) { e.preventDefault(); clearFilter(); });
            banner.style.display = 'flex';
        }
        function cardCat(c) { const t = c.querySelector('.cat-tag'); return t && (t.className.match(/cat-(event|news|activity)/) || [])[1]; }
        function cardMonth(c) {
            const d = c.querySelector('.card-date'); if (!d) return null;
            const m = d.textContent.trim().match(/([^\d\s]+)\s+(\d{4})/); if (!m) return null;
            const idx = MONTHS_GEN.indexOf(m[1]); return idx > 0 ? m[2] + '-' + ('0' + idx).slice(-2) : null;
        }
        function setActive(type, value) {
            document.querySelectorAll('.cat-list a, .archive-list a').forEach(function(a) {
                a.classList.toggle('active', a.dataset.filter === type && a.dataset.value === value);
            });
        }
        function applyFilter(type, value) {
            let shown = 0;
            cards.forEach(function(c) {
                const match = type === 'cat' ? cardCat(c) === value : type === 'month' ? cardMonth(c) === value : true;
                c.style.display = match ? '' : 'none'; if (match) shown++;
            });
            const label = type === 'cat' ? 'Κατηγορία: ' + (CAT_LABEL[value] || value) : 'Αρχείο: ' + monthLabel(value);
            showBanner(label + ' — ' + shown + ' άρθρα');
            setActive(type, value);
        }
        function clearFilter() {
            cards.forEach(function(c) { c.style.display = ''; });
            if (banner) banner.style.display = 'none';
            setActive(null, null);
            history.replaceState(null, '', location.pathname);
        }

        document.querySelectorAll('.cat-list a[data-filter], .archive-list a[data-filter]').forEach(function(a) {
            a.addEventListener('click', function(e) {
                e.preventDefault();
                applyFilter(a.dataset.filter, a.dataset.value);
                history.replaceState(null, '', location.pathname + '?' + (a.dataset.filter === 'cat' ? 'cat=' : 'month=') + a.dataset.value);
            });
        });

        const params = new URLSearchParams(location.search);
        if (params.get('cat')) applyFilter('cat', params.get('cat'));
        else if (params.get('month')) applyFilter('month', params.get('month'));

        const searchForm = document.querySelector('.search-form');
        if (searchForm) {
            searchForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const q = searchForm.querySelector('input').value.toLowerCase().trim();
                if (!q) { clearFilter(); return; }
                let shown = 0;
                cards.forEach(function(c) {
                    const txt = ((c.querySelector('.card-title') || {}).textContent + ' ' + (c.querySelector('.card-excerpt') || {}).textContent).toLowerCase();
                    const match = txt.indexOf(q) !== -1; c.style.display = match ? '' : 'none'; if (match) shown++;
                });
                showBanner('Αναζήτηση: «' + q + '» — ' + shown + ' άρθρα');
                setActive(null, null);
            });
        }
    }

    /* ---------- ARTICLE PAGE ---------- */
    function renderArticle(items) {
        const id = new URLSearchParams(location.search).get('id');
        const a = items.filter(function(x) { return x.slug === id; })[0];
        if (!a) {
            article.innerHTML = '<h1>Η ανακοίνωση δεν βρέθηκε</h1><p>Επιστρέψτε στην <a href="index.html">αρχική</a>.</p>';
            return;
        }
        document.title = a.title + ' – 3ο Δημοτικό Σχολείο Ξυλοκάστρου';
        const crumb = document.getElementById('crumb');
        if (crumb) crumb.textContent = a.title;
        let html = '<h1>' + esc(a.title) + '</h1>' +
            '<div class="post-meta card-meta"><span class="cat-tag cat-' + a.cat + '">' + esc(a.catLabel) + '</span>' +
            '<span class="card-date">' + esc(displayDate(a.iso)) + '</span></div>' +
            '<div class="post-content">';
        if (a.image) html += '<img src="' + esc(a.image) + '" alt="' + esc(a.title) + '" style="width:100%;border-radius:8px;margin:0 0 1.2em">';
        html += a.paras.map(function(p) { return '<p>' + p + '</p>'; }).join('');
        html += '</div>';
        article.innerHTML = html;

        const recent = document.getElementById('recent-list');
        if (recent) {
            recent.innerHTML = items.slice(0, 5).map(function(x) {
                return '<li><a href="arthro.html?id=' + encodeURIComponent(x.slug) + '">' + esc(x.title) +
                    '</a><span>' + esc(displayDate(x.iso)) + '</span></li>';
            }).join('');
        }
    }
})();
