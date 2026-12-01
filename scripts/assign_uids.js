#!/usr/bin/env node
/**
 * Give every lecture, speaker and institution a unique identifier (UID) and
 * take the slugs out of the data.
 *
 * Why: slugs were made from titles and names, so they were not unique. 499
 * lectures and 963 speakers shared a slug with another record, and a link by
 * slug could only ever reach one of them. The original database never had
 * slugs; it identified records by number.
 *
 * The scheme is the one set out in
 * docs/system/post-niminim-UID-data-identification-strategy.md:
 *
 *   lec-nim-16341   lecture, niminim source, number 16341
 *   spk-nim-15758   speaker
 *   org-nim-704     institution (venue or organiser)
 *
 * A UID is worked out from the record's type and number, so rebuilding always
 * gives the same answer. Topics keep their plain numbers.
 *
 * What it changes in the data folder:
 *   - lectures_#.json, speakers_#.json, institutions_#.json
 *       each record gains "uid" and loses "slug"; so does each speaker, venue
 *       and organiser mentioned inside a lecture
 *   - lectures_index.json, speakers_index.json, institutions_index.json
 *       rebuilt as UID -> chunk number
 *   - legacy_slugs_lectures.json, legacy_slugs_speakers.json,
 *     legacy_slugs_institutions.json
 *       old slug -> UID, or a list of UIDs where several records shared the
 *       slug. Pages use these only when someone follows an old ?slug= link.
 *   - home_highlights.json
 *       hand-picked lectures are named by UID
 *
 * Run it after the other tidy steps; `npm run data:tidy` does this and then
 * rebuilds the combined files and indexes. Running it twice is safe: the
 * second run finds no slugs and leaves the legacy files as they are.
 *
 * Usage: node scripts/assign_uids.js [--dir path] [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const { DATA_DIR, DRY_RUN, readJson, writeJson, readChunks } = require('./apply_lecture_status.js');

const SOURCE_CODE = 'nim';
const PREFIX = { lectures: 'lec', speakers: 'spk', institutions: 'org' };

function uidFor(type, id) {
  return `${PREFIX[type]}-${SOURCE_CODE}-${id}`;
}

// Put uid first and drop slug, keeping every other field in its order.
function withUid(record, type) {
  if (!record || record.id == null) return record;
  const { slug, uid, ...rest } = record;
  return { uid: uidFor(type, record.id), ...rest };
}

function convertLecture(lecture) {
  const out = withUid(lecture, 'lectures');
  if (Array.isArray(out.speakers)) out.speakers = out.speakers.map((s) => withUid(s, 'speakers'));
  if (out.venue) out.venue = withUid(out.venue, 'institutions');
  if (out.organizer) out.organizer = withUid(out.organizer, 'institutions');
  if (Array.isArray(out.dates)) {
    out.dates = out.dates.map((instance) => {
      const copy = { ...instance };
      if (copy.venue) copy.venue = withUid(copy.venue, 'institutions');
      if (copy.organizer) copy.organizer = withUid(copy.organizer, 'institutions');
      return copy;
    });
  }
  return out;
}

function main() {
  const report = [];
  const legacy = {};

  for (const type of ['lectures', 'speakers', 'institutions']) {
    const chunks = readChunks(type);

    // Old slug -> UIDs, from records that still carry a slug.
    const bySlug = new Map();
    for (const chunk of chunks) {
      for (const record of chunk.records) {
        if (!record.slug || record.id == null) continue;
        if (!bySlug.has(record.slug)) bySlug.set(record.slug, []);
        bySlug.get(record.slug).push(uidFor(type, record.id));
      }
    }
    const legacyFile = path.join(DATA_DIR, `legacy_slugs_${type}.json`);
    if (bySlug.size) {
      const lookup = {};
      let shared = 0;
      for (const [slug, uids] of bySlug) {
        lookup[slug] = uids.length === 1 ? uids[0] : uids;
        if (uids.length > 1) shared++;
      }
      writeJson(legacyFile, lookup);
      legacy[type] = lookup;
      report.push(`${type}: ${bySlug.size} old slugs recorded, ${shared} of them shared by more than one record`);
    } else if (fs.existsSync(legacyFile)) {
      legacy[type] = readJson(legacyFile);
    }

    // Records and the UID -> chunk index.
    const index = {};
    let changed = 0;
    for (const chunk of chunks) {
      const before = JSON.stringify(chunk.records);
      chunk.records = chunk.records.map((record) => (type === 'lectures' ? convertLecture(record) : withUid(record, type)));
      for (const record of chunk.records) index[record.uid] = chunk.number;
      if (JSON.stringify(chunk.records) !== before) { changed++; writeJson(chunk.file, chunk.records); }
    }
    writeJson(path.join(DATA_DIR, `${type}_index.json`), index);
    report.push(`${type}: ${Object.keys(index).length} records indexed by UID, ${changed} chunk files rewritten`);
  }

  // Hand-picked homepage lectures: slugs become UIDs.
  const highlightsFile = path.join(DATA_DIR, 'home_highlights.json');
  if (fs.existsSync(highlightsFile)) {
    const highlights = readJson(highlightsFile);
    const lookup = legacy.lectures || {};
    const dropped = [];
    const toUid = (value) => {
      if (!value) return null;
      if (/^lec-/.test(value)) return value;
      const found = lookup[value];
      const uid = Array.isArray(found) ? found[0] : found;
      if (!uid) { dropped.push(value); return null; }
      return uid;
    };
    const next = { ...highlights };
    if (highlights.editors_pick) {
      const { slug, uid, ...rest } = highlights.editors_pick;
      next.editors_pick = { uid: toUid(uid || slug), ...rest };
    }
    if ('today' in highlights) next.today = toUid(highlights.today);
    if (Array.isArray(highlights.this_week)) next.this_week = highlights.this_week.map(toUid).filter(Boolean);
    if (JSON.stringify(next) !== JSON.stringify(highlights)) writeJson(highlightsFile, next);
    if (dropped.length) report.push(`home_highlights.json: dropped ${dropped.length} pick(s) no longer in the archive (${dropped.join(', ')})`);
  }

  const label = DRY_RUN ? '[dry run]' : '[ok]';
  for (const line of report) console.log(`${label} ${line}`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
