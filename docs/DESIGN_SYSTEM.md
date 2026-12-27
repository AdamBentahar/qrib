# Design system

## The idea

In Moroccan cities, street names are written in white on blue enamel, in Arabic and in Latin letters. Qrib
borrows those plates, because its job is the same: tell people where things are.

Three principles follow:

1. **Distance comes first.** Every question is led by a plate with its distance and direction.
2. **The plate is the only loud element.** Everything around it is flat, white and quiet: no shadows, no
   gradients, no decoration.
3. **Any language, any direction.** People write in Arabic, French, Darija or English, often in the same
   list. Whatever they typed is displayed with `dir="auto"`.

## Tokens

They are defined once, in [`_tokens.scss`](../web/src/styles/_tokens.scss). [`_bootstrap.scss`](../web/src/styles/_bootstrap.scss)
builds the Bootstrap theme from them, and components read them as `--qrib-*` variables. A colour is never
written in a component.

### Colour

| Token           | Value     | Use it for                                       | Not for                |
| --------------- | --------- | ------------------------------------------------ | ---------------------- |
| `enamel`        | `#17479e` | Plates, primary buttons, links, focus            | Large backgrounds      |
| `enamel-deep`   | `#0f3277` | The active marker, a hovered link                | Text                   |
| `enamel-tint`   | `#dfe9f8` | The active question, calm notices                | Buttons                |
| `limewash`      | `#f2f6fb` | The page                                         | Cards and forms        |
| `white`         | `#ffffff` | What is read or filled in, text on enamel        |                        |
| `ink`           | `#14213a` | Text                                             |                        |
| `slate`         | `#51607a` | Secondary text                                   | Text on enamel         |
| `line`          | `#cfdae9` | Hairlines between things                         | Borders of form fields |
| `field-line`    | `#8595ae` | Borders of form fields, dark enough to find them | Dividing content       |
| `bougainvillea` | `#b81d5b` | What is personal: your likes, your position      | Errors                 |
| `brick`         | `#b3261e` | Errors                                           | Decoration             |

Text always reaches the 4.5:1 contrast of WCAG AA. The end-to-end tests check it on every page.

### Type

One family, **Overpass**, whose letterforms come from American highway signs. **Noto Sans Arabic** takes over
for Arabic, and browsers only download it when a page needs it. Both are served by the app itself.

| Role             | Size            | Weight |
| ---------------- | --------------- | ------ |
| Welcome title    | 2rem to 3.25rem | 800    |
| Page title       | 2rem            | 800    |
| Section title    | 1.375rem        | 800    |
| Question in list | 1.1875rem       | 800    |
| Text             | 1rem            | 400    |
| Secondary text   | 0.9375rem       | 400    |

### Shape and space

There is one radius, `0.375rem`. Spacing uses the Bootstrap scale. Lists of questions are one block divided
by hairlines, not a stack of cards.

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

Screen readers hear "810 m to the north-east". Use it once per question, always first. Do not use it for other
numbers, or it stops meaning distance.

### Question list and question item

`<app-question-list [feed] [(activeId)] (likeToggled)>` displays a `QuestionFeed` in all of its states: loading,
loaded, empty, failed, and with more to load. What to say when it is empty is projected as content, because each
page has its own next step to offer.

The whole `<app-question-item>` is a link to its question. The like button sits above that link and keeps its own
target. `compact` leaves the content out, for the card on the phone's map.

### Like button

`<app-like-button [liked] [count] (toggled)>`

It answers the click at once and is corrected if the server disagrees. It is a toggle for assistive technology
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

`<app-map [markers] [activeId] (markerSelected)>` frames all of its markers. Blue is a question, pink is you.
`<app-location-picker [(value)]>` builds on it to choose a point: the map moves under a fixed pin, which works the
same with a finger, a mouse or the arrow keys.

## Words

- Buttons say what happens, and the confirmation repeats it: "Post question", then "Question posted."
- An error says what happened and what to do next. It does not apologize.
- An empty page offers the next step.
- Sentence case everywhere.
