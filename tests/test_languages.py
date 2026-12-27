import unittest

from server.main import heard_as, samples
from server.voices import LANGUAGES, SECOND_VOICES, real, talk


class Languages(unittest.TestCase):
    def test_every_language_has_two_voices_and_a_sample(self):
        self.assertEqual(set(LANGUAGES), set(SECOND_VOICES))
        self.assertTrue(all(samples()[code] for code in LANGUAGES))

    def test_typed_mixes_use_english_letters_and_sarvams_own_code(self):
        self.assertEqual((real("tae-IN"), real("hie-IN"), real("te-IN")), ("ta-IN", "hi-IN", "te-IN"))
        for code in ("tae-IN", "hie-IN"):
            self.assertIn("ONLY in English (Latin) letters", talk(code))
            self.assertTrue(samples()[code].isascii())

    def test_replies_follow_the_spoken_language_written_as_chosen(self):
        self.assertEqual(heard_as("ta-IN", "tae-IN"), "tae-IN")
        self.assertEqual(heard_as("te-IN", "tae-IN"), "te-IN")
        self.assertEqual(heard_as(None, "hie-IN"), "hie-IN")


if __name__ == "__main__":
    unittest.main()
