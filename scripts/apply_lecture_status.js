#!/usr/bin/env node
/**
 * Apply each lecture's original publication status to the chunked data files.
 *
 * Rule (agreed 1 December 2026):
 *   - unsubmitted and rejected lectures were never public: they are removed
 *   - published lectures that were cancelled stay, with "cancelled": true
 *
 * What it changes in the data folder:
 *   - lectures_#.json      removes lectures; adds the cancelled flag
 *   - speakers_#.json      removes speakers who appear only on removed lectures
 *   - institutions_#.json  removes institutions used only by removed lectures
 *   - *_index.json         drops entries that no longer point at a record
 *   - summary.json         corrects the totals
 *
 * It does not rebuild the combined files or the derived indexes. Run
 * `npm run status:apply`, which follows this script with merge_data.js and
 * the generate scripts.
 *
 * Inputs:
 *   scripts/lecture-status.json            made by extract_lecture_status.js
 *   scripts/lecture-status-overrides.json  optional; "reinstate" lists lecture
 *                                          numbers to keep despite their status
 *
 * Running it twice is safe: the second run finds nothing to remove.
 *
 * To reinstate a lecture that has already been removed, add its number to the
 * overrides file and run this script against data that still contains it (the
 * offline master, after redaction), not against assets/data.
 *
 * Usage: node scripts/apply_lecture_status.js [--dir path] [--dry-run]
 */

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const dirArg = args.indexOf('--dir');
const DATA_DIR = dirArg >= 0 ? path.resolve(args[dirArg + 1]) : path.join(process.cwd(), 'assets', 'data');
const STATUS_FILE = path.join(process.cwd(), 'scripts', 'lecture-status.json');
const OVERRIDES_FILE = path.join(process.cwd(), 'scripts', 'lecture-status-overrides.json');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, data) {
  if (DRY_RUN) return;
  fs.writeFileSync(file, JSON.stringify(data));
}

// Chunk files for one record type, in chunk order: [{ number, file, records }]
function readChunks(prefix) {
  const pattern = new RegExp(`^${prefix}_(\\d+)\\.json$`);
  return fs
    .readdirSync(DATA_DIR)
    .map((name) => ({ name, match: name.match(pattern) }))
    .filter(({ match }) => !!match)
    .map(({ name, match }) => ({ number: parseInt(match[1], 10), file: path.join(DATA_DIR, name) }))
    .sort((a, b) => a.number - b.number)
    .map((chunk) => ({ ...chunk, records: readJson(chunk.file) }));
}

// Every institution a lecture refers to, as venue or organiser, at either level.
function institutionIds(lecture) {
  const ids = [];
  const add = (inst) => { if (inst && inst.id != null) ids.push(inst.id); };
  add(lecture.venue);
  add(lecture.organizer);
  for (const instance of lecture.dates || []) { add(instance.venue); add(instance.organizer); }
  return ids;
}

function speakerIds(lecture) {
  return (lecture.speakers || []).map((s) => s && s.id).filter((id) => id != null);
}

// The index maps a record's key to its chunk number. The key is the UID, or
// the slug in data that has not yet been through assign_uids.js.
// Keep an entry only if its chunk still holds a record with that key. If the
// record it pointed at has gone but another record shares the key, point at
// that one instead.
function rebuildIndex(prefix, chunks) {
  const file = path.join(DATA_DIR, `${prefix}_index.json`);
  if (!fs.existsSync(file)) return null;
  const oldIndex = readJson(file);
  const chunksBySlug = new Map();
  for (const chunk of chunks) {
    for (const record of chunk.records) {
      const key = record.uid || record.slug;
      if (!chunksBySlug.has(key)) chunksBySlug.set(key, []);
      chunksBySlug.get(key).push(chunk.number);
    }
  }
  const newIndex = {};
  for (const [slug, chunkNumber] of Object.entries(oldIndex)) {
    const holders = chunksBySlug.get(slug);
    if (!holders) continue;
    newIndex[slug] = holders.includes(chunkNumber) ? chunkNumber : holders[0];
  }
  writeJson(file, newIndex);
  return { before: Object.keys(oldIndex).length, after: Object.keys(newIndex).length };
}

