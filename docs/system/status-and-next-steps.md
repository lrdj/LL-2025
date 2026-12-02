# Where things stand

Last updated 1 December 2026, at the end of a long working session. Start here when picking the project up again.

## Where the archive stands

| | 30 November 2026 | 1 December 2026 |
|---|---|---|
| Lectures | 15,847 | 15,246, of which 203 are marked cancelled |
| Speakers | 16,904 | 15,475 |
| Institutions | 2,520 | 2,313 |

Later on 1 December 2026 current listings were added on top of the archive in four batches: 269 lectures, 352 speakers and 38 venues and organisers. See "Current listings" below. The totals the site shows are now 15,515 lectures, 15,827 speakers and 2,351 institutions.

The reasons are in [original-database.md](original-database.md). What was done is in the sections below.

**Nothing from 1 December has been seen in a real browser by the person who wrote the code.** Jekyll was not installed on the working computer and headless Chrome crashed there. Every change was tested by running the page scripts against the real data in a stand-in browser. See "To check in a browser" below. The one exception is the rebuilt browse page, which was reviewed from screenshots on 2 December 2026; see "What is built" in [../design/cards-rows-and-the-newspaper-idea.md](../design/cards-rows-and-the-newspaper-idea.md).

## How the published data is prepared

The files in `assets/data` are made in stages. The first two need the offline originals; the rest run in the repository.

| Stage | Command | Needs |
|---|---|---|
| 1. Redact the original export | `npm run redact:data` (see [complaints-and-redaction.md](complaints-and-redaction.md)) | The offline master |
| 2. Read facts from the original database | `npm run status:extract` and `npm run institutions:find-duplicates` | The MySQL dump in `_mysql-archive/` |
| 3. Tidy the published data | `npm run data:tidy` | Nothing outside the repository |

Stage 2 only needs repeating if the rules change. Its results are kept in the repository as lists of identifiers.

`npm run data:tidy` runs these in order, and running it again changes nothing:

1. `apply_lecture_status.js` removes unpublished lectures and marks cancelled ones.
2. `apply_placeholder_speakers.js` takes placeholder speakers out of the speaker list.
3. `remove_unattached_speakers.js` removes speakers with no lecture.
4. `assign_uids.js` gives every record a UID and removes slugs.
5. `apply_institution_merges.js` folds duplicate institutions together, and `apply_institution_corrections.js` then applies corrected web addresses.
6. `import_live_listings.js` adds the current listings (see "Current listings" below). It has to come after the steps above, because they rebuild the index files from the numbered chunks alone.
7. `merge_data.js` joins the chunk files into the combined files and corrects the totals in `summary.json`.
8. `npm run generate:data` builds the recent list, topic counts, reverse indexes and the small list files.

**If the published data is ever rebuilt from the offline master, run stage 3 after the redaction.** Otherwise 601 unpublished lectures and all the other faults come back.

Files a person can edit, all in `scripts/` unless shown:

| File | What it controls | Then run |
|---|---|---|
| `lecture-status-overrides.json` | Lectures to keep despite their status | `npm run data:tidy`, against data that still holds them |
| `placeholder-speakers.json` | Names that are not a person | `npm run data:tidy` |
| `institution-merges.json` | Which institution records are the same place | `npm run data:tidy` |
| `institution-corrections.json` | Corrected web addresses for institutions, each with the date it was checked | `npm run institutions:correct` |
| `redaction-overrides.json` | Which institutions are public or private premises | `npm run redact:data` |
| `data/sources/live-listings/*.md` | Current listings, one file per organiser: facts, topics, speaker matches | `npm run live:import` |
| `assets/data/home_highlights.json` | The hand-picked lectures on the home page, by UID | `npm run generate:lists` |
| `_config.yml`, under `navigation` | The links in the header menu | Restart Jekyll |

Checks: `npm run check:text` runs the text formatter over every description; `npm run check:text:sheet` also rebuilds the before-and-after page.

## Done

