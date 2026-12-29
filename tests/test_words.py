import unittest
from unittest import mock

from server.myway import copied, easy
from server.voices import LANGUAGES, hard_words, talk


class HardWords(unittest.TestCase):
    def test_only_words_the_book_uses_are_explained_once(self):
        found = [{"word": "futile", "meaning": "no use"}, {"word": "Futile", "meaning": "again"},
                 {"word": "gallant", "meaning": "not in the book"}, {"word": "attacks"}, "junk"]
        self.assertEqual(hard_words(found, "Futile attacks tire the army."), [{"word": "futile", "meaning": "no use"}])
        self.assertEqual(hard_words(None, "x"), [])

    def test_an_easy_version_that_repeats_the_book_is_caught(self):
        book = "Again, if the campaign is protracted, the resources of the State will not be equal to the strain."
        self.assertTrue(copied(f"A long war costs a lot. {book}", book))
        self.assertFalse(copied("If the war goes on too long, the country runs out of money.", book))

    def test_a_heading_is_left_as_it_is_without_asking_the_model(self):
        self.assertEqual(easy("WAGING WAR"), ("WAGING WAR", []))

    def test_a_paragraph_the_model_fumbles_is_kept_as_written(self):
        book = "Again, if the campaign is protracted, the resources of the State will not be equal to the strain."
        with mock.patch("server.myway.chat", return_value=("not json", {})):
            self.assertEqual(easy(book), (book, []))

    def test_every_language_asks_for_hard_words_to_be_explained(self):
        for code in LANGUAGES:
            self.assertIn("HARD WORDS", talk(code))
