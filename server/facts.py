"""The key points of a highlight, in the book's own words. Code checks them; the model only picks."""
import html
import re

WORTH_KEEPING = re.compile(r"\d|=|\bis called\b|\bis defined\b|\bis known as\b|\bformula\b", re.IGNORECASE)


TABLE_TAG = re.compile(r"</?(table|thead|tbody|tr|td|th|br|caption)\b[^>]*>", re.IGNORECASE)


def rows(text: str) -> str:
    """A table as plain lines, "cell | cell.", so it can be read, taught and quoted."""
    if "<t" not in text and "<br" not in text:
        return text
    text = re.sub(r"</t[dh]>\s*(?=<t[dh])", " | ", text, flags=re.IGNORECASE)
    text = re.sub(r"</tr>", ". ", text, flags=re.IGNORECASE)
    return html.unescape(TABLE_TAG.sub(" ", text))


def tidy(text: str) -> str:
    """Document AI writes degrees as ^○, wraps maths in $ signs and sends tables as HTML."""
    text = rows(text)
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
