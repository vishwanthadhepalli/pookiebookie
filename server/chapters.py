"""Uploaded chapters: PDF -> lessons, and one game per lesson, built on first play."""
import json
import os
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from server.docai import TYPES, read_document
from server.llm import GAME_PROMPT, LESSONS_PROMPT, ROOT, chat, unfence
from server.prism import is_study_material

DATA = Path(os.environ.get("DATA_DIR", ROOT / "data")) / "chapters"
GAME_MODEL = "deepseekv4.1-flash-1214"  # fastest and cheapest that worked in testing
MAX_UPLOAD, MAX_CHARS = 15_000_000, 80_000
# Tells the app when a game crashes, so it can be sent back for a fix.
REPORTER = ("<script>addEventListener('error',function(e){parent.postMessage("
            "{type:'error',message:e.message+' (line '+e.lineno+')'},'*')})</script>")
router = APIRouter(prefix="/api/chapters")


def folder(chapter_id: str):
    if not re.fullmatch(r"[0-9a-f]{12}", chapter_id) or not (DATA / chapter_id).is_dir():
        raise HTTPException(404, "no such chapter")
    return DATA / chapter_id


def lesson_of(chapter_id: str, number: int) -> tuple[dict, str]:
    path = folder(chapter_id)
    lessons = json.loads((path / "chapter.json").read_text())["lessons"]
    if not 0 <= number < len(lessons):
        raise HTTPException(404, "no such lesson")
    return lessons[number], (path / "text.txt").read_text()


def model_call(*args, **kwargs) -> str:
    try:
        return chat(*args, **kwargs)[0]
    except Exception as error:
        raise HTTPException(502, str(error)[:300]) from error


@router.get("")
def shelf():
    files = sorted(DATA.glob("*/chapter.json"), key=lambda f: f.stat().st_mtime)
    return [json.loads(f.read_text()) for f in files]


def read_upload(data: bytes, content_type: str, language: str) -> str:
    try:
        text = read_document(data, content_type, language)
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
    return text


def make_chapter(data: bytes, content_type: str, language: str) -> dict:
    text = read_upload(data, content_type, language)
    reply = model_call("sarvam-105b", LESSONS_PROMPT, text, max_tokens=6000)
    try:
        found = json.loads(unfence(reply, "{", "}"))
        lessons = [{"name": str(x["name"]), "must_understand": str(x["must_understand"])}
                   for x in found["lessons"][:8]]
        assert lessons
        chapter = {"id": uuid.uuid4().hex[:12], "title": str(found["title"]), "lessons": lessons}
    except Exception as error:
        raise HTTPException(502, "Couldn't read the lessons. Try again.") from error
    path = DATA / chapter["id"]
    path.mkdir(parents=True)
    (path / "text.txt").write_text(text)
    (path / "chapter.json").write_text(json.dumps(chapter, indent=2))
    return chapter


@router.post("")
async def upload(request: Request, language: str = "en-IN"):
    content_type = request.headers.get("content-type", "")
    if content_type not in TYPES:
        raise HTTPException(415, "Send a PDF, JPG or PNG.")
    if not re.fullmatch(r"[a-z]{2,3}-IN", language):
        raise HTTPException(400, "unknown language")
    data = await request.body()
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "File is over 15 MB. Upload one chapter at a time.")
    return await run_in_threadpool(make_chapter, data, content_type, language)


class Build(BaseModel):
    error: str = Field("", max_length=500)  # set when asking for a crash fix


@router.post("/{chapter_id}/lessons/{number}/game")
def build(chapter_id: str, number: int, req: Build):
    lesson, text = lesson_of(chapter_id, number)
    game = folder(chapter_id) / f"{number}.html"
    if game.exists() and not req.error:
        return {"built": False}
    concept = [{"id": str(number), **lesson}]
    user = (f"Make a SHORT game (2 to 3 minutes, 3 levels) for this ONE concept. Send "
            f'{{type:"done"}} after the third level.\nCONCEPTS:\n{json.dumps(concept)}\n\n'
            f"<chapter>\n{text}\n</chapter>")
    if req.error and game.exists():
        user += (f"\n\nYour game below crashed with this error: {req.error}\n"
                 f"Fix it and every similar bug. Reply with the whole file.\n{game.read_text()}")
    reply = model_call(GAME_MODEL, GAME_PROMPT, user, reasoning_effort="none", max_tokens=32000)
    html = unfence(reply.replace("<!doctype", "<!DOCTYPE"), "<!DOCTYPE", "</html>")
    game.write_text(html)
    return {"built": True}


@router.get("/{chapter_id}/lessons/{number}/game.html")
def play(chapter_id: str, number: int):
    lesson_of(chapter_id, number)
    game = folder(chapter_id) / f"{number}.html"
    if not game.exists():
        raise HTTPException(404, "not built yet")
    html = game.read_text()
    html, found = re.subn(r"<head[^>]*>", lambda m: m.group(0) + REPORTER, html, count=1)
    return HTMLResponse(html if found else REPORTER + html)
