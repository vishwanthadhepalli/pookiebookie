import os
import tempfile
import unittest

from fastapi import HTTPException

from server import learnings, users
from server.store import get_store

LEARNING, CHAPTER = "a" * 12, "b" * 12
LESSONS = [{"name": f"L{n}", "must_understand": "x", "level": "easy", "places": []} for n in range(11)]


class Records(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        os.environ["DATA_DIR"] = self.folder.name
        os.environ.pop("FIREBASE_PROJECT_ID", None)
        get_store.cache_clear()
        self.path = learnings.chapter_path("me", LEARNING, CHAPTER)

    def tearDown(self):
        get_store.cache_clear()
        os.environ.pop("DATA_DIR")
        self.folder.cleanup()

    def test_old_chapter_moves_to_one_record_per_lesson(self):
        store = get_store()
        store.set(self.path, {"title": "T", "type": "application/pdf", "created": 1, "text": "book",
                              "lessons": LESSONS, "done": {"10": True}, "explained": {"2": 2}})
        store.set(f"{self.path}/games/0", {"html": "<p>"})
        chapter = learnings.read_chapter("me", LEARNING, CHAPTER)
        self.assertEqual([x["name"] for x in chapter["lessons"]], [x["name"] for x in LESSONS])
        self.assertEqual((chapter["done"], chapter["explained"]), ({"10": True}, {"2": 2}))
        self.assertEqual(learnings.chapter_text(self.path), "book")
        for record in ("", "/lessons/3", "/games/0", "/extra/text"):
            self.assertEqual(store.get(self.path + record)["uid"], "me", record)

    def test_chapter_from_before_files_were_kept_still_loads(self):
        get_store().set(self.path, {"title": "T", "created": 1, "lessons": [{"name": "L", "must_understand": "x"}]})
        self.assertEqual(learnings.read_chapter("me", LEARNING, CHAPTER)["lessons"][0]["name"], "L")

    def test_plan_limits_are_per_user_and_cannot_be_chosen_by_the_user(self):
        users.save_profile(users.Profile(name="A", plan="gold"), uid="me")
        self.assertEqual(users.profile("me")["plan"], "free")
        for _ in range(users.PLANS["free"]["chapters"]):
            users.spend("me", "chapters")
        with self.assertRaises(HTTPException):
            users.spend("me", "chapters")
        users.spend("other", "chapters")
        self.assertEqual(users.account("other")["plan"]["used"]["chapters"], 1)

    def test_progress_is_written_on_the_lesson_and_kept_private(self):
        get_store().set(self.path, {"title": "T", "type": "image/png", "created": 1})
        learnings.save_lessons("me", LEARNING, CHAPTER, LESSONS[:2], "book", {}, {})
        learnings.done(LEARNING, CHAPTER, 1, uid="me")
        learnings.record_explained("me", LEARNING, CHAPTER, 1, 2)
        learnings.record_explained("me", LEARNING, CHAPTER, 1, 1)  # best score stays
        lesson = get_store().get(f"{self.path}/lessons/1")
        self.assertEqual((lesson["done"], lesson["explained"], lesson["uid"]), (True, 2, "me"))
        self.assertIsNone(learnings.read_chapter("someone-else", LEARNING, CHAPTER))
        events = sorted(get_store().list("users/me/events"), key=lambda e: e[1]["at"])
        self.assertEqual([e["type"] for _, e in events], ["level_done", "teach_back", "teach_back"])
        self.assertEqual({e["uid"] for _, e in events}, {"me"})


if __name__ == "__main__":
    unittest.main()
