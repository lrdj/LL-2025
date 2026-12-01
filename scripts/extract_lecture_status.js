#!/usr/bin/env node
/**
 * Read each lecture's publication status from the original MySQL dump and
 * write scripts/lecture-status.json.
 *
 * Why: the export that produced assets/data took every row of the `lecture`
 * table. The live site only showed lectures a moderator had published.
 *
 *   lecturestatus 1  unsubmitted: created by an organiser, not published
 *   lecturestatus 4  rejected: sent back by a moderator
 *   lecturestatus 6  published
 *   cancelled 1      the organiser or venue cancelled it
 *
 * The output holds lecture numbers only. It contains no personal data and is
 * safe to keep in the repository. The dump itself is not: it stays in
 * _mysql-archive/, which git ignores.
 *
 * Usage: node scripts/extract_lecture_status.js [path-to-dump]
 * No MySQL server is needed. The dump is read as text.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const DUMP = process.argv[2] || path.join(process.cwd(), '_mysql-archive', 'backup.mysql');
const OUTPUT = path.join(process.cwd(), 'scripts', 'lecture-status.json');
const DATABASE = 'lecturelist';
const TABLE = 'lecture';

const STATUS_UNSUBMITTED = 1;
const STATUS_REJECTED = 4;
const STATUS_PUBLISHED = 6;

// Parse the "(…),(…),(…)" part of one INSERT statement into rows of values.
function parseRows(line, start) {
  const rows = [];
  let i = start;
  const n = line.length;
  while (i < n) {
    if (line[i] !== '(') { i++; continue; }
    i++;
    const row = [];
    for (;;) {
      if (line[i] === "'") {
        let text = '';
        i++;
        for (;;) {
          const c = line[i];
          if (c === '\\') { text += line[i + 1]; i += 2; }
          else if (c === "'") { i++; break; }
          else { text += c; i++; }
        }
        row.push(text);
      } else {
        let j = i;
        while (line[j] !== ',' && line[j] !== ')') j++;
        const token = line.slice(i, j);
        row.push(token === 'NULL' ? null : (token !== '' && !isNaN(token) ? Number(token) : token));
        i = j;
      }
      if (line[i] === ',') { i++; continue; }
      if (line[i] === ')') { i++; break; }
    }
    rows.push(row);
  }
  return rows;
}

async function readTable(file, database, table) {
  const columns = [];
  const rows = [];
  let inDatabase = false;
  let inCreate = false;
  const insertPrefix = 'INSERT INTO `' + table + '` VALUES ';
  const lines = readline.createInterface({
    input: fs.createReadStream(file, { encoding: 'utf8', highWaterMark: 1 << 24 }),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    if (line.startsWith('USE `')) { inDatabase = line === 'USE `' + database + '`;'; continue; }
    if (!inDatabase) continue;
    if (line.startsWith('CREATE TABLE `' + table + '`')) { inCreate = true; continue; }
    if (inCreate) {
      const column = line.match(/^  `(\w+)` /);
      if (column) columns.push(column[1]);
      else if (line.startsWith(')')) inCreate = false;
      continue;
    }
    if (line.startsWith(insertPrefix)) {
      for (const row of parseRows(line, insertPrefix.length)) rows.push(row);
    }
  }
  return rows.map((row) => Object.fromEntries(columns.map((name, i) => [name, row[i]])));
}

async function main() {
  if (!fs.existsSync(DUMP)) {
    console.error(`[error] Dump not found: ${DUMP}`);
    process.exit(1);
  }
  const lectures = await readTable(DUMP, DATABASE, TABLE);
  if (lectures.length === 0) {
    console.error(`[error] No rows found for ${DATABASE}.${TABLE}`);
    process.exit(1);
  }

  const unsubmitted = [];
  const rejected = [];
  const cancelled = [];
  const unknown = [];
  let published = 0;

  for (const lecture of lectures) {
    const id = lecture.lectureuid;
    if (lecture.lecturestatus === STATUS_PUBLISHED) {
      published++;
      if (lecture.cancelled) cancelled.push(id);
    } else if (lecture.lecturestatus === STATUS_UNSUBMITTED) {
      unsubmitted.push(id);
    } else if (lecture.lecturestatus === STATUS_REJECTED) {
      rejected.push(id);
    } else {
      unknown.push(id);
    }
  }

  if (unknown.length) {
    console.error(`[error] ${unknown.length} lectures have a status this script does not know. Nothing written.`);
    process.exit(1);
  }

  const byNumber = (a, b) => a - b;
  const output = {
    note: 'Made by scripts/extract_lecture_status.js from the lecture table of the original database. Lecture numbers only. Unsubmitted and rejected lectures were never public and are left out of the archive. Cancelled lists published lectures that were cancelled; they stay in the archive, marked as cancelled.',
    counts: {
      lectures: lectures.length,
      published,
      published_and_cancelled: cancelled.length,
      unsubmitted: unsubmitted.length,
      rejected: rejected.length,
    },
    unsubmitted: unsubmitted.sort(byNumber),
    rejected: rejected.sort(byNumber),
    cancelled: cancelled.sort(byNumber),
  };

  fs.writeFileSync(OUTPUT, JSON.stringify(output, null, 1) + '\n');
  console.log(`[ok] ${path.relative(process.cwd(), OUTPUT)}`);
  console.log(output.counts);
}

module.exports = { readTable };

if (require.main === module) {
  main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
}
