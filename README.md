# PookieBookie

**Fall in love with your books.** Upload a textbook chapter and get a map of its lessons, with a game for each one.

Built for the Sarvam Year-End Hackathon.

**Live demo:** https://pookiebookie-997183100951.asia-south1.run.app (password protected)

## What it does

1. **Sign in** with Google. Your Learnings and progress are yours alone.
2. **Create a Learning** for a book or subject.
3. **Add chapters** as PDFs or page photos.
4. **Follow the path.** Each chapter becomes levels marked easy, medium or hard, with a "You are here" marker.
5. **Play.** Each level is a game, built on first play and then saved.
6. **Ask for help.** Press **Explain** to hear the task in everyday speech, in one of 11 languages.
7. **Check the book.** **Book part** opens your page with the lines behind the level highlighted.
8. **SpotLearn.** Swipe or tap the paragraphs and figures you want, across columns and pages, then choose picture cards, a comic or a narrated video.
9. **Ask your doubt.** Speak a question about the highlighted part and hear the answer in your language.
10. **ReelLearn.** A whole chapter as a narrated, swipeable reel, with your book's figures and triangles drawn to scale.
11. **Teach it back.** Explain a level aloud. It is compared with your book, and you earn up to three stars.
12. **LearnInteract.** An agent reads what you marked, plans it by concept, and teaches it beside your book, lighting up each line it explains. A coach agent re-teaches what you miss and sets the pace.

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
| Hear a spoken doubt, and know its language | Sarvam speech to text (`saaras:v4`) |
| Cards, comic and video scripts, and answers to doubts | Sarvam `sarvam-105b` |
| Comic and video diagrams | `deepseekv4.1-flash-1214` |

The app is React (Vite) with a Python FastAPI server.

### Safety

- Model-written games run in a sandboxed frame with no network access.
- Chapter text is treated as data, never as instructions.
- If a game crashes, the error goes back to the model for a fix, at most twice.
- The Sarvam key stays on the server.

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
| `APP_PASSWORD` | A shared password, for use without sign-in only | off |
| `ALLOWED_HOSTS` | Host names the server answers to, comma separated | `127.0.0.1,localhost` |
| `DATA_DIR` | Where local mode saves | `data/` |

Each user has daily limits: 5 chapters, 30 new games and 100 explanations.

### Tests

```sh
node --test games/trig-rescue/maths.test.js
.venv/bin/python -m unittest discover tests
```

These cover the maths of the sample game and of the drawn triangles.

## Deploy

The app runs on Google Cloud Run, with Firebase Authentication and Firestore for users and data, and the Sarvam key in Secret Manager.

1. In Firebase, enable Google sign-in, create a Firestore database and publish `firestore.rules`.
2. Add your app's address to Firebase's authorised domains.
3. Give the Cloud Run service account the Cloud Datastore User role on the Firebase project.
4. Deploy with `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` set:

```sh
gcloud run deploy pookiebookie --source . --project YOUR_PROJECT_ID --region asia-south1
```

## Limits

- Upload one chapter at a time, up to 60 pages. Photos are one page each.
- Prism's checks are probabilities. They don't verify maths.
- Games are written by a model. They are not yet checked for being winnable or for correct maths.
- No payments or plans yet.

## Project layout

```
server/    API, sign-in, storage, model prompts
web/       React app: sign-in, Learnings, level path, game screen
Dockerfile Container used by Cloud Run
games/     Hand-made sample game
scripts/   Generate games from a PDF with several models
```
