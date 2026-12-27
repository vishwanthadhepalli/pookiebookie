"""Record the home page's sample lesson once, so visitors can hear it without signing in.

Run from the project folder after changing web/src/sample.json: python -m scripts.sample_audio
Name language codes to record only those: python -m scripts.sample_audio te-IN ml-IN
"""
import base64
import json
import sys

import httpx

from server.llm import ROOT, load_key
from server.voices import LANGUAGES, SECOND_VOICES, real

out = ROOT / "web" / "public" / "sample"
out.mkdir(parents=True, exist_ok=True)
sample = json.loads((ROOT / "web" / "src" / "sample.json").read_text())
for code, lesson in sample["languages"].items():
    if sys.argv[1:] and code not in sys.argv[1:]:
        continue
    for n, line in enumerate(lesson["lines"]):
        res = httpx.post("https://api.sarvam.ai/text-to-speech", timeout=60,
                         headers={"api-subscription-key": load_key()},
                         json={"text": line["text"], "language_code": real(code), "model": "bulbul:v4-flash",
                               "speaker": LANGUAGES[code][1] if line["who"] else SECOND_VOICES[code],
                               "pace": 0.95, "output_audio_codec": "mp3"})
        res.raise_for_status()
        (out / f"{code}-{n}.mp3").write_bytes(base64.b64decode(res.json()["audios"][0]))
        print(code, n)
