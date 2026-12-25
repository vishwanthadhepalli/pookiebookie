"""Chapter PDF -> concepts (sarvam-105b) -> one game per code model.

Usage: .venv/bin/python scripts/generate.py chapter.pdf [model ...]
Writes games/generated/<model>.html and concepts.json.
"""
import json
import pathlib
import sys
import time
from concurrent.futures import ThreadPoolExecutor

from pypdf import PdfReader

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from server.llm import GAME_PROMPT, LESSONS_PROMPT, chat, unfence  # noqa: E402

OUT = ROOT / "games" / "generated"
CODE_MODELS = ["deepseekv4.1-flash-1214", "glm5.3"]

def make_game(model, chapter, concepts):
    t0 = time.time()
    try:
        user = f"CONCEPTS:\n{json.dumps(concepts)}\n\n<chapter>\n{chapter}\n</chapter>"
        reply, usage = chat(model, GAME_PROMPT, user, reasoning_effort="none" if model.startswith("deepseek") else "low",
                           max_tokens=48000)
        html = unfence(reply, "<!DOCTYPE", "</html>")
        (OUT / f"{model}.html").write_text(html)
        print(f"{model}: ok in {time.time() - t0:.0f}s, {len(html)} chars, usage={usage}", flush=True)
    except Exception as e:  # one model failing must not stop the other
        print(f"{model}: FAILED after {time.time() - t0:.0f}s: {e}", flush=True)


def main():
    pdf, models = sys.argv[1], sys.argv[2:] or CODE_MODELS
    chapter = "\n".join(page.extract_text() for page in PdfReader(pdf).pages)
    OUT.mkdir(parents=True, exist_ok=True)
    cache = OUT / "concepts.json"
    if cache.exists():
        concepts = json.loads(cache.read_text())
    else:
        reply, usage = chat("sarvam-105b", LESSONS_PROMPT, chapter, max_tokens=4000)
        concepts = json.loads(unfence(reply, "{", "}"))
        cache.write_text(json.dumps(concepts, indent=2))
        print(f"sarvam-105b usage={usage}")
    print(json.dumps(concepts, indent=2), flush=True)
    with ThreadPoolExecutor() as pool:
        list(pool.map(lambda m: make_game(m, chapter, concepts), models))


if __name__ == "__main__":
    main()
