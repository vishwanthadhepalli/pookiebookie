import unittest

from server.mindmap import checked


def reply(**changes):
    return {"title": "Water", "branches": [
        {"name": "Ocean", "line": "Holds 97 percent.", "hook": "Big bowl", "block": 3,
         "points": [{"name": "Salt", "line": "It is salty.", "block": 99}]},
        {"name": "Ice", "line": "Holds 50 percent.", "hook": "Freezer", "block": 4, "points": []}],
        "links": [{"from": "Ocean", "to": "Ice", "how": "melts into"}, {"from": "Ocean", "to": "Moon", "how": "x"}],
        **changes}


class MindMap(unittest.TestCase):
    def test_only_what_the_book_says_and_was_marked_is_kept(self):
        made = checked(reply(), "Oceans hold 97 percent of water. Ice is frozen.", [3, 4])
        ocean, ice = made["branches"]
        self.assertEqual((ocean["line"], ocean["block"]), ("Holds 97 percent.", 3))
        self.assertEqual(ice["line"], "")  # 50 is not in the book
        self.assertIsNone(ocean["points"][0]["block"])  # not a marked block
        self.assertEqual(made["links"], [{"from": "Ocean", "to": "Ice", "how": "melts into"}])

    def test_one_idea_with_its_parts_is_still_a_map(self):
        one = [{"name": "Ocean", "points": [{"name": "Salt"}]}]
        self.assertEqual(len(checked(reply(branches=one), "Oceans.", [3])["branches"]), 1)

    def test_one_idea_is_not_a_map(self):
        with self.assertRaises(ValueError):
            checked(reply(branches=[{"name": "Ocean"}]), "Oceans.", [3])


if __name__ == "__main__":
    unittest.main()
