# The 2003 data model compared with the archive

Status: a record of what was found, with recommendations. Written 29 November 2026, from memory and from the published data, before the original database was read.

**Since superseded in two places.** The original database does record the responsible organiser and does record cancellation; both were lost only in the export. The counts below are also from before the clean-up of 1 December 2026. See [original-database.md](original-database.md) and [status-and-next-steps.md](status-and-next-steps.md). The recommendations still stand.

## Summary

The original service was designed in 2003 around who was responsible for each lecture. The static archive keeps the relationships between lectures, speakers and institutions, but nothing about responsibility, contacts or cancellation.

For an archive that is acceptable. "Organised by" and "held at" are descriptive facts. The recommendation is to keep the shape the data already has and not to rebuild the parts that served a live service.

## The original model, as remembered

Set down from memory by the person who drew the original diagram in 2003:

- speakers have one or more lectures
- lectures have one or more speakers
- a lecture has exactly one legally responsible organiser
- a lecture has one venue per instance; a series could span several venues
- a venue might also be an organiser, and an organiser a venue
- venues are not legally responsible for lecture content
- venues have contact details
- organisers have contact details, which may or may not be the venue's
- an organiser's responsible contact could also be the contact for a venue, as when a society met in someone's home
- organisers can cancel lectures
- venues can cancel lectures

The awkward part in practice was the boundary between organiser and venue. The service expected trouble around contested subjects and wanted it to be clear who was taking responsibility for a community's listings. There turned out to be only two or three conflicts, each settled by removing data by hand.

## What the archive data holds

Checked against the data files on 29 November 2026.

| Original model | In the archive |
|---|---|
| Speakers have one or more lectures | Mostly. 16,279 of 16,904 speakers have at least one. 625 are attached to nothing. |
| Lectures have one or more speakers | Mostly. 235 lectures have none. The most is 31. |
| One legally responsible organiser per lecture | One organiser per lecture. Nothing marks it as legally responsible. |
| One venue per instance | The structure exists but is barely used (see below). |
| Venues can be organisers and the reverse | Yes. One list of institutions; venue and organiser are roles a record plays. |
| Venues and organisers have contact details | Address, telephone and website only. No email field, no named contact. |
| A responsible contact shared between organiser and venue | Absent. There is no person record for contacts. |
| Organisers and venues can cancel | Absent. No status field and no record of who cancelled. |

## Details

### Instances

Each lecture has a `dates` list. Each entry is one instance, with its own number, date, time, ticket details, venue and organiser. The lecture's top-level `venue` and `organizer` are copies of the first instance's.

| Instances per lecture | Lectures |
|---|---|
| None | 95 |
| One | 15,749 |
| Two | 3 |

So the two-level shape is present but behaves as one-to-one.

### Series

Nothing in the data marks a series. Repeated slugs suggest that series were entered as separate lectures: 19 lectures share the slug `ucl-lunch-hour-lecture`, for example. This is an inference from the slugs, not something the data states.

### Venues and organisers

- The venue and the organiser are the same institution on 8,072 lectures and different on 7,679.
- 96 lectures have neither.
- Of 3,458 institutions: 1,382 appear only as venues, 535 only as organisers, 604 as both, and 938 are not used by any lecture.

### Loose ends in the data

- 8 speaker numbers are referred to by lectures but missing from the speakers file.
- 1 venue number is referred to but missing from the institutions file.
- 144 speaker names are used by more than one record, mostly placeholders such as "TBC".

### Cancellation

No field records it. 18 lectures have "cancel" in the title, which is how it was shown at the time.

## Recommendations

1. **Keep one list of institutions, with venue and organiser as roles.** This matches both the original intention and the data, and settles a question left open in [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md).
2. **Keep the two levels of lecture and instance.** They already exist, and a new source with real series would need them.
3. **Leave out legal responsibility, contact people and permission to cancel.** They served a live service. Nothing in the archive depends on them.
4. **Add an optional `status` to an instance** only if a new source reports cancellations.
5. **Do not model series yet.** Revisit if a new source brings them.

Responsibility has not disappeared, though. It has moved from the organisers to whoever publishes the archive. That, and what to do about the personal data in the files, is covered in [complaints-and-redaction.md](complaints-and-redaction.md).
