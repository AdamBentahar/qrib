# Decisions

The brief says "do not assume anything". Where it leaves something open, this page says what was
chosen and why, so that each choice is easy to question and to change.

## Open questions

These are product choices. They are worth confirming, and each one lives in a single place.

| The brief says                                        | What the app does                                                                                                                            | To change it                     |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| "only people close to his location can answer"        | Close means **10 km** from the question, about the size of a city. Others can read, not answer.                                              | `ANSWER_RADIUS_KM` in `.env`     |
| "get answers from **other** users"                    | People cannot answer their own question.                                                                                                     | `AnswerPolicy`                   |
| "sign up using my email & password"                   | Only those two are required. A first name is optional. Without one, people appear as "Neighbour 4f2a". Emails are never shown to others.     | `User#public_name`               |
| "display the list of questions sorted by distance"    | Any distance can be listed. The page starts at 25 km, offers 1 km, 5 km and Everywhere, and goes to Everywhere by itself if nothing is near. | `RADII` in `nearby-questions.ts` |
| "like a question, so it can be added to my favorites" | Liking **is** adding to favorites. There is one action and one list, not two.                                                                | `Like`                           |
| "As a **User**, I can..."                             | Every feature needs an account, reading included.                                                                                            | `allow_unauthenticated_access`   |

## Technical choices

### The rule about who can answer lives on the server

`AnswerPolicy` decides, and the API returns its verdict with each question
(`answering: { allowed, reason, message }`). The web app shows that verdict instead of computing its
own, so the two can never disagree.

### Distances come from MongoDB

Locations are GeoJSON points under a `2dsphere` index. `$geoNear` sorts and limits in one step, using
that index. `GeoPoint#distance_to` computes the same distance in Ruby, with the same Earth radius, for
the places that deal with one question at a time.

### Positions stay private

Knowing where someone is, is sensitive. The position of a reader is used to answer their request. It is
not saved with their account, and it is filtered out of the logs. The browser forgets it when they sign
out, and measures it again after an hour. An answer only stores that its author was **within 500 m, 1 km,
1.5 km...**, never where: finer steps would let a few answers together give a position away. The location of a question is public: its author picks it on a map.

### A session cookie, not a token in the browser's storage

The session is a document in MongoDB, and its id travels in a signed, `HttpOnly`, `SameSite=Strict`
cookie. This follows the authentication generator of Rails 8. Compared with a JWT in `localStorage`:

- a script injected in the page cannot steal it,
- signing out really ends the session, on the server,
- MongoDB deletes expired sessions by itself, with a TTL index.

It needs the API and the web app to share an origin. nginx takes care of that in production, and the
Angular proxy in development.

### Likes that can be repeated

`PUT` and `DELETE /questions/:id/like` can be sent twice without harm, which matters on a phone with a
poor connection. A unique index guarantees one like per person, and the counter only moves when a like
really appears or disappears.

### Two maps behind one interface

The brief asks for Google Maps, which needs a key and a billing account. So that the project runs on any
machine, `MapView` describes what the app expects from a map, and two providers implement it: Google
Maps, and MapLibre with OpenStreetMap data. Only the one in use is downloaded.

### One map for the whole app

The map is created once, behind the router, and never closed. Each page tells `MapStage` what to show (a
`Scene`: a camera, bubbles, a limit), and the map travels there from wherever it was. It costs a layer of
indirection, and buys the flights between pages and a single download.

MapLibre needs WebGL and weighs about 220 kB compressed. It loads after the first page has been painted, and
everything but the map itself works without it.

### Plain Ruby objects over more gems

Serializers, queries and the policy are small classes without a library behind them. There are few
enough of them that a gem would add more to learn than it would remove.

### The app helps, without watching

The app anticipates a few things, and each of them stays on the device: the last location, drafts (until the browser is
closed or the user signs out), and the name of a place, which is read from the map that is already loaded. Nothing about
how people use the app is recorded or sent. A name from the map never replaces one that someone has typed.

### New answers come by themselves

Someone who has just asked is waiting. The page of a question asks for its answers again every eight seconds while it is
visible, which needs nothing more on the server. With many people waiting at once, Action Cable would be the next step.

### The list brings the last answers along

A row shows who answered and what was said last, so that people can tell an active question from a forgotten one. The
API sends the three newest answers with each question, in one aggregation for the whole page rather than one query per
question.

### A tap never waits for the map

The map is the most expensive thing on the screen, so everything else comes first:

- **The page is painted, then the map leaves.** Trips take 0.9 seconds, 0.6 on a phone.
- **The map adapts to the device.** `DeviceDetail` has three levels: `full`, `light` (fewer pixels, no blur) and `still`
  (flat, no flights). It goes down by itself when the images of a trip come late, or at once on a computer that has no
  graphics chip. The browser remembers the level for a week. Nothing is sent.
- **What is known is shown at once.** A question opens with what the list knew about it, and lists come back as they
  were. Both are then brought up to date without a flicker. An old response never undoes a like that was just given.
- **The next page is prepared.** The code of the other pages loads while people read, and the answers of a question as
  soon as a pointer or a finger is on it.

### On a phone, the page is a page

The first version put a scrolling sheet above a map that could be moved. It looked right and felt wrong: a swipe on the
map, the tabs or the reply did nothing, which was more than half of the screen. Now the document itself scrolls, as on any
website, and the map waits for a tap. The end-to-end tests swipe with touch events: a mouse wheel scrolls what a finger
cannot, and had hidden the problem.

## Known limits

- **The name of a place is a suggestion.** It is the closest landmark or street that the map knows, which is not
  always what people would say. Google Maps does not suggest one: that would need its paid geocoder.

- **The free map depends on a public service.** OpenFreeMap has no key and no quota, and no guarantee either. For
  a product with customers, host the tiles or use the Google Maps key.
- **Google Maps keeps its own colours**, and does not tilt or turn: that needs a map id of your own.
- **A city is a point.** Someone who picks a city instead of sharing their location stands at its centre, and
  the distances and walking times start from there.
- **The position is declared by the browser.** Someone determined can pretend to be elsewhere, as in any
  web app. The rule keeps honest people relevant. It is not a security barrier.
- **Counters are not transactional.** If the server stops between saving a like and updating its counter,
  the number is off by one. Transactions would fix it, but need MongoDB to run as a replica set.
- **Behind another proxy**, nginx has to be told which one to trust (`set_real_ip_from`). Until then it
  takes that proxy for the client, and the rate limits are shared by everyone.
- **Rate limits are counted in memory**, which suits one server process. Several would need a shared store
  such as Redis.
- **Nearby questions have numbered pages**, because MongoDB cannot resume `$geoNear` from a cursor. Deep
  pages get slower, and a question posted meanwhile can shift them. The web app hides the duplicates this
  causes. Favorites use a cursor.
- **Out of scope**: editing and deleting, email confirmation, password reset, moderation, notifications.
