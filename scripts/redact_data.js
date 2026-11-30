#!/usr/bin/env node
/**
 * Redact personal contact details from the archive data.
 *
 * Reads every file in assets/data and writes a redacted copy to _redacted/data.
 * The input folder is never changed.
 *
 * What it does (see docs/system/complaints-and-redaction.md):
 *  1. Lecture instances: removes ticket_info, members_info and additional_info.
 *  2. Institutions: removes telephone from all. Keeps the street address and
 *     full postcode only where the record is clearly public premises.
 *     Everything else keeps name, city, website and the first half of the postcode.
 *  3. Institutions not used by any lecture are left out.
 *  4. Text fields: email addresses and phone numbers are replaced with a marker.
 *  5. Website fields that hold an email address or phone number are emptied.
 *  6. Names are never changed.
 *
 * Usage:
 *   node scripts/redact_data.js
 *   node scripts/redact_data.js --in assets/data --out _redacted/data --private _private/review
 *
 * Outputs:
 *   _redacted/data/         redacted copy of the data (safe to publish once checked)
 *   _redacted/report.md     counts only, no personal data
 *   _private/review/        review lists that DO contain personal data. Never commit.
 */

const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------- settings

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

const ROOT = process.cwd();
const IN_DIR = path.resolve(ROOT, arg('in', 'assets/data'));
const OUT_DIR = path.resolve(ROOT, arg('out', '_redacted/data'));
const PRIVATE_DIR = path.resolve(ROOT, arg('private', '_private/review'));
const REPORT_FILE = path.join(path.dirname(OUT_DIR), 'report.md');
const OVERRIDES_FILE = path.join(ROOT, 'scripts', 'redaction-overrides.json');

const MARKER = '[contact details removed]';

// Fields removed from every lecture instance (an entry in a lecture's "dates" list).
const INSTANCE_FIELDS_REMOVED = ['ticket_info', 'members_info', 'additional_info'];

// Text fields that are searched for email addresses and phone numbers.
const TEXT_FIELDS = new Set([
  'title', 'synopsis', 'body', 'keywords', 'additional_info', 'ticket_cost',
  'name', 'firstname', 'lastname', 'bio', 'description', 'blurb',
  'address1', 'address2', 'city', 'county', 'country',
]);

// Words in an institution's name that mean its address is public premises.
// Words such as "society", "group" or "festival" are deliberately absent:
// those bodies often gave a committee member's home address.
const PREMISES_WORDS = new RegExp(
  '\\b(' + [
    'universit\\w*', 'college', 'school', 'academy', 'campus', 'institut\\w*',
    'librar\\w*', 'museum', 'galler\\w*', 'theatre', 'theater', 'cinema',
    'church', 'cathedral', 'chapel', 'abbey', 'minster', 'synagogue', 'mosque',
    'temple', 'meeting house', 'hall', 'centre', 'center', 'hotel', 'hospital',
    'bookshop', 'bookstore', 'waterstones?', 'blackwells?', 'foyles',
    'observatory', 'planetarium', 'palace', 'castle', 'royal',
    'caf[eé]', 'restaurant', 'books', 'zoo', 'collection', 'guildhall', 'town hall',
    'st\\.? [a-z]+', 'saint [a-z]+', // churches named after saints
  ].join('|') + ')\\b',
  'i'
);

// Website addresses that only public bodies have.
const PUBLIC_DOMAINS = /\.(ac\.uk|gov\.uk|nhs\.uk|sch\.uk|parliament\.uk|museum|edu)(\/|:|$)/i;

// A venue used by at least this many different organisers is shared premises.
const SHARED_VENUE_ORGANISERS = 3;

// Cautious venues with at least this many lectures go on the review short list.
const SHORTLIST_MIN_LECTURES = 10;

// ---------------------------------------------------------------- patterns

