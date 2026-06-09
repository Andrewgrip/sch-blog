// Live teachers page — renders from ΕΚΠΑΙΔΕΥΤΙΚΟΙ.md (single source of truth).
// If the fetch fails for any reason, the static fallback already in the HTML stays.
(function() {
    const mount = document.getElementById('teachers-dynamic');
    if (!mount) return;

    fetch(encodeURI('ΕΚΠΑΙΔΕΥΤΙΚΟΙ.md'), { cache: 'no-store' })
        .then(function(r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function(text) {
            const data = parse(text);
            if (data.classes.length || data.specialties.length || data.director) {
                mount.innerHTML = render(data);
            }
        })
        .catch(function() { /* keep the static fallback already rendered */ });

    function parse(text) {
        const data = { director: '', classes: [], specialties: [] };
        let section = '';
        text.split(/\r?\n/).forEach(function(line) {
            const t = line.trim();
            if (!t || /^#\s/.test(t) || t === '#') return;            // title / comment
            if (t.indexOf('## ') === 0) { section = t.slice(3).trim(); return; }
            if (section === 'Διευθύντρια') { if (!data.director) data.director = t; return; }
            if (t.indexOf('|') === -1) return;
            const parts = t.split('|').map(function(s) { return s.trim(); });
            if (parts.length >= 2 && parts[0] && parts[1]) {
                if (section === 'Τάξεις') data.classes.push(parts);
                else if (section === 'Ειδικότητες') data.specialties.push(parts);
            }
        });
        return data;
    }

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    function render(d) {
        let html = '';
        if (d.director) {
            html += '<div class="callout"><strong>Διευθύντρια:</strong> ' + esc(d.director) + '</div>';
        }
        if (d.classes.length) {
            html += '<h2>Εκπαιδευτικοί τάξης</h2><div class="teacher-grid">';
            d.classes.forEach(function(c) {
                html += '<div class="teacher-card"><div class="tc-label">' + esc(c[0]) +
                        ' τάξη</div><div class="tc-name">' + esc(c[1]) + '</div></div>';
            });
            html += '</div>';
        }
        if (d.specialties.length) {
            html += '<h2>Εκπαιδευτικοί ειδικοτήτων</h2><table><thead><tr>' +
                    '<th>Ειδικότητα</th><th>Εκπαιδευτικός</th></tr></thead><tbody>';
            d.specialties.forEach(function(s) {
                html += '<tr><td>' + esc(s[0]) + '</td><td>' + esc(s[1]) + '</td></tr>';
            });
            html += '</tbody></table>';
        }
        return html;
    }
})();
