"""Build server/judge_pack/ from book files, by uploading them the normal way. Costs Sarvam credits.

    .venv/bin/python -m tools.make_judge_pack books.json

books.json: [{"title": "...", "chapters": [{"title": "...", "file": "/path.pdf", "done": [2, 1]}]}]
"done" lists the lessons already finished, in order, each with its teach-back stars minus one (0 to 2).
Re-running keeps chapters that were already read.
"""
import json
import os
import shutil
import sys
from pathlib import Path

WORK = Path("data/judge_build").resolve()
os.environ["DATA_DIR"] = str(WORK)
os.environ.pop("FIREBASE_PROJECT_ID", None)

from server import learnings  # noqa: E402
from server.judge import PACK  # noqa: E402
from server.store import get_store  # noqa: E402

UID = "template"
DAY = 86400


def main(spec: str) -> None:
    store, made_file = get_store(), WORK / "made.json"
    made = json.loads(made_file.read_text()) if made_file.exists() else {}
    keep, files, activity = [f"learnings"], [], []
    docs = {}
    for b, book in enumerate(json.loads(Path(spec).read_text())):
        learning_id = f"{0xb00c + b:012x}"
        store.set(f"users/{UID}/learnings/{learning_id}", {"uid": UID, "title": book["title"], "created": b + 1})
        for c, wanted in enumerate(book["chapters"]):
            key = f"{learning_id}/{wanted['title']}"
            if key not in made:
                print("Reading", wanted["title"], flush=True)
                saved = learnings.save_chapter(UID, learning_id, Path(wanted["file"]).read_bytes(),
                                               "application/pdf", "en-IN")["chapters"]
                made[key] = [chapter["id"] for chapter in saved]
                made_file.write_text(json.dumps(made))
            done = list(wanted.get("done", []))
            for part, chapter_id in enumerate(made[key]):
                path = learnings.chapter_path(UID, learning_id, chapter_id)
                name = wanted["title"] if len(made[key]) == 1 else f"{wanted['title']}, Part {part + 1}"
                store.set(path, {"title": name, "created": b * 100 + c + part / 10})
                for n in range(store.get(path)["lessonCount"]):
                    score = done.pop(0) if done else None
                    store.set(f"{path}/lessons/{n}", {"done": score is not None, "explained": score or 0})
                    if score is not None:
                        activity.append((len(activity) % 5) * DAY + 3600)
                files.append(chapter_id)
                print(f"  {name}: {store.get(path)['lessonCount']} lessons")
    root = WORK / "users" / UID
    for file in sorted(root.rglob("*.json")):
        path = file.relative_to(root).with_suffix("").as_posix()
        if path.split("/")[0] in keep:
            docs[path] = json.loads(file.read_text())
    shutil.rmtree(PACK, ignore_errors=True)
    (PACK / "files").mkdir(parents=True)
    for chapter_id in files:
        shutil.copyfile(WORK / "files" / UID / chapter_id, PACK / "files" / chapter_id)
    (PACK / "docs.json").write_text(json.dumps({"files": files, "activity": activity, "docs": docs}))
    print("Pack written to", PACK)


if __name__ == "__main__":
    main(sys.argv[1])
