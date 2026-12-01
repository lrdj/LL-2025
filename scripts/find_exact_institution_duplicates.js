#!/usr/bin/env node
/**
 * Find institutions that are certainly the same place and record them in
 * scripts/institution-merges.json.
 *
 * "Certainly the same" means the same name and the same full postcode. Names
 * are compared in lower case with punctuation, a leading "The" and "Ltd"
 * ignored. Nothing looser is matched here; near-matches need a person to
 * decide and can be added to the file by hand.
 *
 * Why duplicates exist: the original site gave each organiser their own list
 * of venues and of organising institutions, entered on separate forms. A
 * place used by several organisers, or by one organiser as both venue and
 * organiser, was entered more than once.
 *
 * The postcodes come from the original database, because the published data
 * shortens the postcode of anything not clearly public premises. Only record
 * identifiers are written to the merge file, so nothing that was redacted is
 * published by it.
 *
 * In each group the record with the most lectures is kept. A tie goes to the
 * lowest number.
 *
 * This script only adds to the merge file. It never removes a line, so merges
 * added by hand, and merges already applied, are safe. To undo a merge, delete
 * its line and rebuild the published data from the offline master.
 *
 * Usage: node scripts/find_exact_institution_duplicates.js [path-to-dump]
 */

const fs = require('fs');
const path = require('path');
const { readTable } = require('./extract_lecture_status.js');

const DUMP = process.argv[2] || path.join(process.cwd(), '_mysql-archive', 'backup.mysql');
const DATA_DIR = path.join(process.cwd(), 'assets', 'data');
const MERGES_FILE = path.join(process.cwd(), 'scripts', 'institution-merges.json');

const uid = (id) => `org-nim-${id}`;
const postcodeKey = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const isFullPostcode = (key) => /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(key);
const nameKey = (value) => String(value || '').toLowerCase()
  .replace(/&amp;|&/g, ' and ')
  .replace(/^\s*the\s+/, '')
  .replace(/\b(ltd|limited|plc)\b/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

async function main() {
  if (!fs.existsSync(DUMP)) { console.error(`[error] Dump not found: ${DUMP}`); process.exit(1); }
  const original = await readTable(DUMP, 'lecturelist', 'institution');
  const published = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'institutions.json'), 'utf8'));
  const lectureIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'index_institution_lectures.json'), 'utf8'));

  const file = fs.existsSync(MERGES_FILE) ? JSON.parse(fs.readFileSync(MERGES_FILE, 'utf8')) : {};
  const merges = file.merges || {};
  const lectures = (id) => (lectureIndex[uid(id)] || []).length;

  // Only institutions that are in the published archive, or already merged into one that is.
  const publishedIds = new Set(published.map((i) => i.id));
  const groups = new Map();
  for (const row of original) {
    const id = row.institutionuid;
    if (!publishedIds.has(id) && !merges[uid(id)]) continue;
    const name = nameKey(row.institution);
    const postcode = postcodeKey(row.postcode);
    if (!name || !isFullPostcode(postcode)) continue;
    const key = `${name}|${postcode}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(id);
  }

  let added = 0;
  let groupCount = 0;
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    // Keep whatever an earlier run or a person already chose for this group.
    const live = ids.filter((id) => !merges[uid(id)]);
    if (live.length < 2) continue;
    groupCount++;
    live.sort((a, b) => lectures(b) - lectures(a) || a - b);
    const kept = live[0];
    for (const id of live.slice(1)) { merges[uid(id)] = uid(kept); added++; }
  }

  const sorted = Object.fromEntries(Object.entries(merges).sort((a, b) => Number(a[0].split('-')[2]) - Number(b[0].split('-')[2])));
  const output = {
    note: 'Each line says: the institution on the left is the same place as the one on the right, which is kept. Applied by scripts/apply_institution_merges.js. Lines found automatically have the same name and the same full postcode (scripts/find_exact_institution_duplicates.js). Lines may be added by hand. Identifiers only; no addresses.',
    merges: sorted,
  };
  fs.writeFileSync(MERGES_FILE, JSON.stringify(output, null, 1) + '\n');
  console.log(`[ok] ${added} merges added from ${groupCount} groups; ${Object.keys(sorted).length} in ${path.relative(process.cwd(), MERGES_FILE)}`);
}

main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
