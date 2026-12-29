<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=c2452d&height=200&section=header&text=PookieBookie&fontSize=60&fontColor=ffffff&desc=Fall%20in%20love%20with%20your%20books&descSize=20&descAlignY=62" alt="PookieBookie: fall in love with your books" width="100%" />

[![Live app](https://img.shields.io/badge/LIVE_APP-CLOUD_RUN-c2452d?style=for-the-badge&logo=googlecloud&logoColor=white)](https://pookiebookie-997183100951.asia-south1.run.app)
![React](https://img.shields.io/badge/UI-REACT_+_VITE-1e1830?style=for-the-badge&logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/API-FASTAPI-1e1830?style=for-the-badge&logo=fastapi&logoColor=white)
![Sarvam](https://img.shields.io/badge/POWERED_BY-SARVAM_AI-1e1830?style=for-the-badge)
![Hackathon](https://img.shields.io/badge/SARVAM-YEAR_END_HACKATHON-ffb800?style=for-the-badge)


*Upload a textbook chapter, select the part you want to learn, and use AI to **visualize**, **understand** and **test** it, in **13 languages**, the way you talk.*

🔗 [Live app](https://pookiebookie-997183100951.asia-south1.run.app) • 🎧 [Try the sample, no account needed](https://pookiebookie-997183100951.asia-south1.run.app) • 🧑‍⚖️ [Judges, start here](#judges) • 🎬 [Demo video (2.5 min)](docs/demo.mp4) • 💻 [Source](https://github.com/vishwanthadhepalli/pookiebookie) • 🗄️ [Database design](docs/DATABASE.md) • 🤖 [Agents and memory](docs/AGENTS.md)

<img src="docs/home.png" alt="PookieBookie home page" width="85%" />

</div>

<a name="judges"></a>

## 🧑‍⚖️ How Judges Log In

No account, no password, nothing to install. A phone or a laptop works.

1. Open **https://pookiebookie-997183100951.asia-south1.run.app**
2. Find **Hackathon judges, sign in here**, just below the upload box.
3. Tap **Judge's login**.

You get your own shelf with three books already read and split into lessons:

| Book | Where it stands |
|---|---|
| Geography, Class 10 | Finished |
| The Art of War | Part way, opens on **Waging War** |
| The Almanack of Naval Ravikant | Just started |

### Try this first

1. Open **The Art of War**.
2. On page 1, tap **Select whole page**.
3. Try **Read my way**, **Mindmap**, **Cards** and **Video**.

These four are made in advance for that page in the default language, so they open straight away. Other pages, languages and tools are made live and take longer.

### Good to know

- **Anu guides you.** Anu rings the next thing to tap and ticks off what you have tried. The voice starts muted; tap the speaker to hear it.
- **Daily limits:** each judge account can add 3 chapters and ask for 15 new games, 200 explanations and 500 spoken lines. All judge accounts also share a daily cap.
- **Running your own copy:** the judge books are not in this repository. Build a shelf with `python -m tools.make_judge_pack books.json`; without one the button stays hidden.

## ✨ What PookieBookie Does

| Feature | Description | Built with |
|---|---|---|
| 📄 **Read your book** | Upload a chapter as a PDF or page photo. A long chapter is split where an idea ends, and each lesson goes on a map. | Sarvam Document AI, Prism, `sarvam-105b` |
| 👆 **Select what to learn** | Tap a paragraph or figure, drag across several, or take a whole page. The tools teach only that. | Document AI's section positions |
| 🧑‍🏫 **LearnInteract** | Arjun or Anu explains one small part with a moving drawing, hides it and asks you to say it back. A miss gets a hint question first, then only the gaps are taught again. Ends with "why" questions and a mixed final round. | `sarvam-105b`, Bulbul, Dictate |
| 🗣️ **Read my way** | Your lines made easy, in everyday code-mixed language, with the hard words explained. | sarvam-105b, Mayura |
| 🧠 **Mindmap** | Main ideas, details, how they connect and a trick to remember each, with a memory test. | `sarvam-105b`; code checks numbers and lines |
| 🎬 **Comic, Video, ReelLearn** | A comic between two friends, moving cartoon scenes, or a narrated swipeable reel. | `sarvam-105b`, `deepseekv4.1-flash-1214`, Bulbul |
| 🃏 **Cards, Pen & Paper** | Quick picture notes, or a written question you answer on paper and photograph. | `sarvam-105b`, Document AI |
| 📝 **Model answer** | What to write in an exam: should write, good to write, best to write, with related keywords. Ask your own question too. | `sarvam-105b`; code checks numbers |
| 🙋 **Ask your doubt** | Ask aloud, hear the answer. For a selected diagram, the model looks at the picture. | Dictate, `sarvam-105b`, `gemma4` |
| 🎮 **Lesson games** | A new game for each lesson, then explain it back to earn up to three stars. | `deepseekv4.1-flash-1214` |
| 🐶 **Study pet** | A dog, cat, cow, horse or parrot that grows as you learn and looks sad when you're away. | Browser and profile |

The tools are grouped by what you want to do:

| Understand it | Visualize it | Remember it |
|---|---|---|
| LearnInteract, Read my way | Mindmap, Comic, Video, ReelLearn | Cards, Pen & Paper, Model answer |

## 🎨 Made for Students

- **Guided start:** Anu shows a new student round and says the next step aloud.
- **Suggested tool:** select a part and the app lights up the tool that suits it.
- **Easy to follow:** progress bars, **Replay** in every kind of learning, and **Back** and **Next** in LearnInteract.
- **Your way:** pick a language on first login, and change it inside any learning tool.
- **Start anyhow:** without sign-up, or with Google or email.
- **See it first:** the home page plays a walkthrough from upload to each tool, with no sign-in.

## 📱 Works on Phones and Laptops

- **One column on a phone:** the book, then the tools. The tool you open scrolls into view.
- **Readable pages:** **Zoom in** on a book page and move around it.
- **More room for the lesson:** tool buttons shrink once a tool is open, and the lesson map folds away.
- **Easy to tap:** bigger tap areas, and boxes sized so an iPhone shouldn't zoom in when you type.

## 🤖 Agentic Learning with Memory

Models with narrow roles plan, teach, mark, draw and judge; code checks their work and remembers how you did.
In LearnInteract a coach re-teaches only the ideas you missed, in a new way, and sets the pace from what worked before. [How it works, with diagrams](docs/AGENTS.md).

## 🗺️ Architecture

![PookieBookie's architecture: the web app, the server, Firestore and the Sarvam services](docs/architecture.png)

## 💬 How It Works, as a Comic

![A six-panel comic: a stuck student learns a hard part with PookieBookie](docs/comic.png)

## 🧩 Sarvam AI Products Used

| Product | Model or API | What it does here |
|---|---|---|
| Document AI | parse API | Reads chapters, page photos and handwritten answers |
| Chat | `sarvam-105b` | Lessons, tutoring, marking, mind maps, cards, scripts and doubts |
| Token Factory | `deepseekv4.1-flash-1214` | Writes the games, draws diagrams and video scenes |
| Token Factory | `gemma4` (Gemma 4 31B) | Answers doubts about a selected diagram |
| Bulbul | `bulbul:v4-flash`, `bulbul:v4-pro` | Speaks; Pro narrates the reels |
| Dictate | `/v2/dictate` | Hears doubts and teach-backs, and detects the language |
| Saaras | `saaras:v4` | Backup speech to text |
| Mayura | `mayura:v1`, code-mixed | Read my way (after sarvam-105b has made the text easy) |
| Prism | `sarvam-prism` | Checks an upload is study material and an explanation sticks to the question |

## 🌏 Indian Language & Voice Support

| Language | Code | Written as | Anu | Arjun | Reel narrator |
|---|---|---|---|---|---|
| English | `en-IN` | English | Roopa | Dev | Aparna |
| Hindi | `hi-IN` | हिन्दी | Kavya | Rahul | same as Anu |
| Hinglish | `hie-IN` | Hindi in English letters | Kavya | Rahul | same as Anu |
| Tamil | `ta-IN` | தமிழ் | Nila | Arun | Gokul |
| Tanglish | `tae-IN` | Tamil in English letters | Nila | Arun | Gokul |
| Telugu | `te-IN` | తెలుగు | Kavitha | Raviteja | Kavitha |
| Kannada | `kn-IN` | ಕನ್ನಡ | Chaitra | Chetan | Suchitra |
| Malayalam | `ml-IN` | മലയാളം | Anagha | Midhun | same as Anu |
| Marathi | `mr-IN` | मराठी | Ishita | Nilesh | Mrunal |
| Bengali | `bn-IN` | বাংলা | Roopa | Arnab | same as Anu |
| Gujarati | `gu-IN` | ગુજરાતી | Pooja | Bhavik | same as Anu |
| Punjabi | `pa-IN` | ਪੰਜਾਬੀ | Harpreet | Anand | Harpreet |
| Odia | `od-IN` | ଓଡ଼ିଆ | Rashmita | Manas | same as Anu |

> **Note:** `hie-IN` and `tae-IN` are this app's own codes for Hinglish and Tanglish. Sarvam is sent `hi-IN` and `ta-IN`.

## 🏗 Project Structure

```text
pookiebookie/
├── server/                 # FastAPI
│   ├── main.py             # app, doubts, teach-back, speech
│   ├── auth.py, users.py   # sign-in, profile, daily limits
│   ├── learnings.py        # books, chapters, upload and split
│   ├── judge.py            # the judge's login and its preloaded shelf
│   ├── tutor.py, play.py   # LearnInteract lessons and plans
│   ├── mindmap.py, myway.py, paper.py, reel.py, suggest.py
│   ├── video.py, drawing.py, pictures.py, figures.py
│   ├── voices.py           # languages and voices
│   └── store.py            # Firestore, or JSON files locally
├── web/src/                # React screens, one file per tool
├── games/trig-rescue/      # hand-made sample game and its maths test
├── tests/                  # Python tests
├── scripts/                # game and sample-audio generators
├── tools/                  # builds the judge's preloaded shelf
├── docs/DATABASE.md        # how data is stored
├── firestore.rules         # browsers are denied; only the server reads
├── Dockerfile              # used by Cloud Run
└── .env.example
```

## 🚀 API Endpoints

`{chapter}` stands for `/api/learnings/{learning_id}/chapters/{chapter_id}`.

### Account and books

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/config` | What the browser needs to start |
| GET, PUT | `/api/me` | Profile, limits and books |
| POST | `/api/judge` | Gives a new guest the judge's shelf |
| POST | `/api/learnings` | New book or subject |
| POST | `/api/learnings/{learning_id}/chapters` | Add a chapter |
| GET | `{chapter}/file`, `{chapter}/blocks` | The pages, and where each section sits |

### Learning tools

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `{chapter}/suggest` | Which tool suits the selection |
| POST | `{chapter}/play/plan` | Plan the ideas to teach |
| POST | `{chapter}/tutor/start`, `/tutor/{number}/drawing`, `/recall`, `/tell`, `/think`, `/tutor/review` | LearnInteract |
| POST | `/api/visualise` | Cards, comic and video |
| POST, GET | `{chapter}/reel`, `/reel/audio/{number}` | ReelLearn |
| POST | `{chapter}/mindmap`, `{chapter}/myway` | Mindmap and Read my way |
| POST | `{chapter}/model-answer` | Model answer |
| POST | `{chapter}/paper/question`, `/paper/{paper_id}/answer` | Pen & Paper |
| POST | `{chapter}/lessons/{number}/game`, `/done` | Lesson games |

### Voice and language

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/ask` | Spoken doubt |
| POST | `/api/hear` | Speech to text |
| POST | `/api/teach` | Teach a lesson back |
| POST | `/api/speak`, `/api/explain` | Speak a line, explain a game task |
| GET | `/api/languages`, `/api/samples` | Languages and sample lines |

## 🛠 Local Setup

You need Python 3.13, Node 22 and a [Sarvam](https://docs.sarvam.ai) API key.

### 1️⃣ Backend (FastAPI)

```sh
cp .env.example .env          # then put your key in SARVAM_API_KEY
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn server.main:app --port 8791
```

### 2️⃣ Frontend (React + Vite)

```sh
cd web
npm ci
npm run build                 # the backend serves this at http://127.0.0.1:8791
npm run dev                   # or this, while working on the screens
```

## ☁ Deployment & Environment

The app runs on Google Cloud Run, with Firebase Authentication and Firestore, and the Sarvam key in Secret Manager.

1. In Firebase, enable Google, Email/Password and Anonymous sign-in, create a Firestore database and publish `firestore.rules`.
2. Add your app's address to Firebase's authorised domains.
3. Give the Cloud Run service account the Cloud Datastore User role on the Firebase project.
4. Deploy with `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` set:

```sh
gcloud run deploy pookiebookie --source . --project YOUR_PROJECT_ID --region asia-south1
```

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

Each user has daily limits: 5 chapters, 30 new games, 100 explanations and 300 spoken lines. Guests get 1, 3, 60 and 80, and all guests together share a daily cap.

## 🔒 Safety

- Model-written games run in a sandboxed frame with no network access.
- Chapter text is treated as data, never as instructions.
- If a game crashes, the error goes back to the model for a fix, at most twice.
- The Sarvam key stays on the server.
- In Pen & Paper the model only says which points are there; the code adds up the marks. The photo is not kept.

## ✅ Tests and Smoke Test

```sh
.venv/bin/python -m unittest discover tests
node --test games/trig-rescue/maths.test.js
curl -s http://127.0.0.1:8791/api/languages    # the server answers
```

## ⚠️ Limits

- Phone layouts were checked at phone screen sizes in desktop Chrome, not yet on many real devices.
- On a phone, switch **Select the parts** off to drag a zoomed page around.
- Upload one chapter at a time: up to 15 MB, 60 pages and 3,20,000 characters of the book's own text (picture descriptions don't count). Over 80,000 characters it is split into parts, cut at a heading where one idea ends. Photos are one page each.
- Prism's checks are probabilities. They don't verify maths.
- Games are written by a model. They are not yet checked for being winnable or for correct maths.
- Lessons and marking are written by a model and can be wrong.
- No payments or plans yet.

---

<div align="center">

Built by [@vishwanthadhepalli](https://github.com/vishwanthadhepalli)

*Sarvam Year-End Hackathon*

</div>
