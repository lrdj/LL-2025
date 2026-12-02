#!/usr/bin/env node
/**
 * Generate the small files that the list pages read, so that no page has to
 * download lectures.json (32MB) to show a list.
 *
 * - lectures_list.json   every lecture, with only what the browse and search
 *                        pages show or search: title, date, category, synopsis,
 *                        keywords, speakers, venue and its city, and the facts
 *                        a list can be sorted by: start time, price as worded
 *                        and the day the lecture was added. No descriptions.
 * - home_lectures.json   the few lectures the home page highlights can pick
 *                        from: the three most recent for each day of the year,
 *                        the hand-picked ones in home_highlights.json, and the
 *                        latest few. The page applies the same rules as before
 *                        to this shorter list and arrives at the same picks.
 * - speakers_list.json   every speaker's name, for the speakers page.
 *
 * Reads assets/data/lectures.json, speakers.json and home_highlights.json.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(process.cwd(), 'assets', 'data');
const HOME_PER_DAY = 3;       // the home page shows at most three lectures for a week
const HOME_SYNOPSIS = 125;    // the home card shows the first 120 characters

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

function writeJson(name, data) {
  const file = path.join(DATA_DIR, name);
  const text = JSON.stringify(data);
  fs.writeFileSync(file, text);
  console.log(`[ok] ${name}: ${Array.isArray(data) ? data.length + ' records, ' : ''}${(text.length / 1024 / 1024).toFixed(2)}MB`);
}

// Leave out empty values so the files stay small.
function compact(record) {
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    if (value === null || value === undefined || value === '' || value === false) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

function speakerRef(s) {
  return s && s.uid ? { uid: s.uid, name: s.name } : { name: (s && s.name) || '', placeholder: true };
}

function listRecord(l) {
  const first = (l.dates && l.dates[0]) || {};
  const time = /^\d\d:\d\d/.test(first.time || '') ? first.time.slice(0, 5) : '';
  return compact({
    uid: l.uid,
    title: l.title,
    date: l.date,
    supercategory: l.supercategory,
    synopsis: l.synopsis,
    keywords: l.keywords,
    duration: l.duration,
    image_id: l.image_id,
    cancelled: l.cancelled === true,
    time: time === '00:00' ? '' : time,
    cost: first.ticket_cost == null ? '' : String(first.ticket_cost).trim(),
    added: (l.added || '').slice(0, 10),
    speakers: (l.speakers || []).map(speakerRef),
    venue: l.venue ? compact({ uid: l.venue.uid, name: l.venue.name, city: l.venue.city }) : null,
  });
}

function homeRecord(l) {
  const synopsis = l.synopsis && l.synopsis.length > HOME_SYNOPSIS ? l.synopsis.slice(0, HOME_SYNOPSIS) : l.synopsis;
  return compact({
    uid: l.uid,
    title: l.title,
    date: l.date,
    supercategory: l.supercategory,
    synopsis,
    image_id: l.image_id,
    cancelled: l.cancelled === true,
    speakers: (l.speakers || []).map((s) => ({ name: (s && s.name) || '' })),
  });
}

function dateParts(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? { y: +m[1], md: `${m[2]}-${m[3]}`, time: Date.UTC(+m[1], +m[2] - 1, +m[3]) } : null;
}

function homeSelection(lectures, highlights) {
  const keep = new Set();
  const dated = lectures.map((l, order) => ({ l, order, parts: dateParts(l.date) })).filter((x) => x.parts);

  // The most recent few for each day of the year. Ties keep file order, as the page's own sort does.
  const byDay = new Map();
  for (const item of dated) {
    if (!byDay.has(item.parts.md)) byDay.set(item.parts.md, []);
    byDay.get(item.parts.md).push(item);
  }
  for (const items of byDay.values()) {
    items.sort((a, b) => b.parts.y - a.parts.y || a.order - b.order);
    for (const item of items.slice(0, HOME_PER_DAY)) keep.add(item.l.uid);
  }

  // Fallbacks the page uses when nothing matches: the latest dated lectures, and the latest with an image.
  const latest = dated.slice().sort((a, b) => b.parts.time - a.parts.time || a.order - b.order);
  for (const item of latest.slice(0, HOME_PER_DAY)) keep.add(item.l.uid);
  const latestWithImage = latest.find((item) => item.l.image_id);
  if (latestWithImage) keep.add(latestWithImage.l.uid);
  if (lectures[0]) keep.add(lectures[0].uid);

  // Hand-picked lectures.
  const pick = (highlights && highlights.editors_pick) || {};
  for (const uid of [pick.uid, highlights && highlights.today, ...((highlights && highlights.this_week) || [])]) {
    if (uid) keep.add(uid);
  }

  // File order is kept so the page breaks ties exactly as it did with the full list.
  return lectures.filter((l) => keep.has(l.uid)).map(homeRecord);
}

function main() {
  const lectures = readJson('lectures.json');
  if (lectures.length && !lectures[0].uid) {
    console.error('[error] lectures have no uid. Run scripts/assign_uids.js first (npm run data:tidy).');
    process.exit(1);
  }
  writeJson('lectures_list.json', lectures.map(listRecord));

  const highlightsFile = path.join(DATA_DIR, 'home_highlights.json');
  const highlights = fs.existsSync(highlightsFile) ? readJson('home_highlights.json') : {};
  writeJson('home_lectures.json', homeSelection(lectures, highlights));

  const speakers = readJson('speakers.json');
  writeJson('speakers_list.json', speakers.map((s) => compact({ uid: s.uid, name: s.name, bio: s.bio })));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
