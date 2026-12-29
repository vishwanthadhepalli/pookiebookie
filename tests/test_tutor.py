import unittest

from server.drawing import safe, scene
from server.video import camera, plan
from server.main import sourced
from server.play import numbers
from server.tutor import askable, by_idea, gives_away, judge, lesson_lines, proved_points, review_picks, think_of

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

    def test_a_faulted_scene_is_redrawn_then_simplified_then_dropped(self):
        def model(replies):
            asked = []

            def call(name, system, user, **_):
                asked.append(user)
                return replies.pop(0)
            return call, asked

        good, wrong = '<svg><circle r="1"><animate/><animate/><animate/></circle></svg>', '{"ok": false, "problems": ["two flasks"]}'
        call, asked = model([good, wrong, good, '{"ok": true}'])
        self.assertIn("circle", scene(call, "t", ["line"], 0, numbers, set()))
        self.assertIn("two flasks", asked[2])
        call, asked = model([good, wrong, good, wrong, good, '{"ok": true}'])
        self.assertIn("circle", scene(call, "t", ["line"], 0, numbers, set()))
        self.assertIn("close-up", asked[4])
        call, _ = model([good, wrong, good, wrong, good, wrong])
        self.assertEqual(scene(call, "t", ["line"], 0, numbers, set()), "")

    def test_the_editors_plan_wins_and_the_writers_stands_if_the_editor_fails(self):
        def replies(*given):
            left = list(given)
            return lambda *_, **__: left.pop(0)

        written = '{"set": "lab", "scenes": [{"show": "two flasks", "shot": "spin"}]}'
        fixed = '{"set": "lab", "scenes": [{"show": "one flask", "shot": "close", "focus": "left"}]}'
        self.assertEqual(plan(replies(written, fixed), "t", ["line"])[0]["show"], "one flask")
        kept = plan(replies(written, "no", "no"), "t", ["line"])[0]
        self.assertEqual((kept["show"], kept["shot"]), ("two flasks", "wide"))
        self.assertIsNone(plan(replies("no", "no"), "t", ["line"]))

    def test_the_camera_always_moves_and_stays_inside_the_picture(self):
        for shot in ("wide", "close", "pan"):
            made = camera('<svg viewBox="0 0 320 200"></svg>', shot, "right")
            start, end = made.split('values="')[1].split('"')[0].split(";")
            self.assertNotEqual(start, end)
            x, y, w, h = map(float, end.split())
            self.assertTrue(x >= 0 and y >= 0 and x + w <= 320 and y + h <= 200)
        self.assertEqual(camera("", "wide", "left"), "")


class Socratic(unittest.TestCase):
    def test_a_hint_must_not_carry_its_answer(self):
        point = {"point": "Water turns into vapour when heated", "quote": "heat changes water into water vapour"}
        self.assertTrue(gives_away("So water turns into vapour when heated, right?", point))
        self.assertFalse(gives_away("Where does the puddle go on a sunny day?", point))
        self.assertTrue(gives_away("Is it 71 percent?", {"point": "Oceans cover 71 percent", "quote": "covers 71%"}))

    def test_a_definition_question_keeps_the_last_round_alive(self):
        items = [{"point": "Angle of elevation is the angle when looking up", "quote": "the angle of elevation"},
                 {"point": "Angle of depression is the angle when looking down", "quote": "the angle of depression"}]
        asked = {0: "What is the angle of elevation?", 1: "What is the angle of depression?"}
        self.assertEqual(len(askable(items, asked, set())), 2)
        self.assertEqual(askable(items, {0: "Is it 45 degrees?"}, set()), [])

    def test_a_why_question_with_an_invented_number_is_dropped(self):
        blocks = [{"text": "Oceans cover 71 percent of the earth."}]
        self.assertIsNone(think_of({"think": "What if it were 40 percent?", "reason": "Less rain."}, [0], blocks))
        self.assertIsNone(think_of({"think": "Why does it rain?"}, [0], blocks))
        self.assertEqual(think_of({"think": "Why more rain by the sea?", "reason": "More water to evaporate."}, [0], blocks),
                         {"ask": "Why more rain by the sea?", "reason": "More water to evaporate."})

    def test_the_last_round_picks_missed_ideas_first_and_covers_the_parts(self):
        points = [{}, {}, {}]
        picks = review_picks([(0, points, [0, 1, 2]), (1, points, [0]), (2, points, [0, 1, 2])])
        self.assertEqual(len(picks), 4)
        self.assertEqual({p for p, _ in picks}, {0, 1, 2})
        self.assertIn((1, 2), picks)
        self.assertIn((1, 1), picks)


class Numbering(unittest.TestCase):
    def test_the_models_own_counting_is_lined_up_with_ours(self):
        one, two = {"n": 1, "q": "a"}, {"n": 2, "q": "b"}
        self.assertEqual(by_idea([one], [0]), {0: one})  # counted from 1, we sent 0
        self.assertEqual(by_idea([two, one], [0, 1]), {0: one, 1: two})
        self.assertEqual(by_idea([one, two], [1, 2]), {1: one, 2: two})  # our numbers are kept
        self.assertEqual(by_idea([two], [0, 2]), {2: two})

    def test_a_short_list_with_strange_numbers_is_dropped(self):
        self.assertEqual(by_idea([{"n": 3}], [0, 1, 2]), {})
        self.assertEqual(by_idea(None, [0]), {})


if __name__ == "__main__":
    unittest.main()