| What | Where it is recorded |
|---|---|
| Contact details removed from all published data | [complaints-and-redaction.md](complaints-and-redaction.md), [redaction-report.md](redaction-report.md) |
| Git history replaced with one fresh commit and pushed | [complaints-and-redaction.md](complaints-and-redaction.md), step 7 |
| Decisions on names, the archive address, the archivist and ticket costs | [complaints-and-redaction.md](complaints-and-redaction.md) |
| Comparison of the 2003 data model with the archive | [data-model-2003-vs-archive.md](data-model-2003-vs-archive.md) |
| Design for data sources and unique identifiers | [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md) |
| Docs made repo-only, with an index | [../README.md](../README.md); `docs` is excluded in `_config.yml` |
| Lectern icon restored in the site title | `_includes/header.html`, `assets/css/main.css` |
| Unpublished lectures removed, cancelled lectures marked (1 December 2026) | "Publication status" below; `scripts/extract_lecture_status.js`, `scripts/apply_lecture_status.js` |
| Placeholder speakers given no page (1 December 2026) | "Placeholder speakers" below; `scripts/placeholder-speakers.json`, `scripts/apply_placeholder_speakers.js` |
| Speakers with no lecture removed (1 December 2026) | "Speakers with no lecture" below; `scripts/remove_unattached_speakers.js` |
| Slugs replaced by unique identifiers (1 December 2026) | "Identifiers" below; `scripts/assign_uids.js` |
| List pages no longer download the full lecture file (1 December 2026) | "Page weight" below; `scripts/generate_list_files.js` |
| Lecture text formatted cleanly and safely (1 December 2026) | "Lecture text" below; `assets/js/format-text.js`, `scripts/check_text_formatting.js` |
| Exact duplicate institutions merged (1 December 2026) | "Duplicate institutions" below; `scripts/institution-merges.json`, `scripts/apply_institution_merges.js` |
| Small-screen menu fixed, "Search" added to the menu (1 December 2026) | "Header and menu" below |
| Search results show date and venue and group repeated talks (1 December 2026) | "Search" below |
| Two low-contrast colours fixed (1 December 2026) | "Colour contrast" below |
| What the original database shows, written down (1 December 2026) | [original-database.md](original-database.md) |
| Current listings from four organisers added to the site (1 December 2026) | "Current listings" below; `scripts/import_live_listings.js`, `data/sources/live-listings/` |
| Browse page rebuilt on a shared lecture tile and row (1 and 2 December 2026) | [../design/cards-rows-and-the-newspaper-idea.md](../design/cards-rows-and-the-newspaper-idea.md), "What is built"; `assets/js/listing.js`, `assets/js/browse.js`, "Listings" in `assets/css/main.css` |
| First test of bringing in current listings | `_experiments/gresham-autumn-2026/`, [../design/live-listings-and-meeting-experiments.md](../design/live-listings-and-meeting-experiments.md) |

## Current listings

Added on 1 December 2026, after the commit tagged `v1.0.0`, which is the state to go back to if this goes wrong.

The site now holds lectures that did not come from niminim: 269 upcoming lectures from 58 organisers, gathered from the organisers' websites that day in four batches. The counts in the rest of this paragraph are for the first three batches; the fourth is described under "The fourth batch: Edinburgh, Glasgow and Pitlochry" below. The third batch tried 100 organisers and found lectures at 33 of them. Of the 110 organisers tried in all, 75 have nothing on the site: some run no public lectures now, some have closed, many have listings that load by script and could not be read, and for three the only lectures found are held back. Each organiser's file in `data/sources/live-listings/` says which, in its `notes`, and the scraper's own summary of the third batch is in `hand-back.md` inside `lecture-list-run3.zip` in the same folder.

How it works:

