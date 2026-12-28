# Design system

## The idea

The city is the interface. Everything else is a thin, quiet layer over it, that gets out of the way.

Four principles follow:

1. **One thing at a time.** Each page has one title, one thing to do, and one colour that says where to do it.
2. **Content first.** What people ask and answer is large and dark. What describes it is small and grey. What only
   decorates is not there.
3. **Think ahead, never instead.** The app fills in what it can know (a location, the name of a place, a draft), and
   everything it fills in can be changed.
4. **Movement explains.** Things glide from where they were to where they are. Nothing bounces, blinks or begs.

## Tokens

They are defined once, in [`_tokens.scss`](../web/src/styles/_tokens.scss). [`_bootstrap.scss`](../web/src/styles/_bootstrap.scss)
builds the Bootstrap theme from them, and components read them as `--qrib-*` variables. The colours of the map are
in [`map-style.ts`](../web/src/app/shared/map/map-style.ts).

### Colour

Names say what a colour is for, because each one has two values. The appearance follows the system.

| Token         | Light     | Dark      | Use it for                                                 |
| ------------- | --------- | --------- | ---------------------------------------------------------- |
| `label`       | `#1d1d1f` | `#f5f5f7` | What people read                                           |
| `secondary`   | `#66666b` | `#a6a6ad` | What describes it: distances, times, hints                 |
| `accent`      | `#1f5eff` | `#2f68f7` | The one thing to do, the active question, what you said    |
| `accent-text` | `#1550e6` | `#84abff` | The same, as text: links and quiet buttons                 |
| `ground`      | `#f2f2f6` | `#17181b` | The sheet that pages are on                                |
| `surface`     | `#ffffff` | `#26272b` | Groups, fields and bubbles on the ground                   |
| `fill`        | grey 12%  | grey 26%  | Quiet buttons, the row under the pointer                   |
| `separator`   | grey 15%  | white 12% | Hairlines                                                  |
| `glass`       | white 80% | black 76% | What floats over the map. The city shines through, blurred |
| `love`        | `#d3144f` | `#ff7a9c` | Likes                                                      |
| `good`        | `#197a3c` | `#62d68a` | "You are close enough to answer"                           |
| `error`       | `#c9184a` | `#ff7a9c` | Errors                                                     |

There is no second accent. If two things on a page are blue, ask which one matters.

The welcome page is always dark: a city at night, with the street lights on. Text has a contrast of at least 4.5:1
(WCAG AA). The end-to-end tests check it on every page, in light. For people who ask their system for less transparency or
more contrast, glass becomes solid.

### Type

[Inter](https://rsms.me/inter/) with its optical sizes, and Noto Sans Arabic. Titles are 700 and tight, names and buttons
600, text 400. What people typed is displayed with `dir="auto"`: they write in Darija, French and English, often in the
same list.

### Shape

| Token            | Value      | Use it for                  |
| ---------------- | ---------- | --------------------------- |
| `radius-control` | `0.875rem` | Fields                      |
| `radius-group`   | `1.25rem`  | Groups of rows              |
| `radius-panel`   | `1.75rem`  | The panel, the sheet, menus |
| pill             | `50rem`    | Whatever can be pressed     |

What can be pressed is at least `2.75rem` (44px) high, except links inside a sentence.

### Motion

There is one curve, `glide`: it starts at once and settles without a bounce. The map takes 0.9 seconds
for any trip, a street or a country, and 0.6 on a phone. People who ask their system for less motion get none: the map jumps, the city stands still, and its people
stop taking turns. They also stop while someone fills in the form next to them.

### Layout

From 768px, and on a phone on its side: a glass panel next to the map. Below: an ordinary page that scrolls over the map,
from wherever a finger is, the map included. A tap on the map, or a pull on the handle, gives it the screen, and a swipe
brings the page back. The map only follows a finger while it is open, or while someone chooses a place on it. Each route
says how much of the screen the map keeps (`mapShare`), and whether the page is about one thing and needs no navigation
(`isFocused`). Text in fields is at least 16px: an iPhone zooms in on anything smaller.

## Components

### Question row

`<app-question-row [question]>`: what, how far, and whether it needs someone. Rows live in a group, with hairlines that
start where the text does. Under it, the last thing a neighbour said, with the faces of those who answered. "Be the first to answer" is blue, because it is the one thing to do.

### Map bubble

| State     | Looks like                                                             |
| --------- | ---------------------------------------------------------------------- |
| Open      | A portrait and a question                                              |
| Waiting   | The same with a blue dot: it has no answer yet                         |
| Active    | Blue and a little larger, in front of the others                       |
| Folded    | Only the portrait, smaller, when there is no room next to a closer one |
| Announced | Two waves spread from a question that has just been posted             |
| Scene     | People on the welcome page: they speak in turn, and cannot be pressed  |
| Viewer    | A blue dot                                                             |

A bubble with a question is a button named after it, and opens it.

### Avatar

`<app-avatar [portrait]>` is one of 48 drawings on a warm or cool backdrop. People choose theirs when they sign up. It is
decorative and silent for screen readers: write the name next to it.

### Distance

`<app-distance-chip [distanceM] [location]>` shows a distance, and an arrow that points the way. Screen readers hear "530 m
to the south-west". Closer than 25 m, it says "Here".

### Like button

The heart answers right away, and beats once under a click. It is a toggle for assistive technology (`aria-pressed`).

### Field

`<app-field label controlId [field]>` puts the label, the hint and the error around a control, and ties them together for
screen readers. Errors appear once people have left the field or tried to send the form.

### Buttons

One `.btn-primary` per page. Everything else is `.btn-quiet`.

## Words

- Say what happens: "Post question", then "Your question is on the map."
- Use the words people would use. "I am here", not "Confirm location".
- Leave out what the page already shows.
- When something fails, say what to do next.
