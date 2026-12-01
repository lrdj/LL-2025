# Brief for the agent that gathers current listings

Written 1 December 2026, after the first sample (five organisers, 25 lectures) was brought into the site.

You gather upcoming public lectures from organisers' websites and write one file per organiser. A script, `scripts/import_live_listings.js`, reads those files and publishes them. It refuses the whole batch if any file breaks the format below, so the format matters as much as the content.

## What went well in the first sample, and what cost the most

The files were consistent and the coverage notes were frank about what had not been read. Keep both.

The losses were all in discovery, not in reading event pages:

| Organiser | What happened | Lectures found |
|---|---|---|
| Royal Society | Listing page returned stale or script-loaded content | 0 |
| Royal Institution | Listing loads by script; only the homepage was read | 2 |
| Gresham College | Listing loads by script; list built from a PDF and the homepage | 9 |
| LSE | 75 upcoming items at 12 a page; only page one was read | 12 |
| Conway Hall | Plain HTML listing, read in full | 2 of 2 talks |

So the work to make more efficient is finding the full list of event addresses. Reading each event page was already reliable.

## Method

### 1. Build the list of event addresses first

Do this before opening any event page, and try the cheap routes in this order. Stop at the first one that gives a complete list. None of these has been confirmed to exist for any particular organiser; check each.

1. **The sitemap.** Fetch `/robots.txt` for the sitemap address, then the sitemap. Event pages usually share a path, such as `/whats-on/` or `/events/`.
2. **A feed.** Look in the listing page's `<head>` and footer for RSS, Atom or iCal links.
3. **The data the listing page loads.** When a listing "loads by script", the page source nearly always names the address the script fetches: a JSON endpoint, or the same page with `?page=2`. Read the HTML source for `fetch(`, `api/`, `.json`, `data-url` or a "load more" link, and request that address directly.
4. **Plain paging.** If the listing has pages, read every page. Twelve of 75 is a failure to page, not partial coverage.
5. **A PDF programme.** Use it to discover lectures, never as the source of facts. Leaflets cut titles short and go out of date: in the sample, two LSE titles and one Gresham date differed between the PDF and the event page.
6. **The homepage.** Last resort, and it means coverage is `minimal`.

If none of these works, say so in `notes` and stop. Do not guess at addresses.

Record how many events the site itself says are upcoming (`listing_total`), so coverage can be judged as a number.

### 2. Open each event page once

- Before reading the prose, look for a `<script type="application/ld+json">` block of type `Event`. Where present it gives the title, start and end time, venue and price exactly, with no interpretation needed.
- The event page outranks the listing and the PDF wherever they disagree. Note the disagreement in a `CHECK:` line.
- One request at a time, and respect `robots.txt`.

### 3. When updating an organiser you have done before

You will be given the existing file. The cheap path is:

- keep every lecture already in the file whose `source_url` is still listed, and re-read its page only if the listing shows a changed date or title
- add lectures whose `source_url` is new
- remove lectures whose date has passed only if asked to; the site keeps past lectures
- **never change a `source_url` that is already in the file.** The site identifies a lecture by it. If the organiser has moved the page, keep the old address and add a `CHECK:` line with the new one
- **keep the values someone has filled in**: `topics`, any `uid` on a speaker or venue, and `publish: false`

## What counts as a lecture

Include talks, lectures, panel discussions, debates, book talks and demonstration lectures open to the public. A film screening followed by a Q&A or discussion counts as a lecture (ruled on 1 December 2026); list the people taking part in the Q&A as its speakers and put the film's title under **Details**.

Leave out concerts, exhibitions, tours, courses, workshops with no talk, film screenings with no talk, and private or student-only events. Say in `notes` how many you left out and of what kind.

If you cannot decide, include it with `publish: false` and a `CHECK:` line saying why. It will then be held back until a person rules on it.

## The file

One Markdown file per organiser, named `<organiser uid>-<short-name>.md`, such as `org-nim-20-gresham-college.md`.

### Top of the file

```yaml
---
organizer: { uid: org-nim-20, name: "Gresham College" }
website: https://www.gresham.ac.uk/
listing_url: https://www.gresham.ac.uk/whats-on
sources:
- { type: web, url: "https://www.gresham.ac.uk/" }
- { type: pdf, url: "https://www.gresham.ac.uk/leaflet.pdf" }
retrieved: 2026-12-01
status: live
coverage: partial
listing_total: 40
lecture_count: 9
notes: "What was read, what was not, what was left out, and anything a person needs to know."
---
```

- `organizer.uid` is given to you. Do not invent one. For an organiser you were not given a uid for, write `organizer: { uid: null, name: "Dovecot Studios", city: "Edinburgh" }`, with the town where the organiser is based, repeat it exactly in every lecture's `organizer` line, and name the file `org-new-<short-name>.md`. The site then gives the organiser a record of its own. Before doing so, say in `notes` if the organiser may already be in the archive under another name.
- `coverage` is `full` (every upcoming lecture on the site), `partial` (a known part, with the gap described in `notes`), `minimal` (only what a homepage or similar showed) or `none`.
- `lecture_count` must equal the number of `## ` headings in the file.
- A file with no lectures is valid and useful. Write it, with `coverage: none` and the reason.

