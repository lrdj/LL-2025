# Lecture meet-ups: prototype briefing

Nov 30, 2026 · @Dug

## Summary

The idea is a way for people who attended the same public lecture to talk afterwards, with no profiles and no browsing of people. It may lead to dating, but conversation comes first.

The next step is a prototype that compares four ways of meeting, built on one set of date-shifted lectures so that only the meeting mechanism differs. The first question it answers is which version feels comfortable and which feels creepy.

Four decisions are still open and are listed at the end: group or one-to-one, whether to prototype the step after the coffee, whether this is a dating product, and how attendance would be verified.

## The problem

The main pains in app dating are exhaustion and low trust, not a lack of options. Figures from commercial surveys are indicative only.

| Pain | What it looks like | Evidence |
| --- | --- | --- |
| Burnout from volume | High effort for low return | 78% of US users feel fatigued at least sometimes ([Forbes Health/OnePoll, via Global Dating Insights](https://www.globaldatinginsights.com/featured/survey-finds-over-three-quarters-are-suffering-dating-app-fatigue/)); 58 swipes per meaningful conversation ([Tawkify](https://tawkify.com/blog/dating/dating-app-swipe-fatigue)) |
| Feeling like a product | Judged on photos in seconds | 73% say it feels like shopping for people ([Tawkify](https://tawkify.com/blog/uncategorized/matchmaking-answer-to-wasted-dating-app-hours)) |
| Harassment and safety | Falls mostly on women | 60% of women under 35 were contacted again after saying no, against 27% of men that age ([Pew, 2020](https://www.pewresearch.org/short-reads/2020/03/06/young-women-often-face-sexual-harassment-online-including-on-dating-sites-and-apps/)) |
| Lopsided pools | Women get flooded, men get silence | UK users are about 65% men, 35% women ([Ofcom](https://ofcom.org.uk/media-use-and-attitudes/online-habits/appy-valentines-day-top-online-dating-trends-revealed)) |
| Ghosting and dead chats | Matching costs nothing, so most matches go nowhere | No figure collected |
| Dishonesty | Flattering or fake profiles, scams, lies about age | 21% admit lying about their age ([Forbes Health/OnePoll](https://www.globaldatinginsights.com/featured/survey-finds-over-three-quarters-are-suffering-dating-app-fatigue/)) |
| Misaligned incentives | A user who stays single keeps paying | [City AM](https://www.cityam.com/?p=2336298) |

Overall experience is split: 53% of US users rate it positive and 46% negative ([Pew, 2023](https://www.pewresearch.org/internet/2023/02/02/the-experiences-of-u-s-online-daters/)). In the UK, Tinder lost about 600,000 users in a year, which Ofcom links to younger people preferring to meet offline.

Giving too much information is a smaller complaint than expected. The bigger problem is that a profile is a performance.

## The proposition

The working value proposition is "Talk to someone who was in the room." A shared lecture gives people a reason to talk that isn't appraisal, and it filters for curiosity without anyone writing a profile.

|  | Swipe-based apps | Lecture-based |
| --- | --- | --- |
| Basis for a match | Photos and a short bio | A shared experience |
| Opening line | Cold | Built in: "what did you make of it?" |
| Stated intent | Explicitly romantic | Conversation first |
| Pool | Huge and always on | Small and tied to events |
| Trust signal | Self-description | You were both in the room |
| Rejection | Frequent and personal | Softer: "we just talked about the talk" |
| Main failure | Fatigue and commodification | Nobody else from your lecture is on it |

## Design principles

No profiles means covering each job a profile does in another way.

| Job a profile does | What replaces it |
| --- | --- |
| Proves you are real | An account that is separate from any profile: identity and attendance are held by the service and never displayed |
| Lets others choose you | No browsing. People join a gathering, or the service makes an introduction |
| Lets you present yourself | At most one line about the lecture, written fresh per event, which expires |
| Makes you accountable | Anonymous to other users, not to the service: reports and blocks attach to the hidden account |

Rules that follow from this:

- Nobody's attendance is visible unless they join something.
- Show a count, not faces: "4 people are meeting at the café afterwards".
- Joining gives a first name for that one meet-up only.
- Basics such as age range and who someone is open to meeting are private settings that shape introductions and are never shown.
- Meet after the lecture, when everyone has something to talk about.

## Lineage: the 2014 design

The seed of the idea in the 2014 Lecture List visual design is the meet-up box on the lecture page, not the profiles.

| Element in the 2014 design | Decision | Reason |
| --- | --- | --- |
| "I am going!" tick | Keep, as a private signal | The service needs to know; other users don't |
| Meet-up at a named café, with replies | Keep, as the unit of connection | A place, a time and an open invitation need no face |
| Map of venue, cafés and meet-ups | Keep | Treats the gathering as part of the event |
| "My Network" feed | Drop | Shows named faces with where each person will be and when |
| "Who is going?" list with photos | Drop | A browsable attendee list, visible before the event |
| Named comments on speakers | Drop | Builds a standing public persona |

One change from the original: its meet-up happens before the lecture. This version moves it to afterwards.

## The prototype

Build four flavours on one set of date-shifted lectures, so the meeting mechanism is the only thing that differs. They form a ladder of exposure, and are shown in this order.

| Step | Flavour | What others can see of you | What it tests |
| --- | --- | --- | --- |
| 1 | "I'm going" count, no names | Nothing | The control: does knowing others are going change anything? |
| 2 | Group coffee at a named meeting point | That someone will be at a place and time | Whether a gathering alone is enough to get people talking |
| 3 | One-line "ask me about" note, visible only to others going | A sliver of self | Whether the note works as a hook or becomes a profile by the back door |
| 4 | Pairing with one other person | One named person knows about you | A deliberate contrast, to find where the line is |

Held constant across all four:

- The same lectures, venues and dates.
- Meeting after the lecture, not before.
- The same visual treatment and wording, apart from the mechanism itself.

A possible fifth element is a follow-up screen on the group coffee flavour: a mutual opt-in to keep talking to someone from the table. This is the step that makes it dating, and it is an open decision below.

## Test plan

The first audience is your kids, comparing flavours. Two people can show which version feels comfortable or creepy. They cannot show whether strangers would actually raise a hand.

How to run it:

1. Show the flavours in ladder order, one at a time.
2. Ask where they would stop, not for a rating of each.
3. Ask from the receiving end: "How would you feel if a stranger used this to find you?"
4. Ask whether they would go alone or only with a friend. "Only with a friend" means it is a social tool, not a way to meet anyone.
5. On the note flavour, ask them to write one, and watch whether they start performing.

What to record for each person: the step they stopped at, the reason in their words, and any difference between using it and having it used on them.

## Work blocks

Five blocks, in order. Block 1 is decisions only and unblocks the rest.

**Block 1: Decide**

- [ ] Settle the four open decisions below, or pick a default for each
- [ ] Confirm the four flavours and whether the follow-up screen is in

**Block 2: Content**

- [ ] Pick a small set of lectures and shift their dates to the coming weeks
- [ ] Give each a venue and a named meeting point nearby
- [ ] Write the shared wording: lecture page, "I'm going", meet-up line

**Block 3: Shared shell**

- [ ] Build one lecture list and one lecture page used by every flavour
- [ ] Add a way to switch flavour without changing anything else

**Block 4: Flavours**

- [ ] Count only
- [ ] Group coffee with a named meeting point
- [ ] "Ask me about" note
- [ ] Pairing
- [ ] Follow-up screen, if it is in

**Block 5: Test**

- [ ] Write the question script from the test plan
- [ ] Run it with each person separately
- [ ] Note where each stopped and why

## Open decisions and risks

**Decisions**

| Decision | Options | Suggested default |
| --- | --- | --- |
| Group or one-to-one | Group gatherings; pairing; group first with a one-to-one step after | Group first. It is safer and matches the 2014 instinct |
| Prototype the step after the coffee | Include the mutual opt-in screen; leave it out | Include it. Without it you are testing a meet-up tool |
| Is this a dating product | Dating; conversation with romance as a by-product | Conversation first, with an opt-in signal for "open to more" |
| Verifying attendance | Ticketing partner; venue check-in; self-declared | Out of scope for the prototype, but needed before strangers use it |

**Risks**

- **Density.** A 150-seat talk might yield two users. This probably needs venue or ticketing partners, and the prototype cannot test it.
- **Attendance as a stalking tool.** Any view of who was at an event is risky unless it is opt-in, after the event and mutual.
- **Ambiguous intent.** People who only wanted to discuss the lecture may feel ambushed by romantic interest.
- **Attraction.** If romance is a real possibility, people will want to see each other at some point. Meeting at the next talk is one answer; a mutual photo reveal is another.
- **Small test audience.** Family feedback shows comfort, not demand.
