"""Sarvam Prism: yes/no checks with a probability. Never used to check maths.

A failed Prism call returns None, so a check can't take the app down.
"""
import logging

import httpx

from server.llm import load_key

log = logging.getLogger("uvicorn.error")


def yes_probability(state, question: str) -> float | None:
    try:
        res = httpx.post("https://api.sarvam.ai/v2/systemone", timeout=30,
                         headers={"api-subscription-key": load_key()},
                         json={"model": "sarvam-prism", "state": state,
                               "questions": {"q": {"type": "noul", "instructions": question}}})
        res.raise_for_status()
        score = res.json()["answers"]["q"]["noul"]
    except Exception as error:
        log.warning("Prism check skipped: %s", error)
        return None
    log.info("Prism %.2f: %s", score, question)
    return score


def is_study_material(text: str) -> bool:
    score = yes_probability(text[:20_000], "Is this study material, such as a textbook chapter, "
                            "lesson or class notes, that a student could learn from?")
    return score is None or score >= 0.3  # reject only when fairly sure


def explanation_score(task: str, explanation: str) -> float | None:
    return yes_probability(
        {"task": task, "explanation": explanation},
        "Does the explanation describe the same task, without adding numbers, formulas or ratios "
        "that are not in the task, and without giving away the answer?")