function main() {
  if (!fs.existsSync(STATUS_FILE)) {
    console.error(`[error] ${path.relative(process.cwd(), STATUS_FILE)} not found. Run scripts/extract_lecture_status.js first.`);
    process.exit(1);
  }
  const status = readJson(STATUS_FILE);
  const overrides = fs.existsSync(OVERRIDES_FILE) ? readJson(OVERRIDES_FILE) : {};
  const reinstate = new Set(overrides.reinstate || []);

  const remove = new Set([...status.unsubmitted, ...status.rejected].filter((id) => !reinstate.has(id)));
  const cancelled = new Set(status.cancelled);

  // Lectures
  const lectureChunks = readChunks('lectures');
  const removedLectures = [];
  const kept = [];
  let flagged = 0;
  for (const chunk of lectureChunks) {
    const before = chunk.records.length;
    chunk.records = chunk.records.filter((lecture) => {
      if (remove.has(lecture.id)) { removedLectures.push(lecture); return false; }
      return true;
    });
    let changed = chunk.records.length !== before;
    for (const lecture of chunk.records) {
      kept.push(lecture);
      if (cancelled.has(lecture.id)) {
        flagged++;
        if (lecture.cancelled !== true) { lecture.cancelled = true; changed = true; }
      }
    }
    if (changed) writeJson(chunk.file, chunk.records);
  }

  // Speakers and institutions that only the removed lectures used
  const keptSpeakers = new Set(kept.flatMap(speakerIds));
  const keptInstitutions = new Set(kept.flatMap(institutionIds));
  const dropSpeakers = new Set(removedLectures.flatMap(speakerIds).filter((id) => !keptSpeakers.has(id)));
  const dropInstitutions = new Set(removedLectures.flatMap(institutionIds).filter((id) => !keptInstitutions.has(id)));

  const speakerChunks = readChunks('speakers');
  let removedSpeakers = 0;
  for (const chunk of speakerChunks) {
    const before = chunk.records.length;
    chunk.records = chunk.records.filter((speaker) => !dropSpeakers.has(speaker.id));
    if (chunk.records.length !== before) { removedSpeakers += before - chunk.records.length; writeJson(chunk.file, chunk.records); }
  }

  const institutionChunks = readChunks('institutions');
  let removedInstitutions = 0;
  for (const chunk of institutionChunks) {
    const before = chunk.records.length;
    chunk.records = chunk.records.filter((inst) => !dropInstitutions.has(inst.id));
    if (chunk.records.length !== before) { removedInstitutions += before - chunk.records.length; writeJson(chunk.file, chunk.records); }
  }

  // Indexes
  const indexes = {
    lectures: rebuildIndex('lectures', lectureChunks),
    speakers: rebuildIndex('speakers', speakerChunks),
    institutions: rebuildIndex('institutions', institutionChunks),
  };

  // Summary totals
  const summaryFile = path.join(DATA_DIR, 'summary.json');
  if (fs.existsSync(summaryFile)) {
    const summary = readJson(summaryFile);
    summary.total_lectures = kept.length;
    summary.total_speakers = speakerChunks.reduce((n, c) => n + c.records.length, 0);
    summary.total_institutions = institutionChunks.reduce((n, c) => n + c.records.length, 0);
    const bySupercategory = {};
    for (const lecture of kept) {
      if (lecture.supercategory) bySupercategory[lecture.supercategory] = (bySupercategory[lecture.supercategory] || 0) + 1;
    }
    summary.by_supercategory = bySupercategory;
    writeJson(summaryFile, summary);
  }

  // Hand-picked homepage lectures that have now gone
  const highlightsFile = path.join(DATA_DIR, 'home_highlights.json');
  const lostHighlights = [];
  if (fs.existsSync(highlightsFile)) {
    const highlights = readJson(highlightsFile);
    const keptKeys = new Set(kept.flatMap((l) => [l.uid, l.slug]).filter(Boolean));
    const pick = highlights.editors_pick || {};
    const picked = [pick.uid || pick.slug, highlights.today, ...(highlights.this_week || [])];
    for (const key of picked) if (key && !keptKeys.has(key)) lostHighlights.push(key);
  }

  const label = DRY_RUN ? '[dry run] would have' : '[ok]';
  console.log(`${label} removed ${removedLectures.length} lectures; ${kept.length} remain, ${flagged} marked cancelled`);
  console.log(`${label} removed ${removedSpeakers} speakers and ${removedInstitutions} institutions used only by those lectures`);
  for (const [name, counts] of Object.entries(indexes)) {
    if (counts) console.log(`${label} ${name}_index.json: ${counts.before} -> ${counts.after} entries`);
  }
  if (reinstate.size) console.log(`[info] ${reinstate.size} lecture(s) listed for reinstatement in the overrides file`);
  if (lostHighlights.length) console.log(`[warn] home_highlights.json names lectures that are no longer in the archive: ${lostHighlights.join(', ')}`);
  if (!DRY_RUN) console.log('[next] run merge_data.js and the generate scripts (npm run status:apply does this)');
}

module.exports = { DATA_DIR, DRY_RUN, readJson, writeJson, readChunks, rebuildIndex };

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
