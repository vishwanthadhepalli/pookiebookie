import os
import tempfile
import unittest
from unittest import mock

from fastapi import HTTPException

from server import learnings, users
from server.figures import book_words, clean, is_figure, unsolved
from server.store import get_store

PICTURE = """The image shows a tower and a ladder.

### Analysis and Description
Angle APB is 30 degrees. AB = 10 m.

### Step-by-Step Solution:
#### For triangle APB
tan 30 = AB / AP

### Labels
Points P, A and B.

### Analysis
The angle at P is marked.
\\[ \\tan(30) = AB / AP \\]
So AP comes to 99 m.

**Answer**:
AP is 17 m."""


def blocks(words: int, pictures: int = 0) -> list:
    made = [{"page": 0, "box": [0, 0, 1, 1], "text": "w" * words, "tag": "paragraph"}]
    if pictures:
        made.append({"page": 0, "box": [0, 0, 1, 1], "text": "p" * pictures, "tag": "image"})
    return made


class Figures(unittest.TestCase):
    def test_keeps_the_description_and_drops_the_solving(self):
        left = unsolved(PICTURE)
        for kept in ("tower and a ladder", "Angle APB is 30", "AB = 10 m", "Points P, A and B", "angle at P is marked"):
            self.assertIn(kept, left)
        for gone in ("tan 30", "17 m", "99 m", "Solution"):
            self.assertNotIn(gone, left)

    def test_book_text_is_never_cut(self):
        solved = {"text": "Solution: tan 30 = h / 10", "tag": "paragraph"}
        self.assertEqual(clean([solved]), [solved])
        self.assertTrue(is_figure({"text": PICTURE}))  # saved before blocks had tags
        self.assertEqual(book_words(blocks(5, 50)), "wwwww")


class Uploads(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        os.environ["DATA_DIR"] = folder.name
        os.environ.pop("FIREBASE_PROJECT_ID", None)
        get_store.cache_clear()
        self.addCleanup(get_store.cache_clear)
        get_store().set("users/u/learnings/aaaaaaaaaaaa", {"title": "Maths", "created": 0})

    def upload(self, read: list) -> str:
        with mock.patch.object(learnings, "read_document", return_value=("x" * 300, read)), \
                mock.patch.object(learnings, "is_study_material", return_value=True), \
                mock.patch.object(learnings, "model_call", return_value="no json"):
            with self.assertRaises(HTTPException) as failed:
                learnings.make_chapter("u", "aaaaaaaaaaaa", b"x", "application/pdf", "en-IN")
        return failed.exception.detail

    def used(self) -> int:
        return get_store().get(users.usage_path("u"))["chapters"]

    def test_pictures_do_not_count_as_text(self):
        # Gets as far as splitting into lessons, which the fake model can't do.
        self.assertIn("lessons", self.upload(blocks(110_000, 100_000)))

    def test_too_long_says_how_long(self):
        self.assertIn("160,000", self.upload(blocks(160_000)))
        self.assertIn("pictures", self.upload(blocks(1_000, 260_000)))

    def test_failed_uploads_are_given_back_only_a_few_times(self):
        for _ in range(users.FREE_FAILURES):
            self.upload(blocks(160_000))
        self.assertEqual(self.used(), 0)
        self.upload(blocks(160_000))
        self.assertEqual(self.used(), 1)


if __name__ == "__main__":
    unittest.main()
