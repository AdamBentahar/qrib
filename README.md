# Qrib

**Ask a question about a place, and get answers from the people who are actually nearby.**

_Qrib_ (قريب) is Moroccan Arabic for "near". Amine has just arrived in a new city: he posts a
question where he stands, people around him see it at the top of their list, and only they can answer.

Built for the DabaDoc web coding challenge with **Ruby on Rails**, **MongoDB**, **Angular** and
**Bootstrap**.

![Questions sorted by distance, next to a map](docs/screenshots/desktop-nearby.webp)

The whole app happens on one living map, which flies along: to your neighbourhood, to the question you open, to the
place you ask about. The interface stays quiet on top of it, in light and in dark, and does the small things by itself:

- it finds you without asking twice, once you have allowed it
- it looks further away when there is nothing near you
- it fills in the name of the place you point at
- it keeps what you were writing when you leave to check something
- it shows new answers while you wait for them
- it opens what you tap at once, with what it already knows, and takes you back to where you were
- it draws less on a device that cannot follow, so that it stays smooth

## Run it

You need [Docker](https://docs.docker.com/get-docker/), and nothing else:

```sh
docker compose up --build
```

Then open **http://localhost:8080**. The database is filled with 24 people who ask and answer in six
cities. Create an account, or sign in as one of them: the password is always `password123`.

| Sign in as          | To see                                                |
| ------------------- | ----------------------------------------------------- |
| `lina@example.com`  | someone who asks, answers and likes, in Casablanca    |
| `amine@example.com` | a question of his own with four answers, at Casa-Port |
| `hajar@example.com` | someone who mostly answers                            |
| `omar@example.com`  | someone who helped a neighbour, at the Twin Center    |

The others are in [`api/db/demo.json`](api/db/demo.json). They are all invented.

> Not in Morocco? Move the map to where you are, and press **I am here**.

To see how answers are limited to people close by, open a question as `sara@example.com` from
Casablanca, then change your location to Rabat.

### Google Maps

The map works without any setup, with OpenStreetMap data served by [OpenFreeMap](https://openfreemap.org). To use Google Maps, copy `.env.example` to `.env`,
set `GOOGLE_MAPS_API_KEY` and run `docker compose up` again. If Google refuses the key, the app
goes back to OpenStreetMap by itself.

The other settings, such as how close "nearby" is, are explained in [`.env.example`](.env.example).

## Features

| #   | As a user, I can...                                    | Where                                              |
| --- | ------------------------------------------------------ | -------------------------------------------------- |
| 1   | sign up with my email and password                     | **Create one**, on the first page                  |
| 2   | sign in with my email and password                     | the first page                                     |
| 3   | post a question with a title, a content and a location | **Ask**                                            |
| 4   | post an answer to a question                           | on the question, when I am close to it             |
| 5   | see the questions sorted by distance                   | **Nearby**                                         |
| 6   | like a question, which adds it to my favorites         | the heart                                          |
| 7   | see the list of questions I liked _(optional)_         | **Favorites**                                      |
| 8   | remove a question from my favorites _(optional)_       | the heart, with an undo                            |
| 9   | see the questions on a map _(optional)_                | behind every page. On a phone, pull the sheet down |

The rule of the brief, "only people close to his location can answer", is visible where it matters: a line
in the list and a circle on the map show where answers stop, and each question says whether you are close enough.

![The same app on a phone](docs/screenshots/phone.webp)

## Develop

You need Ruby 3.4, Node 22 and a MongoDB. If you do not have MongoDB, Docker can lend you one:

```sh
docker run --detach --name qrib-dev-mongo --publish 27017:27017 mongo:8
```

Start the API on port 3000, then the web app on port 4200, in two terminals:

```sh
cd api
bin/setup --skip-server   # installs the gems and creates the indexes
bin/rails db:seed         # optional: demo content
bin/rails server
```

```sh
cd web
npm install
npm start                 # http://localhost:4200
```

### Tests

| Command                       | In    | Checks                                                                     |
| ----------------------------- | ----- | -------------------------------------------------------------------------- |
| `bundle exec rspec`           | `api` | models, rules and every endpoint, against a real MongoDB                   |
| `bin/rubocop`, `bin/brakeman` | `api` | style and security                                                         |
| `npm test`                    | `web` | the logic of the web app                                                   |
| `npm run lint`                | `web` | style and template accessibility                                           |
| `npm run e2e`                 | `web` | the main journeys in a real browser, on desktop and phone, and WCAG 2.1 AA |

`npm run e2e` starts the API and the web app by itself, on a database of its own. The first time, run
`npx playwright install chromium`.

All of them run on every push, see [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Find your way around

```
api/app
├── controllers   HTTP only: read the parameters, call the domain, render JSON
├── models        documents, validations and indexes
├── policies      AnswerPolicy: who may answer a question, and why not
├── queries       NearbyQuestions and FavoriteQuestions: which questions, in which order
├── serializers   what each person is allowed to see
└── values        GeoPoint (coordinates, GeoJSON, distances) and Page

web/src
├── styles        design tokens, and the Bootstrap theme made from them
└── app
    ├── core      one of each: API client, session, location, drafts, settings, app frame, toasts
    ├── shared    building blocks: map, avatars, question rows, form fields
    └── features  one folder per page, loaded on demand
```

A request for nearby questions goes through `NearbyPage` → `QuestionFeed` → `QuestionsApi` →
`QuestionsController` → `NearbyQuestions` → a MongoDB `$geoNear` on a `2dsphere` index.

More detail:

- [Decisions](docs/DECISIONS.md): what the brief leaves open, how it was settled, and known limits
- [API](docs/API.md): every endpoint, with examples
- [Design system](docs/DESIGN_SYSTEM.md): tokens, components, and when to use them

The portraits are drawn from [Notionists](https://heyzoish.gumroad.com/l/notionists) by Zoish (CC0 1.0), put together with
[DiceBear](https://www.dicebear.com). The icons are from [Lucide](https://lucide.dev) (ISC).
