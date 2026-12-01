# What the original database tells us

Status: a record of what was found and decided on 1 December 2026, when the original MySQL dump was first compared with the published archive. The actions that followed are in [status-and-next-steps.md](status-and-next-steps.md).

## Summary

The published archive was made from an export of the original database. The export was faithful to the text but left out how the live service worked: which lectures were public, who entered what, and how records were identified. Reading the database directly explained most of the archive's faults and led to the clean-up of 1 December 2026.

The static JSON approach was kept. No database is needed to run the site.

## The dump

- It is a MySQL dump from July 2020, kept in `_mysql-archive/`. Git ignores that folder.
- It holds five databases. Only `lecturelist` (43 tables) matters; the others are two blog installations, a small unrelated project and MySQL's own system tables.
- **It contains personal data:** 10,685 user accounts with email addresses, a password field and postal addresses, plus moderators' notes. It must stay out of the repository and off any cloud service.
- No MySQL server is needed to read it. `scripts/extract_lecture_status.js` contains a small reader that parses the dump as text, and other scripts reuse it.

## What was exported and what was not

| Table | Rows | In the export |
|---|---|---|
| `lecture` | 15,847 | All 15,847, whatever their status |
| `datemap` (one row per date a lecture was given) | 15,755 | Yes, as each lecture's `dates` list |
| `institution` | 3,459 | 2,520; the 939 never used by a lecture were dropped |
| `speaker` | 16,912 | 16,904 |
| `topic` and `topicmap` | 4,463 | All |
| `speakermap`, `lecturetopicmap` | 25,123 and 55,800 | Yes, as the lists inside each lecture |
| `user`, `instmap`, `venuemap`, `subscribe`, `subsent`, `comment`, `image`, `rejected`, `content`, `region` | various | Not exported |

The export did not introduce the text faults. The mis-encoded characters and HTML character codes are in the database too, and 354 titles were cut off at source by a 100-character limit on the title column.

## How the live service worked

This was pieced together from the tables, from the screenshots in `_new-skin/legacy_for_reference/` and from the recollection of one of the two people who ran the service.

1. **One responsible person per organisation.** A person applied to represent an organising institution, and a moderator approved the request. The `instmap` table links a user to an institution with a role such as "Events Manager". A person could represent more than one institution.
2. **Organisers created events.** A lecture belonged to the user who entered it; the `organiseruid` column on a lecture is a user, not an institution.
3. **Organisers submitted events for moderation,** and could unsubmit them again to make a change. Their home screen listed "Events you've unsubmitted from the moderation queue" and "Events recently published".
4. **Moderators published or rejected.** The moderation screen had three buttons: Reject, Do not moderate at this time, and Publish.
5. **Only published events were public.**

### Lecture status

The `lecturestatus` column has three values. The database has no lookup table for them; the meanings below come from the screens and from the counts.

| Value | Meaning | Lectures | Evidence |
|---|---|---|---|
| 6 | Published | 15,246 | A moderator is recorded on all but 6 |
| 1 | Unsubmitted: created, queued or pulled back, but not public | 570 | 353 were autosaved and never submitted; 197 had been submitted and pulled back; 20 were waiting. 95 have no date. |
| 4 | Rejected | 31 | Every one is in the `rejected` table |

- A separate `cancelled` flag is set on 259 lectures, 203 of them published. The original site showed a cancelled lecture with its title struck through.
- Moderators' rejection notes are mild: "wrong date", "please check spelling in title", "rejected as per your request". Rejected lectures were sent back for correction, not turned down for their content.
- A `submitted` column holds 0, 1 or 2. It appears to mean never submitted, submitted once, and submitted more than once. This is an inference.
- 549 published lectures have `submitted` at 0 and few topics. They look like listings entered directly by moderators.
- Alert emails were recorded against lectures of every status at about the same rate, so the `subsent` table cannot be used to tell whether a lecture was ever public.

**Decision:** unsubmitted and rejected lectures are not in the archive. Published lectures that were cancelled stay, marked as cancelled.

## Why records were duplicated

Each organiser kept their own list of venues (`venuemap`) and their own list of organising institutions (`instmap`), entered on separate forms.

