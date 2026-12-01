#!/usr/bin/env node
/**
 * Apply hand-made corrections to institution records.
 *
 * Why: the archive's records are as the original service left them, and some
 * facts have since changed. An organiser's website moves; the address on file
 * goes dead. The correction is written down once, in
 * scripts/institution-corrections.json, and this script applies it. If the
 * published data is ever rebuilt from the offline master, running
 * `npm run data:tidy` puts the corrections back.
 *
 * scripts/institution-corrections.json maps an institution's UID to the new
 * values:
 *
 *   "org-nim-331": {
 *     "url": "https://example.org/",   the corrected value, or "" to take the
 *                                      address away when it now leads
 *                                      somewhere unrelated
 *     "checked": "2026-12-01",         the day the new value was checked
 *     "note": "why it changed"         for people; not published
 *   }
 *
 * Only the fields named in CORRECTABLE below can be changed this way. A
 * corrected record gains "revised", set to the "checked" date. This is for
 * corrections, not removals: anything taken out for privacy or after a
 * complaint has to come out of the data itself. See
 * docs/system/complaints-and-redaction.md.
 *
 * What it changes in the data folder:
 *   - institutions_#.json   the corrected records
 *
 * It does not rebuild the combined files. Run `npm run institutions:correct`,
 * which follows this script with merge_data.js and the generate scripts.
 * Running it twice is safe.
 *
 * Usage: node scripts/apply_institution_corrections.js [--dir path] [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const { DRY_RUN, readJson, writeJson, readChunks } = require('./apply_lecture_status.js');

const CORRECTIONS_FILE = path.join(process.cwd(), 'scripts', 'institution-corrections.json');
const CORRECTABLE = ['url'];
const WEB = /^https?:\/\/[^\s"'<>]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function main() {
  if (!fs.existsSync(CORRECTIONS_FILE)) { console.log('[ok] no institution-corrections.json; nothing to do'); return; }
  const corrections = readJson(CORRECTIONS_FILE);

  for (const [uid, entry] of Object.entries(corrections)) {
    if (!DATE.test(entry.checked || '')) throw new Error(`${uid}: "checked" must be a date in the form 2026-12-31`);
    if ('url' in entry && entry.url !== '' && !WEB.test(entry.url)) throw new Error(`${uid}: "url" is neither a web address nor empty`);
    if (!CORRECTABLE.some((field) => field in entry)) throw new Error(`${uid}: no correctable field given (${CORRECTABLE.join(', ')})`);
  }

  const found = new Set();
  let changed = 0;
  for (const chunk of readChunks('institutions')) {
    let chunkChanged = false;
    for (const record of chunk.records) {
      const entry = corrections[record.uid];
      if (!entry) continue;
      found.add(record.uid);
      let recordChanged = false;
      for (const field of CORRECTABLE) {
        if (field in entry && record[field] !== entry[field]) { record[field] = entry[field]; recordChanged = true; }
      }
      if (record.revised !== entry.checked) { record.revised = entry.checked; recordChanged = true; }
      if (recordChanged) { changed++; chunkChanged = true; }
    }
    if (chunkChanged) writeJson(chunk.file, chunk.records);
  }

  const missing = Object.keys(corrections).filter((uid) => !found.has(uid));
  const label = DRY_RUN ? '[dry run] would have' : '[ok]';
  console.log(`${label} corrected ${changed} institution record(s); ${found.size - changed} already correct`);
  if (missing.length) console.log(`[warn] ${missing.length} correction(s) name an institution that is not in the data: ${missing.join(', ')}`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
