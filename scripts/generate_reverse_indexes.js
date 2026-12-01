#!/usr/bin/env node
/**
 * Generate reverse index files listing the lectures for each topic, speaker
 * and institution. Lectures are named by UID (see scripts/assign_uids.js).
 *
 * - index_topic_lectures.json:       topic number    -> [lecture UIDs]
 * - index_speaker_lectures.json:     speaker UID     -> [lecture UIDs]
 * - index_institution_lectures.json: institution UID -> [lecture UIDs]
 *   (an institution's list covers lectures it hosted and lectures it organised)
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(process.cwd(), 'assets', 'data');
const LECTURES = path.join(DATA_DIR, 'lectures.json');

function readJson(file) {
  const raw = fs.readFileSync(file, 'utf8');
  return JSON.parse(raw);
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data));
}

function add(map, key, lectureUid) {
  const list = (map[key] ||= []);
  if (list[list.length - 1] !== lectureUid) list.push(lectureUid);
}

function main() {
  if (!fs.existsSync(LECTURES)) {
    console.error(`[error] Source not found: ${path.relative(process.cwd(), LECTURES)}`);
    process.exit(1);
  }
  const lectures = readJson(LECTURES);
  if (!Array.isArray(lectures)) {
    console.error('[error] lectures.json is not an array');
    process.exit(1);
  }
  if (lectures.length && !lectures[0].uid) {
    console.error('[error] lectures have no uid. Run scripts/assign_uids.js first (npm run data:tidy).');
    process.exit(1);
  }

  const topicMap = Object.create(null);
  const speakerMap = Object.create(null);
  const institutionMap = Object.create(null);

  for (const lec of lectures) {
    const lectureUid = lec && lec.uid;
    if (!lectureUid) continue;

    for (const t of lec.topics || []) {
      if (t && t.id != null) add(topicMap, String(t.id), lectureUid);
    }

    // Placeholder speakers have no uid and no page, so they are not indexed.
    for (const s of lec.speakers || []) {
      if (s && s.uid) add(speakerMap, s.uid, lectureUid);
    }

    for (const inst of [lec.venue, lec.organizer]) {
      if (inst && inst.uid) add(institutionMap, inst.uid, lectureUid);
    }
  }

  writeJson(path.join(DATA_DIR, 'index_topic_lectures.json'), topicMap);
  writeJson(path.join(DATA_DIR, 'index_speaker_lectures.json'), speakerMap);
  writeJson(path.join(DATA_DIR, 'index_institution_lectures.json'), institutionMap);

  console.log('[ok] index_topic_lectures.json:', Object.keys(topicMap).length, 'topics');
  console.log('[ok] index_speaker_lectures.json:', Object.keys(speakerMap).length, 'speakers');
  console.log('[ok] index_institution_lectures.json:', Object.keys(institutionMap).length, 'institutions');
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
