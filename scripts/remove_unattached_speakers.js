#!/usr/bin/env node
/**
 * Remove speaker records that no lecture refers to.
 *
 * Rule (agreed 1 December 2026): a speaker with no lecture gets no page.
 *
 * Why they exist: the original system created a speaker record when an
 * organiser typed a name, and almost never deleted one. A record was left
 * behind when its lecture was deleted, when the speaker was taken off a
 * lecture, or when the name was typed in a second time. The original database
 * holds no lecture for any of them, so there is nothing to attach them to.
 * Some will be people who were taken off a listing at their own request.
 *
 * What it changes in the data folder:
 *   - speakers_#.json      removes speakers no lecture refers to
 *   - speakers_index.json  drops entries that no longer point at a record
 *   - summary.json         corrects the speaker total
 *
 * Run it after apply_lecture_status.js and apply_placeholder_speakers.js,
 * since both can leave a speaker with no lecture. `npm run data:tidy` runs
 * all three in order and then rebuilds the combined files and indexes.
 * Running it twice is safe.
 *
 * Usage: node scripts/remove_unattached_speakers.js [--dir path] [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const { DATA_DIR, DRY_RUN, readJson, writeJson, readChunks, rebuildIndex } = require('./apply_lecture_status.js');

function main() {
  const attached = new Set();
  for (const chunk of readChunks('lectures')) {
    for (const lecture of chunk.records) {
      for (const speaker of lecture.speakers || []) {
        if (speaker && speaker.id != null) attached.add(speaker.id);
      }
    }
  }

  const speakerChunks = readChunks('speakers');
  let removed = 0;
  for (const chunk of speakerChunks) {
    const before = chunk.records.length;
    chunk.records = chunk.records.filter((speaker) => attached.has(speaker.id));
    if (chunk.records.length !== before) { removed += before - chunk.records.length; writeJson(chunk.file, chunk.records); }
  }

  const index = rebuildIndex('speakers', speakerChunks);
  const remaining = speakerChunks.reduce((n, c) => n + c.records.length, 0);

  const summaryFile = path.join(DATA_DIR, 'summary.json');
  if (fs.existsSync(summaryFile)) {
    const summary = readJson(summaryFile);
    summary.total_speakers = remaining;
    writeJson(summaryFile, summary);
  }

  const label = DRY_RUN ? '[dry run] would have' : '[ok]';
  console.log(`${label} removed ${removed} speakers with no lecture; ${remaining} remain`);
  if (index) console.log(`${label} speakers_index.json: ${index.before} -> ${index.after} entries`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
