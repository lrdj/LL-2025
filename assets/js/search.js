// Search page logic: Pagefind init + fallback simple search
(function(){
  const { onReady, byId, rel, fetchJSON } = window.__LL__ || {};
  if (!onReady) return;

  onReady(() => {
    // Initialize Pagefind UI if available
    if (typeof PagefindUI !== 'undefined') {
      new PagefindUI({ 
        element: "#pagefind-search",
        showSubResults: true,
        showImages: false,
        excerptLength: 30
      });
    } else {
      // Give Pagefind a moment to load, then fallback
      setTimeout(() => { if (typeof PagefindUI === 'undefined') initSimpleSearch(); }, 800);
    }
  });

  const MAX_TILES = 20;
  const LONG_LIST = 10; // a talk given more often than this has its dates folded away until asked for

  function initSimpleSearch() {
    const searchInput = byId('pagefind-search');
    const resultsContainer = byId('search-results');
    const emptyState = byId('search-empty');
    if (!searchInput || !resultsContainer) return;
    const T = window.__LLTEXT__;
    const U = window.__LL__;

    const formatDate = (iso) => {
      const t = iso ? new Date(iso) : null;
      return t && !isNaN(t) ? t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Date not recorded';
    };
    const place = (lecture) => {
      const v = lecture.venue;
      if (!v || !v.name) return '';
      const name = T.text(v.name), city = T.text(v.city || '');
      // Leave the city off when the venue's name already says it
      return city && !name.toLowerCase().includes(city.toLowerCase()) ? `${name}, ${city}` : name;
    };
    const speakerNames = (lecture) => [...new Set((lecture.speakers || []).map(s => T.text(s.name)).filter(Boolean))];

    // The same talk given more than once is entered as several lectures.
    // They are grouped when the title and the speakers are the same.
    const groupKey = (lecture) =>
      T.text(lecture.title).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + '|' + speakerNames(lecture).map(n => n.toLowerCase()).sort().join(',');

    function renderSingle(lecture) {
      const speakers = speakerNames(lecture).join(', ');
      const where = place(lecture);
      return `
        <div class="search-result">
          <h3 class="search-result-title"><a href="${U.lectureUrl(lecture)}">${U.lectureTitle(lecture)}</a></h3>
          ${speakers ? `<p class="search-result-meta">${T.escapeHtml(speakers)}</p>` : ''}
          <p class="search-result-when">${T.escapeHtml(formatDate(lecture.date))}${where ? ' · ' + T.escapeHtml(where) : ''}</p>
          ${lecture.synopsis ? `<p class="search-result-excerpt">${T.plain(lecture.synopsis, 200)}</p>` : ''}
        </div>`;
    }

    // One tile for the talk, then a line for each time it was given.
    function renderGroup(lectures) {
      const sorted = lectures.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      const first = sorted[0];
      const speakers = speakerNames(first).join(', ');
      const places = new Set(sorted.map(place));
      const samePlace = places.size === 1 && [...places][0];
      const withSynopsis = sorted.find(l => l.synopsis) || first;
      const lines = sorted.map(l => {
        const where = samePlace ? '' : place(l);
        const label = T.escapeHtml(formatDate(l.date)) + (where ? ' · ' + T.escapeHtml(where) : '');
        return `<li><a href="${U.lectureUrl(l)}">${l.cancelled ? `<s>${label}</s>` : label}</a>${l.cancelled ? ' <strong class="lecture-cancelled-tag">Cancelled</strong>' : ''}</li>`;
      }).join('');
      const summary = samePlace
        ? `Given ${sorted.length} times at ${T.escapeHtml(samePlace)}`
        : `Given ${sorted.length} times at ${places.size} venues`;
      return `
        <div class="search-result search-result-group">
          <h3 class="search-result-title">${T.plain(first.title)}</h3>
          ${speakers ? `<p class="search-result-meta">${T.escapeHtml(speakers)}</p>` : ''}
          ${withSynopsis.synopsis ? `<p class="search-result-excerpt">${T.plain(withSynopsis.synopsis, 200)}</p>` : ''}
          <p class="search-result-when">${summary}</p>
          ${sorted.length > LONG_LIST
            ? `<details class="search-result-more"><summary>Show all ${sorted.length} dates, ${T.escapeHtml(formatDate(first.date))} to ${T.escapeHtml(formatDate(sorted[sorted.length - 1].date))}</summary><ul class="search-result-occasions">${lines}</ul></details>`
            : `<ul class="search-result-occasions">${lines}</ul>`}
        </div>`;
    }

    fetchJSON('/assets/data/lectures_list.json') // slim list: title, synopsis and keywords are all the search reads
      .then(lectures => {
        const run = function() {
          const query = (searchInput.value || '').toLowerCase().trim();
          if (query.length < 2) {
            resultsContainer.innerHTML = '';
            if (emptyState) emptyState.style.display = 'none';
            return;
          }
          const matches = (lectures || []).filter(lec => {
            const searchText = `${lec.title||''} ${lec.synopsis||''} ${lec.keywords||''}`.toLowerCase();
            return searchText.includes(query);
          });
          if (!matches.length) {
            resultsContainer.innerHTML = '';
            if (emptyState) emptyState.style.display = 'block';
            return;
          }
          if (emptyState) emptyState.style.display = 'none';

          const groups = new Map();
          for (const lecture of matches) {
            const key = groupKey(lecture);
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(lecture);
          }
          const tiles = [...groups.values()];
          const shown = tiles.slice(0, MAX_TILES);
          const count = `${matches.length.toLocaleString()} lecture${matches.length === 1 ? '' : 's'} found`
            + (tiles.length > shown.length ? `. Showing the first ${shown.length} of ${tiles.length} results; add a word to narrow it down.` : '');
          resultsContainer.innerHTML = `<p class="search-result-count">${count}</p>`
            + shown.map(group => group.length === 1 ? renderSingle(group[0]) : renderGroup(group)).join('');
        };
        searchInput.addEventListener('input', run);
        run(); // in case something was typed while the list was loading
      })
      .catch(() => {
        if (emptyState) emptyState.style.display = 'block';
      });
  }
})();

