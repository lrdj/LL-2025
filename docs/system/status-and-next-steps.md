# Where things stand

Last updated 1 December 2026. Start here when picking the project up again.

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
| First test of bringing in current listings | `_experiments/gresham-autumn-2026/`, [../design/live-listings-and-meeting-experiments.md](../design/live-listings-and-meeting-experiments.md) |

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
| Browse and search | `lectures_list.json` | 2.3MB | 8.6MB |
| Speakers | `speakers_list.json` | 0.2MB | 0.5MB |

- The pages show exactly what they did. This was checked by comparing each page's output from the small file and from the full file: the home highlights on 78 dates through the year, browse with and without a category, three searches, and the speakers list.
- `home_lectures.json` holds the three most recent lectures for each day of the year, plus the hand-picked ones. If `home_highlights.json` is edited, run `npm run generate:lists` so the new picks are included. The site build on GitHub also runs it.
- `lectures.json` stays in the repository as the source the generator scripts read. Topic, speaker and institution pages fall back to it only if their index file fails to load.
- Browse could be made lighter still by loading one year at a time. Not done; worth it only if 2.3MB proves slow.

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

## Loose ends from the redaction

1. **Purge the old history from the working computer.** Done on 30 November 2026: the old commits were expired and deleted from the hidden `.git` folder, which went from 788MB to 433MB. A check found no old commit and no unreachable object left.
2. **Look at the live site in a browser.** The page scripts were tested against the redacted data with a test harness, not in a browser. Check a lecture page, a speaker page and the three institutions marked private (ids 809, 2318 and 1324).
3. **Check that `/docs/system/README.md` on the live site now returns "not found".**
4. **Look at the lectern in the header** and adjust its size or position if needed (`.site-title-lectern` in `assets/css/main.css`).
5. **A screenshot to review.** `_new-skin/legacy_for_reference/publisher_home.png` shows a named organiser's account as logged in. The folder is ignored by git, so this only matters if those files are ever published.
6. **Backups.** `_new-skin/` is no longer in git, so it exists only on the working computer and in the site owner's own backups. The unredacted data exists only on the external drive.

## Designed but not built

- **The contact page and "report a problem" links.** Wording and behaviour are set out in [complaints-and-redaction.md](complaints-and-redaction.md) under "The contact block". Until this is built, the site still offers no way to complain.
- **The rest of the identifier proposal.** Identifiers are built (see "Identifiers" above). Still to do from [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md): the `source` field, one folder per source, and the filter by source.
- **Near-duplicate institutions, and duplicate speakers.** Only exact institution matches are merged (see "Duplicate institutions" above). The merge file can take more lines by hand.

## Ideas, not yet designed

- Tidying text artefacts in the data: HTML codes and tags, stray control characters, doubled spaces. Counts are in the session notes below.
- Completing the Gresham listings from their website, then approaching Gresham.
- A prototype of meeting at lectures, as a separate project.
- A "what the nation was talking about" page by year.

## Notes that are not recorded elsewhere

- **Text artefacts found in the data (not fixed):** HTML codes such as `&amp;` in 51 lecture titles, 17 speaker names, 3 institutions and about 200 descriptions; HTML tags in 7 titles and about 170 descriptions; stray control characters in 2 titles and 2 descriptions; mis-encoded quotation marks in 3 descriptions; doubled or trailing spaces in about 2,600 speaker names and 1,500 titles.
- **The site cannot be built on the working computer as it stands.** The Jekyll gems listed in the Gemfile were not installed there on 30 November 2026; `bundle install` is needed first.
- **The redaction script reads `assets/data/` by default,** which now holds the redacted copy. To run it from the originals, point it at the offline master with `--in`.
- **The card lab and editorial lab pages** (`/card-lab/` and `/editorial-lab/`) are design playgrounds, kept out of the sitemap.
