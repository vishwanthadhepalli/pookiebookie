import unittest

from server.paper import marked_points, proved

TEXTS = {3: "The line of sight is drawn from the eye of an observer to the object."}


class Paper(unittest.TestCase):
    def test_a_point_needs_the_books_own_words(self):
        found = {"points": [{"point": "starts at the eye", "quote": "from the eye of an observer"},
                            {"point": "made up", "quote": "starts at the feet"},
                            {"point": "no quote", "quote": ""}]}
        self.assertEqual(proved(found, TEXTS), [{"point": "starts at the eye", "block": 3, "quote": "from the eye of an observer"}])

    def test_the_code_decides_the_score(self):
        points = [{"point": "a", "block": 3}, {"point": "b", "block": 3}]
        found = {"points": [{"n": 0, "got": True, "why": "good"}, {"n": 5, "got": True}], "score": 99}
        self.assertEqual([p["got"] for p in marked_points(found, points)], [True, False])
        self.assertEqual([p["got"] for p in marked_points({"points": [{"n": 1, "got": "yes"}]}, points)], [False, False])


if __name__ == "__main__":
    unittest.main()
