import os
import tempfile
import unittest
from unittest import mock

from fastapi import HTTPException

from server import learnings, splitter, users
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
        self.assertIn("lessons", self.upload(blocks(70_000, 100_000)))

    def test_too_long_says_how_long(self):
        self.assertIn("330,000", self.upload(blocks(330_000)))

    def test_failed_uploads_are_given_back_only_a_few_times(self):
        for _ in range(users.FREE_FAILURES):
            self.upload(blocks(330_000))
        self.assertEqual(self.used(), 0)
        self.upload(blocks(330_000))
        self.assertEqual(self.used(), 1)

    def test_a_long_chapter_is_saved_in_parts(self):
        read = []
        for page in range(4):
            read += [{"page": page + 1, "box": [0, 0, 1, 1], "text": f"Idea {page}", "tag": "section-title"},
                     {"page": page + 1, "box": [0, 0, 1, 1], "text": "w" * 30_000 + ".", "tag": "paragraph"}]

        def model(name, system, user, **_):
            if "too long to study" in system:
                return '{"cuts": [4]}'
            return ('{"title": "Oceans", "lessons": [{"name": "Tides", "must_understand": "x", '
                    '"level": "easy", "blocks": [0]}]}')

        with mock.patch.object(learnings, "read_document", return_value=("x" * 300, read)), \
                mock.patch.object(learnings, "is_study_material", return_value=True), \
                mock.patch.object(learnings, "model_call", model):
            made = learnings.make_chapter("u", "aaaaaaaaaaaa", b"x", "application/pdf", "en-IN")["chapters"]
        self.assertEqual([c["title"] for c in made], ["Oceans, Part 1 of 2", "Oceans, Part 2 of 2"])
        self.assertEqual([c["pages"] for c in made], [[1, 2], [3, 4]])
        kept = [b for c in made for b in learnings.stored_blocks("u", "aaaaaaaaaaaa", c["id"])]
        self.assertEqual(kept, read)
        self.assertEqual(self.used(), 1)


class Splitting(unittest.TestCase):
    def chapter(self):
        return [{"text": text, "tag": tag} for n in range(5)
                for text, tag in ((f"Idea {n}", "section-title"), ("w" * 39_000 + ".", "paragraph"))]

    def test_uses_the_model_only_when_its_cuts_are_safe(self):
        book = self.chapter()
        good = splitter.split(book, lambda *_: '{"cuts": [4, 8]}')
        self.assertEqual(good, [range(0, 4), range(4, 8), range(8, 10)])
        for bad in ('{"cuts": [3]}', '{"cuts": [2]}', '{"cuts": []}', "nonsense"):
            parts = splitter.split(book, lambda *_, bad=bad: bad)
            self.assertEqual([i for run in parts for i in run], list(range(10)))
            for run in parts:
                self.assertTrue(splitter.fits(book[run.start:run.stop]))
                self.assertIn("title", book[run.start]["tag"])

    def test_short_chapters_are_left_alone_and_headingless_ones_cut_after_a_sentence(self):
        self.assertEqual(splitter.split(blocks(100), None), [range(1)])
        text = [{"text": "w" * 30_000 + end, "tag": "paragraph"} for end in (".", ".", " and", ".", ".")]
        self.assertEqual(splitter.split(text, None)[0], range(0, 2))

    def test_never_starts_a_part_at_the_exercises_or_leaves_a_scrap(self):
        book = self.chapter() + [{"text": "EXERCISE 9.1", "tag": "section-title"},
                                 {"text": "w" * 1_000, "tag": "paragraph"}]
        self.assertNotIn(10, splitter.headings(book))
        last = splitter.split(book, lambda *_: "nonsense")[-1]
        self.assertGreaterEqual(splitter.size(book[last.start:last.stop]), splitter.SMALLEST)


if __name__ == "__main__":
    unittest.main()
