"""A user's Learnings (modules): each has chapters, each chapter a path of levels.

Everything is stored under users/{uid}, so one user can never reach another's data.
"""
import json
import re
import time
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from server.auth import current_user
from server.docai import TYPES, read_document
from server.llm import GAME_PROMPT, LESSONS_PROMPT, chat, unfence
from server.prism import is_study_material
from server.store import data_dir, get_store, spend

GAME_MODEL = "deepseekv4.1-flash-1214"  # fastest and cheapest that worked in testing
MAX_UPLOAD, MAX_CHARS = 15_000_000, 80_000
LEVELS = ("easy", "medium", "hard")
# Games get no network access, only their own inline code, and report their crashes.
GUARD = ('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; '
         "script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:\">"
         "<script>addEventListener('error',function(e){parent.postMessage("
         "{type:'error',message:e.message+' (line '+e.lineno+')'},'*')})</script>")
router = APIRouter(prefix="/api")


def check_id(value: str) -> str:
    if not re.fullmatch(r"[0-9a-f]{12}", value):
        raise HTTPException(404, "not found")
    return value


def chapter_path(uid: str, learning_id: str, chapter_id: str) -> str:
    return f"users/{uid}/learnings/{check_id(learning_id)}/chapters/{check_id(chapter_id)}"


# Every record sits under its user and also names them, so it can be traced on its own.
LESSON_FIELDS = ("name", "must_understand", "level", "places")


def owner(uid: str, learning_id: str, chapter_id: str) -> dict:
    return {"uid": uid, "learningId": learning_id, "chapterId": chapter_id}


def save_lessons(uid: str, learning_id: str, chapter_id: str, lessons: list, text: str,
                 done: dict, explained: dict) -> None:
    """One record per lesson, and the chapter's text on its own so the dashboard stays light."""
    store, path = get_store(), chapter_path(uid, learning_id, chapter_id)
    mine = owner(uid, learning_id, chapter_id)
    for n, lesson in enumerate(lessons):
        store.set(f"{path}/lessons/{n}", {**mine, **lesson, "number": n, "done": bool(done.get(str(n))),
                                          "explained": explained.get(str(n), 0)})
    store.set(f"{path}/extra/text", {**mine, "text": text})
    # Written last: a chapter counts as saved only once its lessons are.
    store.set(path, {**mine, "lessonCount": len(lessons)})


def move_lessons(uid: str, learning_id: str, chapter_id: str, old: dict) -> None:
    """Chapters saved in the first layout kept lessons inside the chapter. Nothing is deleted."""
    store, path = get_store(), chapter_path(uid, learning_id, chapter_id)
    for folder in ("extra", "games"):
        for doc_id, _ in store.list(f"{path}/{folder}"):
            store.set(f"{path}/{folder}/{doc_id}", owner(uid, learning_id, chapter_id))
    save_lessons(uid, learning_id, chapter_id, old["lessons"], old.get("text", ""),
                 old.get("done", {}), old.get("explained", {}))


def read_chapter(uid: str, learning_id: str, chapter_id: str) -> dict | None:
    """A chapter with its lessons and this user's progress on them."""
    store, path = get_store(), chapter_path(uid, learning_id, chapter_id)
    chapter = store.get(path)
    if not chapter:
        return None
    if "lessonCount" not in chapter:
        move_lessons(uid, learning_id, chapter_id, chapter)
    found = sorted((doc for _, doc in store.list(f"{path}/lessons")), key=lambda doc: doc["number"])
    # The earliest chapters have no file type: their pages were never kept.
    return {"title": chapter["title"], "type": chapter.get("type"), "created": chapter.get("created", 0),
            "lessons": [{k: doc[k] for k in LESSON_FIELDS if k in doc} for doc in found],
            "done": {str(d["number"]): True for d in found if d.get("done")},
            "explained": {str(d["number"]): d["explained"] for d in found if d.get("explained")}}


def chapter_text(path: str) -> str:
    return (get_store().get(f"{path}/extra/text") or {}).get("text", "")


def load_chapter(uid: str, learning_id: str, chapter_id: str, number: int) -> tuple[str, dict]:
    chapter = read_chapter(uid, learning_id, chapter_id)
    if not chapter or not 0 <= number < len(chapter["lessons"]):
        raise HTTPException(404, "not found")
    return chapter_path(uid, learning_id, chapter_id), chapter


def public(chapter_id: str, chapter: dict) -> dict:
    return {"id": chapter_id, "title": chapter["title"], "lessons": chapter["lessons"],
            "done": chapter.get("done", {}), "explained": chapter.get("explained", {})}


def file_of(uid: str, chapter_id: str):
    """Where the uploaded page or PDF is kept (a mounted bucket on Cloud Run)."""
    return data_dir() / "files" / uid / chapter_id


def places(numbers, blocks: list) -> list:
    """Turn the model's block numbers into page boxes, ignoring ones that don't exist."""
    picked = [n for n in numbers if isinstance(n, int) and 0 <= n < len(blocks)] if isinstance(numbers, list) else []
    return [{"page": blocks[n]["page"], "box": blocks[n]["box"]} for n in picked[:6]]


