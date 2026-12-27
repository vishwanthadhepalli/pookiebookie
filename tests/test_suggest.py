import unittest

from server.suggest import BEST, kind_of, suggestion


class Suggest(unittest.TestCase):
    def test_only_a_named_kind_picks_a_tool(self):
        self.assertEqual(suggestion(kind_of("**Process**.")), {"tool": "video", "why": BEST["process"][1]})
        self.assertEqual(suggestion(kind_of("facts"))["tool"], "cards")
        self.assertIsNone(suggestion(kind_of("I think a podcast"))["tool"])


if __name__ == "__main__":
    unittest.main()
