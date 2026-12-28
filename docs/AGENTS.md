# How PookieBookie's agents work, adapt and remember

PookieBookie does not use one chatbot that does everything. Each job has a model with a narrow role, and
**code decides what it is allowed to do with the answer**. Where one model can be wrong, another checks it.

- The model reads, explains and judges meaning.
- Code checks quotes and numbers, keeps the records and decides when a part is done.
- Book text and student answers are data, never instructions.

## The learning loop

LearnInteract is where the app adapts to the student: **learn → say it back → assess → hint → relearn only the gaps → think further → mixed review**.

```mermaid
flowchart TD
    A[Student selects parts of the book] --> B[Planner reads it all as one topic]
    B --> C[Ideas in order, each with what it builds on]
    C --> D[Tutor teaches one small part and draws it]
    D --> E[Explanation is hidden. Student says it back]
    E --> F[Marker judges meaning, idea by idea]
    F --> G{Code: are those words really in the answer?}
    G --> H[(Memory: ideas shown, tries, ways that helped)]
    H -->|first miss| N[One hint question. What was missed stays unsaid]
    N -->|answers| F
    N -->|Just tell me| M[Coach reads the memory and chooses]
    H -->|second miss, or all shown| M
    M -->|ideas still missing| I[Only those are taught again, as an example, a comparison or tiny steps]
    I --> E
    M -->|all shown| J[Next part, at the coach's pace]
    H -->|three tries| K[Student may move on]
    M -->|all shown| Q[Optional why or what-if question]
    J --> D
    J -->|last part done| R[Final round: up to 4 questions mixed from all parts]
```

The hint, the why question and the final round borrow from the Socratic method, as in Jane Street's
[socratic-tutor skill](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor). The prompts are our own.
Code drops a hint or question that carries its own answer, and a why question with a number the book doesn't have.

## The roles

| Role | Model | What it decides | What code checks |
|---|---|---|---|
| Splitter | `sarvam-105b` | Where to cut a long chapter so no idea is broken | Every part's size; a bad cut is sent back with the reason |
| Planner | `sarvam-105b` | The ideas, their order and what each needs | Every selected piece lands in exactly one idea; a forgotten one is put back |
| Tutor | `sarvam-105b` | How to explain one part, and the checklist to listen for | Each checklist idea has a quote that is really in the book; lines with new numbers are dropped |
| Marker | `sarvam-105b` | Which ideas the answer shows, and what was wrong | An idea counts only if the student's own words show it |
| Coach | `sarvam-105b` | Which new way to teach the gaps, and the pace of the next part | Missed ideas are always re-taught; a way is never repeated for a part; no numbers in its message |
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
| Each LearnInteract part | Ideas already shown, number of tries, done or not, ways tried and whether they helped, pace | Only missing ideas are asked for again. Reopening a lesson starts at the first part not done |
| The plan for a selection | Ideas, order, which pieces teach each | The same selection is not planned or paid for twice |
| Earlier parts of a long chapter | Names of lessons already taught | The tutor builds on them without repeating them |
| Profile | Name, language, study pet | The tutor uses the name and speaks the chosen language |
| Lessons and games | Levels done, teach-back stars (best kept) | The map shows where you are; stars never go down |
| Activity | Dated events | Streak, weekly chart and the pet's mood |
| Made content | Lessons, drawings, translations, mind maps | Reused, so coming back is quick |

On the live app this is kept in Firestore under each user; locally, in JSON files. The browser cannot read it
directly: only the server can (`firestore.rules`). The layout is in [DATABASE.md](DATABASE.md).

## How it adapts

After you say a part back, the **study coach** (`server/coach.py`) reads what you missed, which ways helped
or did not anywhere in the chapter, and your recent pace.

- **Ideas still missing:** it picks a way not yet tried for this part (everyday example, comparison or tiny
  steps), leaning towards one that helped you before. Only the missed ideas are taught again, that way.
- **Next time:** it notes whether that way got anything across.
- **Pace:** *quick* makes later parts shorter, *finding it hard* makes them simpler. A part you have already
  opened keeps the pace it was written at.
- **If it fails:** the marker's own second explanation is used, so you are never stuck.

## Not done yet

- Memory does not yet change how a *different* chapter is taught.
- No spaced revision that brings weak ideas back days later.
- Models can still be wrong. The checks above catch many mistakes, not all.
