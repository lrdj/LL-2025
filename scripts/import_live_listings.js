#!/usr/bin/env node
/**
 * Bring current lecture listings into the published data.
 *
 * Source: data/sources/live-listings/*.md, one file per organiser. The format
 * is set out in docs/design/live-listings-scrape-brief.md. In short, each
 * lecture is a "## Title" heading, a fenced yaml block of facts, a summary,
 * then **Speakers** and **Details** lists. Lines starting "CHECK:" are notes
 * for the editor and are never published.
 *
 * This is the "adapter" for the live-listings source described in
 * docs/system/post-niminim-UID-data-identification-strategy.md.
 *
 * What it writes in assets/data:
 *   - lectures_live.json, speakers_live.json, institutions_live.json
 *       the records from this source, in the same shape as the niminim ones.
 *       The name does not end in a number, so the tidy scripts leave these
 *       files alone.
 *   - lectures_index.json, speakers_index.json, institutions_index.json
 *       gains an entry "<uid>": "live" for each record, so a page can find it.
 * and in data/sources/live-listings:
 *   - ids.json   the number given to each lecture, new speaker and new venue.
 *
 * Identifiers: a lecture is recognised by its source_url. The first time one
 * is seen it is given the next number, and its UID is lec-liv-<number>. The
 * number is saved in ids.json and never changes or gets reused, even if the
 * lecture's title or date changes or the lecture is later dropped. New
 * speakers (spk-liv-<number>) and new venues (org-liv-<number>) are numbered
 * the same way. A speaker is recognised by name, a venue by name and town.
 *
 * An organiser the archive does not hold is written with "uid: null", its name
 * and its town, at the top of the file and in each lecture. It is numbered like
 * a new venue (org-liv-<number>) and takes its web address from "website".
 * Such a file is named org-new-<short-name>.md.
 *
 * It does not rebuild the combined files or the derived indexes. Run
 * `npm run live:import`, which follows this script with merge_data.js and the
 * generate scripts. To take every live listing back out, run
 * `npm run live:remove`.
 *
 * Nothing is written if any file has an error. Running it twice is safe.
 *
 * Usage: node scripts/import_live_listings.js [--dir path] [--dry-run] [--remove]
 */

const fs = require('fs');
const path = require('path');
const { DATA_DIR, DRY_RUN, readJson, writeJson, readChunks } = require('./apply_lecture_status.js');

const ROOT = process.cwd();
const SOURCE_ID = 'live-listings';
const SOURCE_DIR = path.join(ROOT, 'data', 'sources', SOURCE_ID);
const SOURCES_FILE = path.join(ROOT, 'data', 'sources.json');
const IDS_FILE = path.join(SOURCE_DIR, 'ids.json');
const CHUNK = 'live';
const TYPES = ['lectures', 'speakers', 'institutions'];
const REMOVE = process.argv.includes('--remove');

// ------------------------------------------------------------------ yaml
// A reader for the small part of YAML these files use, and nothing more:
//   key: plain text, "quoted text", a number, true, false or null
//   key: [a, "b", c]
//   key: { a: 1, b: "two" }
//   key:
//   - { a: 1 }
//   - plain text
// Anything else is reported as an error, so a file is never half understood.

function parseScalar(text) {
  const t = text.trim();
  if (t === '' || t === 'null' || t === '~') return null;
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^-?\d+$/.test(t)) return parseInt(t, 10);
  if (t[0] === '"') {
    try { return JSON.parse(t); } catch (e) { throw new Error(`badly quoted text: ${t}`); }
  }
  if (t[0] === "'") {
    if (t.length < 2 || t[t.length - 1] !== "'") throw new Error(`badly quoted text: ${t}`);
    return t.slice(1, -1).replace(/''/g, "'");
  }
  return t;
}

