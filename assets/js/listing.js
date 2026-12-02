// The lecture tile and the lecture row, and the loop that draws a list with them.
// Used by every page that lists lectures. Styles are in main.css under
// "Listings". The design is set out in docs/design/cards-rows-and-the-newspaper-idea.md.
//
// A list is drawn in one order, two ways: the first few lectures as tiles and
// the others as rows. Each tile and row has one emphasised slot, which holds
// the value the list is sorted by.
(function () {
  const U = window.__LL__;
  const T = window.__LLTEXT__;
  if (!U || !T) return;

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Everything is built as elements and text, never as strings of HTML.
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

  // ---------- one plain record per lecture ----------

  // Takes a lecture from lectures_list.json, or a full lecture record, and
  // keeps the few facts a tile or row shows, as they stand.
  function simplify(lecture) {
    const first = (lecture.dates && lecture.dates[0]) || {};
    const date = (first.from_date || lecture.date || '').slice(0, 10);
    const rawTime = lecture.time || first.time || '';
    const time = /^\d\d:\d\d/.test(rawTime) ? rawTime.slice(0, 5) : '';
    const rawCost = lecture.cost != null ? lecture.cost : first.ticket_cost;
    const venue = first.venue || lecture.venue || {};
    return {
      uid: lecture.uid,
      title: T.text(lecture.title || ''),
      cancelled: !!lecture.cancelled,
      category: lecture.supercategory || '',
      speakers: (lecture.speakers || []).map((s) => (s.name || '').replace(/\s+/g, ' ').trim()).filter(Boolean),
      date,
      time: time === '00:00' ? '' : time,
      cost: rawCost == null ? '' : T.text(String(rawCost)).trim(),   // some old prices are written "&pound;9"
      added: (lecture.added || '').slice(0, 10),
      venue: venue.name || '',
      town: venue.city || '',
      image: lecture.image_id != null ? U.rel('/assets/images/sm/' + lecture.image_id + '.webp') : '',
    };
  }

  // A lecture with no picture of its own uses its supercategory's.
  function pictureFor(item) {
    return item.image || U.rel('/assets/images/supercategories/' + (item.category || 'academic') + '.webp');
  }

  // ---------- price ----------

  // Price as a number where the wording allows: free is zero, otherwise the
  // lowest figure. Anything else has no number, sorts last and is shown in
  // its own words, never as free.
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

  // ---------- order ----------

  // The orders a list can be put in. "slot" says which value is emphasised;
  // "words" is how the order is stated on the page.
  const byDate = (a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
  const SORTS = {
    soonest: { label: 'Soonest first', words: 'by date, soonest first', slot: 'date', compare: byDate },
    newest: { label: 'Newest first', words: 'by date, newest first', slot: 'date', compare: (a, b) => byDate(b, a) },
    oldest: { label: 'Oldest first', words: 'by date, oldest first', slot: 'date', compare: byDate },
    added: {
      label: 'Recently added', words: 'by the day they were added, latest first', slot: 'added',
      compare: (a, b) => (b.added || '').localeCompare(a.added || '') || byDate(a, b),
    },
    cheapest: {
      label: 'Cheapest first', words: 'by price, cheapest first', slot: 'price',
      compare: (a, b) => {
        const x = priceNumber(a.cost), y = priceNumber(b.cost);
        if (x === null && y === null) return byDate(a, b);
        if (x === null) return 1;
        if (y === null) return -1;
        return x - y || byDate(a, b);
      },
    },
    title: {
      label: 'Title, A to Z', words: 'by title, A to Z', slot: 'date',
      compare: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }) || byDate(a, b),
    },
  };

  // ---------- the emphasised slot ----------

  function asDate(iso) {
    return iso ? new Date(iso + 'T12:00:00') : null;
  }

  function monthAndYear(d, thisYear) {
    return MONTHS[d.getMonth()] + (d.getFullYear() === thisYear ? '' : ' ' + d.getFullYear());
  }

  function shortDate(d, thisYear) {
    return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + monthAndYear(d, thisYear);
  }

  function slotFor(item, slot, thisYear) {
    if (slot === 'price') {
      const n = priceNumber(item.cost);
      if (n === null) return { word: true, value: item.cost ? 'See listing' : 'Not stated' };
      if (n === 0) return { word: true, value: 'Free' };
      return { value: priceText(n), unit: /\/|,| or |concession/i.test(item.cost) ? 'from' : '' };
    }
    if (slot === 'added') {
      const a = asDate(item.added);
      if (!a) return { word: true, value: 'Not known' };
      return { caption: 'Added', value: String(a.getDate()), unit: monthAndYear(a, thisYear) };
    }
    const d = asDate(item.date);
    if (!d) return { word: true, value: 'Date to come' };
    return { day: true, value: String(d.getDate()), unit: monthAndYear(d, thisYear) };
  }

  function slotNode(slot) {
    const node = el('span', 'll-slot' + (slot.word ? ' ll-slot--word' : '') + (!slot.word && slot.value.length > 3 ? ' ll-slot--long' : '') + (slot.day ? ' ll-slot--day' : ''));
    if (slot.caption) node.appendChild(el('span', 'll-slot-caption', slot.caption));
    node.appendChild(el('span', 'll-slot-value', slot.value));
    if (slot.unit) node.appendChild(el('span', 'll-slot-unit', slot.unit));
    return node;
  }

  // ---------- tile and row ----------

  function categoryName(slug) {
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
  }

  function speakerLine(item) {
    const names = item.speakers.slice(0, 2).join(', ');
    return names + (item.speakers.length > 2 ? ' and ' + (item.speakers.length - 2) + ' more' : '');
  }

  // "Cancelled" is said in words because a strike-through is not announced by screen readers.
  function titleText(item) {
    return (item.cancelled ? 'Cancelled: ' : '') + item.title;
  }

  // options: size ('lead', 'standard' or 'mini'), slot ('date', 'price' or
  // 'added'), label (put before the category name), alone (a lead with no
  // tiles beside it).
  function tile(item, options) {
    const o = options || {};
    const slot = o.slot || 'date';
    const thisYear = o.thisYear || new Date().getFullYear();
    const upcoming = Boolean(item.date) && item.date >= isoToday();
    const a = el('a', 'll-tile' + (o.size && o.size !== 'standard' ? ' ll-tile--' + o.size : '') + (o.alone ? ' ll-tile--alone' : '')
      + (upcoming ? ' ll-tile--upcoming' : ''));
    a.href = U.lectureUrl(item);
    a.style.setProperty('--ll-cat', 'var(--color-' + (item.category || 'academic') + '-light)');

    const frame = el('span', 'll-tile-frame');
    const img = el('img', 'll-tile-picture');
    img.src = pictureFor(item);
    img.alt = '';
    img.loading = 'lazy';
    frame.appendChild(img);
    a.appendChild(frame);

    const band = el('span', 'll-tile-band');
    const slotEl = slotNode(slotFor(item, slot, thisYear));
    // A lecture still to come has its start time under the date, which tells
    // tiles apart on a day with several lectures. Shown on the standard tile only.
    if (upcoming && slot === 'date' && item.time) slotEl.appendChild(el('span', 'll-slot-time', item.time));
    band.appendChild(slotEl);
    const text = el('span', 'll-tile-text');
    // When the slot holds something other than the date, the date joins the label.
    const d = asDate(item.date);
    const label = [o.label, categoryName(item.category), slot !== 'date' && d ? shortDate(d, thisYear) : ''].filter(Boolean).join(' · ');
    text.appendChild(el('span', 'll-tile-label', label));
    text.appendChild(el('span', 'll-tile-title', titleText(item)));
    const meta = [speakerLine(item), item.venue].filter(Boolean).join(' · ');
    if (meta) text.appendChild(el('span', 'll-tile-meta', meta));
    band.appendChild(text);
    a.appendChild(band);
    return a;
  }

  function cell(className, strong, rest) {
    const node = el('span', 'll-row-cell ' + className);
    if (strong) node.appendChild(el('strong', '', strong));
    if (rest) node.appendChild(document.createTextNode(rest));
    return node;
  }

  function row(item, options) {
    const o = options || {};
    const slot = o.slot || 'date';
    const thisYear = o.thisYear || new Date().getFullYear();
    const a = el('a', 'll-row');
    a.href = U.lectureUrl(item);
    a.style.setProperty('--ll-cat', 'var(--color-' + (item.category || 'academic') + ')');
    a.appendChild(slotNode(slotFor(item, slot, thisYear)));

    const img = el('img', 'll-row-picture');
    img.src = pictureFor(item);
    img.alt = '';
    img.loading = 'lazy';
    a.appendChild(img);

    const main = el('span', 'll-row-main');
    main.appendChild(el('span', 'll-row-label', categoryName(item.category)));
    main.appendChild(el('span', 'll-row-title', titleText(item)));
    if (item.speakers.length) main.appendChild(el('span', 'll-row-speakers', speakerLine(item)));
    a.appendChild(main);

    a.appendChild(cell('ll-row-cell--venue', item.venue, item.town && !item.venue.includes(item.town) ? item.town : ''));

    // The columns stay where they are whatever the order. A value that is in
    // the slot is not repeated: with the date in the slot, "when" is the time alone.
    const d = asDate(item.date);
    if (slot === 'date') a.appendChild(cell('ll-row-cell--when ll-row-cell--figure', item.time, ''));
    else a.appendChild(cell('ll-row-cell--when ll-row-cell--figure', d ? shortDate(d, thisYear) : '', item.time));
    const n = priceNumber(item.cost);
    a.appendChild(cell('ll-row-cell--price ll-row-cell--figure', slot === 'price' ? '' : (n === null ? item.cost : priceText(n)), ''));
    return a;
  }

  // ---------- the loop ----------

  // How many of a list's first lectures are tiles. A full row of tiles needs
  // enough lectures to fill it; a short list gets one lead, or rows alone.
  function tileCount(total, cards) {
    if (cards <= 0) return 0;
    if (total >= cards) return cards;
    return total >= 3 ? 1 : 0;
  }

  // Draws one page of a sorted list into the container.
  //   items       the lectures for this page, already sorted and simplified
  //   options     slot        which value is emphasised
  //               tiles       how many of the first items are tiles (0 for none)
  //               phoneTiles  how many of those stay tiles on a phone
  function render(container, items, options) {
    const o = options || {};
    const thisYear = Number(isoToday().slice(0, 4));
    const tiles = Math.min(o.tiles || 0, items.length);
    const phoneTiles = Math.min(tiles, o.phoneTiles == null ? tiles : o.phoneTiles);
    const base = { slot: o.slot || 'date', thisYear };

    container.textContent = '';
    if (tiles) {
      const grid = el('div', 'll-tiles');
      items.slice(0, tiles).forEach((item, i) => {
        const single = tiles === 1;
        const node = tile(item, Object.assign({ size: single ? 'lead' : 'standard', alone: single }, base));
        if (i >= phoneTiles) node.className += ' ll-wide-only';
        grid.appendChild(node);
      });
      container.appendChild(grid);
    }
    const rest = items.slice(tiles);
    if (rest.length || phoneTiles < tiles) {
      const list = el('div', 'll-rows');
      // On a phone the later tiles are drawn as rows instead, in the same order.
      items.slice(phoneTiles, tiles).forEach((item) => {
        const node = row(item, base);
        node.className += ' ll-phone-only';
        list.appendChild(node);
      });
      rest.forEach((item) => list.appendChild(row(item, base)));
      container.appendChild(list);
    }
  }

  window.__LLLIST__ = { SORTS, simplify, priceNumber, priceText, isoToday, tile, row, tileCount, render, el };
})();
