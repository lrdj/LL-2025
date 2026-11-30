# Where things stand

Last updated 30 November 2026, at the end of a long working session. Start here when picking the project up again.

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
| First test of bringing in current listings | `_experiments/gresham-autumn-2026/`, [../design/live-listings-and-meeting-experiments.md](../design/live-listings-and-meeting-experiments.md) |

## Loose ends from the redaction

1. **Purge the old history from the working computer.** Done on 30 November 2026: the old commits were expired and deleted from the hidden `.git` folder, which went from 788MB to 433MB. A check found no old commit and no unreachable object left.
2. **Look at the live site in a browser.** The page scripts were tested against the redacted data with a test harness, not in a browser. Check a lecture page, a speaker page and the three institutions marked private (ids 809, 2318 and 1324).
3. **Check that `/docs/system/README.md` on the live site now returns "not found".**
4. **Look at the lectern in the header** and adjust its size or position if needed (`.site-title-lectern` in `assets/css/main.css`).
5. **A screenshot to review.** `_new-skin/legacy_for_reference/publisher_home.png` shows a named organiser's account as logged in. The folder is ignored by git, so this only matters if those files are ever published.
6. **Backups.** `_new-skin/` is no longer in git, so it exists only on the working computer and in the site owner's own backups. The unredacted data exists only on the external drive.

## Designed but not built

- **The contact page and "report a problem" links.** Wording and behaviour are set out in [complaints-and-redaction.md](complaints-and-redaction.md) under "The contact block". Until this is built, the site still offers no way to complain.
- **The identifier scheme.** Records still use niminim's numbers and slugs. Nineteen lectures sharing one slug, and similar cases, remain unreachable until pages look records up by identifier.
- **A `same_as` file** for records that describe the same person or place.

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
