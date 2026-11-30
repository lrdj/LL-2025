# Experiment: Gresham College autumn 2026 leaflet

Carried out 30 November 2026. Status: a draft to learn from. Nothing here is part of the published archive.

## The question

Organisers of the original Lecture List often asked "can't we just send you our schedule PDF?". This tests whether a published programme leaflet can be turned into records in the archive's own format with little effort, and how those records connect to what the archive already holds.

## What was done

1. The public leaflet was downloaded from Gresham College's website. The PDF itself is not kept here; its address is recorded in `listings.json`.
2. Its text was extracted with `pdftotext`.
3. A language model (Claude) read the text and wrote one record per lecture, in the archive's record shape, with the source and identifier fields from `docs/system/post-niminim-UID-data-identification-strategy.md`.
4. Speakers, venues and the organiser were compared with the archive by name.

## Files

| File | What it is |
|---|---|
| `listings.json` | 44 draft lecture records and a description of the source |
| `preview.html` | A page showing the listings. Open it directly in a browser; it needs no server and no internet connection |

## What it showed

**The conversion works.** All 44 lectures in the leaflet came through with a date, title, speakers and venue. The leaflet's defaults ("all lectures take place at 6pm and in Barnard's Inn Hall unless otherwise stated") were applied and marked on each record, so it is clear which details were stated and which were assumed.

**A leaflet is not a complete source.**

- 7 titles are cut short in the leaflet with "..." and need completing from the website.
- Only 6 lectures have a description. For those, a one-sentence summary was written for this draft; Gresham's own wording was not copied.
- No lecture has its own web address in the leaflet, so the records link only to the leaflet and the general what's-on page.
- No topics. A broad category was suggested by the model for each lecture and is marked as a suggestion.

**Matching by name finds candidates, not identities.**

- 9 of 36 speakers have a record of the same name in the archive. Seven look like the same person. Two are probably different people who share a common name; these are flagged in the data.
- Barnard's Inn Hall, where most of these lectures are held, has no record of its own. The archive files it as the address of the "Gresham College" record, which was used as a venue 270 times. A name comparison alone missed it.
- Conway Hall matched three separate archive records, which is the duplicate problem described in the strategy document.

**There is a real gap to fill.** The archive holds 393 lectures organised by Gresham College, the latest from 2014.

## What this means for the design

- The record shape and the identifier scheme held up without change.
- A record needs to say which of its details were stated by the source and which were filled in from defaults.
- A `same_as` review step is unavoidable, and it needs a person or a careful second pass, not just a name comparison.
- A second pass against the organiser's website would complete the titles, add a web address for each lecture and add descriptions. That raises the question of how much of their text may be reused; their terms and conditions do not offer an open licence.

## Before any of this is shown publicly

These are real, current events. A wrong date or venue could send someone to the wrong place, so the listings should not go on the public site until they have been checked against Gresham's website or confirmed by Gresham.
