"""Judge's login: each judge gets a private copy of a ready-made shelf of books.

The pack in server/judge_pack/ is built by tools/make_judge_pack.py. It holds book pages, so it is
not in git. Without it the button is simply not offered.
"""
import json
import shutil
import time
from datetime import date
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException

from server.auth import GUESTS, current_user
from server.store import data_dir, get_store
from server.users import plan_of, profile

PACK = Path(__file__).resolve().parent / "judge_pack"
JUDGES_A_DAY = 200  # copies, so a script can't fill the database
router = APIRouter(prefix="/api")


def available() -> bool:
    return (PACK / "docs.json").is_file()


@router.post("/judge")
def become_judge(uid: str = Depends(current_user)):
    if not available():
        raise HTTPException(404, "The judge's shelf isn't on this server.")
    if plan_of(uid) == "judge":
        return {}
    store = get_store()
    # Only a throwaway account: judges have their own limits, and nobody's real shelf is touched.
    if not (uid in GUESTS or uid.startswith("local-")) or store.list(f"users/{uid}/learnings"):
        raise HTTPException(409, "Sign out first, then use the judge's login.")
    today = f"judges/{date.today()}"
    store.set(today, {})
    if store.bump(today, "accounts") > JUDGES_A_DAY:
        raise HTTPException(429, "Too many judge logins today. Please try tomorrow.")
    copy_pack(uid)
    return {}


def copy_pack(uid: str) -> None:
    pack = json.loads((PACK / "docs.json").read_text())
    store, now = get_store(), time.time()
    for chapter_id in pack["files"]:
        target = data_dir() / "files" / uid / chapter_id
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(PACK / "files" / chapter_id, target)
    for path, doc in pack["docs"].items():
        store.set(f"users/{uid}/{path}", {**doc, "uid": uid} if "uid" in doc else doc)
    # Recent study days, so the streak and weekly chart have something to show.
    for n, ago in enumerate(pack["activity"]):
        store.set(f"users/{uid}/events/judge{n:02d}", {"uid": uid, "type": "level_done", "at": now - ago})
    # Last, so a copy that failed halfway is made again on the next try.
    store.set(f"users/{uid}", {**profile(uid), "uid": uid, "name": "Judge", "language": "en-IN",
                               "plan": "judge", "createdAt": now})
