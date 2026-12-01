#!/usr/bin/env node
/**
 * Merge chunked JSON files into monolithic assets/data/*.json
 *
 * - Scans assets/data for files like lectures_#.json, speakers_#.json, institutions_#.json
 * - Concatenates their arrays and writes to the corresponding monolith file
 * - Leaves ordering as chunk index order; pages can sort client-side as needed
 * - Adds the records of other sources after the numbered chunks. These sit in
 *   files such as lectures_live.json, written by scripts/import_live_listings.js
 * - Brings the totals in summary.json into line with the combined files
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(process.cwd(), 'assets', 'data');
const EXTRA_CHUNKS = ['live'];

function readJson(file) {
  const raw = fs.readFileSync(file, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`Failed to parse JSON: ${file}: ${e.message}`);
  }
}

function writeJson(file, data) {
  // Minified to keep repo size reasonable
  fs.writeFileSync(file, JSON.stringify(data));
}

function mergePrefix(prefix) {
  const re = new RegExp(`^${prefix}_(\\d+)\\.json$`);
  const files = fs
    .readdirSync(DATA_DIR)
    .map((f) => ({ f, m: f.match(re) }))
    .filter(({ m }) => !!m)
    .map(({ f, m }) => ({ file: f, chunk: parseInt(m[1], 10) }))
    .sort((a, b) => a.chunk - b.chunk);

  if (files.length === 0) {
    console.log(`[warn] No chunks found for ${prefix}`);
    return { count: 0, records: [] };
  }

  const all = [];
  for (const { file, chunk } of files) {
    const fp = path.join(DATA_DIR, file);
    const arr = readJson(fp);
    if (!Array.isArray(arr)) {
      throw new Error(`Chunk is not an array: ${fp}`);
    }
    all.push(...arr);
  }

  // Records from other sources, kept apart from the numbered niminim chunks.
  let extra = 0;
  for (const name of EXTRA_CHUNKS) {
    const fp = path.join(DATA_DIR, `${prefix}_${name}.json`);
    if (!fs.existsSync(fp)) continue;
    const arr = readJson(fp);
    if (!Array.isArray(arr)) {
      throw new Error(`Chunk is not an array: ${fp}`);
    }
    all.push(...arr);
    extra += arr.length;
  }

  const outFile = path.join(DATA_DIR, `${prefix}.json`);
  writeJson(outFile, all);
  console.log(`[ok] ${prefix}: merged ${files.length} chunks${extra ? ` and ${extra} records from other sources` : ''} -> ${all.length} records -> ${path.relative(process.cwd(), outFile)}`);
  return { count: all.length, chunks: files.length, outFile, records: all };
}

// The home page shows these totals. Each is a plain count of the combined file.
function updateSummary(merged) {
  const file = path.join(DATA_DIR, 'summary.json');
  if (!fs.existsSync(file)) return;
  const summary = readJson(file);
  const before = JSON.stringify(summary);
  summary.total_lectures = merged.lectures.count;
  summary.total_speakers = merged.speakers.count;
  summary.total_institutions = merged.institutions.count;
  const byCategory = {};
  for (const key of Object.keys(summary.by_supercategory || {})) byCategory[key] = 0;
  for (const lecture of merged.lectures.records) {
    if (lecture.supercategory) byCategory[lecture.supercategory] = (byCategory[lecture.supercategory] || 0) + 1;
  }
  summary.by_supercategory = byCategory;
  if (JSON.stringify(summary) === before) return;
  writeJson(file, summary);
  console.log(`[ok] summary.json: ${summary.total_lectures} lectures, ${summary.total_speakers} speakers, ${summary.total_institutions} institutions`);
}

function main() {
  const prefixes = ['lectures', 'speakers', 'institutions'];
  const merged = {};
  for (const p of prefixes) {
    merged[p] = mergePrefix(p);
  }
  updateSummary(merged);
}

if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error(e.stack || e.message);
    process.exit(1);
  }
}

