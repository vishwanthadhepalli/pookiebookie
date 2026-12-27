"""Read it my way: the marked paragraphs, side by side with the way you'd say them (Sarvam Mayura)."""
import hashlib
import re
from concurrent.futures import ThreadPoolExecutor

import httpx
from fastapi import APIRouter, Depends, HTTPException

from server.auth import current_user
from server.facts import tidy
from server.learnings import chapter_path, owner, selection, stored_blocks
from server.llm import load_key
from server.reel import is_figure
from server.store import get_store
from server.users import spend
from server.voices import LANGUAGES, ROMAN, real

router = APIRouter(prefix="/api/learnings/{learning_id}/chapters/{chapter_id}")
MAX_BLOCKS = 12
LIMIT = 1000  # characters Mayura takes in one request


def chunks(text: str, limit: int = LIMIT) -> list[str]:
    """Whole sentences, as many as fit. A sentence longer than the limit is cut at a space."""
    parts, current = [], ""
    for sentence in re.split(r"(?<=[.?!।])\s+", text.strip()):
        while len(sentence) > limit:
            cut = sentence.rfind(" ", 0, limit)
            cut = cut if cut > 0 else limit
            head, sentence = sentence[:cut], sentence[cut:].strip()
            parts += [p for p in (current, head) if p]
            current = ""
        if current and len(current) + len(sentence) + 1 > limit:
            parts.append(current)
            current = ""
        current = f"{current} {sentence}".strip()
    return parts + ([current] if current else [])


def translate(client: httpx.Client, text: str, language: str) -> str:
    said = []
    for piece in chunks(text):
        res = client.post("https://api.sarvam.ai/translate", headers={"api-subscription-key": load_key()},
                          json={"input": piece, "source_language_code": "auto", "target_language_code": real(language),
                                **({"output_script": "roman"} if language in ROMAN else {}),
                                "model": "mayura:v1", "mode": "code-mixed"})
        res.raise_for_status()
        said.append(res.json()["translated_text"])
    return " ".join(said)


@router.post("/myway")
def my_way(learning_id: str, chapter_id: str, language: str, blocks: str, uid: str = Depends(current_user)):
    if language not in LANGUAGES or language == "en-IN":
        raise HTTPException(400, "Pick your own language to read it that way.")
    picked, _ = selection(blocks)
    saved = stored_blocks(uid, learning_id, chapter_id)
    texts = [(i, tidy(saved[i]["text"])[:4000]) for i in picked if i < len(saved) and not is_figure(saved[i])]
    texts = [(i, t) for i, t in texts if t]
    if not texts:
        raise HTTPException(422, "Mark a paragraph of your book first.")
    store, path = get_store(), chapter_path(uid, learning_id, chapter_id)
    # Each paragraph is translated once per language, then reused.
    keys = {i: f"{path}/extra/myway-{language}-{hashlib.sha1(t.encode()).hexdigest()[:12]}" for i, t in texts[:MAX_BLOCKS]}
    done = {i: (store.get(key) or {}).get("text") for i, key in keys.items()}
    missing = [(i, t) for i, t in texts[:MAX_BLOCKS] if not done[i]]
    if missing:
        spend(uid, "explanations")
        try:
            with httpx.Client(timeout=60) as client, ThreadPoolExecutor(4) as pool:
                said = list(pool.map(lambda item: translate(client, item[1], language), missing))
        except (httpx.HTTPError, KeyError, ValueError) as error:
            raise HTTPException(502, "Couldn't translate that. Please try again.") from error
        for (i, _), text in zip(missing, said):
            done[i] = text
            store.set(keys[i], {**owner(uid, learning_id, chapter_id), "text": text})
    return {"parts": [{"id": i, "book": t, "mine": done[i]} for i, t in texts[:MAX_BLOCKS]],
            "left": max(0, len(texts) - MAX_BLOCKS)}
