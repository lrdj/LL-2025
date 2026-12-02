# Docs

Notes kept with the repository. They are read here on GitHub and are not published on the live site.

**Picking the project up again? Start with [system/status-and-next-steps.md](system/status-and-next-steps.md).**

**Had a complaint about a page? Start with [system/complaints-and-redaction.md](system/complaints-and-redaction.md).**

## System

How the archive's data is structured and looked after. See also the [system index](system/README.md).

| Document | What it covers |
|---|---|
| [status-and-next-steps.md](system/status-and-next-steps.md) | What has been done, how the published data is prepared, what is left, and what is only an idea |
| [original-database.md](system/original-database.md) | What the original database shows about how the live service worked, and the decisions that followed |
| [complaints-and-redaction.md](system/complaints-and-redaction.md) | Who is responsible for the archive's content, how people can complain, what personal data was removed and how |
| [redaction-report.md](system/redaction-report.md) | Counts from the redaction run of 30 November 2026 |
| [data-model-2003-vs-archive.md](system/data-model-2003-vs-archive.md) | The original 2003 data model compared with what the archive data holds |
| [post-niminim-UID-data-identification-strategy.md](system/post-niminim-UID-data-identification-strategy.md) | Recording which data set each record came from, and unique identifiers for records |
| [refactor-plan-18Oct2025.md](system/refactor-plan-18Oct2025.md) | Refactoring plan for the site's scripts |

## Content

Text from the original Lecture List service, kept for reference.

| Document | What it is |
|---|---|
| [about.md](content/about.md) | The original "about this site" page |
| [contact.md](content/contact.md) | The original contact page, with personal contact details removed |
| [closure.md](content/closure.md) | The announcement that the service was closing |
| [original-site-copy.txt](content/original-site-copy.txt) | All 30 rows of site copy from the original database in one text file, with contact details removed. For reference; not built into the site |

## Design

| Document | What it is |
|---|---|
| [live-listings-and-meeting-experiments.md](design/live-listings-and-meeting-experiments.md) | Ideas for current listings and for meeting at lectures, with the first experiment |
| [live-listings-scrape-brief.md](design/live-listings-scrape-brief.md) | Brief for the agent that gathers current listings, including the file format the import script reads |
| [cards-rows-and-the-newspaper-idea.md](design/cards-rows-and-the-newspaper-idea.md) | The agreed design direction of 1 December 2026: the newspaper idea, lecture rows and cards, the grid, sorts and filters, the home page, recommendations pages and related lectures. The tile, the row and the browse page are built, with the layout of the standard tile decided on 2 December 2026; the other pages are not |
| [Codex-plan-backlog.md](design/Codex-plan-backlog.md) | Backlog of planned work |
| [Dating-overlay-briefing-notes.md](design/Dating-overlay-briefing-notes.md) | Briefing notes for the dating overlay |
| [2014/](design/2014) | Visual designs from 2014: page images and a design PDF |

## Experiments

Kept outside `docs`, in `_experiments/` at the top of the repository.

| Folder | What it is |
|---|---|
| [gresham-autumn-2026](../_experiments/gresham-autumn-2026/README.md) | Turning an organiser's PDF leaflet into draft listings |
| [meetups-r0.1](../_experiments/meetups-r0.1/README.md) | Single-file prototype comparing four ways of meeting after a lecture |
| `cards` | Screenshots of the card lab and editorial lab pages, the designs being replaced |
| `tile-examples` | Screenshots of the site used as the reference for the lecture tile; described in [cards-rows-and-the-newspaper-idea.md](design/cards-rows-and-the-newspaper-idea.md) |
| [text-formatting](../_experiments/text-formatting/index.html) | Before-and-after page for how lecture descriptions are formatted; made by `scripts/check_text_formatting.js --sheet` |
