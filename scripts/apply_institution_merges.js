#!/usr/bin/env node
/**
 * Apply scripts/institution-merges.json: fold duplicate institution records
 * into the record that is kept.
 *
 * What it changes in the data folder:
 *   - lectures_#.json        a venue or organiser that pointed at a duplicate
 *                            points at the kept record
 *   - institutions_#.json    duplicates are removed. Where the kept record has
 *                            an empty field (website, address, county) and a
 *                            duplicate has it, the kept record takes it. A
 *                            shortened postcode is replaced by a duplicate's
 *                            full one. Only published fields are used.
 *   - institutions_index.json  duplicates dropped
 *   - merged_institutions.json duplicate UID -> kept UID, so an old address
 *                              for a duplicate opens the kept record
 *   - summary.json           corrects the institution total
 *
 * Runs after assign_uids.js, because the merge file names records by UID.
 * `npm run data:tidy` runs it in order. Running it twice is safe.
 *
 * Usage: node scripts/apply_institution_merges.js [--dir path] [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const { DATA_DIR, DRY_RUN, readJson, writeJson, readChunks, rebuildIndex } = require('./apply_lecture_status.js');

const MERGES_FILE = path.join(process.cwd(), 'scripts', 'institution-merges.json');
const FILLABLE = ['url', 'address1', 'address2', 'city', 'county', 'country', 'telephone'];
const isFullPostcode = (value) => /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
const isEmpty = (value) => value == null || String(value).trim() === '';

function main() {
  if (!fs.existsSync(MERGES_FILE)) { console.log('[info] no scripts/institution-merges.json; nothing to do'); return; }
  const raw = readJson(MERGES_FILE).merges || {};

  // Follow chains (A -> B, B -> C) to the record finally kept.
  const target = (uid) => {
    const seen = new Set();
    while (raw[uid] && !seen.has(uid)) { seen.add(uid); uid = raw[uid]; }
    return uid;
  };
  const merges = {};
  for (const from of Object.keys(raw)) { const to = target(from); if (to !== from) merges[from] = to; }

  const chunks = readChunks('institutions');
  const byUid = new Map();
  for (const chunk of chunks) for (const inst of chunk.records) byUid.set(inst.uid, inst);

  // A merge whose kept record is not in the data cannot be applied.
  const skipped = Object.entries(merges).filter(([, to]) => !byUid.has(to));
  for (const [from] of skipped) delete merges[from];

  // Fill gaps in kept records from their duplicates, then drop the duplicates.
  let filled = 0;
  let removed = 0;
  const changedChunks = new Set();
  const chunkOf = new Map();
  for (const chunk of chunks) for (const inst of chunk.records) chunkOf.set(inst.uid, chunk);
  for (const [from, to] of Object.entries(merges)) {
    const duplicate = byUid.get(from);
    const kept = byUid.get(to);
    if (!duplicate) continue;
    for (const field of FILLABLE) {
      if (isEmpty(kept[field]) && !isEmpty(duplicate[field])) { kept[field] = duplicate[field]; filled++; changedChunks.add(chunkOf.get(to)); }
    }
    if (!isFullPostcode(kept.postcode) && isFullPostcode(duplicate.postcode)) { kept.postcode = duplicate.postcode; filled++; changedChunks.add(chunkOf.get(to)); }
  }
  for (const chunk of chunks) {
    const before = chunk.records.length;
    chunk.records = chunk.records.filter((inst) => !merges[inst.uid]);
    if (chunk.records.length !== before) { removed += before - chunk.records.length; changedChunks.add(chunk); }
  }
  for (const chunk of changedChunks) writeJson(chunk.file, chunk.records);

  // Point lectures at the kept record. The small copy inside the lecture keeps
  // the fields it had, with the kept record's values.
  const replacement = (ref) => {
    const kept = byUid.get(merges[ref.uid]);
    const out = {};
    for (const key of Object.keys(ref)) out[key] = key in kept ? kept[key] : ref[key];
    return out;
  };
  // Copies of a kept record inside lectures are refreshed too, so a filled-in postcode shows.
  const refreshed = new Set(Object.values(merges));
  const refresh = (ref) => {
    const kept = byUid.get(ref.uid);
    let changed = false;
    for (const key of Object.keys(ref)) if (key in kept && ref[key] !== kept[key]) { ref[key] = kept[key]; changed = true; }
    return changed;
  };
  let lecturesChanged = 0;
  for (const chunk of readChunks('lectures')) {
    let chunkChanged = false;
    for (const lecture of chunk.records) {
      let changed = false;
      const fix = (holder, key) => {
        const ref = holder[key];
        if (!ref || !ref.uid) return;
        if (merges[ref.uid]) { holder[key] = replacement(ref); changed = true; }
        else if (refreshed.has(ref.uid) && refresh(ref)) changed = true;
      };
      fix(lecture, 'venue'); fix(lecture, 'organizer');
      for (const instance of lecture.dates || []) { fix(instance, 'venue'); fix(instance, 'organizer'); }
      if (changed) { lecturesChanged++; chunkChanged = true; }
    }
    if (chunkChanged) writeJson(chunk.file, chunk.records);
  }

  const index = rebuildIndex('institutions', chunks);
  writeJson(path.join(DATA_DIR, 'merged_institutions.json'), merges);

  const summaryFile = path.join(DATA_DIR, 'summary.json');
  if (fs.existsSync(summaryFile)) {
    const summary = readJson(summaryFile);
    summary.total_institutions = chunks.reduce((n, c) => n + c.records.length, 0);
    writeJson(summaryFile, summary);
  }

  const label = DRY_RUN ? '[dry run] would have' : '[ok]';
  console.log(`${label} removed ${removed} duplicate institutions; ${chunks.reduce((n, c) => n + c.records.length, 0)} remain`);
  console.log(`${label} changed ${lecturesChanged} lectures and filled ${filled} empty fields on kept records`);
  if (index) console.log(`${label} institutions_index.json: ${index.before} -> ${index.after} entries`);
  if (skipped.length) console.log(`[warn] ${skipped.length} merge(s) skipped because the record to keep is not in the data: ${skipped.map(([f, t]) => `${f} -> ${t}`).join(', ')}`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
