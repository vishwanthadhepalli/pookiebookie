# PookieBookie

**Fall in love with your books.** Upload a textbook chapter, mark what's hard, and your tutor, Arjun or Anu, teaches it to you in your own language and hears you say it back. Each lesson also gets its own game.

Built for the Sarvam Year-End Hackathon.

## Try it live

**https://pookiebookie-997183100951.asia-south1.run.app**

- **Without an account:** tap a part of the sample page and Anu explains it, in any of the 13 languages.
- **With your own book:** sign up or sign in with Google, or with email and password, or continue without sign-up.

## What it does

1. **Start** without signing up, or **create an account** with Google or email for more and to keep your work. Email accounts get full limits once verified. Guests who sign in later keep what they made.
2. **Create a Learning** for a book or subject, and **add chapters** as PDFs or page photos.
3. **Follow the lesson map.** Lessons are marked easy, medium or hard, with a "You are here" marker.
4. **Mark what's hard.** Select the paragraphs and figures you want to learn, right on your page: tap one, or drag across several. The tools below teach only those.

| Tool | What you get |
|---|---|
| **Study pet** | Pick a dog, cat, cow, horse or parrot. It hatches and grows as you learn. After a day without learning it looks sad, and one bit of learning cheers it up. |
| **Settings** | Your name and email (taken from sign-up or Google) and your language, with what you have used today. |
| **Your language** | On first login Anu asks which language to teach in, including Tanglish and Hinglish, and saves it to your profile. |
| **Guided start** | Anu shows a new student round, ringing the next thing to use and saying it aloud. Skip it any time; Help brings it back. |
| **Suggested tool** | Mark a part and the app lights up the way that suits it: Video for a process, Cards for facts, Comic for a story, LearnInteract for ideas and sums. |

The learning tools are grouped by what you want to do:

| | Tool | What you get |
|---|---|---|
| **Understand it** | **LearnInteract** | Pick Arjun or Anu. Your tutor explains one small chunk with a moving drawing, hides it, and asks you to say it back by voice or typing. You see what was right, wrong and missing, and only the gaps are taught again. |
| | **Read my way** | Your marked lines in everyday, code-mixed language, beside the book's words |
| **Visualize it** | **Mindmap** | A map of the marked part: main ideas, details, how they connect and a trick to remember each. Tap an idea to light its line in the book, or hide them all and test your memory. |
| | **Comic** | A short comic between the two friends |
| | **Video** | The two friends explain it over moving cartoon scenes. A script agent plans each scene, an editor model checks the plan, a judge reviews the drawing, and code moves the camera. |
| | **ReelLearn** | A narrated, swipeable reel with your book's figures and triangles drawn to scale |
| **Remember it** | **Cards** | Quick picture notes |
| | **Pen & Paper** | A written question. Answer on paper, upload a photo, and see which marking points you got. |

Also:

- **Select a whole page** in one tap, pick the **language** inside any learning tool, and see a progress bar while it loads.
- **Replay** in every kind of learning, and **Back** and **Next** in LearnInteract to move through a lesson.
- **Ask your doubt** by voice and hear the answer. If you selected a diagram, the model looks at the picture itself.
- **Lesson games,** built on first play and then saved. **Explain** reads the task out in everyday speech.
- **Teach it back.** Explain a lesson aloud and earn up to three stars.
- **13 languages,** listed below, spoken the way people talk, with common English words kept.

## Languages

| Language | Written as | Language | Written as |
|---|---|---|---|
| English | English | Malayalam | മലയാളം |
| Hindi | हिन्दी | Marathi | मराठी |
| Hinglish | Hindi in English letters | Bengali | বাংলা |
| Tamil | தமிழ் | Gujarati | ગુજરાતી |
| Tanglish | Tamil in English letters | Punjabi | ਪੰਜਾਬੀ |
| Telugu | తెలుగు | Odia | ଓଡ଼ିଆ |
| Kannada | ಕನ್ನಡ | | |

The home page sample can be heard in all of them.

## How it works

