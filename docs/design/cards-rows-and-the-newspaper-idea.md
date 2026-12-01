# Cards, rows and the newspaper idea

Status: agreed in discussion on 1 December 2026. Nothing here is built yet. The suggested order of building is at the end.

## Why this was needed

The site drew a lecture four different ways depending on the page, had two styles of number box and defined the same list row three times in three page files. None of the differences did a job. They came from each page being written separately.

What is on the site today:

| Pattern | Where | Fate |
|---|---|---|
| Lecture card with picture (`.lecture-card`) | Home page | Becomes the lecture card |
| Lecture card without picture (same class, different structure) | Browse | Goes; replaced by cards then rows |
| Category card (`.category-card`) | Home page | Becomes the supercategory card |
| Week card (`.week-card`) | Home page | Goes; replaced by mini cards |
| Number block (`.stat`) and number box (`.stat-card`) | Home page; institution, speaker and topic pages | One style |
| Search result (`.search-result`) | Search | Becomes the lecture row, keeping its grouping of repeated talks |
| Lecture row (`.lecture-item`), defined three times | Institution, speaker and topic pages | Becomes the lecture row, defined once |
| Topic tag (`.topic-tag`), defined four times | Lecture, institution, speaker and topic pages | One style |

`pages/card-lab.html` (twenty surface treatments of one card) and `pages/editorial-lab.html` (eight layouts) are experiments and are not linked from the site. Screenshots of them are being gathered in `_experiments/cards/`.

## The idea: a newspaper

The site is laid out like a newspaper. Not literally, but in concept, with the occasional nod to print.

- An editor decides what leads.
- Size and position show rank. The biggest item, placed first, is the top of whatever order the page is in.
- The supercategories are the paper's sections.
- Pictures are treated as press photographs: black and white, with colour kept to mean supercategory.

Two earlier ideas for the home page, a map ("lectures near me") and a calendar that could be merged with a personal one, were tried in the original service and neither worked.

Pictures matter. Pages with pictures get more attention and longer visits than a wall of small text, so the aim is fewer patterns, each made richer, not a plainer site.

## The building blocks

Each is defined once, in `assets/css/main.css`.

### Lecture row

The workhorse, used wherever lectures are listed. It is a small structured panel, like one row of a table: fixed positions for date, title, speakers and venue, an optional line of synopsis, and free use of background colour, rules and panels. Search results keep their grouping of a talk given several times.

A place is reserved next to the venue for a count of people planning to meet at the lecture, for when that experiment is built.

### Lecture card

For a lecture that is being highlighted. It carries a picture that fills the tile, with a translucent grey band across the bottom holding the text (see "The reference for the tile" below). One design at three sizes, the size set by how many columns it spans:

- **Lead:** the editor's pick. A one-off, and may carry extra graphic elements.
- **Standard:** the cards at the top of a listing.
- **Mini:** a fraction of the standard card. Used beside the lead, for related lectures, and for a series (the next talk in the series as the larger card, the others as minis, moving on as dates pass).

The whole card is a link.

### Supercategory card

Describes a supercategory, using its abstract picture.

### Tag and number

One style of topic tag and one style of number box.

## The reference for the tile

The home page of the Centre de recherches sur les arts et le langage (cral.ehess.fr), screenshots of which are in `_experiments/tile-examples/`. What it does:

- A photograph fills the whole tile. A translucent dark grey band sits across the bottom and all the text is in it, so any picture, light or dark, gets the same legible strip.
- In the band: the date as a large day number over a small month, a thin vertical rule, a small label for the kind of event, then the title.
- Tiles sit flush against each other on a dark ground: no gaps, rounded corners, shadows or borders.
- One full-width tile leads, then tiles two across. Same tile, bigger.
- A second form for a person: portrait on one half, a dark panel with label, name and dates on the other.

What is taken from it: the band in place of a gradient; flush tiles; the date block as the emphasised slot; the supercategory's colour on the vertical rule; and the same parts in the same order for the lecture row, so row and tile read as one object at different sizes.

Where care is needed: a long title must make the band grow or be cut to a few lines (theirs spills out); pale pictures can leave light text too faint, so the band is more opaque here; and dark supercategory colours (academic, business) may not show on a dark band.

A test page, `/tile-lab/` (`pages/tile-lab.html` and `assets/js/tile-lab.js`), draws the tile at its three sizes and the matching row from real lectures, with controls for colour or black and white pictures, sans or serif headlines, the band's strength and the emphasised value. It is not linked from the site.

