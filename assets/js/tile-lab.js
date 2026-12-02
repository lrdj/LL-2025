// Tile lab: one lecture tile at three sizes, and the row that matches it.
// A test page; see pages/tile-lab.html and docs/design/cards-rows-and-the-newspaper-idea.md.
(function () {
  const U = window.__LL__;
  const T = window.__LLTEXT__;

  const CARDS = 6;   // the first items of a list are drawn as tiles
  const ROWS = 12;   // the ones after them as rows

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // ---------- small helpers ----------

  // Build an element. Text is always set as text, never as HTML.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function isoToday() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDays(iso, n) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // ---------- one plain record per lecture ----------

  // Both data files are reduced to the same few facts, taken as they stand.
  function simplify(lecture) {
    const first = (lecture.dates && lecture.dates[0]) || {};
    const date = (first.from_date || lecture.date || '').slice(0, 10);
    const time = /^\d\d:\d\d/.test(first.time || '') ? first.time.slice(0, 5) : '';
    const venue = first.venue || lecture.venue || {};
    return {
      uid: lecture.uid,
      title: T.text(lecture.title || ''),
      cancelled: !!lecture.cancelled,
      category: lecture.supercategory || '',
      speakers: (lecture.speakers || []).map((s) => s.name).filter(Boolean),
      date,
      time: time === '00:00' ? '' : time,
      cost: first.ticket_cost == null ? null : String(first.ticket_cost).trim(),
      venue: venue.name || '',
      town: venue.city || '',
      image: lecture.image_id != null ? U.rel('/assets/images/sm/' + lecture.image_id + '.webp') : '',
    };
  }

  // A lecture with no picture of its own uses its supercategory's.
  function pictureFor(item) {
    return item.image || U.rel('/assets/images/supercategories/' + (item.category || 'academic') + '.webp');
  }

  // Price as a number where the wording allows: free is zero, otherwise the
  // lowest figure. Anything else has no number and sorts last.
  function priceNumber(cost) {
    if (!cost) return null;
    if (/^free\b/i.test(cost)) return 0;
    const figures = (cost.match(/£\s*\d+(?:\.\d+)?/g) || []).map((f) => parseFloat(f.replace(/[£\s]/g, '')));
    if (figures.length) return Math.min(...figures);
    if (/^\d+(\.\d+)?$/.test(cost)) return parseFloat(cost);
    return null;
  }

  function priceText(n) {
    if (n === 0) return 'Free';
    return '£' + (Number.isInteger(n) ? n : n.toFixed(2));
  }

  // ---------- the emphasised slot ----------

  // What goes in the slot depends on what the list is sorted by.
  function slotFor(item, mode, thisYear) {
    if (mode === 'price') {
      const n = priceNumber(item.cost);
      if (n === null) return { word: true, value: item.cost ? 'See listing' : 'Not stated', unit: '' };
      if (n === 0) return { word: true, value: 'Free', unit: '' };
      return { value: priceText(n), unit: /\/|,| or |concession/i.test(item.cost) ? 'from' : '' };
    }
    const d = item.date ? new Date(item.date + 'T12:00:00') : null;
    if (mode === 'time') {
      if (!item.time) return { word: true, value: 'No time', unit: '' };
      return { value: item.time, unit: d ? DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] : '' };
    }
    if (!d) return { word: true, value: 'Date to come', unit: '' };
    const year = d.getFullYear();
    return { value: String(d.getDate()), unit: MONTHS[d.getMonth()] + (year === thisYear ? '' : ' ' + year) };
  }

  function slotNode(slot) {
    const node = el('span', 'tl-slot' + (slot.word ? ' tl-slot--word' : '') + (!slot.word && slot.value.length > 3 ? ' tl-slot--long' : ''));
    node.appendChild(el('span', 'tl-slot-value', slot.value));
    if (slot.unit) node.appendChild(el('span', 'tl-slot-unit', slot.unit));
    return node;
  }

  function sorter(mode) {
    if (mode === 'price') {
      return (a, b) => {
        const x = priceNumber(a.cost), y = priceNumber(b.cost);
        if (x === null && y === null) return a.date.localeCompare(b.date);
        if (x === null) return 1;
        if (y === null) return -1;
        return x - y || a.date.localeCompare(b.date);
      };
    }
    if (mode === 'time') return (a, b) => (a.time || '99').localeCompare(b.time || '99') || a.date.localeCompare(b.date);
    return (a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
  }

  // ---------- tile and row ----------

  function categoryName(slug) {
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
  }

  function speakerLine(item) {
    const names = item.speakers.slice(0, 2).join(', ');
    return names + (item.speakers.length > 2 ? ' and ' + (item.speakers.length - 2) + ' more' : '');
  }

  function titleText(item) {
    return (item.cancelled ? 'Cancelled: ' : '') + item.title;
  }

  // size is 'lead', 'standard' or 'mini'. label, if given, replaces the category name.
  function tile(item, size, mode, thisYear, label) {
    const a = el('a', 'tl-tile' + (size === 'standard' ? '' : ' tl-tile--' + size));
    a.href = U.lectureUrl(item);
    a.style.setProperty('--tl-cat', 'var(--color-' + (item.category || 'academic') + '-light)');

    const frame = el('span', 'tl-tile-frame');
    const img = el('img', 'tl-tile-picture');
    img.src = pictureFor(item);
    img.alt = '';
    img.loading = 'lazy';
    frame.appendChild(img);
    a.appendChild(frame);

    const band = el('span', 'tl-tile-band');
    band.appendChild(slotNode(slotFor(item, mode, thisYear)));
    const text = el('span', 'tl-tile-text');
    text.appendChild(el('span', 'tl-tile-label', label || categoryName(item.category)));
    text.appendChild(el('span', 'tl-tile-title', titleText(item)));
    const meta = [speakerLine(item), item.venue].filter(Boolean).join(' · ');
    if (meta) text.appendChild(el('span', 'tl-tile-meta', meta));
    band.appendChild(text);
    a.appendChild(band);
    return a;
  }

  function cell(className, strong, rest) {
    const node = el('span', 'tl-row-cell ' + className);
    if (strong) node.appendChild(el('strong', '', strong));
    if (rest) node.appendChild(document.createTextNode(rest));
    return node;
  }

  function row(item, mode, thisYear) {
    const a = el('a', 'tl-row');
    a.href = U.lectureUrl(item);
    a.style.setProperty('--tl-cat', 'var(--color-' + (item.category || 'academic') + ')');
    a.appendChild(slotNode(slotFor(item, mode, thisYear)));

    const img = el('img', 'tl-row-picture');
    img.src = pictureFor(item);
    img.alt = '';
    img.loading = 'lazy';
    a.appendChild(img);

    const main = el('span', 'tl-row-main');
    main.appendChild(el('span', 'tl-row-label', categoryName(item.category)));
    main.appendChild(el('span', 'tl-row-title', titleText(item)));
    if (item.speakers.length) main.appendChild(el('span', 'tl-row-speakers', speakerLine(item)));
    a.appendChild(main);

    a.appendChild(cell('tl-row-cell--venue', item.venue, item.town && !item.venue.includes(item.town) ? item.town : ''));

    // Whatever is in the slot is not repeated in the columns: the date takes its place.
    const d = item.date ? new Date(item.date + 'T12:00:00') : null;
    const shortDate = d ? d.getDate() + ' ' + MONTHS[d.getMonth()] + (d.getFullYear() === thisYear ? '' : ' ' + d.getFullYear()) : '';
    a.appendChild(cell('tl-row-cell--time tl-row-cell--figure', mode === 'time' ? shortDate : item.time, ''));
    const n = priceNumber(item.cost);
    a.appendChild(cell('tl-row-cell--figure', mode === 'price' ? shortDate : (n === null ? (item.cost || '') : priceText(n)), ''));
    return a;
  }

  // ---------- the page ----------

  function section(title, note) {
    const s = el('section', 'tl-section');
    s.appendChild(el('h2', 'tl-section-title', title));
    if (note) s.appendChild(el('p', 'tl-section-note', note));
    return s;
  }

  const SORT_WORDS = {
    date: 'Sorted by date, soonest first',
    price: 'Sorted by price, cheapest first',
    time: 'Sorted by start time, earliest first',
  };

  function render(root, data, settings) {
    const today = isoToday();
    const thisYear = Number(today.slice(0, 4));
    const weekEnd = addDays(today, 6);
    const upcoming = data.live.filter((l) => l.date >= today).sort(sorter('date'));
    const archive = data.archive.filter((l) => l.image);

    root.textContent = '';
    root.dataset.picture = settings.picture;
    root.dataset.type = settings.type;
    root.dataset.weight = settings.weight;
    root.dataset.band = settings.band;

    // 1. The top of the home page: the editor's pick with today and this week beside it.
    const pool = settings.sample === 'archive' ? archive : upcoming;
    const todays = upcoming.filter((l) => l.date === today);
    const weeks = upcoming.filter((l) => l.date > today && l.date <= weekEnd);
    let minis;
    if (settings.sample === 'archive') {
      minis = archive.slice(1, 3).map((l) => [l, 'From the archive']);
    } else {
      minis = todays.slice(0, 1).map((l) => [l, 'Today']).concat(weeks.slice(0, 1).map((l) => [l, 'This week']));
      const used = new Set(minis.map((m) => m[0].uid));
      for (const l of upcoming) {
        if (minis.length >= 2) break;
        if (!used.has(l.uid)) minis.push([l, 'Coming up']);
      }
    }
    const miniIds = new Set(minis.map((m) => m[0].uid));
    // The pick is the first lecture a few days out, so it differs from the minis. An editor would choose it.
    const lead = pool.find((l) => !miniIds.has(l.uid) && l.title.length > 20) || pool[0];

    const top = section('The top of the home page',
      'The editor\u2019s pick takes four of the six columns. Beside it sit one lecture for today and one for this week, each a standard tile: the same shape as the pick at half its width and height. On a narrow screen the pick stays on top.');
    const topGrid = el('div', 'tl-tiles');
    if (lead) topGrid.appendChild(tile(lead, 'lead', 'date', thisYear, 'Editor\u2019s pick · ' + categoryName(lead.category)));
    for (const [l, label] of minis) topGrid.appendChild(tile(l, 'standard', 'date', thisYear, label + ' · ' + categoryName(l.category)));
    top.appendChild(topGrid);
    root.appendChild(top);

    // 2 and 3. One sorted list, drawn two ways: the first six as tiles, the next as rows.
    let list;
    if (settings.sample === 'live') list = upcoming.slice();
    else if (settings.sample === 'archive') list = archive.slice();
    else {
      // Alternate, so both kinds of picture are seen side by side.
      list = [];
      for (let i = 0; i < 40; i++) {
        if (upcoming[i]) list.push(upcoming[i]);
        if (archive[i]) list.push(archive[i]);
      }
    }
    if (settings.sample !== 'mixed' || settings.slot !== 'date') list.sort(sorter(settings.slot));

    // On a phone only the first few stay as tiles; the others are drawn as rows instead.
    const phoneCards = Math.min(CARDS, Number(settings.phone) || CARDS);
    const tiles = section('The top of a listing',
      SORT_WORDS[settings.slot] + '. The first ' + CARDS + ' lectures of the list as standard tiles, three across. On a phone, ' + (phoneCards === CARDS ? 'all of them stay tiles' : 'only the first ' + (phoneCards === 1 ? 'one stays a tile' : phoneCards + ' stay tiles') + ' and the others join the rows') + '. The value the list is sorted by sits in the emphasised slot.');
    const tileGrid = el('div', 'tl-tiles');
    list.slice(0, CARDS).forEach((l, i) => {
      const node = tile(l, 'standard', settings.slot, thisYear);
      if (i >= phoneCards) node.className += ' tl-wide-only';
      tileGrid.appendChild(node);
    });
    tiles.appendChild(tileGrid);
    root.appendChild(tiles);

    const rows = section('The rest of the listing',
      'The next ' + ROWS + ' lectures of the same list as rows. A row has the same parts as a tile, in the same order: emphasised value, coloured rule, label, title.');
    const rowList = el('div', 'tl-rows');
    list.slice(phoneCards, CARDS).forEach((l) => {
      const node = row(l, settings.slot, thisYear);
      node.className += ' tl-phone-only';
      rowList.appendChild(node);
    });
    for (const l of list.slice(CARDS, CARDS + ROWS)) rowList.appendChild(row(l, settings.slot, thisYear));
    rows.appendChild(rowList);
    root.appendChild(rows);
  }

  U.onReady(async function () {
    const root = U.byId('tl-root');
    const form = U.byId('tl-controls');
    if (!root || !form) return;
    try {
      const [live, archive] = await Promise.all([
        U.fetchJSON('/assets/data/lectures_live.json'),
        U.fetchJSON('/assets/data/home_lectures.json'),
      ]);
      // The home page file also holds some current lectures; the archive sample is past lectures only.
      const today = isoToday();
      const data = { live: live.map(simplify), archive: archive.map(simplify).filter((l) => l.date && l.date < today) };
      const settings = () => Object.fromEntries(new FormData(form).entries());
      form.addEventListener('change', () => render(root, data, settings()));
      render(root, data, settings());
    } catch (e) {
      root.textContent = 'The lectures could not be loaded.';
    }
  });
})();
