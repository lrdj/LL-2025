# Experiment: meet-ups prototype r0.1

Started 30 November 2026. Status: a first cut to look at and argue with. Nothing here is part of the published archive.

The briefing it follows is `../Lecture meet-ups prototype briefing.md`.

## How to open it

Open `index.html` in a browser. It is one file, needs no server, and works with no internet connection (the Inter typeface is linked from Google Fonts and falls back to the system font offline).

Nothing typed into it leaves the browser. Answers are kept in the browser's local storage; "Start again" in the black bar clears them.

## What is in it

Five lectures from the archive, shown as upcoming, with the same lecture page for every version. Only the meet-up box changes.

The black bar at the top belongs to the prototype, not the product. It has three switches:

| Switch | Options |
|---|---|
| Version | 1 count only, 2 group coffee, 3 coffee plus an "ask me about" line, 4 pairing, or all four side by side |
| Pretend it is | Before the lecture, as it ends, the day after |
| Seen by | You, someone meeting you, everyone else |

"The day after" shows the follow-up step: a mutual opt-in to keep talking. "Seen by" shows the receiving end, with everything of yours highlighted.

Each version keeps its own answers, so joining the coffee in version 2 does not join it in version 3.

## What is real and what is invented

- Real, from the archive: lecture titles, speakers, venues, organisers, descriptions and ticket prices.
- Invented: the dates (worked out from today), the meeting points, the counts, the other people and their lines.

These are false listings for real speakers and venues. The folder is not published by Jekyll, and the page carries a banner and a no-index tag, but it should not be hosted anywhere public as it stands.

## Small departures from the archive's look

- Link blue is darker than the archive's `#007bff`, and the science badge has dark text, so that small text meets contrast guidelines.
- The main buttons use the navy of the site title, not the paler button blue in `main.css`, for the same reason.
- No lecture images and no map, to keep it to one file.
