import unittest

from server.myway import chunks


class Chunks(unittest.TestCase):
    def test_sentences_stay_whole_and_within_the_limit(self):
        self.assertEqual(chunks("One two. Three four. Five.", 20), ["One two. Three four.", "Five."])

    def test_a_very_long_sentence_is_cut_at_spaces_and_nothing_is_lost(self):
        text = "word " * 50
        parts = chunks(text, 30)
        self.assertTrue(all(len(p) <= 30 for p in parts))
        self.assertEqual(" ".join(parts).split(), text.split())


if __name__ == "__main__":
    unittest.main()
