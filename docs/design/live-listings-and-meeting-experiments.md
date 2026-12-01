# Live listings and meeting at lectures: ideas and first experiment

Status: ideas under discussion, with one small experiment done. Written 30 November 2026.

Update, 1 December 2026: current listings from four organisers were gathered from their websites and added to the site. See "Current listings" in [../system/status-and-next-steps.md](../system/status-and-next-steps.md) and the brief in [live-listings-scrape-brief.md](live-listings-scrape-brief.md). The rest of this note is as written the day before.

Read alongside [Dating-overlay-briefing-notes.md](Dating-overlay-briefing-notes.md), the earlier brief for the same idea.

## The idea in one paragraph

The archive could become live again in two connected ways: by listing current lectures, and by giving people a light way to say they would be up for a coffee after one. The two support each other. A raised hand means something when it is attached to a rich lecture record, and a rich record is more worth keeping up to date when people use it to meet.

These are two separate experiments and are being kept apart.

## Experiment one: current listings

### Where the archive thins out

The archive does not stop in one year. It holds 1,100 to 1,600 lectures a year from 2004 to 2014, then 781 (2015), 674 (2016), 322 (2017), 309 (2018) and 21 (2019).

### Does the data structure cope?

Yes. A current lecture is still a title, description, speakers, venue, organiser and one or more dated instances. Each new origin becomes a source with its own records and identifiers, as set out in [../system/post-niminim-UID-data-identification-strategy.md](../system/post-niminim-UID-data-identification-strategy.md).

New records need things niminim records did not:

- a link back to the original listing
- an identifier, where the source provides none
- a note of which details the source stated and which were filled in from its defaults
- matching against speakers and venues already in the archive
- topics, since new listings arrive unclassified
- a status for cancelled or postponed events

### Scraping versus "send us your PDF"

Most organisers on the original service wanted someone else to enter their listings. The request was "can't we just send you our schedule PDF?". At the time they were persuaded to use the web forms. That request is now practical: an organiser sends a PDF or a link, a language model drafts the listings, and the organiser confirms a preview.

This is preferred to scraping for a reason beyond convenience. An organiser who sends a programme and approves the result has chosen to be listed and has taken responsibility for it, which is the position the original service was built on. With scraping, nobody has agreed to anything and the archive becomes the publisher of record. See [../system/complaints-and-redaction.md](../system/complaints-and-redaction.md).

Whichever route is used:

- descriptions are the organiser's own writing; store facts and a short summary and link out, unless they agree otherwise
- contact details must be scrubbed on the way in, as they were for niminim
- keeping listings current turns a finished archive into a service that needs upkeep

### First test: Gresham College's autumn 2026 leaflet

Done on 30 November 2026. Files and a fuller write-up are in `_experiments/gresham-autumn-2026/`.

- The leaflet became 44 draft listings in the archive's record shape. The identifier scheme needed no changes.
- A leaflet is incomplete: 7 titles were cut short, only 6 lectures had a description, and none had its own web address.
- Matching by name found 9 of 36 speakers in the archive, of which 2 were probably different people with the same name.
- The main venue, Barnard's Inn Hall, was missed by name matching because the archive files it under "Gresham College".
- The archive holds 393 Gresham lectures, the latest from 2014, so there is a real gap to offer to fill.
- Gresham's website loads its listings with JavaScript, so a simple fetch of the what's-on page returns no events. Its terms and conditions offer no open licence.

The plan discussed: complete the listings from Gresham's website, then approach Gresham to say the archive is being updated and ask whether they would like their programme kept current. The draft listings are not to go on the public site until checked or confirmed, because a wrong date or venue for a real event could send someone to the wrong place.

## Experiment two: meeting at lectures

The aim is a non-creepy, light-touch way for people to suggest they would be up for coffee after a lecture.

### Starting rules

- The signal belongs to a lecture, not to a person. There are no profiles to browse.
- A group, not a pair: "four people are staying for coffee; meet by the bookstall".
- No private messages.
- Minimal identity: a first name and one line.
- It expires with the lecture. No history, no follower graph.

This is deliberately narrower than the "My Network" panel in the 2014 designs, which showed who was going to what.

### How to test it

- Real test data is not obtainable, so the prototype uses archive lectures with their dates moved forward to look current.
- Date-shifted listings must never appear on the public site. Real speakers and venues shown as upcoming are false listings.
- Build it as a separate, throwaway project (the GOV.UK Prototype Kit on Render is the usual setup), not in the archive. It needs somewhere to store who raised a hand, which a static site cannot do.
- Build three or four flavours on the same lectures, so that only the meeting mechanism differs: group coffee with a named meeting point; an "I'm going" count with no names; a one-line "ask me about" note seen only by others going; and a version with pairing, as a deliberate contrast to find where the line is.
- First testers: the site owner's two children, both university students. Two people cannot show whether strangers would raise a hand, only which flavour feels comfortable.

### Using the archive data from a prototype

A prototype can read the archive's data straight from the published site, since GitHub Pages allows requests from other sites. Use the chunk and index files, not the 34MB combined file. The address will change when the site moves back to `lecturelist.org`. For a throwaway prototype, copying a few hundred lectures into the project is simpler.

## Other ideas noted

- A "what the nation was talking about" page: topics and categories by year from 2004 to 2019, in the spirit of a yearly search round-up.
- The long tail of small venues, such as bookshop back rooms and upstairs rooms in pubs, is a large part of what makes the archive distinctive. One bookshop hosted 300 lectures, about as many as some of the largest institutions.
