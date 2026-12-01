#!/usr/bin/env node
/**
 * Take placeholder speakers out of the speaker records.
 *
 * Some speaker records are not a person. They are stand-ins ("TBC", "n/a"),
 * descriptions ("Museum curatorial staff") or markers left by the original
 * team when someone asked to be removed and the record could not be deleted
 * ("delete me"). Each had its own speaker page and appeared in the speakers
 * list.
 *
 * Rule (agreed 1 December 2026): these get no speaker page and no link. The
 * wording stays on the lecture as plain text.
 *
 * What it changes in the data folder:
 *   - speakers_#.json      removes the placeholder records
 *   - lectures_#.json      a placeholder in a lecture's speakers list becomes
 *                          { "name": "...", "placeholder": true } with no
 *                          number or slug, so nothing can link to it
 *   - speakers_index.json  drops entries that no longer point at a record
 *   - summary.json         corrects the speaker total
 *
 * The names are listed in scripts/placeholder-speakers.json. Only an exact
 * match counts, so a real person whose record includes a word such as
 * "curator" is left alone.
 *
 * Run `npm run speakers:placeholders`, which follows this script with
 * merge_data.js and the generate scripts. Running it twice is safe.
 *
 * Usage: node scripts/apply_placeholder_speakers.js [--dir path] [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const { DATA_DIR, DRY_RUN, readJson, writeJson, readChunks, rebuildIndex } = require('./apply_lecture_status.js');

const LIST_FILE = path.join(process.cwd(), 'scripts', 'placeholder-speakers.json');

function normalise(name) {
  return String(name || '').toLowerCase().replace(/&amp;/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
}

function main() {
  const list = readJson(LIST_FILE);
  const placeholders = new Set([...(list.unknown || []), ...(list.descriptions || [])].map(normalise));
  // A record whose name is empty once punctuation is removed is also a placeholder.
  const isPlaceholder = (name) => { const n = normalise(name); return n === '' || placeholders.has(n); };

  const speakerChunks = readChunks('speakers');
  const removedIds = new Set();
  const tally = new Map();
  for (const chunk of speakerChunks) {
    const before = chunk.records.length;
    chunk.records = chunk.records.filter((speaker) => {
      if (!isPlaceholder(speaker.name)) return true;
      removedIds.add(speaker.id);
      const key = normalise(speaker.name) || '(empty)';
      tally.set(key, (tally.get(key) || 0) + 1);
      return false;
    });
    if (chunk.records.length !== before) writeJson(chunk.file, chunk.records);
  }

  const lectureChunks = readChunks('lectures');
  let links = 0;
  let lecturesTouched = 0;
  for (const chunk of lectureChunks) {
    let chunkChanged = false;
    for (const lecture of chunk.records) {
      if (!Array.isArray(lecture.speakers)) continue;
      let lectureChanged = false;
      lecture.speakers = lecture.speakers.map((speaker) => {
        if (!speaker) return speaker;
        if (speaker.placeholder === true) { links++; return speaker; }
        if (!removedIds.has(speaker.id) && !isPlaceholder(speaker.name)) return speaker;
        links++;
        lectureChanged = true;
        return { name: String(speaker.name || '').trim(), placeholder: true };
      }).filter((speaker) => !(speaker && speaker.placeholder && speaker.name === ''));
      if (lectureChanged) { lecturesTouched++; chunkChanged = true; }
    }
    if (chunkChanged) writeJson(chunk.file, chunk.records);
  }

  const index = rebuildIndex('speakers', speakerChunks);

  const summaryFile = path.join(DATA_DIR, 'summary.json');
  if (fs.existsSync(summaryFile)) {
    const summary = readJson(summaryFile);
    summary.total_speakers = speakerChunks.reduce((n, c) => n + c.records.length, 0);
    writeJson(summaryFile, summary);
  }

  const label = DRY_RUN ? '[dry run] would have' : '[ok]';
  console.log(`${label} removed ${removedIds.size} placeholder speaker records under ${tally.size} different names`);
  console.log(`${label} changed ${lecturesTouched} lectures; ${links} placeholder mentions are now plain text`);
  if (index) console.log(`${label} speakers_index.json: ${index.before} -> ${index.after} entries`);
  const unused = [...placeholders].filter((n) => !tally.has(n));
  if (removedIds.size && unused.length) console.log(`[info] ${unused.length} listed names matched no record`);
  if (process.argv.includes('--list')) {
    for (const [name, count] of [...tally.entries()].sort((a, b) => b[1] - a[1])) console.log(String(count).padStart(5), name);
  }
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
