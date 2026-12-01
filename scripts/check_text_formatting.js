#!/usr/bin/env node
/**
 * Run the text formatter (assets/js/format-text.js) over every lecture's
 * description and synopsis and report what it did.
 *
 * It checks two things:
 *   - how many texts were formatted in full ("rich") and how many fell back to
 *     plain paragraphs because the words in the result did not match the
 *     words in the original ("basic")
 *   - that the result contains only the permitted tags
 *
 * With --sheet it also writes _experiments/text-formatting/index.html: real
 * lectures shown as the page used to render them and as it renders them now,
 * a few for each kind of formatting, to judge by eye. Open the file in a
 * browser; it needs no server.
 *
 * Usage: node scripts/check_text_formatting.js [--sheet]
 * Exits with an error if a tag outside the permitted set appears.
 */

const fs = require('fs');
const path = require('path');
const T = require('../assets/js/format-text.js');

const ROOT = process.cwd();
const ALLOWED = new Set(['p', 'br', 'ul', 'ol', 'li', 'h3', 'blockquote', 'strong', 'em', 'cite', 'a', 'img']);
const FIELDS = ['body', 'synopsis'];

function main() {
  const lectures = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'lectures.json'), 'utf8'));
  const modes = {};
  const uses = {};
  const fallbacks = [];
  const badTags = new Map();
  const formatted = new Map(); // uid -> html of the description

  for (const lecture of lectures) {
    for (const field of FIELDS) {
      if (!lecture[field]) continue;
      const result = T.format(lecture[field], { imageBase: '/assets/images/sm/', skipImageId: lecture.image_id });
      const key = `${field}: ${result.mode}`;
      modes[key] = (modes[key] || 0) + 1;
      if (result.mode === 'basic') fallbacks.push(`${lecture.uid} (${field})`);
      const seen = new Set();
      for (const m of result.html.matchAll(/<\/?([a-zA-Z0-9]+)/g)) {
        const tag = m[1].toLowerCase();
        seen.add(tag);
        if (!ALLOWED.has(tag)) badTags.set(tag, (badTags.get(tag) || 0) + 1);
      }
      if (field === 'body') {
        formatted.set(lecture.uid, result.html);
        for (const tag of seen) uses[tag] = (uses[tag] || 0) + 1;
      }
    }
  }

  console.log('Texts formatted:');
  for (const [key, count] of Object.entries(modes).sort()) console.log(`  ${key.padEnd(18)} ${count}`);
  console.log('Descriptions using each tag:');
  console.log('  ' + Object.entries(uses).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(', '));
  console.log(fallbacks.length ? `Fell back to plain paragraphs: ${fallbacks.join(', ')}` : 'No text fell back to plain paragraphs.');

  if (process.argv.includes('--sheet')) writeSheet(lectures, formatted);

  if (badTags.size) {
    console.error(`[error] tags outside the permitted set: ${[...badTags].map(([t, n]) => `${t} (${n})`).join(', ')}`);
    process.exit(1);
  }
  console.log('Only permitted tags appear in the results.');
}

