"""A tiny document store: Firestore when FIREBASE_PROJECT_ID is set, JSON files otherwise.

Paths alternate collection/document, e.g. users/{uid}/learnings/{id}.
"""
import json
import os
import threading
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
def merged(old: dict, new: dict) -> dict:
    for key, value in new.items():
        both = isinstance(value, dict) and isinstance(old.get(key), dict)
        old[key] = merged(old[key], value) if both else value
    return old


class FileStore:
    def __init__(self, root: Path):
        self.root, self.lock = root, threading.RLock()

    def get(self, path: str) -> dict | None:
        file = self.root / f"{path}.json"
        return json.loads(file.read_text()) if file.exists() else None

    def set(self, path: str, data: dict) -> None:
        """Merge `data` into the document, creating it if needed."""
        with self.lock:
            file = self.root / f"{path}.json"
            file.parent.mkdir(parents=True, exist_ok=True)
            # Written aside and swapped in, so a reader never sees a half-written file.
            aside = file.with_suffix(".tmp")
            aside.write_text(json.dumps(merged(self.get(path) or {}, data)))
            aside.replace(file)

    def list(self, path: str) -> list[tuple[str, dict]]:
        return [(f.stem, json.loads(f.read_text())) for f in (self.root / path).glob("*.json")]

    def bump(self, path: str, field: str, by: int = 1) -> int:
        with self.lock:  # or two requests read the same count and one is lost
            count = (self.get(path) or {}).get(field, 0) + by
            self.set(path, {field: count})
        return count


class FirestoreStore:
    def __init__(self, project: str, client=None):
        from google.cloud import firestore

        self.firestore = firestore
        self.db = client or firestore.Client(project=project)

    def get(self, path: str) -> dict | None:
        return self.db.document(path).get().to_dict()

    def set(self, path: str, data: dict) -> None:
        self.db.document(path).set(data, merge=True)

    def list(self, path: str) -> list[tuple[str, dict]]:
        return [(doc.id, doc.to_dict()) for doc in self.db.collection(path).stream()]

    def bump(self, path: str, field: str, by: int = 1) -> int:
        self.set(path, {field: self.firestore.Increment(by)})
        return self.get(path)[field]


def data_dir() -> Path:
    return Path(os.environ.get("DATA_DIR", ROOT / "data"))


@lru_cache
def get_store():
    project = os.environ.get("FIREBASE_PROJECT_ID")
    if project:
        return FirestoreStore(project)
    return FileStore(data_dir())