### Each lecture

````markdown
## The title exactly as in the yaml block

```yaml
title: "The title exactly as in the heading"
synopsis: "One sentence, in your own words."
keywords: [three, to, six, lowercase, words]
supercategory: science
duration: null
date: 2026-12-16
time: "18:00"
ticket_cost: Free
members_only: false
speakers:
- { uid: null, name: "Professor Sarah Hart" }
venue: { uid: org-nim-20, name: "Gresham College" }
organizer: { uid: org-nim-20, name: "Gresham College" }
topics: []
source_url: "https://www.gresham.ac.uk/whats-on/maths-christmas"
```

Two to four sentences summarising the lecture, in your own words.

**Speakers**
- Professor Sarah Hart: Professor of Geometry, Gresham College

**Details**
- Room: Barnard's Inn Hall
- Format: In person and online
- Series: Name of the series, if any

CHECK: Anything a person should look at before this is trusted.
````

Field by field:

| Field | Rule |
|---|---|
| `title` | As the event page gives it. Always in double quotes. Must match the heading. |
| `synopsis`, summary | Your own words. Do not copy the organiser's description: it is their writing. |
| `supercategory` | One of: science, arts, politics, business, music, religion, academic, sport, society, children, leisure. |
| `duration` | Minutes, **only when the page states a length or an end time**. Otherwise `null`. Never fill in a typical length: 11 of the 12 LSE lectures in the sample said 90, which looks like a default. |
| `date`, `time` | `2026-12-16` and `"18:00"` (24-hour, in double quotes). |
| `dates` | For a lecture given more than once, leave out `date` and `time` and list every performance: `dates:` then one line each of `- { date: 2026-12-19, time: "14:00" }`. |
| `ticket_cost` | A short phrase such as `Free` or `£16 / £10`. `null` when the page states no price. Fuller price detail goes under **Details**. |
| `members_only` | `true` or `false`. |
| `speakers` | One line each. Leave `uid: null`; matching to people already in the archive is done on our side. The name must be spelt identically in the **Speakers** list. Chairs and hosts go under **Details**, not here. |
| `venue` | The name of the place only, with no street (`"The Tryst"`, not `"The Tryst, Church of Scotland, Church Road"`); the street goes under **Details** as `Location`. A room or building inside a larger institution is not a venue of its own: for Appleton Tower, the venue is the University of Edinburgh and the room line says `Lecture Theatre 3, Appleton Tower`. For a lecture that is online only: `{ uid: null, name: "Online" }`, with no city. If the lecture is on the organiser's own premises, repeat the organiser and put the room under **Details**. Anywhere else: `{ uid: null, name: "St John's College, Durham", city: "Durham" }`, again with the room under **Details**. |
| `topics` | Leave as `[]`. Topics are chosen on our side from the archive's own list. |
| `source_url` | The lecture's own page. Required, and unique in the batch. A lecture with no page of its own cannot be listed. |
| `cancelled` | Add `cancelled: true` if the page says so. Keep the lecture in the file. |
| `publish` | Add `publish: false` only for a borderline case, with a `CHECK:` line. |

Do not write a `uid` for a lecture. The first sample made identifiers from the date and title, and both of those change: three of its 25 lectures had already been rescheduled or retitled. The site numbers each lecture itself, from its `source_url`.

### Keep the yaml simple

The script reads only this much YAML, and stops at anything else:

- `key: value` on one line, where the value is plain text, text in double quotes, a number, `true`, `false` or `null`
- `key: [a, b, c]`
- `key: { a: 1, b: "two" }`
- `key:` followed by lines that each start with `- `

Put double quotes round any text that contains a colon, a comma, a bracket, a brace or a quotation mark, and write a double quote inside it as `\"`. No multi-line values, no comments, no indented blocks.

## Things that must not appear

- **Contact details.** No email addresses or telephone numbers anywhere, including in the summary and details. The script rejects a file that contains an email address.
- **Angle brackets** (`<` or `>`) in names or prices.
- **The organiser's own descriptive text** copied at length.
- **Guesses presented as facts.** If the page does not say, use `null` or leave it out, and say so in `notes` or a `CHECK:` line.
- **"Not stated" written into the listing.** Everything under **Speakers** and **Details** is published as it stands. If the page does not give a speaker's role, write the name alone (`- Arkady Ostrovsky`), not "role not stated". If it gives no room, leave the Room line out. The second batch had 3 such rooms and 7 such roles, the third more, and the fourth about 110 lines, all of which had to be taken out by hand. The same goes for "Not applicable", "None", "as stated on the page" and "not named". When the page gives an address but no room, write `- Location: 41 George IV Bridge`.
- **A summary about the page instead of the lecture.** Do not write "the event page gives no abstract" or "nothing more can be said". If only the title is known, write one sentence saying what the lecture is about and stop, and put the gap in a `CHECK:` line.

## `CHECK:` lines

One line, starting `CHECK:`, placed after **Details**. They are for the editor and are never published. Use one whenever sources disagree, an event has moved, or a judgement was needed. Do not use one to record something the format can now hold, such as a second performance.

## What to hand back

The files, and a short note: for each organiser, how many lectures the site says are upcoming, how many you captured, which discovery route worked, and anything that blocked you.
