// The browse page: every lecture, filtered and sorted, drawn by listing.js as
// tiles then rows. The filters, the order and the page number are kept in the
// address, so a view can be linked to and the back button works.
(function () {
  const U = window.__LL__;
  const L = window.__LLLIST__;
  if (!U || !L) return;

  const SETTINGS = Object.assign({ tiles: 6, rows: 25, phoneTiles: 1 }, window.__LISTING__ || {});

  // What each "Show" choice offers. The first sort is its default. Prices in
  // the archive are historic, so cheapest first is for upcoming lectures only.
  const SHOWS = {
    upcoming: { noun: 'upcoming lecture', sorts: ['soonest', 'added', 'cheapest', 'title'] },
    // "archive" is every lecture before today: the 2003 to 2019 archive and current listings that have passed.
    archive: { noun: 'past lecture', sorts: ['newest', 'oldest', 'title'] },
    all: { noun: 'lecture', sorts: ['newest', 'oldest', 'title'] },
  };

  U.onReady(async function () {
    const showFilter = U.byId('show-filter');
    const categoryFilter = U.byId('category-filter');
    const sortSelect = U.byId('sort-select');
    const order = U.byId('browse-order');
    const list = U.byId('lecture-list');
    const pages = U.byId('browse-pages');
    if (!showFilter || !categoryFilter || !sortSelect || !order || !list || !pages) return;

    let lectures = [];
    let categories = [];
    const today = L.isoToday();

    // ---------- the view, read from and written to the address ----------

    function readAddress() {
      const p = new URLSearchParams(window.location.search);
      const category = p.get('category') || '';
      // A link to a category alone, as the home page makes, means every lecture in it.
      const show = SHOWS[p.get('show')] ? p.get('show') : (category ? 'all' : 'upcoming');
      const sort = SHOWS[show].sorts.includes(p.get('sort')) ? p.get('sort') : SHOWS[show].sorts[0];
      const page = Math.max(1, parseInt(p.get('page'), 10) || 1);
      return { show, category, sort, page };
    }

    function addressFor(view) {
      const p = new URLSearchParams();
      if (view.show !== (view.category ? 'all' : 'upcoming')) p.set('show', view.show);
      if (view.category) p.set('category', view.category);
      if (view.sort !== SHOWS[view.show].sorts[0]) p.set('sort', view.sort);
      if (view.page > 1) p.set('page', String(view.page));
      const query = p.toString();
      return window.location.pathname + (query ? '?' + query : '');
    }

    let view = readAddress();

    // ---------- drawing ----------

    function fillSorts() {
      sortSelect.textContent = '';
      for (const key of SHOWS[view.show].sorts) {
        const option = L.el('option', '', L.SORTS[key].label);
        option.value = key;
        sortSelect.appendChild(option);
      }
    }

    function pageLink(number, text, label) {
      const a = L.el('a', '', text || String(number));
      a.href = addressFor(Object.assign({}, view, { page: number }));
      a.dataset.page = String(number);
      if (label) a.setAttribute('aria-label', label);
      if (number === view.page && !text) a.setAttribute('aria-current', 'page');
      return a;
    }

    // Previous, the first page, the pages either side of this one, the last page, next.
    function drawPages(count) {
      pages.textContent = '';
      pages.hidden = count < 2;
      if (count < 2) return;
      if (view.page > 1) pages.appendChild(pageLink(view.page - 1, 'Previous', 'Previous page'));
      const wanted = new Set([1, count, view.page - 1, view.page, view.page + 1]);
      let last = 0;
      for (let n = 1; n <= count; n++) {
        if (!wanted.has(n)) continue;
        if (n - last > 1) pages.appendChild(L.el('span', 'll-pages-gap', '…'));
        pages.appendChild(pageLink(n, '', 'Page ' + n));
        last = n;
      }
      if (view.page < count) pages.appendChild(pageLink(view.page + 1, 'Next', 'Next page'));
    }

    function draw() {
      showFilter.value = view.show;
      categoryFilter.value = view.category;
      fillSorts();
      sortSelect.value = view.sort;

      const sort = L.SORTS[view.sort];
      const found = lectures.filter((l) => {
        if (view.category && l.category !== view.category) return false;
        if (view.show === 'upcoming') return l.date >= today;
        if (view.show === 'archive') return l.date < today;
        return true;
      }).sort(sort.compare);

      // Page one has the tiles and a full set of rows; later pages have rows only.
      const tiles = L.tileCount(found.length, SETTINGS.tiles);
      const firstPage = tiles + SETTINGS.rows;
      const count = found.length <= firstPage ? 1 : 1 + Math.ceil((found.length - firstPage) / SETTINGS.rows);
      if (view.page > count) view.page = count;
      const start = view.page === 1 ? 0 : firstPage + (view.page - 2) * SETTINGS.rows;
      const shown = found.slice(start, start + (view.page === 1 ? firstPage : SETTINGS.rows));

      // The line that states what is listed and in what order.
      const kind = SHOWS[view.show];
      const category = categories.find((c) => c.slug === view.category);
      order.textContent = '';
      if (!found.length) {
        order.textContent = 'No ' + (kind.plural || kind.noun + 's') + (category ? ' in ' + category.name : '') + '.';
      } else {
        order.appendChild(L.el('strong', '', found.length.toLocaleString('en-GB')));
        order.appendChild(document.createTextNode(
          ' ' + (found.length === 1 ? kind.noun : (kind.plural || kind.noun + 's')) +
          (category ? ' in ' + category.name : '') +
          ', sorted ' + sort.words + '.' +
          (count > 1 ? ' Page ' + view.page + ' of ' + count.toLocaleString('en-GB') + '.' : '')));
      }

      L.render(list, shown, {
        slot: sort.slot,
        tiles: view.page === 1 ? tiles : 0,
        phoneTiles: SETTINGS.phoneTiles,
      });
      drawPages(count);
    }

    // Changing a filter or the order starts again from page one.
    function change(changes, replace) {
      view = Object.assign({}, view, changes);
      if (!SHOWS[view.show].sorts.includes(view.sort)) view.sort = SHOWS[view.show].sorts[0];
      draw();
      const address = addressFor(view);
      if (replace) window.history.replaceState(null, '', address);
      else window.history.pushState(null, '', address);
    }

    showFilter.addEventListener('change', () => change({ show: showFilter.value, sort: '', page: 1 }));
    categoryFilter.addEventListener('change', () => change({ category: categoryFilter.value, page: 1 }));
    sortSelect.addEventListener('change', () => change({ sort: sortSelect.value, page: 1 }));
    U.byId('browse-controls').addEventListener('submit', (e) => e.preventDefault());

    // Temporary: the band test. Not kept in the address.
    const bandTest = U.byId('band-test');
    if (bandTest) bandTest.addEventListener('change', () => { list.dataset.band = bandTest.value; });

    // Page links are real links; a plain click redraws in place.
    pages.addEventListener('click', (e) => {
      const a = e.target.closest ? e.target.closest('a[data-page]') : null;
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      change({ page: Number(a.dataset.page) });
      order.scrollIntoView({ block: 'start' });
    });

    window.addEventListener('popstate', () => { view = readAddress(); draw(); });

    // ---------- loading ----------

    try {
      const [records, cats] = await Promise.all([
        U.fetchJSON('/assets/data/lectures_list.json'),
        U.fetchJSON('/assets/data/supercategories.json'),
      ]);
      lectures = (Array.isArray(records) ? records : []).map(L.simplify);
      categories = Array.isArray(cats) ? cats : [];
      for (const c of categories) {
        const option = L.el('option', '', c.name);
        option.value = c.slug;
        categoryFilter.appendChild(option);
      }
      draw();
    } catch (e) {
      console.error('Error loading lectures:', e);
      order.textContent = 'The lectures could not be loaded. Please refresh the page.';
    }
  });
})();
