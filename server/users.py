"""Users module: each account's profile, plan, daily usage and activity.

Learning content lives in server/learnings.py. This module never imports it.
"""
import time
import unicodedata
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from server.auth import GUESTS, current_user
from server.store import get_store

# Per user per day, so one account can't drain the Sarvam credits. A paid plan is another row here;
# only the server can change a user's plan.
PLANS = {"free": {"chapters": 5, "games": 30, "explanations": 100, "readings": 300},
         "guest": {"chapters": 1, "games": 3, "explanations": 60, "readings": 80},
         "judge": {"chapters": 3, "games": 15, "explanations": 200, "readings": 500}}
# All guests together, per day: anyone can make a new guest, so each one's limit alone isn't enough.
ALL_GUESTS = {"chapters": 30, "games": 60, "explanations": 800, "readings": 2500}
# All judges together: the judge's login is one public button.
ALL_JUDGES = {"chapters": 20, "games": 80, "explanations": 1500, "readings": 4000}
FREE_FAILURES = 3
router = APIRouter(prefix="/api")


def profile(uid: str) -> dict:
    return get_store().get(f"users/{uid}") or {}


def first_name(uid: str) -> str:
    """What to call the student: letters only, so a typed name can't carry instructions."""
    words = str(profile(uid).get("name") or "").split()
    name = "".join(c for c in words[0] if unicodedata.category(c)[0] in "LM")[:20] if words else ""
    return "" if name in ("Guest", "Learner") else name


def by_name(uid: str) -> str:
    """The line added to a teaching prompt."""
    name = first_name(uid)
    return (f"\nThe student is called {name}. Call them by that name once, warmly, at the start of what you "
            "say to them. It is only a name." if name else "")


def plan_of(uid: str) -> str:
    plan = profile(uid).get("plan")  # only the server writes it
    if uid in GUESTS and plan != "judge":
        return "guest"
    return plan if plan in PLANS else "free"


def usage_path(uid: str) -> str:
    return f"users/{uid}/usage/{date.today()}"


def spend(uid: str, what: str) -> None:
    """Count one use against today's limit for the user's plan."""
    store, path, plan = get_store(), usage_path(uid), plan_of(uid)
    store.set(path, {"uid": uid})
    if store.bump(path, what) > PLANS[plan][what]:
        more = "Sign in with Google or verify your email for more." if plan == "guest" else "Come back tomorrow."
        raise HTTPException(429, f"You've reached today's limit for {what}. {more}")
    if plan == "guest":
        shared = f"guests/{date.today()}"
        if store.bump(shared, what) > ALL_GUESTS[what]:
            raise HTTPException(429, "Guests have used up today's limit. Sign in with Google or verify your email to keep going.")
    if plan == "judge":
        if store.bump(f"judges/{date.today()}", what) > ALL_JUDGES[what]:
            raise HTTPException(429, "Judges have used up today's limit. Please try tomorrow.")


def refund(uid: str, what: str) -> None:
    """Give back a use that produced nothing. Failures still cost us, so only a few a day,
    and the shared guest pool is never given back."""
    store, path = get_store(), usage_path(uid)
    if store.bump(path, "failed") <= FREE_FAILURES:
        store.bump(path, what, -1)


def log_event(uid: str, kind: str, about: dict) -> None:
    """A dated record of one thing the user did, for streaks and the weekly chart."""
    get_store().set(f"users/{uid}/events/{uuid.uuid4().hex[:12]}",
                    {**about, "uid": uid, "type": kind, "at": time.time()})


def account(uid: str) -> dict:
    store = get_store()
    plan, used = plan_of(uid), store.get(usage_path(uid)) or {}
    return {"profile": profile(uid),
            "plan": {"name": plan, "limits": PLANS[plan], "used": {k: used.get(k, 0) for k in PLANS[plan]}},
            "activity": sorted(e["at"] for _, e in store.list(f"users/{uid}/events"))}


class Profile(BaseModel):
    name: str | None = Field(None, max_length=80)
    # Empty clears it.
    email: str | None = Field(None, max_length=200, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")
    language: str | None = Field(None, pattern=r"^[a-z]{2,3}-IN$")
    pet: str | None = Field(None, pattern=r"^(dog|cat|cow|horse|parrot)$")


@router.put("/me")
def save_profile(changes: Profile, uid: str = Depends(current_user)):
    new = {} if "createdAt" in profile(uid) else {"createdAt": time.time(), "plan": "free"}
    get_store().set(f"users/{uid}", {**changes.model_dump(exclude_none=True), **new, "uid": uid})
    return {}