- 15,743 of 15,755 dates use a venue from the submitting organiser's own list.
- 2,789 of the 3,322 institutions linked to a user belong to exactly one user.

So an institution record is one organiser's address-book entry, not a shared record of a place. A hall used by several organisers was entered once by each. An organiser who also hosted their own events entered the same place twice, once on each form: in 50 of the 76 exact duplicate groups first found, one organiser is linked to both copies.

This is a consequence of the design, not of careless typing.

**Decision:** records with the same name and the same full postcode were merged. Looser matches were left, because each needs a person to judge. A society, the hall it meets in and a room in that hall can all share an address and still be three different things.

## Why slugs collided

The database has no slugs. It identified every record by number. About two thirds of lecture slugs in the export were a 16-character key the database held for each lecture; the rest, and all speaker and institution slugs, were made from titles and names by the export. Titles and names repeat, so those slugs collided.

**Decision:** slugs were removed and every record is identified by a UID built from its number.

## Why some speakers were not people

Three different things ended up in the speaker list.

- **Stand-ins.** The system had no way to say "speaker not yet known", so organisers typed "TBC" or "n/a" as a name.
- **Descriptions.** "Museum curatorial staff" and the like.
- **Removal markers.** Once the service was popular, people who had been named asked to be taken off. The team had lost its developer and could not safely delete records, so the two people running the service overwrote a name with text such as "delete me" or "address removed", meaning to have the records deleted properly later. Very few of these survive in the final database: eight speakers called "delete me", already detached from their lectures, and two institutions.

The database holds only its final state, so an overwritten name cannot be recovered, and a removal done by typing "TBC" over a name looks the same as any other "TBC". **A marker must never be treated as damage to repair.** It records a person's request not to be associated with a listing.

Speaker records attached to no lecture have a related cause. The system created a speaker record when a name was typed and almost never deleted one: 18 deletions in 16,930 records, against 503 deleted lectures. A record was left behind when its lecture was deleted, when the speaker was taken off a lecture, or when a name was typed a second time.

**Decision:** placeholder speakers have no page and appear on the lecture as plain text. Speakers attached to no lecture were removed.

## Other things the database shows

- **A talk given more than once was entered as several lectures.** A lecture could hold several dates, but only 3 ever did, and no date spans more than one day. 641 titles were entered more than once by the same organiser, covering about 2,200 lectures. Most are real repeats on different dates. The search results now group them.
- **Topics are a strict tree.** Each of the 4,463 topics has one parent, under 11 top-level categories. Only 2,253 distinct names exist, because the same name sits in several branches ("london" under archaeology and under history). 7,969 lectures are tagged with the same-named topic in two or more branches. A topic page shows only its own branch.
- **Roles were typed into the speaker's title.** About 320 speakers have "Chair:", "Respondent:" or similar where "Dr" or "Professor" belongs, and the export joined title and name. These are real people and have been left alone.
- **Descriptions used Textile.** The original site offered Textile markup and published a guide to it. A few hundred descriptions use it, including images set to the left or right of the text.

## Left in the database, and possibly useful later

None of these is personal data when taken in aggregate.

| What | Where | Possible use |
|---|---|---|
| Image descriptions, for 2,177 of 2,403 images | `image` | Alt text for lecture images |
| A map from county to region | `region`, `regionmap` | Browsing by region; it covers nearly all institutions |
| Lecture "picks" (2,241) and counts of subscriptions to topics, speakers and institutions | `subscribe` | A measure of popularity |
| Thirty editorial pieces, including editor's letters and the original terms | `content` | The reference texts in `docs/content` |
| Full postcodes and addresses | `institution` | Matching duplicates offline. The published data shortens the postcode of anything not clearly public premises: 1,074 of the institutions. Only 187 never had a full postcode. |

Not to be brought back: user accounts, organisers' roles, comments, and anything that says which person subscribed to what.

## Corrections to earlier documents

[data-model-2003-vs-archive.md](data-model-2003-vs-archive.md) was written from memory before the dump was read. Two of its statements describe the export, not the original service:

- It says nothing marks the responsible organiser. The database does: `instmap` and the lecture's owning user.
- It says no field records cancellation. The database has a `cancelled` flag, now carried into the archive.

Its recommendations still stand.