def stored_blocks(uid: str, learning_id: str, chapter_id: str) -> list:
    saved = get_store().get(f"{chapter_path(uid, learning_id, chapter_id)}/extra/blocks")
    if not saved:
        raise HTTPException(409, "Upload this chapter again to use highlighting on it.")
    return saved["blocks"]


def highlighted_text(uid: str, learning_id: str, chapter_id: str, ids: list) -> str:
    """The text of the blocks the student marked, in reading order. They may span columns and pages."""
    blocks = stored_blocks(uid, learning_id, chapter_id)
    text = "\n".join(blocks[i]["text"] for i in sorted(set(ids)) if 0 <= i < len(blocks)).strip()
    if not text:
        raise HTTPException(422, "Nothing is marked. Swipe over a paragraph or figure.")
    return text[:6000]


def lesson_lines(uid: str, learning_id: str, chapter_id: str, number: int) -> tuple[dict, str]:
    """A lesson and the book's own words for it."""
    path, chapter = load_chapter(uid, learning_id, chapter_id, number)
    lesson = chapter["lessons"][number]
    saved = get_store().get(f"{path}/extra/blocks") or {"blocks": []}
    spots = [(p["page"], p["box"]) for p in lesson.get("places", [])]
    lines = "\n".join(b["text"] for b in saved["blocks"] if (b["page"], b["box"]) in spots)
    return lesson, (lines or lesson["must_understand"])[:5000]


def log_event(uid: str, kind: str, learning_id: str, chapter_id: str, number: int, score: int = 0) -> None:
    """A dated record of one thing the student did, for streaks and the weekly chart."""
    get_store().set(f"users/{uid}/events/{uuid.uuid4().hex[:12]}",
                    {**owner(uid, learning_id, chapter_id), "type": kind, "lesson": number,
                     "score": score, "at": time.time()})


def record_explained(uid: str, learning_id: str, chapter_id: str, number: int, score: int) -> int:
    """Keep the best teach-back score (0 to 2) for a lesson, and return it."""
    path, chapter = load_chapter(uid, learning_id, chapter_id, number)
    best = max(score, chapter.get("explained", {}).get(str(number), 0))
    get_store().set(f"{path}/lessons/{number}", {"explained": best, "explainedAt": time.time()})
    log_event(uid, "teach_back", learning_id, chapter_id, number, score)
    return best


def model_call(*args, **kwargs) -> str:
    try:
        return chat(*args, **kwargs)[0]
    except Exception as error:
        raise HTTPException(502, str(error)[:300]) from error


@router.get("/me")
def me(uid: str = Depends(current_user)):
    store = get_store()
    learnings = []
    for learning_id, learning in sorted(store.list(f"users/{uid}/learnings"), key=lambda x: x[1]["created"]):
        chapters = [(c, read_chapter(uid, learning_id, c))
                    for c, _ in store.list(f"users/{uid}/learnings/{learning_id}/chapters")]
        chapters.sort(key=lambda x: x[1]["created"])
        learnings.append({"id": learning_id, "title": learning["title"],
                          "chapters": [public(*c) for c in chapters]})
    activity = sorted(e["at"] for _, e in store.list(f"users/{uid}/events"))
    return {"profile": store.get(f"users/{uid}") or {}, "learnings": learnings, "activity": activity}


class Profile(BaseModel):
    name: str | None = Field(None, max_length=80)
    email: str | None = Field(None, max_length=200)
    language: str | None = Field(None, pattern=r"^[a-z]{2,3}-IN$")


@router.put("/me")
def save_profile(profile: Profile, uid: str = Depends(current_user)):
    store, path = get_store(), f"users/{uid}"
    new = {} if "createdAt" in (store.get(path) or {}) else {"createdAt": time.time()}
    store.set(path, {**profile.model_dump(exclude_none=True), **new, "uid": uid})
    return {}


class NewLearning(BaseModel):
    title: str = Field(min_length=1, max_length=80)


@router.post("/learnings")
def new_learning(req: NewLearning, uid: str = Depends(current_user)):
    learning_id = uuid.uuid4().hex[:12]
    get_store().set(f"users/{uid}/learnings/{learning_id}", {"uid": uid, "title": req.title, "created": time.time()})
    return {"id": learning_id, "title": req.title, "chapters": []}


