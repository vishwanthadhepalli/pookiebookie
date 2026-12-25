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

## Schema today

```
users/{uid}                          name, email, language
├── usage/{date}                     chapters, games, explanations, readings   (daily counters)
└── learnings/{learningId}           title, created
    └── chapters/{chapterId}         title, type, created, text,
        │                            lessons[]  {name, must_understand, level, places[] {page, box}}
        │                            done       {"<lesson no>": true}
        │                            explained  {"<lesson no>": best score 0-2}
        ├── extra/blocks             blocks[]   {page, box, text, tag, ...}   (every paragraph and figure)
        ├── extra/reel-{language}    title, scenes[] {kind, heading, line, figure, triangle}
        └── games/{lesson no}        html

files/{uid}/{chapterId}                                  the uploaded PDF or photo
files/{uid}/{chapterId}-reel-{language}-{scene}.mp3      reel narration
```

- `box` is `[x1, y1, x2, y2]` as fractions of the page.
- Points, rank, badges and stars are not stored. They are calculated from `done` and `explained`.
- Voice recordings, spoken doubts and their answers are not saved.
- Cards, comics and videos from Read along are not saved.

## Limits of this schema

1. Opening the dashboard reads every chapter document, including its full `text` (up to 80,000 characters).
2. Progress has no dates, so streaks, activity history and "last studied" can't be shown.
3. There is no way to delete a chapter, a Learning or an account.
4. A Firestore document can hold at most 1 MiB. `extra/blocks` is the one that grows with chapter length.

## Proposed changes (not built yet)

```
users/{uid}                          + createdAt
├── events/{eventId}                 NEW: type ("level_done" | "teach_back"), learningId,
│                                    chapterId, lesson, score, at
└── learnings/{learningId}
    └── chapters/{chapterId}         text moves out
        └── extra/text               NEW: text
```

- `events` adds streaks and a weekly activity chart to the dashboard.
- Moving `text` makes the dashboard load lighter. Chapters already uploaded keep working if the server
  falls back to the old field.
- Deleting removes a chapter's sub-documents and files together.
