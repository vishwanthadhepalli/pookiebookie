"""Pictures in a chapter. Document AI describes each one, and often goes on to solve it.

The description is kept in full. The solving is the model's own unchecked maths, so it is
removed whenever the blocks are read. The stored copy is never changed.
"""
import re

FIGURES = ("image", "photo", "chart", "diagram", "picture", "figure")
# How descriptions begin in chapters saved before blocks had tags.
UNTAGGED = ("The image", "This image", "The diagram", "This diagram", "The geometric")
SOLVING = re.compile(r"solution|solving|calculat|answer|question|chain of thought|\bcot\b|example|conclusion|"
                     r"(relevant|additional)[\w ]*knowledge", re.I)
# A trigonometry equation is where working starts, even under a harmless heading.
WORKING = re.compile(r"\\?\b(sin|cos|tan)\b[^=\n]*=")


def is_figure(block: dict) -> bool:
    tag = (block.get("tag") or "").lower()
    if not tag:
        return block.get("text", "").startswith(UNTAGGED)
    return "caption" not in tag and any(word in tag for word in FIGURES)


def unsolved(text: str) -> str:
    """A description without its solutions, answers and conclusions, or the sums in other sections."""
    kept, skipping = [], 0  # the heading level being removed, 0 for none
    working = False  # inside sums, until the next heading
    for line in text.split("\n"):
        hashes = re.match(r"\s*(#{1,6})\s", line)
        level = len(hashes[1]) if hashes else 7 if re.fullmatch(r"\s*\*\*[^*]+\*\*:?\s*", line) else 0
        if level and not (skipping and level > skipping):
            skipping = level if SOLVING.search(line) else 0
        working = not level and (working or bool(WORKING.search(line)))
        if not skipping and not working:
            kept.append(line)
    return "\n".join(kept).strip()


def clean(blocks: list) -> list:
    return [{**b, "text": unsolved(b["text"])} if is_figure(b) else b for b in blocks]


def book_words(blocks: list) -> str:
    """The book's own text, without the descriptions of its pictures."""
    return "\n".join(b["text"] for b in blocks if not is_figure(b))
