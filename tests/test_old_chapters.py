import os
import tempfile
import unittest
from unittest import mock

from fastapi import HTTPException

from server import learnings
from server.store import get_store

IDS = ("me", "a" * 12, "b" * 12)
BLOCK = {"page": 1, "box": [0, 0, 1, 1], "text": "Oceans hold most of the water.", "tag": "paragraph"}


class OldChapterTest(unittest.TestCase):
    """A chapter saved without section positions must still be tappable."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        os.environ["DATA_DIR"] = self.tmp.name
        os.environ.pop("FIREBASE_PROJECT_ID", None)
        get_store.cache_clear()
        get_store().set(learnings.chapter_path(*IDS), {"title": "t", "type": "application/pdf"})

    def tearDown(self):
        os.environ.pop("DATA_DIR")
        get_store.cache_clear()
        self.tmp.cleanup()

    def keep_file(self):
        saved = learnings.file_of(IDS[0], IDS[2])
        saved.parent.mkdir(parents=True)
        saved.write_bytes(b"pdf")

    def test_positions_are_read_from_the_kept_file_once(self):
        self.keep_file()
        with mock.patch.object(learnings, "read_document", return_value=("", [BLOCK])) as read:
            self.assertEqual(learnings.stored_blocks(*IDS)[0]["box"], BLOCK["box"])
            learnings.stored_blocks(*IDS)
        read.assert_called_once()

    def test_a_failed_reading_can_be_tried_again(self):
        self.keep_file()
        with mock.patch.object(learnings, "read_document", side_effect=RuntimeError("down")):
            with self.assertRaises(HTTPException) as failed:
                learnings.stored_blocks(*IDS)
        self.assertEqual(failed.exception.status_code, 502)
        with mock.patch.object(learnings, "read_document", return_value=("", [BLOCK])):
            self.assertEqual(len(learnings.stored_blocks(*IDS)), 1)

    def test_without_the_file_it_says_to_add_the_chapter_again(self):
        with self.assertRaises(HTTPException) as failed:
            learnings.stored_blocks(*IDS)
        self.assertEqual(failed.exception.status_code, 409)


if __name__ == "__main__":
    unittest.main()
