import unittest

from server.triangles import solve


class Triangles(unittest.TestCase):
    def test_tower_from_the_book(self):  # 15 m away at 60 degrees: 15 * root 3
        t = solve({"angle": 60, "known": "base", "value": 15, "find": "height"})
        self.assertAlmostEqual(t["height"], 25.98)

    def test_ladder_from_the_book(self):  # 3.7 m high at 60 degrees: 4.27 m long
        t = solve({"angle": 60, "known": "height", "value": 3.7, "find": "slant"})
        self.assertAlmostEqual(t["slant"], 4.27)

    def test_idea_picture_looks_down(self):
        t = solve({"concept": True, "direction": "depression"})
        self.assertTrue(t["concept"] and t["depression"])

    def test_nonsense_is_refused(self):
        self.assertIsNone(solve({"angle": 90, "known": "base", "value": 15, "find": "height"}))
        self.assertIsNone(solve({"angle": 30, "known": "base", "value": 15, "find": "base"}))
        self.assertIsNone(solve(None))


if __name__ == "__main__":
    unittest.main()
