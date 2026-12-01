# Data sources and record identifiers after niminim

Status: proposal, not yet built. Written 29 November 2026.

## Summary

All the data in the current site was assembled by an organisation called niminim. The next version of the site will add data from other sources, and will test new ways of sourcing and structuring it.

This document sets out two decisions that let old and new data live together:

1. Every record says which data set it came from, so the site can show or filter niminim data and post-niminim data.
2. Every record has a site-wide unique identifier (UID), so records from different sources can never be confused with each other.

The approach uses plain JSON files and the existing Node build scripts. It needs no database.

## Terms

| Term | Meaning |
|---|---|
| Source | A data set with one origin. Niminim is the first source. Each new way of sourcing data is another. |
| Post-niminim | Any record whose source is not niminim. This is worked out, not stored. |
| Record | One lecture, speaker or institution. |
| Institution | A venue or an organiser. The current data keeps both in one list with one set of numbers. |
| Source id | The identifier a record had inside its own source, such as niminim's lecture number 16341. |
| UID | The site-wide identifier this document proposes, such as `lec-nim-16341`. |
| Slug | The readable text used in a URL, such as `conway-hall`. |

## Part 1: recording where data came from

### Record the source, not the date

Whether a record is niminim or post-niminim is a fact about where it came from. Dates cannot stand in for it:

- a lecture from 2015 that is added next year is post-niminim
- a niminim lecture can have a date in the future
- the `added` field only exists on lectures

So each record carries an explicit `source` field.

### A registry of sources

One small file, `sources.json`, lists every source:

```json
[
  {
    "id": "niminim",
    "code": "nim",
    "label": "Niminim archive",
    "acquired": "2025-10-12",
    "notes": "Original data set. Frozen: never edited."
  }
]
```

- `id` is the value that appears in each record's `source` field.
- `code` is the short form used inside UIDs (see part 2).
- `acquired` above is the date the current summary file was generated. Replace it with the real hand-over date if that differs.

Adding a source means adding one entry here and one folder of data.

### Why a source field and not a yes/no flag

A flag such as `is_niminim` works for two data sets and breaks at three. The plan is to test several ways of sourcing data, so each needs its own name. "Post-niminim" then simply means "source is not niminim", and any other grouping is just as easy.

### Keep each source's files separate and frozen

```
data/sources/niminim/     lectures_*.json, speakers_*.json, institutions_*.json
data/sources/<new-id>/    whatever shape the new source has
assets/data/              merged output that the site reads
```

- The niminim files are not edited for routine reasons. The build script stamps `source` on each record from the folder name, so the existing records get tagged without anyone touching 87MB of data.
- The one exception is redaction. The copy in the repository is a redacted one, with the complete original kept offline, and a removal request means the data itself is taken out. See [complaints-and-redaction.md](complaints-and-redaction.md).
- Each new source can keep its own structure. A small adapter script per source converts it into the common record format.
- `scripts/merge_data.js` already joins the chunked files together. It would grow to read one folder per source, run the adapter, and stamp `source` and `uid`.

### Mixed records are normal

A niminim speaker who gives a newly added lecture stays a niminim speaker. Only the lecture is post-niminim. The filter applies to whatever is being listed: a list of lectures filters on the lecture's source, a list of speakers on the speaker's.

### Corrections to old records

`source` means origin and never changes. If a niminim speaker's biography is corrected later, the record keeps `"source": "niminim"` and gains a `revised` date. Tracking the origin of each individual field would be far more work than it is worth.

Corrections should not be made in the frozen niminim files. They belong in a separate overrides file that the build applies on top. The format of that file is still to be decided.

Removals are different from corrections. An override only hides data that is still in the repository, so anything removed for privacy or after a complaint has to come out of the source files themselves.

### Filtering on the site