Decided from the test page on 1 December 2026: the headline on the lead tile is set in the system serif, and every other title stays sans serif. Colour or black and white pictures, the band's strength and the weight are still open. The emphasised slot has a fixed width on tiles, as it already had on rows, so the coloured rules line up down the page whatever the value; longer values such as "£12.50" are set a size smaller to fit.

## Pictures and colour

- The organisers' small images have been enlarged. They are rough, but work as textured backgrounds under a gradient with text over the top.
- A lecture with no image uses its supercategory's abstract picture. Those pictures were made to be reused: as the fallback, as backgrounds, and in other ways still to be found.
- Black and white pictures, done in CSS so no image is reprocessed, are an option being tested. The reference shows the band alone can make mismatched colour pictures look like one set.
- Colour means supercategory, as a tint over the picture or as a rule, applied the same way on every card and row.

About half the lectures have an image (8,186 of 15,408).

## Grid, proportion and type

- **Grid:** six columns underneath, since six divides into halves and thirds. Smaller things are halves or thirds of bigger things. It collapses to one column on a phone.
- **Proportion:** simple fractions for widths; the golden mean for the shape of cards and for the scale of type sizes.
- **Type:** the reference to Bodoni is to his method, not his typeface: sizes and spaces set by arithmetic, each a fixed proportion of the next. Use the fonts the device already has, with no font files loaded. The site loads Inter from Google today; whether to keep it is undecided.
- **Scale being tested:** each type size is the one below multiplied by 1.272 (the square root of the golden mean), so two steps up is the golden mean. Spaces are multiples of one unit in the series 1, 2, 3, 5. A standard tile is 1.618 wide to 1 high and a mini 2.618 to 1.

## The master loop

Every listing is one sorted list drawn two ways: the first items as cards, the rest as rows.

- Items 1 to 6 are cards and items 7 onwards are rows, 25 to a page. (Six, not the nine first proposed: on the test page nine dark tiles overwhelmed the rows beneath them.) Both numbers are set in `_config.yml` and each page may set its own number of cards, including none.
- On a phone fewer items are cards (three), so the rows are reached sooner. The loop is the same; only the switch point moves.
- A lecture is never shown twice: the rows start after the cards.
- Pages are numbered, with the page number in the address. Cards appear on the first page only.
- When there are few lectures the layout shrinks: six or more gives cards then rows; three to five gives one lead card then rows; one or two gives rows only.

### Showing the order

The cards do not claim importance. They show the top of the current order: sort by price and the cheapest lectures get the cards.

- The order is stated on the page ("Sorted by date, soonest first").
- Changing the sort changes the cards.
- Each row and card has one emphasised slot holding the value the list is sorted by. Sort by date and the date sits there, large and bold; sort by price and the price takes its place. Nothing else moves, so rows stay comparable. In rows the emphasised values form a column down the left.
- A search ranked by relevance has no value to show. The slot holds the date and the matched words are marked in the title.

## Sorts and filters

Counted across all 15,408 lectures on 1 December 2026.

| Fact | Filled | Use |
|---|---|---|
| Date | 100% | Sort: soonest first for upcoming lists, newest first for the archive |
| Date added | 100% | Sort: recently added |
| Title | 100% | Sort |
| Start time | 100% | Filter by named band: daytime, lunchtime (12:00 to 14:00), after work (from 17:30), weekend. The cut-offs are open to change |
| Price | 100% have text | Sort (cheapest first) and filter (free only). See below |
| Supercategory | 100% | Filter |
| Venue town | 100% | Filter |
| Venue postcode | 98% | Filter by district |
| Organiser | 100% | Filter |
| Members only | 2% say yes | Filter: public only |
| Duration | 96% | With care: 1,192 lectures say 480 minutes, which looks like all-day events or a form default |
| Has an image | 53% | A preference when choosing related lectures, never a filter |
| People planning to meet | none yet | Filter and emphasised value, when that experiment is built. It needs somewhere to store the count, which a static site does not have, and applies to upcoming lectures only |

Browse today offers newest first, oldest first and title in both directions, with a filter by category. The other pages are fixed at newest first.

**Price.** It is stored as text in 2,191 different wordings. 48% say free in some spelling, 46% contain a £ figure, 1% are a bare number and 6% are other wording such as "Donation". The rule: free is zero; otherwise take the lowest figure; lectures that cannot be given a number go last, shown with their own wording and not as free. Archive prices are historic, so cheapest first is offered only on lists of upcoming lectures.

## The home page

From top to bottom:

