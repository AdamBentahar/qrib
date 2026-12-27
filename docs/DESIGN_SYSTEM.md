# Design system

## The idea

In Moroccan cities, street names are written in white on blue enamel, in Arabic and in Latin letters. Qrib
borrows those plates, because its job is the same: tell people where things are. Around them is the street they
hang in: a white wall in the sun, tiles, a green door, bougainvillea.

Four principles follow:

1. **Distance comes first.** Every question is led by a plate with its distance and direction.
2. **The rule is always in sight.** Only people close by can answer, so every page shows who is close enough.
3. **A colour means one thing.** Blue tells where, yellow waits for someone, green is where answers are possible,
   pink is you.
4. **Any language, any direction.** People write in Arabic, French, Darija or English, often in the same
   list. Whatever they typed is displayed with `dir="auto"`.

The scenery (tiles, flowers, the door) only appears where people arrive: the welcome page and the choice of a
location. Pages where they read and write stay plain.

## Tokens

They are defined once, in [`_tokens.scss`](../web/src/styles/_tokens.scss). [`_bootstrap.scss`](../web/src/styles/_bootstrap.scss)
builds the Bootstrap theme from them, and components read them as `--qrib-*` variables. A colour is never
written in a component.

### Colour

| Token                | Value     | Use it for                                               | Not for                |
| -------------------- | --------- | -------------------------------------------------------- | ---------------------- |
| `enamel`             | `#17479e` | Plates, the header, primary buttons, links               | Decoration             |
| `enamel-deep`        | `#0f3277` | What is hovered or active on enamel                      | Text                   |
| `enamel-tint`        | `#e4edfa` | The active question, the head of a question              | Buttons                |
| `sun`                | `#ffc629` | "No answer yet", and **Ask**                             | Warnings               |
| `sun-tint`           | `#fff1c2` | A quiet background for the same                          | Text                   |
| `palm`               | `#14684a` | Where answers are possible: the limit, "Write an answer" | Success messages       |
| `palm-tint`          | `#e0f2e8` | The background of "You are close enough to answer"       | Text                   |
| `bougainvillea`      | `#9c1250` | What is personal: your likes, your position              | Errors                 |
| `bougainvillea-tint` | `#fbe6ef` | A question you liked                                     | Text                   |
| `brick`              | `#a81f18` | Errors                                                   | Decoration             |
| `wall`               | `#f3f6fb` | Calm surfaces next to white                              | Cards in a list        |
| `white`              | `#ffffff` | What is read or filled in, text on enamel                |                        |
| `ink`                | `#101c33` | Text, also on `sun`                                      |                        |
| `slate`              | `#3d4a63` | Secondary text, and plates that are too far to answer    | Text on enamel         |
| `line`               | `#d3dce9` | Hairlines between things                                 | Borders of form fields |
| `field-line`         | `#7586a1` | Borders of form fields, dark enough to find them         | Dividing content       |

Text aims for a contrast of 7:1 (WCAG AAA) and never goes below 4.5:1 (AA). The end-to-end tests check the latter
on every page. Colour is never the only sign: yellow comes with "No answer yet", green with "10 km".

### Type

One family, **Overpass**, whose letterforms come from American highway signs. **Noto Sans Arabic** takes over
for Arabic, and browsers only download it when a page needs it. Both are served by the app itself.

| Role             | Size                | Weight |
| ---------------- | ------------------- | ------ |
| Welcome title    | 1.625rem to 3.25rem | 800    |
| Page title       | 2rem                | 800    |
| Section title    | 1.375rem            | 800    |
| Question in list | 1.1875rem           | 800    |
| Text             | 1rem                | 400    |
| Secondary text   | 0.9375rem           | 400    |

### Shape and space

There is one radius, `0.5rem`. What can be pressed is at least `2.75rem` (44px) high, except links inside a
sentence. Spacing uses the Bootstrap scale. Lists of questions are one block divided
by hairlines, not a stack of cards.

### Motion

The plate of a question travels from the list to its page and back, so that people see it is the same one. Nothing
moves for people who ask their system for less motion.

### Layout

| Width           | Nearby page                        | Navigation               |
| --------------- | ---------------------------------- | ------------------------ |
| Under 768px     | The list or the map, with a switch | A tab bar, at the bottom |
| 768px to 991px  | The list or the map, with a switch | In the header            |
| 992px and above | The list and the map, side by side | In the header            |

## Components

### Distance plate

`<app-distance-plate [distanceM] [location]>`

| State               | Shows                                                   |
| ------------------- | ------------------------------------------------------- |
| More than 25 m away | The distance, and an arrow pointing there. North is up. |
| 25 m or less        | "Here" and a pin: a direction would only show GPS noise |
| Position unknown    | A pin alone                                             |
| Too far to answer   | The same on `slate`, with the class `out-of-reach`      |

Screen readers hear "810 m to the north-east". Use it once per question, always first. Do not use it for other
numbers, or it stops meaning distance.

### Question list and question item

`<app-question-list [feed] [(activeId)] (likeToggled)>` displays a `QuestionFeed` in all of its states: loading,
loaded, empty, failed, and with more to load. What to say when it is empty is projected as content, because each
page has its own next step to offer.

The whole `<app-question-item>` is a link to its question. The like button sits above that link and keeps its own
target. `compact` leaves the content out, for the card on the phone's map.

A question without an answer says "No answer yet", in yellow when the reader is close enough to give one. Beyond the
limit it says "Too far to answer" instead of a walking time. With `[reachKm]`, a list sorted by distance also draws
a green line where answers stop.

### Answer range

`<app-answer-range [distanceM]>` shows where the reader stands between the place and the limit. It is to scale up to
the limit, then squeezed, because 11 km and 900 km both have to fit. Close to the place, the reader is nudged aside
so that the two markers never overlap.

### Street scene

`<app-street-scene>` puts its content in front of the wall, the tiles and the flowers. Use it for moments, not for
work.

### Avatar

`<app-avatar [name]>` is the initial of someone, always in the same colour. It is decorative: write the name next to it.

### Like button

`<app-like-button [liked] [count] (toggled)>`

It answers the click at once and is corrected if the server disagrees. A message says that the question joined the favorites. It is a toggle for assistive technology
(`aria-pressed`), and colour is never the only sign: the heart fills up.

### Field

`<app-field label controlId [field] [hint] [optional]>` wraps a control with its label, hint and error.

- It links the control to its hint and error for assistive technology (`aria-describedby`, `aria-invalid`).
- A field shows its error once it has been left, or when the form is submitted.
- An error says what to do: "Use at least 8 characters.", not "Invalid password".
- What is optional is marked. What is required is not.
- `submitWith()` submits every form the same way. It moves the focus to the first error, and puts the messages of
  the API next to their fields.

### Map

`<app-map [markers] [activeId] (markerSelected)>` frames all of its markers. Blue is a question, yellow is a
question without an answer, pink is you. Each carries its distance, or "You". `[reach]` draws the green circle inside
which people can answer.
`<app-location-picker [(value)]>` builds on it to choose a point: the map moves under a fixed pin, which works the
same with a finger, a mouse or the arrow keys.

## Words

- Buttons say what happens, and the confirmation repeats it: "Post question", then "Question posted."
- An error says what happened and what to do next. It does not apologize.
- An empty page offers the next step.
- Sentence case everywhere.
