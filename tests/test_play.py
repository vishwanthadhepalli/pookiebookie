import unittest

from server.play import build, runs_of, sections

BLOCKS = [{"text": "A tower is 15 m away.", "tag": "paragraph"}, {"text": "page 3", "tag": "footer"},
          {"text": "The line of sight goes from the eye to the object.", "tag": "paragraph"}]


def task(quote, question="How far?", options=("15 m", "20 m")):
    return {"type": "guess", "question": question, "options": list(options), "answer": 0, "quote": quote,
            "why": "no", "retry": {"question": "Again?", "options": ["15 m", "x"], "answer": 0}}


class Play(unittest.TestCase):
    def test_every_block_is_covered_even_if_the_model_skips_it(self):
        self.assertEqual(sections(BLOCKS), [[0, 2]])
        steps = build({"steps": [{"block": 0, "say": [{"who": 0, "line": "15 m!"}], "task": None}]}, [0, 2], BLOCKS)
        self.assertEqual([s["block"] for s in steps], [0, 2])

    def test_a_lone_figure_is_not_a_part_of_its_own(self):
        blocks = [{"text": "x" * 300, "tag": "paragraph"}] * 4 + [{"text": "y" * 3000, "tag": "image"}]
        self.assertEqual(sections(blocks), [[0, 1, 2, 3], [4]])
        self.assertEqual(runs_of(blocks, [0, 1, 2, 3, 4]), [[0, 1, 2, 3, 4]])

    def test_only_the_marked_parts_are_taught(self):
        self.assertEqual(sections(BLOCKS, [2]), [[2]])
        self.assertEqual(sections(BLOCKS, [1]), [])

    def test_a_task_needs_the_books_words_and_no_new_numbers(self):
        def made(t):
            return build({"steps": [{"block": 0, "say": [], "task": t}]}, [0], BLOCKS)[0]["task"]
        good = made(task("15 m away"))
        inner = task("15 m away")
        self.assertIsNotNone(made({"guess": {k: v for k, v in inner.items() if k != "type"}}))
        self.assertEqual(good["options"][good["answer"]], "15 m")
        self.assertIsNone(made(task("30 m away")))
        self.assertIsNone(made(task("15 m away", options=("99 m", "15 m"))))


if __name__ == "__main__":
    unittest.main()