def make_chapter(uid: str, learning_id: str, data: bytes, content_type: str, language: str) -> dict:
    if not get_store().get(f"users/{uid}/learnings/{check_id(learning_id)}"):
        raise HTTPException(404, "not found")
    spend(uid, "chapters")
    try:
        text, blocks = read_document(data, content_type, language)
    except ValueError as error:
        raise HTTPException(400, str(error)) from error
    except Exception as error:
        raise HTTPException(502, f"Couldn't read that file: {str(error)[:200]}") from error
    if len(text.strip()) < 200:
        raise HTTPException(400, "Hardly any text found. Try a clearer photo or another file.")
    if len(text) > MAX_CHARS:
        raise HTTPException(400, "Too long. Upload one chapter at a time.")
    if not is_study_material(text):
        raise HTTPException(400, "That doesn't look like study material. Try a textbook page.")
    numbered = "\n".join(f"[{i}] {b['text']}" for i, b in enumerate(blocks))
    reply = model_call("sarvam-105b", LESSONS_PROMPT, numbered, reasoning_effort="none", max_tokens=6000)
    try:
        found = json.loads(unfence(reply, "{", "}"))
        lessons = [{"name": str(x["name"]), "must_understand": str(x["must_understand"]),
                    "level": x.get("level") if x.get("level") in LEVELS else "medium",
                    "places": places(x.get("blocks"), blocks)}
                   for x in found["lessons"][:8]]
        assert lessons
        chapter = {"title": str(found["title"]), "type": content_type, "created": time.time()}
    except Exception as error:
        raise HTTPException(502, "Couldn't read the lessons. Try again.") from error
    chapter_id = uuid.uuid4().hex[:12]
    saved = file_of(uid, chapter_id)
    saved.parent.mkdir(parents=True, exist_ok=True)
    saved.write_bytes(data)
    path = chapter_path(uid, learning_id, chapter_id)
    get_store().set(path, chapter)
    get_store().set(f"{path}/extra/blocks", {**owner(uid, learning_id, chapter_id), "blocks": blocks})
    save_lessons(uid, learning_id, chapter_id, lessons, text, {}, {})
    return public(chapter_id, {**chapter, "lessons": lessons})


@router.post("/learnings/{learning_id}/chapters")
async def upload(learning_id: str, request: Request, language: str = "en-IN",
                 uid: str = Depends(current_user)):
    content_type = request.headers.get("content-type", "")
    if content_type not in TYPES:
        raise HTTPException(415, "Send a PDF, JPG or PNG.")
    if not re.fullmatch(r"[a-z]{2,3}-IN", language):
        raise HTTPException(400, "unknown language")
    data = await request.body()
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "File is over 15 MB. Upload one chapter at a time.")
    return await run_in_threadpool(make_chapter, uid, learning_id, data, content_type, language)


@router.get("/learnings/{learning_id}/chapters/{chapter_id}/file")
def book_file(learning_id: str, chapter_id: str, uid: str = Depends(current_user)):
    chapter = get_store().get(chapter_path(uid, learning_id, chapter_id))
    saved = file_of(uid, chapter_id)
    if not chapter or not saved.is_file():
        raise HTTPException(404, "The original pages weren't saved for this chapter. Upload it again.")
    return FileResponse(saved, media_type=chapter["type"])


@router.get("/learnings/{learning_id}/chapters/{chapter_id}/blocks")
def markable(learning_id: str, chapter_id: str, uid: str = Depends(current_user)):
    """Where each paragraph and figure sits, so they can be marked on the page."""
    furniture = ("header", "footer", "page-number", "folio")
    return [{"id": i, "page": b["page"], "box": b["box"]}
            for i, b in enumerate(stored_blocks(uid, learning_id, chapter_id))
            if b.get("tag") not in furniture]


class Build(BaseModel):
    error: str = Field("", max_length=500)  # set when asking for a crash fix


@router.post("/learnings/{learning_id}/chapters/{chapter_id}/lessons/{number}/game")
def game(learning_id: str, chapter_id: str, number: int, req: Build,
         uid: str = Depends(current_user)):
    path, chapter = load_chapter(uid, learning_id, chapter_id, number)
    store = get_store()
    saved = (store.get(f"{path}/games/{number}") or {}).get("html")
    if not saved or req.error:
        spend(uid, "games")
        lesson = {k: v for k, v in chapter["lessons"][number].items() if k != "places"}
        user = (f"Make a SHORT game (2 to 3 minutes, 3 rounds) for this ONE concept, at "
                f"{lesson['level']} difficulty. Send {{type:\"done\"}} after the third round.\n"
                f"CONCEPTS:\n{json.dumps([{'id': str(number), **lesson}])}\n\n"
                f"<chapter>\n{chapter_text(path)}\n</chapter>")
        if req.error and saved:
            user += (f"\n\nYour game below crashed with this error: {req.error}\n"
                     f"Fix it and every similar bug. Reply with the whole file.\n{saved}")
        reply = model_call(GAME_MODEL, GAME_PROMPT, user, reasoning_effort="none", max_tokens=32000)
        saved = unfence(reply.replace("<!doctype", "<!DOCTYPE"), "<!DOCTYPE", "</html>")
        store.set(f"{path}/games/{number}",
                  {**owner(uid, learning_id, chapter_id), "lesson": number, "html": saved})
    html, found = re.subn(r"<head[^>]*>", lambda m: m.group(0) + GUARD, saved, count=1)
    return {"html": html if found else GUARD + saved}


@router.post("/learnings/{learning_id}/chapters/{chapter_id}/lessons/{number}/done")
def done(learning_id: str, chapter_id: str, number: int, uid: str = Depends(current_user)):
    path, _ = load_chapter(uid, learning_id, chapter_id, number)
    get_store().set(f"{path}/lessons/{number}", {"done": True, "doneAt": time.time()})
    log_event(uid, "level_done", learning_id, chapter_id, number)
    return {}
