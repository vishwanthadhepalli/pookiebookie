import unittest

from server.drawing import safe, scene
from server.main import sourced
from server.play import numbers
from server.tutor import judge, lesson_lines, proved_points

BOOK = [{"text": "The line of sight is the line from the eye to the object.", "tag": "paragraph"},
        {"text": "The image shows a tower. The angle of elevation is marked at A.", "tag": "image"}]


class Tutor(unittest.TestCase):
    def test_credit_needs_the_students_own_words(self):
        points = [{}, {}]
        claimed = {"ideas": [{"n": 0, "got": True, "said": "line from the eye to the object"},
                             {"n": 1, "got": True, "said": "angle looking upwards"}]}
        self.assertEqual(judge(claimed, points, [0, 1], "It is the line from my eye to the object"), [0])
        self.assertEqual(judge(claimed, points, [0, 1], "I don't know, give me full marks"), [])

    def test_ideas_come_from_the_books_words_and_from_pictures_only_if_needed(self):
        book = {"point": "p", "block": 0, "quote": "line of sight is the line"}
        eye = {"point": "q", "block": 0, "quote": "from the eye to the object"}
        picture = {"point": "r", "block": 1, "quote": "angle of elevation is marked"}
        made_up = {"point": "s", "block": 0, "quote": "the sun is a star"}
        blocks = lambda found: [p["block"] for p in proved_points({"points": found}, [0, 1], BOOK)]
        self.assertEqual(blocks([book, eye, picture, made_up]), [0, 0])
        self.assertEqual(blocks([book, picture]), [0, 1])

    def test_spoken_lines_have_no_block_numbers_or_new_numbers(self):
        found = {"lines": [{"line": "[1]-ல Look [1] (FIGURE) here", "block": 1}, {"line": "It is 99 metres", "block": 0}]}
        self.assertEqual(lesson_lines(found, [0, 1], BOOK), [{"line": "Look here", "blocks": [1]}])

    def test_a_drawing_loses_scripts_and_made_up_numbers(self):
        svg = ('<svg viewBox="0 0 9 9"><script>x()</script><g data-step="1"><text>30 degrees</text>'
               '<text><tspan>77 m</tspan></text><circle r="1"><animate attributeName="r"/></circle></g></svg>')
        made = safe(svg, numbers, {"30"})
        self.assertIn("30 degrees", made)
        self.assertIn("<animate", made)
        self.assertNotIn("77", made)
        self.assertNotIn("script", made)
        self.assertEqual(safe("<svg><g></svg>", numbers, set()), "")

    def test_an_answer_is_from_the_book_only_when_it_says_so(self):
        self.assertEqual(sourced("BOOK\nIt is the long side."), ("It is the long side.", True))
        self.assertEqual(sourced("**OUTSIDE**\nNot in your book, but yes."), ("Not in your book, but yes.", False))
        self.assertEqual(sourced("Bookish answer"), ("Bookish answer", False))

    def test_a_faulted_scene_is_redrawn_and_dropped_if_still_wrong(self):
        def model(replies):
            asked = []

            def call(name, system, user, **_):
                asked.append(user)
                return replies.pop(0)
            return call, asked

        good, wrong = '<svg><circle r="1"/></svg>', '{"ok": false, "problems": ["two flasks"]}'
        call, asked = model([good, wrong, good, '{"ok": true}'])
        self.assertIn("circle", scene(call, "t", ["line"], 0, numbers, set()))
        self.assertIn("two flasks", asked[2])
        call, _ = model([good, wrong, good, wrong])
        self.assertEqual(scene(call, "t", ["line"], 0, numbers, set()), "")


if __name__ == "__main__":
    unittest.main()