// Reads one value written on a single line, starting at text[pos].
function parseFlow(text, pos) {
  const skip = () => { while (text[pos] === ' ') pos++; };
  skip();
  if (text[pos] === '[') {
    pos++;
    const list = [];
    for (;;) {
      skip();
      if (text[pos] === ']') { pos++; break; }
      const item = parseFlow(text, pos);
      list.push(item.value);
      pos = item.pos;
      skip();
      if (text[pos] === ',') pos++;
      else if (text[pos] !== ']') throw new Error(`expected "," or "]" in: ${text}`);
    }
    return { value: list, pos };
  }
  if (text[pos] === '{') {
    pos++;
    const map = {};
    for (;;) {
      skip();
      if (text[pos] === '}') { pos++; break; }
      const colon = text.indexOf(':', pos);
      if (colon < 0) throw new Error(`expected "key: value" in: ${text}`);
      const key = text.slice(pos, colon).trim();
      if (!/^[a-z_]+$/.test(key)) throw new Error(`unexpected key "${key}" in: ${text}`);
      const item = parseFlow(text, colon + 1);
      map[key] = item.value;
      pos = item.pos;
      skip();
      if (text[pos] === ',') pos++;
      else if (text[pos] !== '}') throw new Error(`expected "," or "}" in: ${text}`);
    }
    return { value: map, pos };
  }
  if (text[pos] === '"' || text[pos] === "'") {
    const quote = text[pos];
    let end = pos + 1;
    while (end < text.length) {
      if (quote === '"' && text[end] === '\\') { end += 2; continue; }
      if (text[end] === quote) {
        if (quote === "'" && text[end + 1] === "'") { end += 2; continue; }
        break;
      }
      end++;
    }
    if (end >= text.length) throw new Error(`unclosed quote in: ${text}`);
    return { value: parseScalar(text.slice(pos, end + 1)), pos: end + 1 };
  }
  let end = pos;
  while (end < text.length && !',]}'.includes(text[end])) end++;
  return { value: parseScalar(text.slice(pos, end)), pos: end };
}

function parseValue(text) {
  const t = text.trim();
  if (t[0] === '[' || t[0] === '{') {
    const item = parseFlow(t, 0);
    if (t.slice(item.pos).trim() !== '') throw new Error(`unexpected text after value: ${t}`);
    return item.value;
  }
  return parseScalar(t);
}

function parseYaml(text) {
  const out = {};
  let listKey = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (line === '') continue;
    if (line.startsWith('- ')) {
      if (!listKey) throw new Error(`list item with no key above it: ${line}`);
      out[listKey].push(parseValue(line.slice(2)));
      continue;
    }
    const match = /^([a-z_]+):(?: (.*))?$/.exec(line);
    if (!match) throw new Error(`cannot read line: ${line}`);
    const [, key, rest] = match;
    if (key in out) throw new Error(`"${key}" appears twice`);
    if (rest === undefined || rest.trim() === '') { out[key] = []; listKey = key; }
    else { out[key] = parseValue(rest); listKey = null; }
  }
  return out;
}

// -------------------------------------------------------------- markdown

