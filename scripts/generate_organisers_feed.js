#!/usr/bin/env node
/**
 * Generate organisers.xml: an RSS 2.0 feed with one item for each institution
 * that organised at least one lecture.
 *
 * Each item gives:
 *   - the institution's name                       <title>
 *   - the number of talks it has in the archive    <ll:talks>
 *   - its website, or "none" when we have no usable one   <ll:website>
 * The same three facts are repeated as plain text in <description>, for feed
 * readers that ignore the ll: elements. <link> is the institution's page on
 * this site, so it is always a real address.
 *
 * No email addresses or phone numbers are published. A website field that
 * holds either is treated as "none", as in scripts/redact_data.js.
 *
 * Counting: a lecture counts once for its organiser, however many dates it
 * ran on. Cancelled lectures are counted; they are still in the archive.
 * Institutions that only appear as a venue are left out.
 *
 * Usage:
 *   node scripts/generate_organisers_feed.js
 *   npm run generate:organisers-feed
 */

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'assets', 'data');
const LECTURES = path.join(DATA_DIR, 'lectures.json');
const INSTITUTIONS = path.join(DATA_DIR, 'institutions.json');
const CONFIG = path.join(ROOT, '_config.yml');
const OUT_FILE = path.join(ROOT, 'organisers.xml');

const MISSING = 'none';

// ---------------------------------------------------------------- helpers

function readJson(file) {
  if (!fs.existsSync(file)) {
    console.error(`[error] Source not found: ${path.relative(ROOT, file)}`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Read one plain "key: value" setting from _config.yml. */
function configValue(key, fallback) {
  if (!fs.existsSync(CONFIG)) return fallback;
  const text = fs.readFileSync(CONFIG, 'utf8');
  const match = text.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
  if (!match) return fallback;
  const value = match[1].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');
  return value || fallback;
}

/** Make text safe to place inside an XML element. */
function xml(text) {
  return String(text)
    // Characters that XML 1.0 does not allow at all.
    .replace(/[^\u0009\u000A\u000D -퟿-�\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function tidyName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim();
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/;
const PHONE = /(?:\+44|\b0)[\d\s().-]{9,}/;

/**
 * Return a usable web address, or null.
 * Adds "http://" where the scheme is missing, removes a doubled scheme, and
 * rejects anything that holds an email address or phone number or that is not
 * a well-formed address. Typing mistakes (a comma for a dot, say) are not
 * guessed at: those become "none" and are listed when the script runs.
 */
function tidyWebsite(value) {
  let text = String(value || '').trim();
  if (!text) return null;
  if (EMAIL.test(text) || PHONE.test(text)) return null;
  // The old site put "http://" in front of addresses that already had a
  // scheme, giving "http://https://example.org". Drop the extra one.
  text = text.replace(/^https?:\/\/\s*(?=https?:\/\/)/i, '');
  if (/\s/.test(text)) return null;
  if (!/^https?:\/\//i.test(text)) text = 'http://' + text;
  let url;
  try { url = new URL(text); } catch (e) { return null; }
  if (url.username || url.password) return null;
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(url.hostname)) return null;
  return url.href;
}

/** Format a date as RSS expects it, e.g. "Thu, 29 Nov 2018 07:57:08 GMT". */
function rssDate(isoText) {
  const date = new Date(/Z|[+-]\d\d:?\d\d$/.test(isoText) ? isoText : isoText + 'Z');
  return isNaN(date) ? null : date.toUTCString();
}

// ------------------------------------------------------------------- main

function main() {
  const lectures = readJson(LECTURES);
  const institutions = readJson(INSTITUTIONS);

  const siteUrl = configValue('url', '').replace(/\/$/, '');
  const baseUrl = configValue('baseurl', '').replace(/\/$/, '');
  const siteTitle = configValue('title', 'The Lecture List');
  const home = siteUrl + baseUrl;

  const byUid = new Map(institutions.map((inst) => [inst.uid, inst]));

  // Count lectures for each organiser, and find the newest "added" date so
  // the feed's build date only changes when the data does.
  const talks = new Map();
  let newest = '';
  for (const lecture of lectures) {
    if (lecture.added && lecture.added > newest) newest = lecture.added;
    const uid = lecture.organizer && lecture.organizer.uid;
    if (!uid) continue;
    talks.set(uid, (talks.get(uid) || 0) + 1);
  }

  const rows = [];
  const rejectedWebsites = [];
  let unknown = 0;
  for (const [uid, count] of talks) {
    const inst = byUid.get(uid);
    if (!inst) { unknown++; continue; }
    const website = tidyWebsite(inst.url);
    if (!website && String(inst.url || '').trim()) rejectedWebsites.push(tidyName(inst.name));
    rows.push({ uid, name: tidyName(inst.name), count, website });
  }

  // Most talks first; names in alphabetical order within the same count.
  rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'));

  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:ll="${xml(home)}/ns/organisers">`);
  lines.push('  <channel>');
  lines.push(`    <title>${xml(siteTitle)}: organising institutions</title>`);
  lines.push(`    <link>${xml(home)}/</link>`);
  lines.push(`    <atom:link href="${xml(home)}/organisers.xml" rel="self" type="application/rss+xml"/>`);
  lines.push(`    <description>Every institution that organised a talk in the archive, with its number of talks and its website. "${MISSING}" means we hold no website.</description>`);
  lines.push('    <language>en-GB</language>');
  const built = newest && rssDate(newest);
  if (built) lines.push(`    <lastBuildDate>${built}</lastBuildDate>`);

  for (const row of rows) {
    const website = row.website || MISSING;
    const page = `${home}/institution/?id=${encodeURIComponent(row.uid)}`;
    lines.push('    <item>');
    lines.push(`      <title>${xml(row.name)}</title>`);
    lines.push(`      <link>${xml(page)}</link>`);
    lines.push(`      <guid isPermaLink="false">${xml(row.uid)}</guid>`);
    lines.push(`      <description>Talks: ${row.count}. Website: ${xml(website)}</description>`);
    lines.push(`      <ll:talks>${row.count}</ll:talks>`);
    lines.push(`      <ll:website>${xml(website)}</ll:website>`);
    lines.push('    </item>');
  }

  lines.push('  </channel>');
  lines.push('</rss>');

  fs.writeFileSync(OUT_FILE, lines.join('\n') + '\n');

  const withWebsite = rows.filter((row) => row.website).length;
  console.log(`[ok] ${path.relative(ROOT, OUT_FILE)}: ${rows.length} organisers`);
  console.log(`     with a website: ${withWebsite}; "${MISSING}": ${rows.length - withWebsite}`);
  if (rejectedWebsites.length) {
    console.log(`     website held but not usable (${rejectedWebsites.length}): ${rejectedWebsites.join('; ')}`);
  }
  if (unknown) console.log(`[warn] ${unknown} organisers are not in institutions.json and were left out`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
