# PookieBookie data model

## Where data lives

| What | On your machine | Live |
|---|---|---|
| Records (profile, books, progress, games) | JSON files in `data/users/` | Firestore (asia-south1) |
| Files (uploaded chapters, reel audio) | `data/files/` | Cloud Storage bucket, mounted at `/data` |
| Sign-in | A random guest id in the browser | Firebase Auth (Google) |
| Chosen language | Browser | Browser, and read from the profile if set there |

`server/store.py` gives both kinds of record storage the same interface. Only the server reads or
writes; `firestore.rules` denies all browser access.

## Modules

One app serves many users; each user's records are kept apart under their own id.

| Module | Code | Owns |
|---|---|---|
| Users | `server/users.py` | profile, plan and limits, daily usage, activity events |
| Learnings | `server/learnings.py`, `server/reel.py` | Learnings, chapters, lessons, games, reels |
| Sign-in | `server/auth.py` | who the request is from |
| Storage | `server/store.py` | Firestore or local files |

Learnings uses Users (to count usage and log activity). Users never imports Learnings.

A plan is a row in `PLANS` (only `free` today). Users can't change their own plan. There is no billing,
and no organisations or classrooms yet.

## Schema

The user profile is one record. Everything else sits under that user, and each record also carries
`uid`, so it can be traced on its own.

```
users/{uid}                          PROFILE: uid, name, email, language, createdAt, plan
├── usage/{date}                     uid; chapters, games, explanations, readings   (daily counters)
├── events/{eventId}                 uid, type (level_done | teach_back), learningId,
│                                    chapterId, lesson, score, at
└── learnings/{learningId}           uid, title, created
    └── chapters/{chapterId}         uid, learningId, chapterId, title, type, created, lessonCount
        ├── lessons/{lesson no}      uid, learningId, chapterId, number,
        │                            name, must_understand, level, places[] {page, box},
        │                            done, doneAt, explained (best score 0-2), explainedAt
        ├── games/{lesson no}        uid, learningId, chapterId, lesson, html
        ├── learner/{marks}-{language}-{n}uid, ..., covered[], yellow[] (still missed), tried[{block,style,helped}], pace, seconds, scores[{right,of}], confident, at
        ├── extra/play-{marks}-{language}-{n}-{hash}-8-{pace}  uid, ..., title, steps[] (the Play chapter chat)
        ├── extra/text               uid, learningId, chapterId, text
        ├── extra/blocks             uid, ..., blocks[] {page, box, text, tag, ...}
        └── extra/reel-{language}-3-{marks}uid, ..., title, scenes[] {kind, heading, line, figure, triangle}

files/{uid}/{chapterId}                                  the uploaded PDF or photo
files/{uid}/{chapterId}-reel-{language}-{marks}-{scene}.mp3   reel narration
```

- `box` is `[x1, y1, x2, y2]` as fractions of the page.
- Points, rank, badges and stars are not stored. They are calculated from `done` and `explained`.
- The streak and weekly chart are calculated from `events`, in the student's own time zone.
  History starts when events were added.
- Voice recordings, spoken doubts and their answers are not saved.
- Cards, comics and videos from SpotLearn are not saved.
- Chapters saved in the first layout (lessons inside the chapter record) are converted the first time
  they are read. Their old fields are left in place.

## Not built yet

- Deleting a chapter, a Learning or an account.
- A Firestore document holds at most 1 MiB. `extra/blocks` is the one that grows with chapter length.

## The Play chapter coach\nFirst `server/plan.py` reads all the marked blocks as one topic and saves concepts, order and needs in\n`extra/plan-{marks}-{language}`. Teaching, checking and coaching then go concept by concept.
Every tool teaches only the blocks the student marked; `{marks}` is a short hash of that choice.
Each section follows learn → assess → relearn → improve → assess → confident. An assessment is three
fresh checked questions (`quiz` in the saved part), and confident needs all three.
After each round `POST .../play/{n}/next` saves `learner/{marks}-{language}-{n}`, then `server/coach.py` reads it and picks:
how to re-teach a missed part (always, once per part, in a new style), else the pace of the next section.
`server/check.py` answers every choice question blind and drops those it disagrees with.
Each decision is logged as a `coach` event.