const EMAIL = /(?:mailto:)?[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const EMAIL_SPELT_OUT =
  /[A-Za-z0-9._%+-]+\s*(?:\[at\]|\(at\))\s*[A-Za-z0-9-]+(?:\s*(?:\.|\[dot\]|\(dot\))\s*[A-Za-z0-9-]+)+/gi;

// UK numbers (made-up examples): 020 7946 0123, 01632 960123, (0113) 496 0123,
// +44 (0)20 7946 0123, 44 (0)20 7946 0123
const PHONE_UK =
  /(?<![\w.\/-])(?:(?:\+|00)44[\s.-]?(?:\(0\)[\s.-]?)?\(?\d{2,4}\)?|44[\s.-]?\(0\)[\s.-]?\d{2,4}|\(?0\d{2,4}\)?)(?:[\s.-]{0,3}\d{1,8}){1,5}(?:\/\d{3,4})?(?![\w\/-])/g;
// A number that follows a word such as "tel" or "call", whatever its spacing or length.
const PHONE_AFTER_WORD =
  /(\b(?:tel(?:ephone)?|phone|phoning|call|ring|mob(?:ile)?|fax|text relay)\s*(?:no\.?|number)?\s*[:.]?\s*(?:on\s+)?)(\(?\+?\d[\d\s()./-]{7,24}\d)/gi;
// Other international numbers, such as a French one in the form +33 followed by nine digits
const PHONE_INTL = /(?<![\w.\/-])\+\d{1,3}(?:[\s.-]?\(?\d{1,5}\)?){2,6}(?![\w\/-])/g;

const UK_POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/i;
const UK_OUTWARD = /^[A-Z]{1,2}\d[A-Z\d]?$/i;
const MOBILE = /(?<!\d)(?:\+44\s?\(?0?\)?\s?|0)7\d{3}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/;

function digitsOf(s) {
  return s.replace(/\D/g, '');
}

function isUkPhone(candidate) {
  let d = digitsOf(candidate);
  if (/^\s*((\+|00)44|44[\s.-]?\(0\))/.test(candidate)) {
    d = d.replace(/^(00)?44/, '');
    if (!d.startsWith('0')) d = '0' + d;
  }
  // Drop a trailing "/1234" extension before counting.
  const main = digitsOf(candidate.replace(/\/\d{3,4}\s*$/, ''));
  if (main !== digitsOf(candidate)) d = d.slice(0, d.length - (digitsOf(candidate).length - main.length));
  return d.startsWith('0') && (d.length === 10 || d.length === 11);
}

function isIntlPhone(candidate) {
  const d = digitsOf(candidate);
  return d.length >= 9 && d.length <= 14;
}

const counts = {};
function count(key, n = 1) {
  counts[key] = (counts[key] || 0) + n;
}

const scrubSamples = [];

/** Replace email addresses and phone numbers in a piece of text. */
function scrub(text, field) {
  if (typeof text !== 'string' || text === '') return text;
  let out = text;
  let emails = 0;
  let phones = 0;

  out = out.replace(EMAIL, () => { emails++; return MARKER; });
  out = out.replace(EMAIL_SPELT_OUT, () => { emails++; return MARKER; });
  out = out.replace(PHONE_UK, (m) => {
    if (!isUkPhone(m)) return m;
    phones++;
    return MARKER;
  });
  out = out.replace(PHONE_INTL, (m) => {
    if (!isIntlPhone(m)) return m;
    phones++;
    return MARKER;
  });
  out = out.replace(PHONE_AFTER_WORD, (m, lead, number) => {
    const d = digitsOf(number).length;
    if (d < 9 || d > 17) return m;
    phones++;
    return lead + MARKER;
  });

  if (emails || phones) {
    count(`text scrubbed: ${field} (fields changed)`);
    if (emails) count('email addresses replaced in text', emails);
    if (phones) count('phone numbers replaced in text', phones);
    if (scrubSamples.length < 400) scrubSamples.push({ field, before: text, after: out });
  }
  return out;
}

function holdsContactDetail(text) {
  if (typeof text !== 'string') return false;
  EMAIL.lastIndex = 0;
  if (EMAIL.test(text)) return true;
  const m = text.match(PHONE_UK);
  return !!(m && m.some(isUkPhone));
}

// ---------------------------------------------------------------- helpers

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`Failed to parse JSON: ${file}: ${e.message}`);
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
}

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function csvCell(v) {
  // Line breaks inside a cell are flattened so each record stays on one row.
  const s = v == null ? '' : String(v).replace(/\s+/g, ' ').trim();
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** First half of a UK postcode. Returns null when it cannot be worked out. */
function outwardPostcode(postcode) {
  if (typeof postcode !== 'string') return null;
  const p = postcode.trim();
  const full = p.match(UK_POSTCODE);
  if (full) return full[1].toUpperCase();
  if (UK_OUTWARD.test(p)) return p.toUpperCase();
  return null;
}

// ---------------------------------------------------------------- classify institutions

function classifyInstitutions(institutions, lectures, overrides) {
  const venueUse = new Map();      // institution id -> number of instances held there
  const organiserUse = new Map();  // institution id -> number of instances organised
  const organisersAtVenue = new Map(); // venue id -> Set of organiser ids

  function note(venue, organiser) {
    if (venue && venue.id != null) {
      venueUse.set(venue.id, (venueUse.get(venue.id) || 0) + 1);
      if (organiser && organiser.id != null) {
        if (!organisersAtVenue.has(venue.id)) organisersAtVenue.set(venue.id, new Set());
        organisersAtVenue.get(venue.id).add(organiser.id);
      }
    }
    if (organiser && organiser.id != null) {
      organiserUse.set(organiser.id, (organiserUse.get(organiser.id) || 0) + 1);
    }
  }

  for (const lecture of lectures) {
    const instances = Array.isArray(lecture.dates) ? lecture.dates : [];
    if (instances.length === 0) note(lecture.venue, lecture.organizer);
    for (const instance of instances) note(instance.venue, instance.organizer);
    // The top-level copies can name a record the instances do not.
    if (lecture.venue && !venueUse.has(lecture.venue.id)) note(lecture.venue, lecture.organizer);
    if (lecture.organizer && !organiserUse.has(lecture.organizer.id)) note(null, lecture.organizer);
  }

  const forcedPublic = new Set((overrides.institutions && overrides.institutions.public) || []);
  const forcedPrivate = new Set((overrides.institutions && overrides.institutions.private) || []);

  const info = new Map();
  for (const inst of institutions) {
    const asVenue = venueUse.get(inst.id) || 0;
    const asOrganiser = organiserUse.get(inst.id) || 0;
    const organisers = organisersAtVenue.has(inst.id) ? organisersAtVenue.get(inst.id).size : 0;
    const nameSaysPremises = PREMISES_WORDS.test(inst.name || '');
    const publicDomain = PUBLIC_DOMAINS.test(inst.url || '');
    const shared = organisers >= SHARED_VENUE_ORGANISERS;

    let group;
    let reason;
    if (asVenue === 0 && asOrganiser === 0) {
      group = 'unused';
      reason = 'not used by any lecture';
    } else if (forcedPrivate.has(inst.id)) {
      group = 'cautious';
      reason = 'override: private';
    } else if (forcedPublic.has(inst.id)) {
      group = 'premises';
      reason = 'override: public';
    } else if (asVenue === 0) {
      group = 'cautious';
      reason = 'organiser only, never a venue';
    } else if (nameSaysPremises) {
      group = 'premises';
      reason = 'name';
    } else if (publicDomain) {
      group = 'premises';
      reason = 'public web address';
    } else if (shared) {
      group = 'premises';
      reason = `venue shared by ${organisers} organisers`;
    } else {
      group = 'cautious';
      reason = 'no sign of public premises';
    }

    info.set(inst.id, {
      group,
      reason,
      asVenue,
      asOrganiser,
      organisers,
      mobile: MOBILE.test(String(inst.telephone || '')),
      houseNumber: /^\s*(c\/o\s+)?\d+[a-z]?\s+\w+/i.test(String(inst.address1 || '')),
      careOf: /\bc\/o\b/i.test(`${inst.address1 || ''} ${inst.address2 || ''}`),
    });
  }
  return info;
}

// ---------------------------------------------------------------- redaction rules

function redactPostcode(holder, group) {
  if (!('postcode' in holder) || holder.postcode == null || holder.postcode === '') return;
  if (group === 'premises') return;
  const outward = outwardPostcode(holder.postcode);
  if (outward !== holder.postcode) count('postcodes shortened or removed');
  holder.postcode = outward;
}

function redactInstitution(inst, info) {
  const group = info ? info.group : 'cautious';

  if (inst.telephone != null && inst.telephone !== '') count('institution telephone numbers removed');
  delete inst.telephone;

  if (group !== 'premises') {
    if (inst.address1 || inst.address2) count('institution street addresses removed');
    delete inst.address1;
    delete inst.address2;
  }
  redactPostcode(inst, group);

  if (holdsContactDetail(inst.url)) {
    count('website fields emptied (held an email address or phone number)');
    inst.url = null;
  }
}

function redactInstance(instance) {
  for (const field of INSTANCE_FIELDS_REMOVED) {
    if (field in instance) {
      if (instance[field] != null && instance[field] !== '') count(`instance ${field} removed`);
      delete instance[field];
    }
  }
}

/** Walk any JSON value and apply the rules to whatever it finds. */
function redact(value, institutionInfo, parentKey) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      value[i] = redact(value[i], institutionInfo, parentKey);
    }
    return value;
  }
  if (!isObject(value)) return value;

  const isInstance = 'ticket_info' in value || 'from_date' in value;
  const isInstitution = 'address1' in value || 'telephone' in value;
  const isVenueCopy = !isInstitution && 'postcode' in value && 'id' in value && 'name' in value;
  const isSpeaker = 'firstname' in value || 'lastname' in value;

  if (isInstance) redactInstance(value);
  if (isInstitution) redactInstitution(value, institutionInfo.get(value.id));
  if (isVenueCopy) {
    const info = institutionInfo.get(value.id);
    redactPostcode(value, info ? info.group : 'cautious');
  }
  if (isSpeaker && holdsContactDetail(value.url)) {
    count('website fields emptied (held an email address or phone number)');
    value.url = null;
  }

  for (const key of Object.keys(value)) {
    const v = value[key];
    if (typeof v === 'string') {
      if (TEXT_FIELDS.has(key)) value[key] = scrub(v, key);
    } else if (v !== null && typeof v === 'object') {
      value[key] = redact(v, institutionInfo, key);
    }
  }
  return value;
}