- **The source files** are `data/sources/live-listings/*.md`, one per organiser. The format is set out in [../design/live-listings-scrape-brief.md](../design/live-listings-scrape-brief.md), which is also the brief for whoever gathers the listings.
- **`npm run live:import`** reads them and writes `lectures_live.json`, `speakers_live.json` and `institutions_live.json` in `assets/data`, then rebuilds the combined files and indexes. The niminim chunk files are not touched. If any source file has a fault, nothing is written.
- **`npm run live:remove`** takes every live record back out. On 1 December 2026 this was checked to leave every data file identical to the `v1.0.0` commit.
- **Identifiers** are `lec-liv-1`, `spk-liv-1`, `org-liv-1` and so on. A lecture is recognised by the address of its page on the organiser's site, and its number is saved in `data/sources/live-listings/ids.json` the first time it is seen. That file must be kept: it is what stops a lecture's address on our site changing when its title or date does.
- **Speakers** already in the archive are linked by writing their UID in the source file. This is done by hand, on evidence beyond the name. Of eight name matches in the first batch, five were the same person and three were not (a former MP and an art historian, for one). A speaker with `uid: null` gets a new record, with the description from the listing as their biography.
- **Venues.** A lecture on the organiser's own premises uses the organiser's record, with the room under "Additional Information". Any other venue gets a new record.
- **Topics** are chosen from the archive's existing list and written in the source file as paths.
- **`CHECK:` lines** in the source files are notes for the editor and are never published. A lecture marked `publish: false` is held back until someone rules on it. Ten are, all from the third batch: five research seminars whose pages do not say the public may attend, a film where the talk is the smallest part, a film and panel run by an outside body, a lecture filed under the wrong organiser, a postponed talk, and one duplicate (the Women's Library lecture already listed under LSE). Rulings so far, all made on 1 December 2026: a documentary or film with a Q&A or panel counts as a lecture; and a game show, two slide evenings, a masterclass, a family reading and a session for small practices were each let in.
- **On the lecture page**, a live listing shows a link to the organiser's own page, the date the details were gathered, and advice to check before travelling. Every lecture page now shows its start time.

### The fourth batch: Edinburgh, Glasgow and Pitlochry

Added later on 1 December 2026. The scraper tried 63 organisers in the three places and found lectures at 26 of them: 118 lectures, of which 107 are published and 11 held back. The scraper's own account of each organiser is `hand-back.md` inside `data/sources/live-listings/lecture-list-run4.zip`.

- **Organisers new to the archive.** Most of these organisers were never in niminim. The import script now accepts an organiser written with `uid: null`, a name and a town, gives it a record numbered like a new venue (`org-liv-13` and so on) and takes its web address from the file's `website`. Such a file is named `org-new-<name>.md`. Sixteen organisers were added this way; a seventeenth, the Royal College of Physicians of Edinburgh, has only a held-back lecture and so has no record yet. Three that the scraper marked as new were already in the archive and were linked to their records: the National Library of Scotland (`org-nim-3453`), the University of Edinburgh (`org-nim-2683`) and the University of Glasgow (`org-nim-1873`).
- **Venues matched to the archive:** Augustine United Church in Edinburgh (`org-nim-599`, 14 lectures) and the Gallery of Modern Art in Glasgow (`org-nim-100`). Twelve other venues are new records.
- **A venue left unmatched on purpose.** The Renfield Centre in Glasgow (`org-liv-14`) is very likely the building the archive holds as "Renfield St. Stephen's Church" (`org-nim-600`, 260 Bath Street), since renamed. They were not joined, because a lecture would then show the old name.
- **The Royal Scottish Geographical Society** gives each talk twice, in Glasgow and in Edinburgh, as two pages. They are two lectures here, as the archive always treated repeats. Its town is recorded as Perth, where the society is based; this came from memory, not from its file, and should be checked.
- **Speakers linked to archive records,** on evidence beyond the name: Val McDermid, Andrew Feinstein, Anne Pia, Hollie McNish, Sonia Corrêa and Maria Alvarez. Four other name matches were different people (an astronomer and an architectural historian both called Colin Cunningham, for one).
- **Wording taken out by hand.** The scraper again wrote "Not stated" for rooms, formats and speakers' roles (about 110 lines), and ten summaries said what the organiser's page did not say instead of describing the lecture. These were removed or reworded, and the brief now says so more firmly.
- **Held back (11):** four work-in-progress research seminars and a publication launch at the University of Edinburgh; a clinicians' webinar; a pre-recorded online talk; a live podcast; a baker's Christmas show; a gallery late opening; and an author talk followed by workshops. The Institut français film with a Q&A was published under the earlier ruling.
- **Not captured.** National Museums Scotland, the National Galleries of Scotland, the Royal Botanic Garden, Heriot-Watt, Strathclyde and several societies have programmes that could not be read, or list talks with no page of their own. The Royal Philosophical Society of Glasgow and Glasgow Women's Library bar Anthropic's crawlers in `robots.txt` and nothing was taken from them. Pitlochry Festival Theatre and the Royal Scottish Geographical Society were capped at 12 each.
- **48 of the 118 lectures state no price.**

Not done:

- **Nothing here has been seen in a real browser.** The page scripts were run against the new data in a stand-in browser, as on the rest of 1 December.
- **The home page's "Go today" and "Go this week"** are still the hand-picked 2019 lectures in `home_highlights.json`. Emptying `today` and `this_week` there would let the page choose by date, which would now pick current lectures.
- **"Recent lectures" on the home page** sorts latest date first, so the lecture furthest in the future comes first, not the next one to happen. The browse page had the same fault until it was rebuilt on 1 December 2026; it now opens on upcoming lectures, soonest first.
- **The site still describes itself as an archive of 2003 to 2018** in `_config.yml` and on the about page.
- **`source` is stamped on live records only.** Niminim records still have none, and there is no filter by source.
- **Keeping it current.** Nothing re-gathers the listings. They will go stale unless that is done regularly.
- **The scrape was partial.** The Royal Society returned nothing, and LSE, Gresham and the Royal Institution were only partly read. The brief sets out how to do better. The second batch followed it.
- **The third batch was capped at 12 lectures an organiser.** That left out about 28 at the Hay Festival, most of the Royal Geographical Society's programme, and 2 each at the National Army Museum and the University of Leeds.
- **Organisers that bar automated readers.** The British Museum, Benjamin Franklin House and the National Portrait Gallery name Anthropic's crawlers in `robots.txt`. Nothing was taken from the first or third. The one Benjamin Franklin House lecture came from its Eventbrite page.
- **A speaker listed by one name.** The Leeds lecture on Myanmar (`lec-liv-98`) names its speaker as "Sai" with the surname blacked out on the university's page, which looks deliberate. Only "Sai" is recorded. Nobody should fill in the rest.
- **Changed names.** The third batch found organisers that have been renamed or closed. Their web addresses have been corrected where that could be confirmed, but no names; see "Corrected web addresses".
- **Possible speaker matches left unlinked.** Oliver Bullough (`spk-nim-13563`) is probably the Hay Festival speaker of that name, but the page gives him no role.
- **A possible speaker match left unlinked.** Daniella Peled (`spk-liv-50`) may be the same person as `spk-nim-10773`, but neither record gives a role to confirm it.
- **No organiser has agreed to be listed.** [../design/live-listings-and-meeting-experiments.md](../design/live-listings-and-meeting-experiments.md) prefers organisers sending their programme, and says draft listings should be checked before going public. There are 148 `CHECK:` notes in the source files still open.

## Corrected web addresses

The scrapes of 1 December 2026 found organisers whose address on file no longer worked. 39 institution records have been corrected:

- **29 given a new address.** Each new address was requested once and either answered, or is where the old address now redirects. Three of them (Humanists UK, the Wiener Holocaust Library and Waterstones) refuse automated requests, so they rest on the redirect alone.
- **7 had `http://` put in front of an address typed without it**, which had made the link fail. Five of the seven answer. Battle of Ideas and Brick Lane Circle do not answer properly, so their links are now well formed but still lead nowhere useful.
- **3 had their address taken away** (Borders, Own-it and the Enterprise Centre), because the scraper found the address now leads to an unrelated site and found no successor.

How it works:

- The corrections are listed in `scripts/institution-corrections.json`, each with the date it was checked and a note saying why. `scripts/apply_institution_corrections.js` applies them, as a step in `npm run data:tidy`. A corrected record gains a `revised` date.
- This is the overrides file that [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md) left undecided, in a first form that covers one field, `url`, on institutions. Other fields and record types can be added to it when needed.

Not corrected:

| What | Which |
|---|---|
| New address found but could not be confirmed | Grant Museum of Zoology and the Centre for Research in Modern European Philosophy (both refuse automated requests, with no redirect from the old address); University Gallery, Northumbria (did not answer) |
| Successor not confirmed by the organisation's own pages | Institute of Ideas (probably now the Academy of Ideas), MindFields College (probably Human Givens College), inner space Brahma Kumaris (an Eventbrite page only) |
| Dead address with nothing to replace it | Ottakar's, Big Ideas, EnlightenNext, London Jewish Cultural Centre, and the two De Montfort lecture series |
| No address on file at all | 12 organisers, including the British Museum, the University of Leeds and Chawton House. Left empty because nothing records why they are empty |
| Names | No name has been changed. Several organisers have been renamed: Glyndwr University is Wrexham University, the British Humanist Association is Humanists UK, the Wiener Library is the Wiener Holocaust Library, Plymouth City Museum is The Box |

Only the 110 organisers the scrapes visited have been looked at. The archive holds a web address for most of its 2,313 institutions, and many will have died since 2019.

## Publication status

The export that produced the archive took every lecture in the original database, including ones the live site never showed. The original database (a MySQL dump, kept in `_mysql-archive/`, which git ignores) records each lecture's status.

| Status in the database | Lectures | In the archive |
|---|---|---|
| Published | 15,043 | Yes |
| Published, then cancelled | 203 | Yes, struck through and labelled "Cancelled" |
| Unsubmitted: created by an organiser, never published | 570 | No |
| Rejected: sent back by a moderator | 31 | No |

Removing the 601 lectures also removed 228 speakers and 62 institutions that appeared nowhere else, leaving 15,246 lectures, 16,676 speakers and 2,458 institutions.

- `scripts/lecture-status.json` lists the lecture numbers in each group. It holds no personal data.
- `scripts/lecture-status-overrides.json` can list lecture numbers to keep despite their status.
- **If the published data is ever regenerated from the offline master, run `npm run data:tidy` after the redaction.** It applies this step and the two below, in order. Otherwise the 601 lectures come back.
- The removed lectures are still in the git history from before 1 December 2026.
- `home_highlights.json` names one removed lecture as its "today" pick. The home page falls back to choosing one by date.

## Placeholder speakers

Some speaker records were never a person. There are three kinds:

- stand-ins an organiser typed when the speaker was not known, such as "TBC" and "n/a"
- descriptions, such as "Museum curatorial staff"
- markers left by the original team. When someone asked to be removed from the live service and there was no developer to delete the record safely, the name was overwritten with text such as "delete me" so that it could be found and removed later.

Each had its own speaker page and a line in the speakers list. They now have neither. The wording stays on the lecture as plain text with no link.

- 626 speaker records were removed, under 137 different names. 819 mentions on 822 lectures became plain text. The archive now lists 16,050 speakers.
- `scripts/placeholder-speakers.json` is the list of names. Only an exact match counts, so a real person whose record includes a word such as "curator" is untouched. Edit the list by hand and run `npm run speakers:placeholders`.
- An overwritten name cannot be recovered from the database, which holds only the final state. Where a person was removed this way, their name may still appear in the text of a lecture. Nothing in the data shows which lectures those are, so the "report a problem" route is the safeguard.

## Speakers with no lecture

575 speaker records were attached to no lecture, so each had a page with nothing on it. They have been removed, leaving 15,475 speakers, every one attached to at least one lecture.

- The original database has no lecture for any of them: 545 have no link at all and 30 are linked only to lectures that were deleted from the database. Nothing was lost in the export.
- The original system created a speaker record when a name was typed and almost never deleted one (18 deletions in 16,930 records). A record was left behind when its lecture was deleted, when the speaker was taken off a lecture, or when a name was typed a second time.
- Some will be people taken off a listing at their own request, so they must not be reattached by guesswork.
- The rule is general: `scripts/remove_unattached_speakers.js` removes any speaker no lecture refers to.

## Identifiers

Slugs were made from titles and names, so they were not unique: 499 lectures and 963 speakers shared one with another record, and a link could only ever reach one of them. The original database never had slugs.

- Every lecture, speaker and institution now has a UID, such as `lec-nim-16341`, `spk-nim-15758` or `org-nim-704`, following [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md). It is worked out from the record's type and number.
- Page addresses use it: `/lecture/?id=lec-nim-16341`. Every record is now reachable.
- The `slug` field has been taken out of the data. Topics keep their plain numbers.
- Old links still work. `legacy_slugs_lectures.json`, `legacy_slugs_speakers.json` and `legacy_slugs_institutions.json` map each old slug to its UID. A page asked for an old slug goes straight to the record. If several records shared the slug (197 lecture slugs, 171 speaker slugs, 177 institution slugs), the page lists them to choose from.
- A link to a lecture that was removed says it was not found and may have been removed.
- `home_highlights.json` names its picks by UID. The "today" pick was a removed lecture and is now empty, so the home page chooses one by date.
- This is the last step of `npm run data:tidy`.

## Page weight

The home, browse and search pages each downloaded `lectures.json`: 32MB, or 8.6MB as compressed in transit. They now read small files made for them by `scripts/generate_list_files.js`.

| Page | Reads | Compressed size | Before |
|---|---|---|---|
| Home | `home_lectures.json` | 0.1MB | 8.6MB |
| Browse and search | `lectures_list.json` | 2.6MB | 8.6MB |
| Speakers | `speakers_list.json` | 0.2MB | 0.5MB |

- When the files were introduced the pages showed exactly what they had before. This was checked by comparing each page's output from the small file and from the full file: the home highlights on 78 dates through the year, browse with and without a category, three searches, and the speakers list.
- `home_lectures.json` holds the three most recent lectures for each day of the year, plus the hand-picked ones. If `home_highlights.json` is edited, run `npm run generate:lists` so the new picks are included. The site build on GitHub also runs it.
- `lectures.json` stays in the repository as the source the generator scripts read. Topic, speaker and institution pages fall back to it only if their index file fails to load.
- `lectures_list.json` grew from 2.3MB to 2.6MB compressed on 1 December 2026, when start time, price and the day added were put in it for the rebuilt browse page.
- Browse could be made lighter still. It opens on upcoming lectures, which are a few hundred of the 15,515, so it could read a small file of those first and fetch the full list only when past lectures are asked for. Not done; worth it only if 2.6MB proves slow.

## Lecture text

Organisers typed descriptions as plain text, sometimes with the Textile markup the original site offered, sometimes with their own HTML. The lecture page used to put that text straight into the page and turn every line break into two, so a blank line became four line breaks and stray `<` or `&` characters were left for the browser to guess at.

`assets/js/format-text.js` now turns the text into a small fixed set of tags when the page is shown. **The stored text is not changed.**

- A blank line makes a paragraph; a single line break is one line break.
- Lines starting with a dash, asterisk or bullet become a list, and numbered lines a numbered list. A wrapped line joins the item above it.
- Web addresses become links, whether typed plainly, as Textile (`"text":address`) or as HTML.
- Textile bold, italics and headings are honoured, as are the few HTML tags organisers used. Anything else is shown as text, never run as HTML.
- **Images are kept.** Descriptions embed 436 images that were uploads to the original site, typed as HTML or as Textile (`!/assets/images/974.jpg!`, with `<` or `>` in front to sit the image left or right, and sometimes a size and a caption). They are shown from our own copies in `assets/images/sm/`, on the side the organiser chose. 37 that repeat the lecture's main image are not shown twice, which leaves 399 shown across 335 lectures. One has no copy in that folder and is hidden. The 5 images on other sites are left out.
- Where the redaction replaced both halves of a link, or several details in a row, the page shows one `[contact details removed]` marker, not two.
- Titles, synopsis snippets and keywords in lists are shown as escaped plain text.

Safety net: after formatting, the words in the result are compared with the words in the original. If they differ, that text is shown as plain paragraphs. `node scripts/check_text_formatting.js` runs this over the whole archive: on 1 December 2026 all 14,151 descriptions and 15,242 synopses formatted in full, none fell back, and only permitted tags appeared.

`node scripts/check_text_formatting.js --sheet` writes `_experiments/text-formatting/index.html`, a before-and-after page of 40 real lectures grouped by kind of formatting. Open it in a browser; it needs no server.

Not covered: speaker names, institution names and topic names are still put into pages unescaped.

## Duplicate institutions

The original site gave each organiser their own list of venues and of organising institutions, entered on separate forms. A place used by several organisers, or by one organiser as both venue and organiser, was entered more than once. Conway Hall had two records with the same name and address; the Royal Institution had five.

Only the certain cases have been merged: the same name and the same full postcode. A leading "The", "Ltd", capital letters and punctuation are ignored in the name.

- 145 duplicate records in 121 groups were folded into the record with the most lectures. 844 lectures now point at the kept record. The archive lists 2,313 institutions.
- Where the kept record had an empty field that a duplicate had (website, address, county), it took it: 26 fields.
- `scripts/institution-merges.json` holds the merges as pairs of identifiers, duplicate to kept. It can be added to by hand. To undo a merge, delete its line and rebuild from the offline master.
- An old address for a duplicate opens the kept record, through `assets/data/merged_institutions.json`.
- The matching used postcodes from the original database, because the published data shortens the postcode of anything not clearly public premises (1,074 of the institutions). Only identifiers go in the merge file, so nothing redacted is published by it. `npm run institutions:find-duplicates` reruns the matching; it needs the dump and only ever adds lines.
- Applying the merges is a step in `npm run data:tidy`.

Left as they are, by decision on 1 December 2026, because each needs a person to judge:

| Kind | Roughly |
|---|---|
| Same name and city, postcode missing or partial on one record | 99 groups |
| Same name, different full postcodes (branches, or a move) | 35 groups |
| Same postcode and website, different names (a society and the hall it meets in) | 57 groups |
| A room or building inside another institution | 32 records |

These counts were taken from the published data before the merge and will be a little lower now.

## Header and menu

Below 768px the four header links were hidden behind a menu button that had no size and no colour, so on a phone the links could not be reached.

- The button now shows three bars and the word "Menu", to the right of the title, 44px tall.
- The links open in a panel under the header. The button reports open or closed to screen readers, and Escape closes the panel.
- With scripts off, the links are listed under the title. A one-line script in `_layouts/default.html` adds a `js` class that the styles use to collapse the menu only when it can be opened.
- "Search" was added as the first link, in `_config.yml`. To make room for five links, the space between them was reduced and the header now switches to the button at 900px. The rest of the layout still changes at 768px.

Files: `_includes/header.html`, `_layouts/default.html`, `assets/js/main.js`, `assets/css/main.css`.

Not done: the speakers page lays its list out in columns at least 300px wide, which would overflow on a 320px screen such as the first iPhone SE.

## Search

The search page uses about a hundred lines of plain JavaScript in `assets/js/search.js`. There is no search library. It reads `lectures_list.json` and looks for the typed text, as one phrase, in each lecture's title, synopsis and keywords.

Changed on 1 December 2026:

- Each result shows its date and venue.
- The same talk given more than once, entered as several lectures, is one tile with a line for each date. Lectures are grouped when the title and the speakers are the same. If the venue changes, each line names the venue and town; if not, the venue is given once. More than ten dates are folded behind a "Show all" line.
- A count of matching lectures is shown, and up to 20 tiles.

Parked, by decision on 1 December 2026:

- **A search box on the home page or in the header** that passes the typed words to the search page. An alternative home page, `index-rev.html`, has a hero section with a search box (`_includes/home-page-hero.html`), but its button discards what was typed.
- **Better matching:** each word matched separately, title and speaker matches ranked first, speakers and venues searched, plurals and typing errors allowed for. The next step up would be the MiniSearch library, vendored into the repository.
- **Removing Pagefind.** The search page asks for two Pagefind files that the build never produces, waits just under a second, then starts the built-in search.

## Colour contrast

A design check on 1 December 2026 flagged three items, all older than that day's work.

- Fixed: the active tab on the topics page and the "Loading lectures..." text on the browse page used `#007bff`, which gave 4.0:1. Both now use `#0062cc`, at 5.8:1.
- The browse page was rebuilt later that day and no longer has either item: the loading text is plain grey and numbered pages replaced "Load More".
- Not fixed where it remains: the "Load More" button. White text on the site-wide button blue (`--color-science`, `#4A90E2`) is about 3.3:1. That colour belongs to every primary button and to the science category, so it is a decision for the site's design as a whole.

## To check in a browser

1. **A lecture page with a list and a link**, such as `/lecture/?id=lec-nim-14321`: paragraphs, bullets, no runs of blank lines.
2. **A lecture with an image set to the left**, such as `/lecture/?id=lec-nim-5425`: the image sits beside the text, and a single "[contact details removed]" appears.
3. **A cancelled lecture**, such as `/lecture/?id=lec-nim-7823`: the title is struck through with a "Cancelled" label.
4. **A placeholder speaker**, such as `/lecture/?id=lec-nim-3953`: "Museum Curatorial Staff" is plain text, not a link.
5. **Old links:** `/lecture/?slug=ucl-lunch-hour-lecture` lists 19 lectures to choose from; `/institution/?slug=conway-hall` opens Conway Hall.
6. **The home page highlights** appear promptly, with three cards.
7. **Search for "welsh":** the Cliff Gordon talk is one tile with six dated lines.
8. **The menu on a phone-width screen** opens and closes, and at about 800px wide the button has taken over from the row of links. The tagline under the title may wrap to two lines; hiding it on small screens is the simple remedy.
9. **The before-and-after page**, `_experiments/text-formatting/index.html`, opened directly as a file.
10. **The browse page**, `/browse/`: six tiles then rows; changing "Sort by" to cheapest first puts prices in the large slot; "Next" changes the address and the back button returns; `/browse/?category=music&show=upcoming` shows one wide tile; at phone width one tile is kept and each row's price sits under its title. The standard tiles use the split layout: date on a strip of picture, text on a pale block.

## Loose ends from the redaction

1. **Purge the old history from the working computer.** Done on 30 November 2026: the old commits were expired and deleted from the hidden `.git` folder, which went from 788MB to 433MB. A check found no old commit and no unreachable object left.
2. **Look at the live site in a browser.** The page scripts were tested against the redacted data with a test harness, not in a browser. Check a lecture page, a speaker page and the three institutions marked private (ids 809, 2318 and 1324).
3. **Check that `/docs/system/README.md` on the live site now returns "not found".**
4. **Look at the lectern in the header** and adjust its size or position if needed (`.site-title-lectern` in `assets/css/main.css`).
5. **A screenshot to review.** `_new-skin/legacy_for_reference/publisher_home.png` shows a named organiser's account as logged in. The folder is ignored by git, so this only matters if those files are ever published.
6. **Backups.** `_new-skin/` is no longer in git, so it exists only on the working computer and in the site owner's own backups. The unredacted data exists only on the external drive.

## Designed but not built

- **The contact page and "report a problem" links.** Wording and behaviour are set out in [complaints-and-redaction.md](complaints-and-redaction.md) under "The contact block". Until this is built, the site still offers no way to complain.
- **The rest of the identifier proposal.** Identifiers are built (see "Identifiers" above), and the first new source has its own folder (see "Current listings" above). Still to do from [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md): the `source` field on niminim records, moving the niminim files into a folder of their own, the filter by source, and `same_as.json`.
- **Cards, rows and the newspaper layout.** Agreed on 1 December 2026 and set out, with a suggested order of building, in [../design/cards-rows-and-the-newspaper-idea.md](../design/cards-rows-and-the-newspaper-idea.md). It replaces the four ways a lecture is drawn today with one row and one card, and covers sorts and filters, the home page, recommendations pages and related lectures from the archive. **Partly built on 1 and 2 December 2026:** the shared tile and row and the browse page. The layout of the standard tile is still being chosen, and browse carries a temporary control for comparing two versions. See "What is built" at the end of that note.
- **Near-duplicate institutions, and duplicate speakers.** Only exact institution matches are merged (see "Duplicate institutions" above). The merge file can take more lines by hand.

## Known and left for now

- **Names are put into pages unescaped.** Speaker, institution and topic names go into the page as they are. Nothing harmful was found in them. Lecture titles, descriptions, synopses and keywords are now escaped.
- **Roles in speaker names.** About 320 speaker records carry "Chair:", "Respondent:" or similar in front of a real name. Left by decision.
- **One lecture names an institution that has no record** (`org-nim-412`). It was missing from the original export.
- **One lecture date has a faulty time**, stored as "1 day, 0:30:00" (`lec-nim-16197`). It came from the export.
- **Topics with the same name in several branches** each have their own page.
- **Removed lectures are still in the git history** from before 1 December 2026.
- **The full lecture file is stored twice in the repository,** as chunks and as `lectures.json`.
- **Not carried over from the original database:** image descriptions for alt text, the county-to-region map, and popularity counts. See [original-database.md](original-database.md), which now has a closer look at each under "A closer look at the leftovers". The original site's copy is kept for reference in `docs/content/original-site-copy.txt`.

## Ideas, not yet designed

- Tidying text artefacts in the data: HTML codes and tags, stray control characters, doubled spaces. Counts are in the session notes below.
- Completing the Gresham listings from their website, then approaching Gresham.
- A prototype of meeting at lectures, as a separate project.
- A "what the nation was talking about" page by year.

## Notes that are not recorded elsewhere

- **Text artefacts found in the data.** These are no longer shown on lecture pages or in lists, because the text is cleaned when displayed (see "Lecture text"). The stored text still has them: HTML codes such as `&amp;` in 51 lecture titles, 17 speaker names, 3 institutions and about 200 descriptions; HTML tags in 7 titles and about 170 descriptions; stray control characters in 2 titles and 2 descriptions; mis-encoded quotation marks in 3 descriptions; doubled or trailing spaces in about 2,600 speaker names and 1,500 titles.
- **The site cannot be built on the working computer as it stands.** The Jekyll gems listed in the Gemfile were not installed there on 30 November or 1 December 2026; `bundle install` is needed first. Headless Chrome also crashed there, so no screenshots were taken. On 1 and 2 December a local Jekyll server run by the site's owner was serving the site at `http://127.0.0.1:4000/LL-2025/`, and changed pages, scripts and data were fetched from it to confirm they were being served. A change to `_config.yml`, such as the `listing` numbers, is only read when that server is restarted.
- **The redaction script reads `assets/data/` by default,** which now holds the redacted copy. To run it from the originals, point it at the offline master with `--in`.
- **The card lab, editorial lab and tile lab pages** (`/card-lab/`, `/editorial-lab/` and `/tile-lab/`) are design playgrounds, kept out of the sitemap. The first two show designs that are being replaced; the tile lab can go once the home page is rebuilt.
- **Screenshots for review** are dropped into `_experiments/`, looked at, acted on and deleted. `.gitignore` keeps files named `Screenshot*.png` there out of commits. Seven committed on 1 December 2026 were deleted the next day but remain in the history, as do the reference screenshots in `_experiments/cards/` (18MB) and `_experiments/tile-examples/` (14MB), which are still in the working tree. The repository's history was 417MB on 2 December 2026; making it smaller would mean rewriting the history.
