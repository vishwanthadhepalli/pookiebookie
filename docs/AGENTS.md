# How PookieBookie's agents work, adapt and remember

PookieBookie does not use one chatbot that does everything. Each job has a model with a narrow role, and
**code decides what it is allowed to do with the answer**. Where one model can be wrong, another checks it.

- The model reads, explains and judges meaning.
- Code checks quotes and numbers, keeps the records and decides when a part is done.
- Book text and student answers are data, never instructions.

## The learning loop

LearnInteract is where the app adapts to the student: **learn → say it back → assess → relearn only the gaps**.

```mermaid
flowchart TD
    A[Student selects parts of the book] --> B[Planner reads it all as one topic]
    B --> C[Ideas in order, each with what it builds on]
    C --> D[Tutor teaches one small part and draws it]
    D --> E[Explanation is hidden. Student says it back]
    E --> F[Marker judges meaning, idea by idea]
    F --> G{Code: are those words really in the answer?}
    G --> H[(Memory: ideas shown, tries, done)]
    H -->|ideas still missing| I[Only those are taught again, a new way]
    I --> E
    H -->|all shown| J[Next part]
    H -->|three tries| K[Student may move on]
    J --> D
```

## The roles

| Role | Model | What it decides | What code checks |
|---|---|---|---|
| Splitter | `sarvam-105b` | Where to cut a long chapter so no idea is broken | Every part's size; a bad cut is sent back with the reason |
| Planner | `sarvam-105b` | The ideas, their order and what each needs | Every selected piece lands in exactly one idea; a forgotten one is put back |
| Tutor | `sarvam-105b` | How to explain one part, and the checklist to listen for | Each checklist idea has a quote that is really in the book; lines with new numbers are dropped |
| Marker | `sarvam-105b` | Which ideas the answer shows, and what was wrong | An idea counts only if the student's own words show it |
| Script writer | `sarvam-105b` | What each video scene shows | One well-formed scene for every line |
| Editor | `deepseekv4.1-flash-1214` | Fixes the script's facts and film-making | If it fails, the writer's script stands |
| Artist | `deepseekv4.1-flash-1214` | Draws each scene and each tutor picture | Unsafe SVG parts and numbers not in the book are removed |
| Judge | `deepseekv4.1-flash-1214` | Whether a video scene teaches something false | Redrawn if faulted, then drawn simply, then left out |
| Game maker | `deepseekv4.1-flash-1214` | The game for a lesson | Runs in a sandbox; a crash goes back for a fix, twice at most |
| Suggester | `sarvam-105b` | What kind of material was selected | Code picks the tool from that one word |

## A self-correcting loop: the video

```mermaid
flowchart LR
    W[Writer plans scenes] --> E[Editor corrects the plan]
    E --> D[Artist draws a scene]
    D --> J{Judge: anything false?}
    J -->|no| C[Code adds the camera move]
    J -->|yes, with reasons| D
    J -->|still wrong| S[Draw one simple close-up]
    S --> J2{Judge}
    J2 -->|wrong| X[Leave it out: a wrong picture is worse than none]
    J2 -->|passes| C
```

## What the app remembers

| Memory | What is in it | How it changes what happens next |
|---|---|---|
| Each LearnInteract part | Ideas already shown, number of tries, done or not | Only missing ideas are asked for again. Reopening a lesson starts at the first part not done |
| The plan for a selection | Ideas, order, which pieces teach each | The same selection is not planned or paid for twice |
| Earlier parts of a long chapter | Names of lessons already taught | The tutor builds on them without repeating them |
| Profile | Name, language, study pet | The tutor uses the name and speaks the chosen language |
| Lessons and games | Levels done, teach-back stars (best kept) | The map shows where you are; stars never go down |
| Activity | Dated events | Streak, weekly chart and the pet's mood |
| Made content | Lessons, drawings, translations, mind maps | Reused, so coming back is quick |

On the live app this is kept in Firestore under each user; locally, in JSON files. The browser cannot read it
directly: only the server can (`firestore.rules`). The layout is in [DATABASE.md](DATABASE.md).

## Built, but not connected to a screen yet

`server/coach.py` and the `/play/start` and `/play/{n}/next` routes hold a **study coach**. After each round it
reads what the student missed, which explanation styles (everyday example, analogy, tiny steps) helped or
did not, and the recent pace, then chooses to re-teach in another style or to move on fast, normal or slow.
Code holds it to the learn and assess cycle.

The current screens do not call it: LearnInteract uses the tutor loop above. Connecting it is the next step.

## Not done yet

- Memory does not yet change how a *different* chapter is taught.
- No spaced revision that brings weak ideas back days later.
- Models can still be wrong. The checks above catch many mistakes, not all.