function listItems(block) {
  return (block || '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
}

// One organiser file -> { file, front, lectures: [{ heading, facts, body, speakerNotes, details, checks }] }
function parseFile(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error('no frontmatter block at the top');
  const front = parseYaml(match[1]);
  const sections = match[2].split(/^## /m);
  if (sections[0].trim() !== '') throw new Error('text found before the first "## " heading');

  const lectures = sections.slice(1).map((section) => {
    const newline = section.indexOf('\n');
    const heading = section.slice(0, newline < 0 ? undefined : newline).trim();
    try {
      const rest = newline < 0 ? '' : section.slice(newline + 1);
      const block = /```yaml\n([\s\S]*?)\n```/.exec(rest);
      if (!block) throw new Error('no fenced yaml block');
      const facts = parseYaml(block[1]);
      const after = rest.slice(block.index + block[0].length);

      const checks = [];
      const kept = [];
      for (const line of after.split('\n')) {
        if (/^CHECK:/.test(line.trim())) checks.push(line.trim().replace(/^CHECK:\s*/, ''));
        else kept.push(line);
      }
      const prose = kept.join('\n');
      const speakersAt = prose.indexOf('**Speakers**');
      const detailsAt = prose.indexOf('**Details**');
      if (speakersAt < 0) throw new Error('no **Speakers** list');
      if (detailsAt < speakersAt) throw new Error('no **Details** list after **Speakers**');

      const speakerNotes = {};
      for (const item of listItems(prose.slice(speakersAt, detailsAt))) {
        const colon = item.indexOf(': ');
        speakerNotes[colon < 0 ? item : item.slice(0, colon)] = colon < 0 ? '' : item.slice(colon + 2).trim();
      }
      return {
        heading,
        facts,
        body: prose.slice(0, speakersAt).trim(),
        speakerNotes,
        details: listItems(prose.slice(detailsAt)),
        checks,
      };
    } catch (e) {
      throw new Error(`"${heading}": ${e.message}`);
    }
  });
  return { file, front, lectures };
}

// ------------------------------------------------------------ validation

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const WEB = /^https?:\/\/[^\s"'<>]+$/;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

function realDate(text) {
  if (typeof text !== 'string' || !DATE.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

// Every performance of a lecture, earliest first: [{ date, time }]
function performances(facts, problem) {
  let list;
  if (Array.isArray(facts.dates) && facts.dates.length) {
    if (facts.date != null || facts.time != null) problem('give either "date" and "time" or a "dates" list, not both');
    list = facts.dates;
  } else {
    list = [{ date: facts.date, time: facts.time }];
  }
  const out = [];
  for (const item of list) {
    if (!item || !realDate(item.date)) { problem(`date is not a real date in the form 2026-12-31: ${JSON.stringify(item && item.date)}`); continue; }
    if (item.time != null && !TIME.test(item.time)) { problem(`time is not in the form "18:30": ${JSON.stringify(item.time)}`); continue; }
    out.push({ date: item.date, time: item.time || null });
  }
  return out.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}

// ------------------------------------------------------------------ main

function nextNumber(map) {
  return Object.values(map).reduce((max, n) => Math.max(max, n), 0) + 1;
}

function numberFor(map, key) {
  if (!(key in map)) map[key] = nextNumber(map);
  return map[key];
}

function setIndexEntries(type, records) {
  const file = path.join(DATA_DIR, `${type}_index.json`);
  const index = fs.existsSync(file) ? readJson(file) : {};
  for (const [uid, chunk] of Object.entries(index)) if (chunk === CHUNK) delete index[uid];
  for (const record of records) index[record.uid] = CHUNK;
  writeJson(file, index);
}

function writeLiveFiles(recordsByType) {
  for (const type of TYPES) {
    const records = recordsByType[type] || [];
    const file = path.join(DATA_DIR, `${type}_${CHUNK}.json`);
    if (records.length) writeJson(file, records);
    else if (fs.existsSync(file) && !DRY_RUN) fs.unlinkSync(file);
    setIndexEntries(type, records);
  }
}

function main() {
  const label = DRY_RUN ? '[dry run]' : '[ok]';

  if (REMOVE) {
    writeLiveFiles({});
    console.log(`${label} live listings taken out of assets/data. Now run: node scripts/merge_data.js && npm run generate:data`);
    return;
  }

  const source = readJson(SOURCES_FILE).find((s) => s.id === SOURCE_ID);
  if (!source || !/^[a-z0-9]+$/.test(source.code || '')) throw new Error(`data/sources.json has no usable entry for "${SOURCE_ID}"`);
  const uid = (prefix, number) => `${prefix}-${source.code}-${number}`;

  // What the archive already holds, to check references against.
  const institutions = new Map();
  for (const chunk of readChunks('institutions')) for (const i of chunk.records) institutions.set(i.uid, i);
  const speakers = new Map();
  for (const chunk of readChunks('speakers')) for (const s of chunk.records) speakers.set(s.uid, s);
  const topics = readJson(path.join(DATA_DIR, 'topics.json'));
  const topicsByPath = new Map();
  for (const t of topics) { if (!topicsByPath.has(t.path)) topicsByPath.set(t.path, []); topicsByPath.get(t.path).push(t); }
  const topicsById = new Map(topics.map((t) => [t.id, t]));
  const categories = new Set(readJson(path.join(DATA_DIR, 'supercategories.json')).map((c) => c.slug));

  const ids = fs.existsSync(IDS_FILE) ? readJson(IDS_FILE) : {};
  for (const type of TYPES) ids[type] = ids[type] || {};

  const errors = [];
  const warnings = [];
  const lectureRecords = [];
  const newSpeakers = new Map();      // uid -> record
  const newInstitutions = new Map();  // uid -> record
  const seenUrls = new Map();
  const perFile = [];
  let heldBack = 0;
  let checkCount = 0;

  const files = fs.existsSync(SOURCE_DIR)
    ? fs.readdirSync(SOURCE_DIR).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md').sort()
    : [];

  for (const name of files) {
    let parsed;
    try { parsed = parseFile(path.join(SOURCE_DIR, name)); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
    const { front } = parsed;
    const fileProblem = (text) => errors.push(`${name}: ${text}`);

    // The organiser is either a record in the archive or, with "uid: null", one new to it.
    const institutionKey = (ref) => `${ref.name} | ${ref.city || ''}`;
    const newOrganiser = !!(front.organizer && front.organizer.uid == null && front.organizer.name);
    const organiser = front.organizer && institutions.get(front.organizer.uid);
    if (!organiser && !newOrganiser) fileProblem(`organizer ${JSON.stringify(front.organizer && front.organizer.uid)} is not an institution in the archive`);
    if (newOrganiser && name.startsWith('org-nim-')) fileProblem('the file is named for an organiser in the archive but the organizer has no uid');
    const ownKey = newOrganiser ? institutionKey(front.organizer) : null;
    const ownWebsite = WEB.test(front.website || '') ? front.website : '';
    if (!realDate(front.retrieved)) fileProblem('"retrieved" is not a date in the form 2026-12-31');
    if (front.lecture_count !== parsed.lectures.length) fileProblem(`lecture_count says ${front.lecture_count} but the file holds ${parsed.lectures.length} lectures`);

    // A venue or organiser as it is copied into a lecture.
    const institutionRef = (ref, what, problem) => {
      if (!ref || !ref.name) { problem(`${what} has no name`); return null; }
      if (/[<>]/.test(ref.name)) problem(`${what} name contains < or >`);
      if (ref.uid) {
        const found = institutions.get(ref.uid);
        if (!found) { problem(`${what} ${ref.uid} is not an institution in the archive`); return null; }
        const out = { uid: found.uid, id: found.id, name: found.name };
        if (what === 'venue') { out.city = found.city || ''; out.postcode = found.postcode || ''; }
        return out;
      }
      // Recognised by name and town together, since names such as "Horse & Groom" recur.
      const key = institutionKey(ref);
      const number = numberFor(ids.institutions, key);
      const record = newInstitutions.get(uid('org', number)) || {
        uid: uid('org', number), source: SOURCE_ID, source_id: number,
        name: ref.name, url: '', city: ref.city || '', postcode: '', county: '', country: 'United Kingdom',
      };
      // A new organiser's record carries the web address given at the top of its file.
      if (key === ownKey && ownWebsite) record.url = ownWebsite;
      newInstitutions.set(record.uid, record);
      return { uid: record.uid, name: record.name, city: record.city, postcode: '' };
    };

    let published = 0;
    for (const lecture of parsed.lectures) {
      const { facts } = lecture;
      const problem = (text) => errors.push(`${name}: "${lecture.heading}": ${text}`);
      checkCount += lecture.checks.length;

      if (facts.title !== lecture.heading) problem('the heading and the title differ');
      if (!WEB.test(facts.source_url || '')) { problem('source_url is missing or is not a web address'); continue; }
      if (seenUrls.has(facts.source_url)) problem(`source_url is also used by "${seenUrls.get(facts.source_url)}"`);
      seenUrls.set(facts.source_url, lecture.heading);
      if (!categories.has(facts.supercategory)) problem(`supercategory "${facts.supercategory}" is not one of the site's categories`);
      if (facts.duration != null && !(Number.isInteger(facts.duration) && facts.duration > 0)) problem('duration must be a number of minutes or null');
      if (facts.ticket_cost != null && /[<>]/.test(String(facts.ticket_cost))) problem('ticket_cost contains < or >');
      if (!lecture.body) problem('no summary');
      for (const text of [lecture.body, ...lecture.details, ...Object.values(lecture.speakerNotes)]) {
        if (EMAIL.test(text)) problem(`contains an email address; contact details are not published: ${text.slice(0, 60)}`);
      }
      const when = performances(facts, problem);
      const organiserRef = institutionRef(facts.organizer, 'organizer', problem);
      if (organiser && facts.organizer && facts.organizer.uid !== organiser.uid) problem('organizer differs from the organiser named at the top of the file');
      if (newOrganiser && facts.organizer && (facts.organizer.uid != null || institutionKey(facts.organizer) !== ownKey)) problem('organizer differs from the organiser named at the top of the file (name and city must match exactly)');
      const venueRef = institutionRef(facts.venue, 'venue', problem);

      // The number is given even to a lecture that is held back, so that it keeps
      // the same identifier if it is published later.
      const number = numberFor(ids.lectures, facts.source_url);

      const speakerRefs = [];
      for (const s of facts.speakers || []) {
        if (!s || !s.name) { problem('a speaker has no name'); continue; }
        if (/[<>]/.test(s.name)) problem(`speaker name contains < or >: ${s.name}`);
        if (!(s.name in lecture.speakerNotes)) problem(`speaker "${s.name}" is not in the **Speakers** list`);
        if (s.uid) {
          if (!speakers.has(s.uid)) problem(`speaker ${s.uid} is not in the archive`);
          speakerRefs.push({ uid: s.uid, name: s.name });
          continue;
        }
        const speakerNumber = numberFor(ids.speakers, s.name);
        const speakerUid = uid('spk', speakerNumber);
        if (!newSpeakers.has(speakerUid)) {
          newSpeakers.set(speakerUid, {
            uid: speakerUid, source: SOURCE_ID, source_id: speakerNumber,
            name: s.name, title: '', firstname: '', lastname: '', bio: '', url: '',
            _described: null,
          });
        }
        // The description comes from the speaker's earliest published lecture.
        const record = newSpeakers.get(speakerUid);
        const note = lecture.speakerNotes[s.name] || '';
        if (facts.publish !== false && note && when[0] && (!record._described || when[0].date < record._described)) {
          record.bio = note;
          record._described = when[0].date;
        }
        record._used = record._used || facts.publish !== false;
        speakerRefs.push({ uid: speakerUid, name: s.name });
      }
      for (const listed of Object.keys(lecture.speakerNotes)) {
        if (!(facts.speakers || []).some((s) => s && s.name === listed)) problem(`"${listed}" is in the **Speakers** list but not in the yaml block`);
      }

      const topicRefs = [];
      for (const t of facts.topics || []) {
        const found = typeof t === 'number' ? [topicsById.get(t)].filter(Boolean) : (topicsByPath.get(t) || []);
        if (found.length === 0) problem(`topic ${JSON.stringify(t)} is not in topics.json`);
        else if (found.length > 1) problem(`topic path ${t} is used by ${found.length} topics; give its number instead (${found.map((x) => x.id).join(' or ')})`);
        else topicRefs.push({ id: found[0].id, name: found[0].name, path: found[0].path });
      }

      if (facts.publish === false) { heldBack++; continue; }
      if (topicRefs.length === 0) warnings.push(`${name}: "${lecture.heading}" has no topics, so it will not appear on any topic page`);
      if (!when.length || !organiserRef || !venueRef) continue;

      const record = {
        uid: uid('lec', number),
        source: SOURCE_ID,
        source_id: number,
        title: facts.title,
        synopsis: facts.synopsis || '',
        keywords: Array.isArray(facts.keywords) ? facts.keywords.join(', ') : (facts.keywords || ''),
        body: lecture.body,
        additional_info: lecture.details.length ? lecture.details.map((d) => `- ${d}`).join('\n') : null,
        duration: facts.duration == null ? null : facts.duration,
        image_id: null,
        added: `${front.retrieved}T00:00:00`,
        speakers: speakerRefs,
        topics: topicRefs,
        supercategory: facts.supercategory,
        venue: venueRef,
        organizer: organiserRef,
        date: when[0].date,
        dates: when.map((w) => ({
          from_date: w.date,
          to_date: w.date,
          time: w.time ? `${w.time}:00` : '00:00:00',
          ticket_cost: facts.ticket_cost == null ? null : String(facts.ticket_cost),
          members_only: facts.members_only === true ? 'Yes' : 'No',
          venue: venueRef,
          organizer: organiserRef,
        })),
        source_url: facts.source_url,
        source_retrieved: front.retrieved,
      };
      if (facts.cancelled === true) record.cancelled = true;
      lectureRecords.push(record);
      published++;
    }
    perFile.push(`${name}: ${published} of ${parsed.lectures.length} lectures (coverage: ${front.coverage || 'not stated'})`);
  }

  if (errors.length) {
    console.error(`[error] ${errors.length} problem(s) in data/sources/${SOURCE_ID}; nothing was written:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  lectureRecords.sort((a, b) => a.date.localeCompare(b.date) || a.source_id - b.source_id);
  // Speakers and venues that only a held-back lecture uses get no page.
  const usedInstitutions = new Set(lectureRecords.flatMap((l) => [l.venue.uid, l.organizer.uid]));
  const speakerRecords = [...newSpeakers.values()].filter((s) => s._used)
    .map(({ _described, _used, ...rest }) => rest).sort((a, b) => a.source_id - b.source_id);
  const institutionRecords = [...newInstitutions.values()].filter((i) => usedInstitutions.has(i.uid))
    .sort((a, b) => a.source_id - b.source_id);

  writeLiveFiles({ lectures: lectureRecords, speakers: speakerRecords, institutions: institutionRecords });
  if (!DRY_RUN) fs.writeFileSync(IDS_FILE, JSON.stringify(ids, null, 2) + '\n');

  for (const line of perFile) console.log(`${label} ${line}`);
  console.log(`${label} ${lectureRecords.length} lectures, ${speakerRecords.length} new speakers and ${institutionRecords.length} new venues or organisers written as "${CHUNK}" files`);
  if (heldBack) console.log(`${label} ${heldBack} lecture(s) held back with "publish: false"`);
  if (checkCount) console.log(`${label} ${checkCount} CHECK note(s) in the source files; they are not published`);
  for (const w of warnings) console.log(`[warn] ${w}`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}

module.exports = { parseYaml, parseFile };
