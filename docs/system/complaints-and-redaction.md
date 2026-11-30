# Complaints and redaction

Status: the data was redacted and the git history replaced on 30 November 2026. The contact page and "report a problem" links had not been built. Written 29 and 30 November 2026.

**If you are reading this because someone has complained about a page, go straight to [If a complaint arrives](#if-a-complaint-arrives).**

This is not legal advice. The legal pointers near the end are things to check with a solicitor, not conclusions.

## Summary

- The live service made organisers responsible for their listings. The archive cannot: organisers have no accounts, cannot edit and cannot cancel. Whoever publishes the archive is the only party able to act on a complaint.
- At the time of writing the site offers no way to complain. There is no contact address, no report link and no removal policy anywhere on it.
- The published data contains thousands of email addresses and phone numbers that the archive does not need.
- The proposal is to keep the original data offline, publish only a redacted copy, add a "report a problem" link to every page, and keep a private log of every removal.

## Why this exists

The Lecture List ran from 2003 as a listing service. Organisers entered their own lectures and were identified as responsible for them. That design came from an expectation of trouble around contested subjects, so that it was always clear which community was answerable for a listing. In practice there were only two or three conflicts in the life of the service, and each was settled by removing data by hand.

The site is now a static archive of 15,847 lectures dated 2004 to 2019. None of the responsibility features survive in it. See [data-model-2003-vs-archive.md](data-model-2003-vs-archive.md) for the detail.

## How responsibility has changed

The old contact page (kept in `docs/content/contact.md`) said that the service did not own, publish or maintain the listings, and that accuracy was the organiser's job. That was a reasonable position for a tool that organisers logged into.

It does not carry over to the archive:

| | Live service | Archive |
|---|---|---|
| Who put the listing online | The organiser | The archive's publisher |
| Who can change or remove it | The organiser, or the moderators | Only the publisher |
| Who a complainant can reach | The organiser | Only the publisher |
| Who can cancel a lecture | Organiser or venue | Nobody; the lectures are in the past |

So "who is responsible for this lecture?" now has two answers, and the site should give both:

- **Who organised it at the time:** the named organiser, shown as a historical fact.
- **Who to contact about this page now:** the archive, at one published address.

## Can someone find out how to complain?

Not today. Checked on 29 November 2026:

- no contact address or `mailto:` link appears in any page, layout or include
- the about page describes the archive but names nobody and gives no contact route
- there is no removal or takedown policy

### What to add

1. **A "report a problem with this page" link on every lecture, speaker and institution page.** It opens an email to the archive's address with the record's identifier already in the subject line, so the complainant does not have to describe which page they mean.
2. **One role address, not a personal one.** Set up by the site owner on 29 November 2026: `archive@lecturelist.org`. It names the job and forwards to whoever looks after the archive, so it still works after a handover; only the forwarding needs changing.
3. **A short public policy page** saying what the archive is, who runs it, what will be removed on request, and how quickly to expect a reply. Named as archivist for now, by the site owner on 29 November 2026: Ian Kilby. His own email address is deliberately not recorded here or on the site; he is reached through the archive address, which was set to forward to him on the same day.
4. **A line beside each organiser's name** making clear that they organised the event at the time and do not maintain the archive. This stops complaints being sent to organisers who can do nothing about it.

### What the policy could promise

A suggested starting position, to be confirmed:

| Request | Response |
|---|---|
| Remove my contact details | Always, without argument |
| Remove a private address | Always, without argument |
| Remove my name as a speaker or organiser | Yes, when the named person asks. The name is replaced with `[name redacted]`; the record stays (see below) |
| Remove a listing we organised | Case by case, on request from the organiser |
| This listing is inaccurate | Correct or remove, case by case |
| This listing is offensive or harmful | Case by case; remove if in doubt |

The archive exists to be useful and interesting. For contact details and private addresses the default is to remove.

### Names stay

Decided by the site owner, 29 November 2026: where a person is named as the organiser of an event, the name stays as it is. These were public events, publicly advertised, and who organised them is part of the public record. The same reasoning applies to speakers.

So redaction removes how to reach a person and where they live. It does not remove the fact that they organised or spoke at an event.

### When the named person asks

Decided by the site owner, 29 November 2026: if a person asks for their own name to be taken off, it is replaced with `[name redacted]`. No reason is needed and there is no argument. The archive is a spare-time project; the aim is to preserve it and make it more useful, not to debate individual cases.

The lecture, the event and the rest of the record stay. Only the name goes.

A name appears in more places than the obvious one, so a redaction has to cover all of these:

- the speaker or institution record itself: `name`, and for speakers `firstname`, `lastname`, `title` and `url`
- the `slug`, which is usually built from the name (for example `dan-lyons`) and appears in page addresses
- the small copy of the name and slug held inside every lecture the person is attached to
- the index files and "recent" lists built from those
- lecture titles and descriptions that mention the person, such as "Birds in Art by [name]". These need reading by eye; a script will not find every mention

The record's identifier does not change. It is built from a number, not the name, so links between records keep working after the name is gone. The request and the original name go in the private log.

## The contact block

The site owner's logged approach, 29 November 2026. The aim is to keep a helpful-looking contact block beside the map on venue and lecture pages, without publishing anyone's details:

- contact emails are replaced by a link to one address at `lecturelist.org` (since set up as `archive@lecturelist.org`)
- addresses are shown as a link to a "contact the organiser" page
- that page is a short piece of text explaining that the site has been archived and personal data removed, and that anyone wishing to reach an organiser can email the archive, which will forward the request to the address on file

This fits the proposals above: one address, held by the archive, with the originals kept offline. The points below are suggested refinements, not yet agreed.

### Put the address in one place

Replacing every removed email with a `mailto:` link would put the archive's address on roughly 15,000 pages. That invites spam, and it invites enquiries about tickets for events held years ago. The old contact page already complained that most email received was requests for contact information.

Instead, removed details become a short marker that links to the contact page, and the address appears only on that page. The link carries the record's identifier (for example `?ref=org-nim-704`), so the contact page can open an email with the identifier already in the subject line.

### The map is part of the redaction

The lecture page builds its map by sending the venue's name, city and full postcode to Google Maps. A full UK postcode narrows to a handful of houses, so for a society that met in someone's home the map points at the house even after the address text is removed.

The map query should use the name, the city and the first half of the postcode only. Public venues are still found by name; private homes show the general area.

### What the block could say

```
Location
Conway Hall
London WC1R
[map]

Organised by New Lands
Contact details have been removed from this archive.
Contact the organiser · Report a problem with this page
```

Both links go to the contact page. They are kept separate because they lead to different actions: a message for an organiser is passed on, while a problem with the page is dealt with by the archive itself.

### What the contact page should promise

Forwarding a message is a sound pattern. The organiser's details are never given to the person asking; their message is passed on and the organiser chooses whether to reply. The wording needs care on four points:

- **Say "removed from the public site", not "removed".** The page also says an address is held on file, and the two statements must not contradict each other.
- **Promise a single attempt, not a result.** The addresses on file are between 7 and 22 years old and many will no longer work.
- **Say that their details will not be shared,** and that the message is passed on only with the sender's agreement.
- **Reserve the right not to forward.** The original worry about contested lectures applies here: a relay must not become a way to send abuse to an organiser.

This also settles what the offline master data is for. It is kept so that messages can be passed on and complaints traced, and for nothing else.

### One thing this exposes

The lecture page currently shows ticket information as a "Book tickets" link, using the whole field as the link address. In several thousand records that field holds an email address or phone number rather than a web address, so those links are already broken. Removing the field fixes this as a side effect.

## What personal data is in the published files

Counted on 29 November 2026 by pattern matching, so the figures are approximate.

### Per instance of a lecture (the `dates` list)

| Field | Filled | With an email address | With a phone number |
|---|---|---|---|
| `ticket_info` | 12,048 | 4,769 | 5,870 |
| `additional_info` | 9,284 | 1,631 | 1,467 |
| `members_info` | 2,750 | 230 | 236 |

Most of these belong to institutions: the commonest email domains in `ticket_info` are large public bodies. About 86 of roughly 5,000 addresses there are at personal mail providers.

### Lecture text

| Field | Filled | With an email address | With a phone number |
|---|---|---|---|
| `body` | 14,705 | 549 | 498 |
| `synopsis` | 15,843 | 28 | 5 |

### Institutions (3,458 records)

| Field | Filled | Note |
|---|---|---|
| `telephone` | 2,280 | 224 look like mobile numbers |
| `address1` | 3,457 | 1,130 begin with a house number |
| `postcode` | 3,236 | |
| `url` | 2,220 | 8 contain an email address |

A mobile number or a house-numbered address does not prove a private home, but these are where the homes will be. Societies did meet in members' houses.

### Speakers (16,904 records)

| Field | Filled | Note |
|---|---|---|
| `name` | 16,904 | A name is personal data in itself |
| `url` | 3,751 | 14 contain an email address, 22 a phone number |
| `bio` | 3 | |

### What the pages display

The current pages show the institution's street address, postcode, telephone and website; the lecture's ticket cost and ticket information; and the speaker's website. So removing these fields changes what visitors see, and the page scripts need updating at the same time.

## Where the data is, including copies

Removing a field from one file is not enough. The same data sits in several places:

- `assets/data/lectures.json` and the 100 chunk files `lectures_N.json` (the same records twice)
- the same pattern for speakers and institutions
- `_data-revert/`, an older copy of the main files (32MB)
- the git history, which keeps every version ever committed (the `.git` folder is 468MB)
- the published site, which serves the JSON files directly to anyone who asks for them
- anything outside your control: forks or clones of the repository, search engine caches and the Internet Archive

Separately, `docs/content/contact.md` holds the old contact page, including personal email addresses and mobile numbers for three named people. It is in the repository, and because `docs/` is not excluded in `_config.yml`, it may also be served by the published site. This has not been checked against the live site.

## Proposal

### 1. Keep the original data offline

The complete niminim data, unredacted, moves to offline storage and is kept as the master copy. It is the only place the removed details survive, which matters if a complaint ever needs tracing back to an organiser.

The repository holds only a redacted copy. This changes one point in [post-niminim-UID-data-identification-strategy.md](post-niminim-UID-data-identification-strategy.md): `data/sources/niminim/` holds the redacted niminim data, not the raw files.

Record identifiers are unaffected. They are built from niminim's own numbers, which redaction does not touch.

Done by the site owner on 30 November 2026: the whole repository, including its history and the unredacted data, was copied to an external drive. That copy is the offline master. It was the only offline copy at the time of writing.

### 2. Remove whole fields the archive does not need

Blanket removal is safer than judging records one at a time, and these fields describe how to attend events that finished years ago:

| Remove | Why |
|---|---|
| Instance `ticket_info`, `members_info`, `additional_info` | Booking details for past events; most of the email addresses and phone numbers are here |
| Institution `telephone` | No use in an archive; includes mobiles |
| Institution `address1`, `address2` | Street addresses, some of them homes |
| Institution `postcode`, second half | Keep the first half (for example `WC1R`) so lectures can still be grouped by area |

Keep institution name, city, county, country and website.

Ticket cost stays, decided by the site owner on 30 November 2026: it is interesting historical data and does no harm. Three entries in that field contain an email address and need scrubbing like any other text.

### 3. Scrub contact details inside remaining text

Lecture `body` and `synopsis` are the substance of the archive and stay. A script replaces email addresses and phone numbers within them with a marker such as `[contact details removed]`. About 550 lecture bodies are affected.

Pattern matching will miss some. A manual pass over anything containing "contact", "ring", "call" or "email" is worth doing once.

### 4. Review the likely private homes by hand

After step 2 the street address and telephone number are gone. Names are not changed: an organiser or venue recorded under a person's name keeps that name (see "Names stay" above).

The review by eye is to catch home details that have ended up somewhere unexpected: a house address typed into the name or city field, or a remaining postcode that pinpoints a home. Look at the institutions that had a mobile number or a house-numbered address and are not obviously a public body.

#### Telling public bodies from private individuals

Agreed by the site owner, 29 November 2026: institutions are sorted using the data itself, in the four groups below, and telephone numbers are dropped for all of them.

Looking every institution up on the web to confirm it is a real organisation was considered and rejected as too much work. The data itself sorts most of them. A rough first pass on 29 November 2026, using a crude list of words in the name (university, library, museum, society, church, hall and so on) and the type of website address:

| Group | Institutions | Treatment |
|---|---|---|
| Not used by any lecture | 938 | Leave out of the published data altogether |
| Clearly an organisation, by name or web address | 2,067 | Keep street address and full postcode |
| Has a website but no other sign | 241 | Review by eye |
| No sign either way | 212 | Treat as private unless reviewed: no street address, first half of postcode only |

The last group includes pubs and businesses, but also records that are plainly one person's name. It accounts for 521 of the 15,751 lectures that have a venue, about 3%, so treating all of it cautiously costs little.

The word list was deliberately broad and will have let some private records into the "clearly an organisation" group. It needs tightening before it is used for real.

Telephone numbers are dropped for every group. They are between 7 and 22 years old, and a public body's current number is easy to find from its name.

#### As built, 30 November 2026

The script `scripts/redact_data.js` applies a stricter rule than the first pass above. The first pass asked "is this an organisation?", but a society or festival is an organisation and may still have given a committee member's home as its address. The script asks instead "is this address public premises?":

- an institution that was only ever an organiser, never a venue, keeps no street address. Nothing on the site needs one.
- a venue keeps its street address and full postcode if its name says it is premises (university, library, museum, church, theatre, hall, hotel and similar), or its web address is one only public bodies have, or at least three different organisers held lectures there
- every other venue is treated cautiously: name, city, website and the first half of the postcode only
- words such as "society", "group" and "festival" do not count as a sign of public premises

Result of the first full run:

| Group | Institutions | Lectures held there |
|---|---|---|
| Public premises: address and full postcode kept | 1,252 | about three quarters |
| Treated cautiously | 1,268 (of which 535 were never a venue) | about one quarter |
| Not used by any lecture: left out | 938 | none |

The cautious group still contains obvious public venues, such as well-known bookshops, clubs and arts centres, whose names carry no telltale word. They can be moved to the public group by adding their numbers to `scripts/redaction-overrides.json` and running the script again. The list to review is written to `_private/review/institutions.csv`, busiest venues first. That folder holds unredacted details and is ignored by git.

The same run removed about 12,000 ticket information entries, 9,300 instance notes and 2,750 membership notes, and replaced about 690 email addresses and 610 phone numbers inside lecture descriptions. Its own check found no remaining string that looked like an email address or phone number. Counts are in `_redacted/report.md`, which doubles each figure because every record sits in two files.

Known limits:

- contact details written in words, or a home address given in a sentence of a lecture description, are not detected
- postcodes inside lecture descriptions are left alone
- social media names such as `@example` are left alone

The redacted copy is written to `_redacted/data/`. The published files in `assets/data/` are not changed by the script; swapping them over is a separate, deliberate step.

#### Put in place, 30 November 2026

- The site owner reviewed a short list of 81 institutions. Three were marked private (ids 2318, 809 and 1324), along with five duplicate records of the same places (515, 1847, 2290, 2425 and 2638). Another 52 busy venues had their street address restored. The decisions are in `scripts/redaction-overrides.json`, which holds ids only.
- Final sorting: 1,304 institutions as public premises, 1,216 treated cautiously, 938 left out.
- The redacted data replaced the published files in `assets/data/`. The older unredacted copy in `_data-revert/` was deleted.
- `docs/content/contact.md` was kept for its wording, with the personal email addresses and phone numbers of three named people removed.
- The institution total shown on the site was corrected from 3,459 to 2,520.
- Sample lecture and institution pages were rendered against the redacted data with a test script and showed no errors. They were not checked in a browser, because the site could not be built on the working computer that day.
- A search of every file in the repository found no remaining personal email address or phone number.
- The counts from the run are kept in [redaction-report.md](redaction-report.md).

At this point the unredacted data was still in the git history. See step 7.

To run the script again from the original data, point it at the offline master: `node scripts/redact_data.js --in <folder holding the original files>`. Run without that, it reads `assets/data/`, which now holds the redacted copy.

#### How the processing is done

The files are too large to read through by hand or to hand to an AI assistant as text; the lectures file alone is 38MB. They do not need to be. The work is done by scripts kept in the repository, which read every record and report totals. Each script should check its own result:

- the number of records going in equals the number coming out
- the output is searched again for email addresses and phone numbers, and the count is reported
- a sample of changed records is printed for a person to read

Scripts are exact about fields and patterns. They are not exact about meaning: a phone number written out in words, or an address described in a sentence, will get past them. That is the reason for removing whole fields where possible instead of cleaning them.

### 5. Individual removals

When a record is removed on request:

- the record leaves the published data
- a marker stays in its place holding only the identifier, the date and a general category such as "removed on request"
- pages that linked to it show a plain "this record has been removed" message
- the reason, the requester and any correspondence go in the private log, not the repository

### 6. A private redaction log

Kept offline with the master data. One entry per removal: date, identifier, what was removed, who asked, why, and what was done. This is the record that answers "what happened here?" in five years.

It must not go in the repository. It contains exactly the personal details that were removed.

### 7. Deal with the history

Deleting data in a new commit leaves it in the git history, where anyone can still read it.

Decided by the site owner, 29 November 2026:

- the unredacted data goes in a folder that git ignores, and that folder is then moved off the working computer to offline storage
- the history of this repository is deleted, leaving a single fresh starting point that contains only redacted data
- the site stays on plain GitHub Pages for now; the `lecturelist.org` address will be restored later

#### Done, 30 November 2026

- The history was replaced with a single fresh commit, "Redacted archive: fresh start", and force-pushed to GitHub. GitHub's main branch was confirmed to be on the new history that night.
- The site owner chose the force-push over deleting and recreating the repository. The known limit of that choice: GitHub may keep the old commits on its servers for some time, and they can still be opened by anyone holding a direct link to one. The repository's Actions and deployment history contains such links. This was accepted as low risk.
- The working folders `_private/` and `_redacted/` were deleted from the working computer.
- The old commits were then deleted from the hidden `.git` folder on the working computer as well, so the only remaining copy of the unredacted data is the site owner's offline master.
- A design folder, `_new-skin/`, was taken out of git and ignored at the same time, because it held a file too large for GitHub. It is not part of the redaction.

#### How much risk is being accepted

Copies taken before the clean-up cannot be recalled: clones, forks, web caches and the Internet Archive may still hold the old files. The site owner judges that risk very low and accepts it.

The reasoning is that the harm this data can do is frustration or embarrassment, not danger. What went wrong the first time round was well-meaning volunteers giving a mobile number and then getting calls they did not want. The clean-up is sized to prevent that, not to defeat a determined search of old copies.

#### Order of work

The order matters, because for a time the git history is the only other copy of the original data.

1. Copy the original data files to the ignored folder and confirm the copy is complete.
2. Copy that folder to offline storage. Do this before anything is deleted.
3. Run the redaction scripts and replace the published data with the redacted version.
4. Remove the other copies in the repository: `_data-revert/`, and the old contact page in `docs/content/contact.md`, which holds personal mobile numbers.
5. Check the result: search the whole working folder for email addresses and phone numbers.
6. Delete the history and publish the clean version.
7. Remove the ignored folder from the working computer.

#### Notes on the method

- **Ignoring a folder does not remove files git already tracks.** The original data is tracked now, in `assets/data/`. It has to be replaced by the redacted version, not merely ignored.
- **A folder outside the repository is safer than an ignored one inside it.** An ignored folder is one mistaken command away from being committed. If the folder does live inside, give it a name beginning with an underscore so that Jekyll skips it as well.
- **Deleting and recreating the repository on GitHub is the dependable way to delete history.** Replacing the history with a forced push leaves the old commits on GitHub's servers for some time, reachable by anyone who has their reference. A recreated repository has none. GitHub Pages has to be switched on again afterwards.
- **The working computer keeps the old history too,** inside the hidden `.git` folder, until that is deleted or the repository is cloned afresh.
- At the time of writing the repository had one branch, no tags and 61 commits, so there is little to lose by starting again.

## If a complaint arrives

1. **Note the date and time it arrived.** Some legal deadlines are short and run from receipt.
2. **Identify the record.** Find its identifier (for example `lec-nim-16341`) from the page address.
3. **If it asks for contact details or a private address to be removed, remove them straight away.** No judgement is needed.
4. **If it is about the content of a listing,** take the page down while you decide. An archive loses nothing by a record being absent for a week.
5. **Reply to the complainant** saying what has been done.
6. **Check the copies.** The record may appear in the main file, a chunk file, an index file and a "recent" list. Rebuild the site data from the source rather than editing files by hand.
7. **Write it in the private log.**
8. **If the complaint mentions solicitors, defamation or data protection law, get advice before replying in detail.**

The original organiser's details, if needed, are in the offline master data and nowhere else.

## Legal pointers to check

These are starting points for a conversation with a solicitor. They have not been verified for this site.

- **Defamation Act 2013, section 5, and the Defamation (Operators of Websites) Regulations 2013.** These give a website operator a defence for statements posted by others, provided the operator follows a set procedure after a formal notice of complaint. The procedure has short deadlines, of the order of 48 hours, and where the operator cannot contact the original poster it generally requires removal. Whether the publisher of an archive counts as an "operator" for content it has republished itself, rather than the publisher outright, is exactly the question to ask.
- **UK GDPR, right to erasure.** People can ask for their personal data to be removed, and a reply is normally due within one month.
- **Archiving in the public interest.** Data protection law has provisions for archives and for journalistic, academic and artistic purposes. They soften some obligations but are not a general permission to publish contact details.
- **Time limits.** Defamation claims normally have to be brought within a year of first publication. Republishing material in a new form may count as a new publication, which is relevant to launching a new version of the site.

## Open questions

None at the time of writing. Backups of the offline master are handled by the site owner outside this project.
