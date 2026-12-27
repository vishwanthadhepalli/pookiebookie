import asyncio
import base64
import io
import unittest
from unittest import mock

from fastapi import HTTPException
from PIL import Image

from server import main, pictures


def said(text):
    return {"choices": [{"message": {"content": text}}]}


class PictureTest(unittest.TestCase):
    def test_a_box_is_cut_out_and_tiny_ones_are_dropped(self):
        page = Image.new("RGB", (800, 600), "white")
        url = pictures.cut(page, [0.25, 0.25, 0.75, 0.75])
        cut = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
        self.assertEqual(cut.size, (400, 300))
        self.assertEqual(pictures.cut(page, [0, 0, 0.01, 0.01]), "")

    def test_only_marked_figures_are_sent(self):
        text = {"page": 1, "box": [0, 0, 1, 1], "text": "words", "tag": "paragraph"}
        with mock.patch.object(pictures, "stored_blocks", return_value=[text]):
            self.assertEqual(pictures.marked_pictures("me", "l", "c", [0, 9]), [])

    def ask(self, replies, shown):
        with mock.patch.object(main, "sarvam", side_effect=replies) as call:
            got = asyncio.run(main.doubt_answer(None, "rules", "question", shown))
        return got, [c.args[2]["model"] for c in call.call_args_list]

    def test_a_picture_goes_to_the_seeing_model(self):
        got, models = self.ask([said("BOOK ok")], ["data:image/jpeg;base64,x"])
        self.assertEqual((got, models), (("BOOK ok", True), ["gemma4"]))

    def test_without_a_picture_or_if_it_fails_the_words_alone_are_used(self):
        self.assertEqual(self.ask([said("a")], [])[1], ["sarvam-105b"])
        got, models = self.ask([HTTPException(502, "down"), said("b")], ["data:image/jpeg;base64,x"])
        self.assertEqual((got, models), (("b", False), ["gemma4", "sarvam-105b"]))


if __name__ == "__main__":
    unittest.main()
