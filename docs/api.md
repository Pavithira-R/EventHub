# API guide

During development the API runs at `http://localhost:5000/api`. Requests and responses use JSON.

## Responses

Successful requests return the result in `data`. Lists also have a `count`.

```json
{ "success": true, "message": "Signed in successfully.", "data": {} }
```

Failed requests return a `message`, and `errors` when several fields are wrong.

```json
{ "success": false, "message": "Validation failed.", "errors": ["Event title is required."] }
```

| Status | Meaning |
| --- | --- |
| 400 | The request is not valid, or there are not enough free seats |
| 401 | Not signed in, wrong password, or expired token |
| 403 | Signed in, but not allowed to do this |
| 404 | Not found |
| 409 | Already exists, such as an email address in use |
| 503 | The database cannot be reached |

## Signing in

Registering and signing in return a token. Send it with every request that needs an account:

```
Authorization: Bearer <token>
```

A token is valid for 7 days.

## Endpoints

| Method | Path | Who can use it | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Everyone | Check that the API is running |
| POST | `/auth/register` | Everyone | Create an account |
| POST | `/auth/login` | Everyone | Sign in |
| GET | `/auth/profile` | Signed in | Get your profile |
| PUT | `/auth/profile` | Signed in | Change your profile |
| GET | `/events` | Everyone | List and search events |
| GET | `/events/:id` | Everyone | Get one event |
| POST | `/events` | Organizers | Create an event |
| PUT | `/events/:id` | The event's organizer | Change an event |
| DELETE | `/events/:id` | The event's organizer | Delete an event and its bookings |
| GET | `/bookings` | Signed in | List bookings |
| GET | `/bookings/:id` | Its owner or the event's organizer | Get one booking |
| POST | `/bookings` | Signed in | Book tickets |
| DELETE | `/bookings/:id` | Its owner or the event's organizer | Cancel a booking |

## Accounts

`POST /auth/register`

| Field | Required | Notes |
| --- | --- | --- |
| `name` | Yes | At least 2 characters |
| `email` | Yes | Must not be in use |
| `password` | Yes | At least 6 characters |
| `role` | No | `student` (default) or `organizer` |
| `phone`, `faculty`, `bio` | No | |

`POST /auth/login` needs `email` and `password`. Both return `{ "user": {}, "token": "" }` in `data`.

`PUT /auth/profile` accepts `name`, `email`, `phone`, `faculty` and `bio`. Send only what changes. An empty `phone` removes the number.

## Events

`GET /events` accepts two optional filters, for example `/events?search=music&category=Music`:

- `search` looks in the title, location and description
- `category` returns one category

`POST /events`

| Field | Required | Notes |
| --- | --- | --- |
| `title`, `description`, `category`, `location` | Yes | Text |
| `date` | Yes | Text, such as `Nov 25, 2027` |
| `time` | Yes | Text, such as `09:30 AM` |
| `totalSeats` | Yes | Whole number above 0 |
| `price` | No | 0 (free) by default |
| `image` | No | Web address of a picture |
| `featured` | No | `true` shows the event in the featured section |

`PUT /events/:id` accepts the same fields. Send only what changes. When `totalSeats` changes, the free seats change by the same number, and it cannot be lower than the seats already booked.

## Bookings

`GET /bookings` returns your own bookings. Organizers also get the bookings for their events.

`POST /bookings`

| Field | Required | Notes |
| --- | --- | --- |
| `eventId` | Yes | |
| `ticketsCount` | Yes | 1 to 5 |
| `customerName`, `customerEmail`, `customerPhone` | No | Taken from your profile when left out |

The API calculates the price and reserves the seats. Seats are checked and reserved in one step, so an event cannot be overbooked.

`DELETE /bookings/:id` cancels a booking and gives its seats back. The booking stays in the list with the status `cancelled`.

In both paths, `:id` can also be the booking reference, such as `EH-BK-482913`.
