# API

JSON over HTTP, under `/api/v1`. Every endpoint except the ones marked _public_ needs a session.

| Method and path               | Does                                             |
| ----------------------------- | ------------------------------------------------ |
| `POST /registration` _public_ | Creates an account and signs in                  |
| `POST /session` _public_      | Signs in                                         |
| `GET /session` _public_       | Tells who is signed in, `null` for a visitor     |
| `DELETE /session` _public_    | Signs out                                        |
| `GET /questions`              | Lists questions, closest first                   |
| `POST /questions`             | Posts a question                                 |
| `GET /questions/:id`          | Shows a question                                 |
| `GET /questions/:id/answers`  | Lists its answers, oldest first                  |
| `POST /questions/:id/answers` | Answers it, from nearby                          |
| `PUT /questions/:id/like`     | Likes it. Can be repeated.                       |
| `DELETE /questions/:id/like`  | Removes the like. Can be repeated.               |
| `GET /favorites`              | Lists the questions the user liked, latest first |
| `GET /settings` _public_      | Tells how the server is configured               |

## Try it

```sh
API=http://localhost:8080/api/v1

# Sign in, and keep the cookie
curl --cookie-jar cookies.txt --json '{ "user": { "email": "amine@example.com", "password": "password123" } }' $API/session

# Questions within 5 km of the centre of Casablanca
curl --cookie cookies.txt "$API/questions?latitude=33.5899&longitude=-7.6186&radius_km=5"
```

## Sign up and sign in

`POST /registration` takes `{ "user": { "email", "password", "name", "portrait" } }`. The password needs at
least 8 characters. The name is optional, and so is the portrait: the number of a drawing, from 0 to 47, picked at
random without it. `POST /session` takes the email and the password. Both answer
`201` with the user and set the session cookie:

```json
{
  "user": {
    "id": "6b31...",
    "email": "amine@example.com",
    "name": "Amine",
    "portrait": 41
  }
}
```

Each is limited to 10 requests every 3 minutes per IP address.

## Questions

`GET /questions` parameters:

| Parameter               | Required | Meaning                                          |
| ----------------------- | -------- | ------------------------------------------------ |
| `latitude`, `longitude` | yes      | Where to measure distances from                  |
| `radius_km`             | no       | Leaves out what is further. No limit by default. |
| `page`, `per_page`      | no       | 1 and 20 by default, 100 per page at most        |

```json
{
  "questions": [
    {
      "id": "6b31...",
      "title": "Is there somewhere to leave a suitcase for the afternoon?",
      "content": "My train is at 19:00...",
      "place_name": "Casa-Port station",
      "location": { "latitude": 33.599, "longitude": -7.612 },
      "distance_m": 807,
      "author": { "id": "6b31...", "name": "Amine", "portrait": 41 },
      "answers_count": 4,
      "latest_answers": [
        {
          "id": "6b31...",
          "content": "If it is only for an hour...",
          "...": "..."
        }
      ],
      "likes_count": 3,
      "liked": false,
      "answering": { "allowed": true, "reason": null, "message": null },
      "created_at": "2026-12-27T19:35:12Z"
    }
  ],
  "meta": { "next_page": 2 }
}
```

`latest_answers` holds the three newest answers at most, newest first, as in `GET /questions/:id/answers`.

`next_page` is `null` on the last page.

`GET /favorites` and `GET /questions/:id` return the same objects. There, `latitude` and `longitude` are
optional: without them `distance_m` is `null` and `answering.reason` is `location_required`.

Favorites are paged with a cursor, so that removing one while reading does not make the next page skip
another: send `meta.next_before` back as `before`.

`POST /questions` takes:

```json
{
  "question": {
    "title": "Where can I print two pages?",
    "content": "I need them before noon.",
    "place_name": "Hassan Tower",
    "location": { "latitude": 34.0241, "longitude": -6.8229 }
  }
}
```

`place_name` is optional. A title holds 120 characters at most, a content 2,000 and a place name 80.

## Answers

`POST /questions/:id/answers` takes the answer and where its author is. The position is only used to
measure the distance. `distance_m` tells within how many metres they were, in steps of 500:

```json
{
  "answer": {
    "content": "There is a copy shop behind the station.",
    "location": { "latitude": 34.0163, "longitude": -6.8357 }
  }
}
```

```json
{
  "answer": {
    "id": "6b31...",
    "content": "There is a copy shop behind the station.",
    "distance_m": 1500,
    "author": { "id": "6b31...", "name": "Sara" },
    "created_at": "2026-12-27T19:52:40Z"
  }
}
```

## Errors

These errors all have the same shape. `code` is stable and meant for programs, `message` can be shown to people,
and `details` holds the messages for each invalid attribute.

```json
{
  "error": {
    "code": "invalid",
    "message": "Some fields need your attention.",
    "details": { "title": ["Title can't be blank"] }
  }
}
```

| Status | Code                                           | When                                              |
| ------ | ---------------------------------------------- | ------------------------------------------------- |
| 400    | `bad_request`                                  | The JSON is malformed or a wrapper key is missing |
| 401    | `unauthenticated`                              | There is no session, or it has ended              |
| 401    | `invalid_credentials`                          | The email or the password is wrong                |
| 403    | `too_far`, `own_question`, `location_required` | The user may not answer this question             |
| 404    | `not_found`                                    | The question does not exist                       |
| 409    | `conflict`                                     | The same thing was saved at the same moment       |
| 422    | `invalid`                                      | A validation failed, see `details`                |
| 422    | `location_required`                            | `GET /questions` without a valid position         |
| 429    | `too_many_requests`                            | Too many attempts to sign in or up                |
