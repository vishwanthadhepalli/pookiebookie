# PookieBookie

**Fall in love with your books.** Upload a textbook chapter and get a map of its lessons, with a game for each one.

Built for the Sarvam Year-End Hackathon.

**Live demo:** https://pookiebookie-997183100951.asia-south1.run.app (password protected)

## What it does

1. **Upload** a chapter as a PDF, or a photo of a page.
2. **See the map.** The chapter is split into lessons, in order, with a "You are here" marker.
3. **Play.** Tap a lesson and a game is made for that idea. It is built on first play, then saved.
4. **Ask for help.** Press **Explain** to hear the current task in everyday speech, in one of 11 languages.
5. **Track progress.** One bar for the chapter, one for your book (all the chapters you have added).

## How it works

| Step | What does it |
|---|---|
| Read the PDF or photo | Sarvam Document AI |
| Check the upload is study material | Sarvam Prism |
| Check the explanation sticks to the question | Sarvam Prism |
| Split the chapter into lessons | Sarvam `sarvam-105b` |
| Write each game | `deepseekv4.1-flash-1214`, hosted on Sarvam Token Factory |
| Word the spoken explanation | Sarvam `sarvam-105b` |
| Speak it | Sarvam Bulbul (`bulbul:v4-flash`) |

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
| `APP_PASSWORD` | Asks visitors for a password (any username) | off |
| `ALLOWED_HOSTS` | Host names the server answers to, comma separated | `127.0.0.1,localhost` |
| `DATA_DIR` | Where chapters and games are saved | `data/` |

### Tests

```sh
node --test games/trig-rescue/maths.test.js
```

This covers the maths of the hand-made sample game only.

## Deploy

The app runs on Google Cloud Run (`asia-south1`), with keys in Secret Manager and saved games in a Cloud Storage bucket. To ship a new version of an existing service:

```sh
gcloud run deploy pookiebookie --source . --project YOUR_PROJECT_ID --region asia-south1
```

A public deployment should always set `APP_PASSWORD`, because every new game and explanation uses Sarvam credits.

## Limits

- Upload one chapter at a time, up to 60 pages. Photos are one page each.
- Prism's checks are probabilities. They don't verify maths.
- Games are written by a model. They are not yet checked for being winnable or for correct maths.
- Everyone on one deployment shares the same chapters. Progress is saved in each browser.

## Project layout

```
server/    API, model prompts, chapters and games
web/       React app: upload, lesson map, game screen
Dockerfile Container used by Cloud Run
games/     Hand-made sample game and a model comparison page
scripts/   Generate games from a PDF with several models
```
