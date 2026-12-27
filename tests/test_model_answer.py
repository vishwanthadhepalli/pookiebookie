import unittest

from server.model_answer import checked

BOOK = "Oceans hold 97 percent of the water. Evaporation lifts water into the air."


class ModelAnswer(unittest.TestCase):
    def test_no_new_numbers_and_keywords_say_if_they_are_in_the_text(self):
        found = {"question": "Where is water?", "should": ["Oceans hold 97 percent.", "They hold 50 percent."],
                 "good": ["Evaporation lifts water."], "best": "not a list", "keywords": ["Evaporation", "Water cycle"]}
        made = checked(found, BOOK, "")
        self.assertEqual(made["should"], ["Oceans hold 97 percent."])
        self.assertEqual((made["best"], made["question"]), ([], "Where is water?"))
        self.assertEqual(made["keywords"], [{"word": "Evaporation", "in_text": True}, {"word": "Water cycle", "in_text": False}])
        self.assertEqual(checked(found, BOOK, "Explain oceans")["question"], "Explain oceans")

    def test_an_empty_reply_is_refused(self):
        with self.assertRaises(ValueError):
            checked({"should": []}, BOOK, "")


if __name__ == "__main__":
    unittest.main()