- Put `source` in the light index files (`lectures_index.json`, `view_recents.json`, and the speaker and institution indexes), so pages can filter without loading full records.
- Offer one three-way control: all, niminim, post-niminim.
- Mirror the choice in the URL as `?source=niminim`, so a filtered view can be linked to.
- If filtering 15,000 or more rows in the browser feels slow, build a per-source index the same way `scripts/generate_reverse_indexes.js` builds the speaker and topic ones.

## Part 2: unique identifiers

### The problem

Checked against the current data on 29 November 2026:

| Type | Records | Number range | Numbers unique within type | Duplicate slugs |
|---|---|---|---|---|
| Lectures | 15,847 | 42 to 16350 | yes | 373 |
| Speakers | 16,904 | 1 to 16930 | yes | 734 |
| Institutions | 3,458 | 2 to 3480 | yes | 405 |

Three things follow.

**Numbers overlap between types.** Niminim numbers each type separately, so 704 is a lecture, a speaker and an institution at once. Only the type tells them apart.

**Numbers will overlap between sources.** A new source will start its own numbering. Its speaker 704 is a different person from niminim's speaker 704. A lecture record that says `"speakers": [{"id": 704}]` would then point at the wrong person.

**Slugs are already not unique.** Nineteen lectures share the slug `ucl-lunch-hour-lecture`. Lecture and speaker pages look records up by `?slug=` alone, so some of these duplicates are probably unreachable on the current site. Which record wins has not been checked.

### The scheme

A UID is built from three parts:

```
<type>-<source code>-<source id>
```

| Example | Meaning |
|---|---|
| `lec-nim-16341` | lecture, niminim, niminim's number 16341 |
| `spk-nim-15758` | speaker, niminim, niminim's number 15758 |
| `org-nim-704` | institution, niminim, niminim's number 704 |
| `spk-<new>-42` | speaker 42 from a new source |

Type prefixes:

| Prefix | Type |
|---|---|
| `lec` | lecture |
| `spk` | speaker |
| `org` | institution (venue or organiser) |

Topics and supercategories also carry niminim numbers. Whether they need UIDs depends on whether new sources bring their own topic lists, which is an open question below.

### Why this scheme

- **It is worked out, not issued.** The build computes the UID from the folder and the record. Rebuilding always gives the same answer. There is no counter and no mapping file that could be lost or fall out of step.
- **It cannot collide.** Numbers are unique within each niminim type, and the prefix separates types and sources.
- **It is readable.** Anyone looking at `lec-nim-16341` in a URL or a JSON file can tell what it is and where it came from.
- **Random identifiers such as UUIDs add nothing here.** They would need a stored lookup table to stay stable between builds, and they are unreadable when debugging.

The UID does carry the source inside it. That is acceptable because source means origin and never changes.

### What a record looks like

```json
{
  "uid": "lec-nim-16341",
  "source": "niminim",
  "source_id": 16341,
  "slug": "b370ea2b5108a43b",
  "title": "Lab Rats: Why Modern Work Makes People Miserable",
  "speakers": ["spk-nim-16927"],
  "venue": "org-nim-704",
  "organizer": "org-nim-3412"
}
```

The current files embed a small copy of each speaker and venue (name and slug) inside the lecture. That can stay for display speed, as long as the UID is included and is what the code follows.

### Rules

1. A UID never changes once it has been published.
2. A UID is never reused, even after its record is removed.
3. A UID is never built from a name or a title. Those get corrected; identifiers must not move when they do.
4. Every reference from one record to another uses a UID, never a bare number.
5. Pages look records up by UID. The slug stays in the URL for readability only, as the institution links already half do with `?id=…&slug=…`.
6. A removed record leaves a marker behind, so old links can show a sensible message.

### What a new source must provide

Each record in a new source needs an identifier that is stable within that source.

If a source has none (scraped listings, for example), its adapter assigns numbers once and saves them in that source's folder. After that they are treated as frozen, the same as niminim's. They must not be reassigned when the source is fetched again.

### Old links

Existing URLs use `?slug=`. The new pages should keep accepting a slug and resolve it to a UID, so links already out in the world keep working. For the duplicated slugs, the page will need a rule: either show a short list of the matches, or pick one consistently.

