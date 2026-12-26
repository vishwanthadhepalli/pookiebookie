import unittest

from server.facts import key_facts

SEEN = "A tower is 15 m away. The angle of elevation is 60^○. The line is called the line of sight. It is tall."


class Facts(unittest.TestCase):
    def test_only_words_that_are_really_in_the_book_are_kept(self):
        self.assertEqual(key_facts(["angle of elevation is 60°", "the height is 30 m"], SEEN),
                         ["angle of elevation is 60°"])

    def test_values_and_definitions_are_found_without_the_model(self):
        self.assertEqual(key_facts([], SEEN), ["A tower is 15 m away", "The angle of elevation is 60°",
                                               "The line is called the line of sight"])


if __name__ == "__main__":
    unittest.main()