function writeSheet(lectures, formatted) {
  const body = (l) => l.body || '';
  const groups = [
    ['The lecture from the question', (l) => l.uid === 'lec-nim-14321', 1],
    ['Paragraphs separated by blank lines', (l) => /\r\n\r\n/.test(body(l)) && !/[<*_"]|http|www\.|\n *[-•]/.test(body(l)) && body(l).length < 900, 3],
    ['Lines wrapped by hand', (l) => /[a-z,]\r\n[a-z]/.test(body(l)) && !/</.test(body(l)) && body(l).length < 900, 2],
    ['Lists typed with dashes, asterisks or bullets', (l) => /<ul>/.test(formatted.get(l.uid) || '') && !/</.test(body(l)) && body(l).length < 1400, 4],
    ['Numbered lists', (l) => /<ol>/.test(formatted.get(l.uid) || '') && body(l).length < 1500, 2],
    ['Web addresses typed as plain text', (l) => /(^|\s)(https?:\/\/|www\.)/.test(body(l)) && !/<|":/.test(body(l)) && body(l).length < 800, 3],
    ['Textile links: "text":address', (l) => /"[^"\n]+":https?:/.test(body(l)) && body(l).length < 1200, 3],
    ['Textile bold, italics and headings', (l) => /(^|\n)h[1-6]\. |(^|\s)\*\S[^*\n]*\S\*(\s|$)|(^|\s)_\S[^_\n]*\S_(\s|$)/.test(body(l)) && body(l).length < 1500, 4],
    ['Links typed as HTML', (l) => /<a\b/i.test(body(l)) && !/<img/i.test(body(l)) && body(l).length < 1200, 3],
    ['Other HTML typed by organisers', (l) => /<(em|i|b|strong|cite|p|br|ul|li|h3)\b/i.test(body(l)) && !/<(a|img)\b/i.test(body(l)) && body(l).length < 1500, 3],
    ['Images from the original site', (l) => /<img class/.test(formatted.get(l.uid) || '') && body(l).length < 1500, 4],
    ['Images on other sites (left out)', (l) => /<img\b[^>]*src=.?https?:\/\/(?!(www\.)?lecturelist\.org)/i.test(body(l)), 2],
    ['HTML character codes', (l) => /&(#\d+|[a-z]+);/i.test(body(l)) && !/</.test(body(l)) && body(l).length < 900, 3],
    ['A stray < or & in the text', (l) => /<(?![a-zA-Z\/!])/.test(body(l)) && body(l).length < 1200, 3],
  ];

  const esc = T.escapeHtml;
  // How the page rendered a description before. Image addresses are disabled so the sheet fetches nothing from other sites.
  const before = (text) => text.replace(/\r\n/g, '<br><br>').replace(/<img\b/gi, '<img data-disabled').replace(/\ssrc\s*=/gi, ' data-src=');
  const used = new Set();
  let sections = '';
  let total = 0;
  for (const [title, test, want] of groups) {
    const matches = lectures.filter((l) => l.body && !used.has(l.uid) && test(l));
    const step = Math.max(1, Math.floor(matches.length / want));
    const picks = matches.filter((_, i) => i % step === 0).slice(0, want);
    if (!picks.length) continue;
    sections += `<section><h2>${esc(title)}</h2><p class="count">${matches.length} lecture${matches.length === 1 ? '' : 's'} of this kind; ${picks.length} shown.</p>`;
    for (const l of picks) {
      used.add(l.uid);
      total++;
      const after = T.format(l.body, { imageBase: '../../assets/images/sm/', skipImageId: null });
      sections += `<article><h3>${esc(T.text(l.title))} <span class="uid">${esc(l.uid)}${after.mode === 'basic' ? ' · fell back to plain paragraphs' : ''}</span></h3>
<div class="pair"><div><h4>Before</h4><div class="before">${before(l.body)}</div></div><div><h4>After</h4><div class="lecture-text">${after.html}</div></div></div>
<details><summary>Text as stored</summary><pre>${esc(l.body)}</pre></details></article>`;
    }
    sections += '</section>';
  }

  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lecture text formatting: before and after</title>
<link rel="stylesheet" href="../../assets/css/main.css">
<style>
  body { margin: 0; padding: 1.5rem; max-width: 80rem; margin-inline: auto; font-family: system-ui, sans-serif; line-height: 1.5; }
  h1 { font-size: 1.75rem; margin-bottom: 0.5rem; }
  section { margin-top: 2.5rem; }
  section > h2 { font-size: 1.25rem; padding-bottom: 0.25rem; border-bottom: 2px solid #1a1a1a; }
  .count, .uid { color: #555; font-size: 0.875rem; font-weight: 400; }
  article { margin-top: 1.5rem; }
  article > h3 { font-size: 1rem; margin-bottom: 0.5rem; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .pair > div { min-width: 0; padding: 1rem; border: 1px solid #ccc; border-radius: 4px; overflow-wrap: anywhere; }
  .pair h4 { margin-bottom: 0.75rem; font-size: 0.8125rem; text-transform: uppercase; letter-spacing: 0.04em; color: #555; }
  .before, .lecture-text { line-height: 1.6; }
  .before img[data-disabled] { display: inline-block; min-width: 4rem; min-height: 2rem; border: 1px dashed #999; }
  details { margin-top: 0.5rem; }
  summary { cursor: pointer; color: #555; font-size: 0.875rem; }
  pre { margin-top: 0.5rem; padding: 1rem; background: #f4f4f4; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.8125rem; }
  @media (max-width: 800px) { .pair { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<h1>Lecture text formatting: before and after</h1>
<p>${total} real lectures, grouped by the kind of formatting in the description. "Before" is how the lecture page rendered the text until 1 December 2026; images there are switched off so this page fetches nothing from other sites. "After" is the output of <code>assets/js/format-text.js</code>. The stored text is unchanged in both.</p>
<p>Made by <code>node scripts/check_text_formatting.js --sheet</code>. Run it again after changing the formatter.</p>
${sections}
</body>
</html>
`;
  const dir = path.join(ROOT, '_experiments', 'text-formatting');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page);
  console.log(`[ok] wrote _experiments/text-formatting/index.html (${total} lectures)`);
}

main();