// ---------------------------------------------------------------- checking the result

const LOOSE_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/;
const LOOSE_PHONE = /(?<![\w\/.-])(?:\+\d|\(?0)[\d\s().-]{9,16}\d(?![\w\/-])/;
const CHECK_SKIP_KEYS = new Set(['slug', 'path', 'image', 'color', 'from_date', 'to_date', 'date', 'added', 'time']);

function looksLikePhone(text) {
  const m = text.match(LOOSE_PHONE);
  if (!m) return false;
  const d = digitsOf(m[0]);
  return d.length >= 10 && d.length <= 13;
}

function checkValue(value, key, file, findings) {
  if (typeof value === 'string') {
    if (CHECK_SKIP_KEYS.has(key)) return;
    const email = LOOSE_EMAIL.test(value);
    const phone = looksLikePhone(value);
    if (email || phone) {
      findings.push({ file, key, kind: email ? 'email' : 'phone', value });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) checkValue(item, key, file, findings);
    return;
  }
  if (isObject(value)) {
    for (const k of Object.keys(value)) checkValue(value[k], k, file, findings);
  }
}

const FIELDS_THAT_MUST_BE_GONE = ['telephone', 'ticket_info', 'members_info'];

function checkFieldsGone(value, tally) {
  if (Array.isArray(value)) {
    for (const item of value) checkFieldsGone(item, tally);
  } else if (isObject(value)) {
    for (const k of Object.keys(value)) {
      if (FIELDS_THAT_MUST_BE_GONE.includes(k)) tally[k] = (tally[k] || 0) + 1;
      checkFieldsGone(value[k], tally);
    }
  }
}

// ---------------------------------------------------------------- main

function main() {
  if (!fs.existsSync(IN_DIR)) throw new Error(`Input folder not found: ${IN_DIR}`);
  if (OUT_DIR === IN_DIR) throw new Error('Output folder must differ from the input folder.');

  const overrides = fs.existsSync(OVERRIDES_FILE) ? readJson(OVERRIDES_FILE) : {};

  console.log(`Reading from ${path.relative(ROOT, IN_DIR)}`);
  const institutions = readJson(path.join(IN_DIR, 'institutions.json'));
  const lectures = readJson(path.join(IN_DIR, 'lectures.json'));
  const info = classifyInstitutions(institutions, lectures, overrides);

  const groups = {};
  for (const i of info.values()) groups[i.group] = (groups[i.group] || 0) + 1;
  const unusedIds = new Set([...info.entries()].filter(([, i]) => i.group === 'unused').map(([id]) => id));

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const files = fs.readdirSync(IN_DIR).sort();
  const recordCounts = [];
  let institutionChunks = {}; // chunk number -> Set of slugs kept

  for (const name of files) {
    const src = path.join(IN_DIR, name);
    const dest = path.join(OUT_DIR, name);
    if (fs.statSync(src).isDirectory()) continue;
    if (!name.endsWith('.json')) {
      fs.copyFileSync(src, dest);
      continue;
    }
    if (name === 'institutions_index.json') continue; // rebuilt below

    let data = readJson(src);
    const before = Array.isArray(data) ? data.length : null;

    const isInstitutionFile = /^institutions(_\d+)?\.json$/.test(name);
    if (isInstitutionFile && Array.isArray(data)) {
      data = data.filter((inst) => !unusedIds.has(inst.id));
      const chunk = name.match(/^institutions_(\d+)\.json$/);
      if (chunk) institutionChunks[Number(chunk[1])] = new Set(data.map((i) => i.slug));
    }

    data = redact(data, info, null);
    if (name === 'summary.json' && isObject(data) && 'total_institutions' in data) {
      data.total_institutions = institutions.length - unusedIds.size;
    }
    writeJson(dest, data);

    if (before !== null) {
      recordCounts.push({ name, before, after: data.length });
    }
  }

  // Rebuild the institutions index (slug -> chunk number) without the records left out.
  const oldIndex = readJson(path.join(IN_DIR, 'institutions_index.json'));
  const newIndex = {};
  let indexDropped = 0;
  for (const [slug, chunk] of Object.entries(oldIndex)) {
    if (institutionChunks[chunk] && institutionChunks[chunk].has(slug)) newIndex[slug] = chunk;
    else indexDropped++;
  }
  writeJson(path.join(OUT_DIR, 'institutions_index.json'), newIndex);

  // ---- check the output
  const findings = [];
  const stillPresent = {};
  for (const name of fs.readdirSync(OUT_DIR).sort()) {
    if (!name.endsWith('.json')) continue;
    const data = readJson(path.join(OUT_DIR, name));
    checkValue(data, null, name, findings);
    checkFieldsGone(data, stillPresent);
  }

  const mismatched = recordCounts.filter(
    (r) => r.before !== r.after && !/^institutions(_\d+)?\.json$/.test(r.name)
  );
  const instBefore = institutions.length;
  const instAfter = readJson(path.join(OUT_DIR, 'institutions.json')).length;

  // ---- private review material (contains personal data)
  fs.mkdirSync(PRIVATE_DIR, { recursive: true });

  const header = ['id', 'group', 'reason', 'name', 'address1', 'address2', 'city', 'postcode',
    'telephone', 'url', 'lectures_as_venue', 'lectures_as_organiser', 'organisers_at_venue',
    'mobile_number', 'house_number_address', 'care_of'];
  const rows = institutions
    .filter((inst) => info.get(inst.id).group !== 'unused')
    .sort((a, b) => (info.get(b.id).asVenue - info.get(a.id).asVenue))
    .map((inst) => {
      const i = info.get(inst.id);
      return [inst.id, i.group, i.reason, inst.name, inst.address1, inst.address2, inst.city,
        inst.postcode, inst.telephone, inst.url, i.asVenue, i.asOrganiser, i.organisers,
        i.mobile ? 'yes' : '', i.houseNumber ? 'yes' : '', i.careOf ? 'yes' : '']
        .map(csvCell).join(',');
    });
  // The leading BOM tells spreadsheet apps the file is UTF-8, so that
  // apostrophes and accents are not shown as garbled characters.
  const BOM = '\ufeff';
  fs.writeFileSync(path.join(PRIVATE_DIR, 'institutions.csv'), BOM + [header.join(','), ...rows].join('\n') + '\n');

  // Short list: only the records where a person's decision is worth having.
  const shortHeader = ['id', 'currently', 'suggested_check', 'name', 'address1', 'city', 'postcode',
    'lectures_as_venue', 'organisers_at_venue', 'mobile_number', 'house_number_address'];
  const shortRows = [];
  const byVenueUse = institutions
    .filter((inst) => info.get(inst.id).group !== 'unused')
    .sort((a, b) => (info.get(b.id).asVenue - info.get(a.id).asVenue));
  for (const inst of byVenueUse) {
    const i = info.get(inst.id);
    let check = null;
    if (i.group === 'premises' && i.mobile) {
      check = 'Address is kept. Mobile number on file: is this really public premises?';
    } else if (i.group === 'cautious' && i.asVenue >= SHORTLIST_MIN_LECTURES) {
      check = 'Address is dropped. Busy venue: restore the address?';
    }
    if (!check) continue;
    shortRows.push([inst.id, i.group, check, inst.name, inst.address1, inst.city, inst.postcode,
      i.asVenue, i.organisers, i.mobile ? 'yes' : '', i.houseNumber ? 'yes' : ''].map(csvCell).join(','));
  }
  fs.writeFileSync(path.join(PRIVATE_DIR, 'institutions-shortlist.csv'), BOM + [shortHeader.join(','), ...shortRows].join('\n') + '\n');

  fs.writeFileSync(
    path.join(PRIVATE_DIR, 'scrub-samples.txt'),
    scrubSamples.map((s, n) => `--- ${n + 1} (${s.field})\nBEFORE: ${s.before}\nAFTER:  ${s.after}\n`).join('\n')
  );

  fs.writeFileSync(
    path.join(PRIVATE_DIR, 'possible-leftovers.txt'),
    findings.map((f) => `${f.file}\t${f.key}\t${f.kind}\t${f.value.slice(0, 300).replace(/\s+/g, ' ')}`).join('\n') + '\n'
  );

  // ---- public report (counts only)
  const leftoverByKey = {};
  for (const f of findings) {
    const k = `${f.kind} in "${f.key}"`;
    leftoverByKey[k] = (leftoverByKey[k] || 0) + 1;
  }

  const lines = [];
  lines.push('# Redaction report');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString().slice(0, 10)} by \`scripts/redact_data.js\`. Counts only; this file holds no personal data.`);
  lines.push('');
  lines.push('## Institutions');
  lines.push('');
  lines.push('| Group | Records | Treatment |');
  lines.push('|---|---|---|');
  lines.push(`| Public premises | ${groups.premises || 0} | Street address and full postcode kept |`);
  lines.push(`| Treated cautiously | ${groups.cautious || 0} | No street address; first half of postcode only |`);
  lines.push(`| Not used by any lecture | ${groups.unused || 0} | Left out |`);
  lines.push('');
  lines.push(`Institution records: ${instBefore} before, ${instAfter} after.`);
  lines.push('');
  lines.push('## What was removed or changed');
  lines.push('');
  lines.push('Each record appears in more than one file (a chunk file and a combined file), so these totals count each change roughly twice.');
  lines.push('');
  lines.push('| Change | Count |');
  lines.push('|---|---|');
  for (const key of Object.keys(counts).sort()) lines.push(`| ${key} | ${counts[key]} |`);
  lines.push('');
  lines.push('## Checks');
  lines.push('');
  lines.push(`- Files whose record count changed unexpectedly: ${mismatched.length}`);
  lines.push(`- Removed fields still present anywhere: ${Object.keys(stillPresent).length === 0 ? 'none' : JSON.stringify(stillPresent)}`);
  lines.push(`- Institution index entries dropped with their records: ${indexDropped}`);
  lines.push(`- Strings that still look like an email address or phone number: ${findings.length}`);
  for (const key of Object.keys(leftoverByKey).sort()) lines.push(`  - ${key}: ${leftoverByKey[key]}`);
  lines.push('');
  fs.writeFileSync(REPORT_FILE, lines.join('\n'));

  console.log(lines.join('\n'));
  console.log(`Redacted data written to ${path.relative(ROOT, OUT_DIR)}`);
  console.log(`Review lists (contain personal data, never commit) written to ${path.relative(ROOT, PRIVATE_DIR)}`);

  if (mismatched.length || Object.keys(stillPresent).length) process.exitCode = 1;
}

main();
