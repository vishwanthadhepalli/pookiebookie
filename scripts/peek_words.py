"""Put the home page walkthrough's example text into each language, once, so visitors cost nothing.

Run from the project folder after changing those lines in web/src/Peek.jsx: python -m scripts.peek_words
Name language codes to redo only those: python -m scripts.peek_words ta-IN
"""
import json
import re
import sys

from server.llm import ROOT, chat, unfence
from server.voices import LANGUAGES, talk

# Every t("...") in the walkthrough, and the lines in its two lists.
source = (ROOT / "web" / "src" / "Peek.jsx").read_text()
lists = "".join(re.findall(r"const (?:SCENES|SLIDES) = \[(.*?)\];", source, re.S))
lines = [m for m in re.findall(r'"((?:[^"\\]|\\.)*)"', lists) if len(m) > 12]
lines += re.findall(r'\bt\("((?:[^"\\]|\\.)*)"\)', source)
lines = [json.loads(f'"{line}"') for line in dict.fromkeys(lines)]

PROMPT = """Say each of these lines from a maths lesson the way a student's friend would say it.
Keep the meaning, the numbers and the quote marks. These stay in English: line of sight,
angle of elevation, angle of depression, elevation, depression, eye level.
The lines are numbered. Reply with JSON only, the same numbers, one line each: {"1": str, "2": str}"""
NUMBERED = {str(i): line for i, line in enumerate(lines, 1)}

out = ROOT / "web" / "src" / "peek.json"
done = json.loads(out.read_text()) if out.exists() else {}
for code in sys.argv[1:] or [c for c in LANGUAGES if c != "en-IN"]:
    reply = chat("sarvam-105b", PROMPT + talk(code), json.dumps(NUMBERED, ensure_ascii=False),
                 reasoning_effort="none", max_tokens=4000)[0]
    said = json.loads(unfence(reply, "{", "}"))
    assert set(said) >= set(NUMBERED), (code, sorted(set(NUMBERED) - set(said)))
    done[code] = {line: said[n] for n, line in NUMBERED.items()}
    out.write_text(json.dumps(done, ensure_ascii=False, indent=1) + "\n")
    print(code, "ok")