## Part 3: the same thing appearing twice

UIDs stop different records being confused. They do not spot that two records describe the same real person or place.

The same speaker will turn up in niminim and in a new source, with two UIDs. This also happens inside niminim already: 144 speaker names are used more than once, and 284 institution names. Most of the repeated speaker names are placeholders, such as "TBC" (207 records), "Museum curatorial staff" (151) and "N/A" (40).

The proposal is a small file maintained by hand, `same_as.json`, mapping each duplicate to the record that is kept:

```json
{
  "spk-<new>-42": "spk-nim-15758"
}
```

- The build applies it: references to the duplicate are redirected to the kept record.
- No UID is rewritten or deleted, so the decision can be undone by removing one line.
- Placeholders such as "TBC" are a different case. They are not a person at all, and are better handled by a rule that hides them than by merging them.

## Decided since this was written

- The redaction of 30 November 2026 left niminim's numbers and slugs untouched, so identifiers can still be derived from them exactly as described here.
- The scheme was tried on a real new source on 30 November 2026 (`_experiments/gresham-autumn-2026/`). It needed no changes. A source with no identifiers of its own was given ones built from the date, such as `lec-gra26-2026-11-30-a`. See [../design/live-listings-and-meeting-experiments.md](../design/live-listings-and-meeting-experiments.md).

- UIDs were built on 1 December 2026 by `scripts/assign_uids.js`. Pages look records up by UID and the `slug` field has been removed from the data, which goes further than rule 5 above: the address is `?id=lec-nim-16341` with no slug for readability. Old `?slug=` links resolve through `legacy_slugs_*.json`; a slug shared by several records shows a list of them. Records keep their bare `id` for now, and `source` and `source_id` are not yet stamped. See [status-and-next-steps.md](status-and-next-steps.md).

- Venues and organisers stay as one type, `org`. See [data-model-2003-vs-archive.md](data-model-2003-vs-archive.md).

- The first new source went onto the site on 1 December 2026: `live-listings`, code `liv`, for listings gathered from organisers' websites. A source is a way of gathering data, so every organiser and every later run belongs to it. It is registered in `data/sources.json` and its files are in `data/sources/live-listings/`. See "Current listings" in [status-and-next-steps.md](status-and-next-steps.md). Three things differ from what is written above:
  - Its lectures are numbered (`lec-liv-14`), not given identifiers built from the date as in the Gresham experiment. Three of the first 25 lectures had already changed date or title.
  - An organiser the archive did not hold is numbered in the same series as a new venue (`org-liv-16` is Dovecot Studios), recognised by its name and town together. This was added for the fourth batch, the first to bring organisers that were never in niminim. An organiser that hosts its own lectures is therefore one record, used as both organiser and venue.
  - A lecture's number is looked up by the address of its page on the organiser's site, saved in `ids.json` in the source folder. New speakers and venues are looked up by name, which means two new speakers with the same name would share a record until one is told apart by hand.
  - The niminim files have not moved. They are still the numbered chunk files in `assets/data`, and the new source's records sit beside them as `lectures_live.json` and so on.

- The overrides file for corrections exists in a first form: `scripts/institution-corrections.json`, covering institutions' web addresses only. See "Corrected web addresses" in [status-and-next-steps.md](status-and-next-steps.md).

## Open questions

- Do topics and supercategories need UIDs, or does the niminim topic list stay as the single shared one?
- What format should the overrides file for corrections take?
- Which record should a duplicated slug resolve to?

## Suggested order of work

1. Redact the niminim data, keep the original offline, and put the redacted files in `data/sources/niminim/`. Add `sources.json`.
2. Extend `scripts/merge_data.js` to stamp `source`, `source_id` and `uid`, and to rewrite references as UIDs.
3. Switch page lookups from slug to UID, keeping slug as a fallback for old links.
4. Add `source` to the index files and build the three-way filter.
5. Add the first new source and its adapter.
6. Add `same_as.json` once there are real duplicates to resolve.
