# Design system

## The idea

A city is full of people who know things. Qrib makes them visible: everyone has a face, every question is a speech
bubble that stands on the map, and every page is a layer on top of the same living city.

Four principles follow:

1. **The map is the place, not a picture of it.** It never goes away. It flies to what the page is about, so that people
   always know where they are.
2. **People first.** A question starts with who asks. An answer looks like something that was said.
3. **A colour means one thing.** Blue acts, yellow waits for someone, pink is what you love.
4. **Movement answers.** Things move when someone does something, or to show where something went. Nothing
   blinks for attention, and nobody is rushed, counted or nagged.

## Tokens

They are defined once, in [`_tokens.scss`](../web/src/styles/_tokens.scss). [`_bootstrap.scss`](../web/src/styles/_bootstrap.scss)
builds the Bootstrap theme from them, and components read them as `--qrib-*` variables. The colours of the map are
in [`map-style.ts`](../web/src/app/shared/map/map-style.ts), once for the day and once for the night.

### Colour

| Token         | Value     | Use it for                                                    |
| ------------- | --------- | ------------------------------------------------------------- |
| `cobalt`      | `#3347ff` | What can be pressed, the active bubble, what you say yourself |
| `cobalt-deep` | `#2231d9` | Links, and cobalt that is pressed                             |
| `cobalt-tint` | `#e8ebff` | Quiet buttons, distances                                      |
| `sun`         | `#ffcb3d` | A question that waits for an answer                           |
| `sun-tint`    | `#fff4d1` | The card of such a question, when the reader could answer it  |
| `rose`        | `#d61456` | Likes, and errors                                             |
| `mint`        | `#0a7a57` | "You are close enough to answer"                              |
| `ink`         | `#12143a` | Text                                                          |
| `slate`       | `#50547a` | Secondary text                                                |
| `canvas`      | `#f4f5ff` | The sheet that pages are on                                   |
| `white`       | `#ffffff` | Cards, fields and bubbles on the canvas                       |

Text has a contrast of at least 4.5:1 (WCAG AA). The end-to-end tests check it on every page. Colour is never the only
sign: yellow comes with "Be the first to answer" or "No answer yet".

### Type

[Readex Pro](https://github.com/ThomasJockin/readexpro), for its Arabic and Latin letters that were drawn together: people
write in Darija, French and English, often in the same list. What they typed is displayed with `dir="auto"`. Titles are
650 and tight, text is 400, figures are tabular.

### Shape

| Token            | Value    | Use it for                  |
| ---------------- | -------- | --------------------------- |
| `radius-control` | `1rem`   | Fields                      |
| `radius-card`    | `1.5rem` | Cards                       |
| `radius-sheet`   | `2rem`   | The sheet, the panel, menus |
| pill             | `50rem`  | Whatever can be pressed     |

Only what floats over the map has a shadow. What can be pressed is at least `2.75rem` (44px) high, except links inside a
sentence.

### Motion

| Token    | Use it for                                                           |
| -------- | -------------------------------------------------------------------- |
| `spring` | What appears or is pressed. It goes a little too far, then settles   |
| `ease`   | What slides, such as the parts of a page (`.rise`) or the navigation |

People who ask their system for less motion get none: the map jumps, and the city stands still.

### Layout

From 768px: the navigation, a panel and the map, side by side. Below: a sheet over the map. The sheet is an ordinary page
that scrolls, with a gap at its top through which the map can be touched, so it moves as smoothly as the phone can.
Each route says how much of the screen the map keeps (`mapShare`), and whether the page needs the room of the navigation
(`isFocused`).

## Components

### Face

`<app-face [name]>` draws a face from a name, always the same. It is decorative: write the name next to it.

### Map bubble

| State     | Looks like                                                     |
| --------- | -------------------------------------------------------------- |
| Open      | A face and a question, in white                                |
| Waiting   | The same in yellow                                             |
| Active    | Blue and a little larger, in front of the others               |
| Folded    | Only the face, when there is no room next to a closer question |
| Announced | Waves spread from a question that has just been posted         |
| Viewer    | The face of the user, with a slow radar around it              |

A bubble with a question is a button named after it, and opens it.

### Question card

`<app-question-card [question]>`: who, how far, what. It turns yellow when the reader could be the first to help. With
`[reachKm]`, a list sorted by distance draws a dotted line where answers stop.

### Distance chip

`<app-distance-chip [distanceM] [location]>` shows a distance, and an arrow that points the way. Screen readers hear "530 m
to the south-west". Closer than 25 m, it says "Here".

### Like button

The heart answers right away, and sparkles only under a click. It is a toggle for assistive technology (`aria-pressed`).

### Field

`<app-field label controlId [field]>` puts the label, the hint and the error around a control, and ties them together for
screen readers. Errors appear once people have left the field or tried to send the form.

## Words

- Say what happens: "Post question", then "Your question is on the map."
- Talk to one person, in the words they would use. "I am here", not "Confirm location".
- When something fails, say what to do next.
- An empty page is an invitation: "It is quiet around here."