1. **The editor's pick**, as the lead card, with "today" and "this week" beside it, each showing one lecture as a standard card. The pick spans four of the six columns and the two cards share the other two, so the pick is the same shape as they are at twice the size. On a phone the pick stays on top and the two stack beneath. (Changed on 1 December 2026 from two mini cards each: four were too many beside the pick, which is where the editor puts forward three talks worth seeing.)
2. **Recently added:** six lecture cards, then lecture rows.
3. **Recommendations pages**, as a row of links, if wanted.
4. **Supercategory cards.**
5. Footer.

### The featured file

The heroes are fine-tuned by hand in a file (`featured.json`, taking over from `home_highlights.json`). It lists real lectures by UID, with optional overrides: a shorter headline, a standfirst, a chosen image.

**Dates always come from the lecture record.** A real speaker and venue shown against a date that is not theirs is a false listing, as [live-listings-and-meeting-experiments.md](live-listings-and-meeting-experiments.md) already says. "Today" and "this week" show real upcoming lectures. When there are none, the label changes to something true, such as "On this day in 2009", and the slot is filled from the archive.

## Recommendations pages

Because there is an editor, there can be pages with a point of view: "Things to go to after work", "Not just in London", "Free this week", "Lunchtime lectures".

Each is a saved filter and sort, a headline, a short introduction in the editor's voice and optionally some pinned lectures. The cards and rows come from the master loop. One small file per page in a Jekyll collection:

```yaml
title: Things to go to after work
standfirst: Out of the office by half five, in a seat by six.
filter: { upcoming: true, starts_after: "17:30" }
sort: soonest
cards: 6
minimum: 9
pinned: []
```

- The page is defined by a rule, so it refreshes with each import. A pinned lecture drops out once its date has passed.
- The introduction is where the editor's letter returns. Only the last version of each original letter survives in the database (see [../system/original-database.md](../system/original-database.md)).
- The number of lectures is shown in the headline area.
- A page that falls below its `minimum` drops out of the home page's row by itself and returns when the number recovers.
- A thin page can end with archive lectures under a clear "From the archive" label.

### How full they would be today

Of the 162 live lectures, 161 were upcoming on 1 December 2026.

| Rule | Lectures |
|---|---|
| After 17:30 | 108 |
| Free | 74 |
| This week | 44 |
| Outside London, in person | 44 (12 in Hay-on-Wye, 11 in Leeds; Greenwich and Beckenham are counted as towns but are London in practice) |
| Lunchtime | 25 |
| Weekend | 15 |
| Online only | 12 |

Listings always fluctuated in number and kind, and still do: 92 of the upcoming lectures are in December, 25 in January, 21 in February, then single figures. Society, arts and science have 38 to 51 each; religion and children have 2 each. Without regular imports these pages empty within weeks.

## Related lectures from the archive

The archive gives every current lecture some company. Of the 162 live lectures, all share a topic with archive lectures (51 matches is typical), all have the same organiser, 138 the same venue and 22 the same speaker. 161 have at least three related archive lectures with an image.

Ranking, strongest first:

1. Same speaker.
2. Shared topics: more shared topics count for more, and a narrow topic counts for more than a broad one.
3. Same organiser or venue.
4. Has an image, as a tie-breaker only. Used as a filter it would hide the small venues that make the archive distinctive.
5. More recent.

Where it appears:

- On a lecture page, as three mini cards headed by the reason: "More by this speaker", "More on glaciology", "Also at this venue".
- On a thin recommendations page, as the archive filler.
- On an archive lecture's page, pointing forward to an upcoming lecture on the same topic or by the same speaker.

Speaker matches are few because a current speaker is linked to an archive record only on evidence beyond the name. More will appear as matches are confirmed by hand.

## Parked

- **Place.** A schematic view in the manner of Harry Beck's Underground map: the country as a simple grid of boxes whose boundaries suit the lectures, not geography. The facts about regions, counties and postcodes are in [../system/original-database.md](../system/original-database.md).
- **A status page** listing totals, the date of the last import, and each recommendations page with its current number of lectures.
- **The original site's copy**, kept for reference in `../content/original-site-copy.txt` and not published.

## Suggested order of building

Each step leaves the site working.

1. One style each for the lecture row, tag and number box in `main.css`, replacing the copies in the page files. No change of content.
2. The lecture card at three sizes and the supercategory card, with the black and white picture treatment and supercategory colour. The screenshots in `_experiments/cards/` decide the treatment.
3. The master loop on browse: cards then rows, numbered pages, the stated order and the emphasised slot.
4. New sorts and filters: recently added, time of day, free only, town, cheapest first.
5. The home page in its new layers, with the featured file.
6. The same template on the search, topic, speaker and institution pages.
7. Recommendations pages.
8. Related lectures.
