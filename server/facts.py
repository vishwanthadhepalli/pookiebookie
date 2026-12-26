"""The key points of a highlight, in the book's own words. Code checks them; the model only picks."""
import re

WORTH_KEEPING = re.compile(r"\d|=|\bis called\b|\bis defined\b|\bis known as\b|\bformula\b", re.IGNORECASE)


def tidy(text: str) -> str:
    """Document AI writes degrees as ^○ and wraps maths in $ signs."""
    text = re.sub(r"\^\s*\{?\s*(○|∘|\\circ)\s*\}?", "°", text)
    return " ".join(text.replace("$", "").replace("**", "").split())


def key_facts(picked, seen: str) -> list[str]:
    """The model's picks that really are in the text; else the sentences holding a value or definition."""
    book = tidy(seen)
    wanted = [tidy(str(p)).strip(" .") for p in picked] if isinstance(picked, list) else []
    facts = [w for w in wanted if len(w) > 3 and w.lower() in book.lower()]
    if not facts:
        facts = [s.strip(" .") for s in re.split(r"(?<=[.?!])\s+(?=[A-Z(])", book) if WORTH_KEEPING.search(s)]
    return list(dict.fromkeys(facts))[:5]
