import unittest

from server.facts import tidy, key_facts

SEEN = "A tower is 15 m away. The angle of elevation is 60^○. The line is called the line of sight. It is tall."


class Facts(unittest.TestCase):
    def test_only_words_that_are_really_in_the_book_are_kept(self):
        self.assertEqual(key_facts(["angle of elevation is 60°", "the height is 30 m"], SEEN),
                         ["angle of elevation is 60°"])

    def test_values_and_definitions_are_found_without_the_model(self):
        self.assertEqual(key_facts([], SEEN), ["A tower is 15 m away", "The angle of elevation is 60°",
                                               "The line is called the line of sight"])


class Tables(unittest.TestCase):
    def test_a_table_is_read_as_rows_and_can_be_quoted(self):
        table = ("<table><tr><td>Components</td><td>Processes</td></tr>"
                 "<tr><td>Water in the<br/>atmosphere</td><td>Condensation<br/>Precipitation</td></tr></table>")
        self.assertEqual(tidy(table), "Components | Processes . Water in the atmosphere | Condensation Precipitation .")
        self.assertEqual(tidy("if a < b then c > d"), "if a < b then c > d")


if __name__ == "__main__":
    unittest.main()