| Step | What does it |
|---|---|
| Read the PDF or photo | Sarvam Document AI |
| Check the upload is study material | Sarvam Prism |
| Check the explanation sticks to the question | Sarvam Prism |
| Split the chapter into lessons | Sarvam `sarvam-105b` |
| Write each game | `deepseekv4.1-flash-1214`, hosted on Sarvam Token Factory |
| Word the spoken explanation | Sarvam `sarvam-105b` |
| Speak it | Sarvam Bulbul (`bulbul:v4-flash`; `bulbul:v4-pro` narrates reels) |
| Hear a spoken doubt or teach-back, tidy it, and know its language | Sarvam Dictate (`saaras:v4` as backup) |
| Read my way | Sarvam Mayura (`mayura:v1`, code-mixed) |
| Plan and write LearnInteract lessons, check what you say back, cards, comic and video scripts, and answers to doubts | Sarvam `sarvam-105b` |
| Read your handwritten answer | Sarvam Document AI |
| Set the written question and mark the answer | Sarvam `sarvam-105b` |
| Draw the mind map | Sarvam `sarvam-105b`; code checks its numbers and the lines it points to |
| Comic and video diagrams | `deepseekv4.1-flash-1214` |
| Answer a doubt about a selected diagram | `gemma4` (Gemma 4 31B) on Sarvam Token Factory |

The app is React (Vite) with a Python FastAPI server.

### Safety

- Model-written games run in a sandboxed frame with no network access.
- Chapter text is treated as data, never as instructions.
- If a game crashes, the error goes back to the model for a fix, at most twice.
- The Sarvam key stays on the server.
- In Pen & Paper the model only says which points are there; the code adds up the marks. The photo is not kept.

## Run it on your machine

You need Python 3.13, Node 22 and a [Sarvam](https://docs.sarvam.ai) API key.

```sh
cp .env.example .env          # then put your key in SARVAM_API_KEY
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
(cd web && npm ci && npm run build)
.venv/bin/uvicorn server.main:app --port 8791
```

Open http://127.0.0.1:8791.

For work on the interface, keep the server running and start `npm run dev` in `web/`.

### Settings

| Variable | What it is for | Default |
|---|---|---|
| `SARVAM_API_KEY` | Calls to Sarvam | none, required |
| `FIREBASE_PROJECT_ID` | Turns on Google sign-in and Firestore | off: a local guest, saved to files |
| `FIREBASE_API_KEY` | The Firebase web app key, sent to the browser | none |
| `POSTHOG_KEY` | Counts usage in PostHog: event names and small facts, no book text, answers, names or emails. No screen recording | off |
| `POSTHOG_HOST` | Your PostHog region | `https://us.i.posthog.com` |
| `APP_PASSWORD` | A shared password, for use without sign-in only | off |
| `ALLOWED_HOSTS` | Host names the server answers to, comma separated | `127.0.0.1,localhost` |
| `DATA_DIR` | Where local mode saves | `data/` |

Each user has daily limits: 5 chapters, 30 new games, 100 explanations and 300 spoken lines. Guests get 1, 3, 25 and 80, and all guests together share a daily cap.

### Tests

```sh
node --test games/trig-rescue/maths.test.js
.venv/bin/python -m unittest discover tests
```

These cover the lesson planning and checks, marking, and the maths of the sample game and drawn triangles.

## Deploy

The app runs on Google Cloud Run, with Firebase Authentication and Firestore for users and data, and the Sarvam key in Secret Manager.

1. In Firebase, enable Google, Email/Password and Anonymous sign-in, create a Firestore database and publish `firestore.rules`.
2. Add your app's address to Firebase's authorised domains.
3. Give the Cloud Run service account the Cloud Datastore User role on the Firebase project.
4. Deploy with `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` set:

```sh
gcloud run deploy pookiebookie --source . --project YOUR_PROJECT_ID --region asia-south1
```

## Limits

- Upload one chapter at a time: up to 15 MB, 60 pages and 3,20,000 characters of the book's own text (picture descriptions don't count). Over 80,000 characters it is split into parts, cut at a heading where one idea ends. Photos are one page each.
- Prism's checks are probabilities. They don't verify maths.
- Games are written by a model. They are not yet checked for being winnable or for correct maths.
- Lessons and marking are written by a model and can be wrong.
- No payments or plans yet.

## Project layout

```
server/    API, sign-in, storage, model prompts
web/       React app: home page, Learnings, book and learning tools, game screen
Dockerfile Container used by Cloud Run
games/     Hand-made sample game
scripts/   Generate games from a PDF with several models
```
