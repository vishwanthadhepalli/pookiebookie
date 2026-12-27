import json
import unittest
from unittest import mock

from server import check, coach, plan, play, tutor

BLOCKS = [{"text": "A tower is 15 m away.", "tag": "paragraph", "page": 1, "box": [0, 0, 1, 1]}]

PLAN = {"path": "c", "blocks": BLOCKS, "key": "k-en-IN", "title": "t",
        "units": [{"name": "A", "about": "", "how": "", "needs": [], "blocks": [0]}]}


class Store:
    def __init__(self):
        self.docs = {}

    def get(self, path):
        return self.docs.get(path)

    def set(self, path, doc):
        self.docs[path] = doc

    def list(self, path):
        return [(k[len(path) + 1:], v) for k, v in self.docs.items() if k.startswith(path + "/")]


class Coach(unittest.TestCase):
    def test_the_cycle_decides_that_a_missed_idea_is_relearnt(self):
        ask = {"action": "reteach", "block": 3, "style": "steps"}
        self.assertEqual(coach.allowed(ask, {3: []})["action"], "reteach")
        self.assertEqual(coach.allowed(ask, {})["action"], "next")
        self.assertEqual(coach.allowed(ask, {3: ["steps"]})["style"], "example")
        self.assertEqual(coach.allowed({"action": "next", "message": "Onward"}, {3: []}),
                         {"action": "reteach", "block": 3, "style": "example", "pace": "normal", "message": ""})
        self.assertEqual(coach.allowed({"action": "next", "pace": "warp", "message": "You got 9"}, {}),
                         {"action": "next", "pace": "normal", "message": ""})

    def test_a_missing_quote_in_the_coachs_message_is_repaired(self):
        reply = '{"action": "next", "pace": "slow", "message": Seri, polaam."}'
        with mock.patch.object(coach, "model_call", return_value=reply):
            self.assertEqual(coach.decide({}, {}, "ta-IN", "Tamil")["pace"], "slow")

    def test_a_question_the_checker_disagrees_with_is_dropped(self):
        q = {"type": "guess", "question": "How far?", "options": ["15 m", "x"], "answer": 0}
        steps = [{"block": 0, "task": {**q, "retry": dict(q)}}, {"block": 0, "task": {**q, "retry": dict(q)}}]
        with mock.patch.object(check, "model_call", return_value='{"answers": {"0": 1, "1": 0, "2": 0}}'):
            first, second = check.verify(steps, "text")
        self.assertIsNone(first["task"])
        self.assertEqual(second["task"]["retry"]["type"], "tapline")

    def test_maths_backslashes_dont_break_the_script(self):
        reply = r'{"title": "\theta and \(x\)", "steps": []}'
        with mock.patch.object(play, "model_call", return_value=reply), mock.patch.object(play, "spend"), \
                mock.patch.object(play, "verify", return_value=[{"block": 0, "task": {"question": "q", "retry": {"question": "r"}}}]), \
                mock.patch.object(play, "exam", return_value=[]):
            self.assertEqual(play.write("u", BLOCKS, [0], "en-IN", "")["title"], r"\theta and \(x\)")

    def test_confident_is_earned_in_an_assessment(self):
        with mock.patch.object(play, "get_store", return_value=Store()), \
                mock.patch.object(play, "load", return_value=PLAN), \
                mock.patch.object(play, "log_event"), mock.patch.object(coach, "model_call", return_value="{}"):
            read = play.turn("l", "c", 0, "en-IN", "0", play.Result(yellow=[], seconds=5), uid="u")
            passed = play.turn("l", "c", 0, "en-IN", "0", play.Result(yellow=[], seconds=5, right=3, of=3), uid="u")
        self.assertEqual((read["confident"], passed["confident"], passed["sure"]), (False, True, 1))

    def test_assessment_questions_are_new_and_proven(self):
        q = {"type": "guess", "block": 0, "options": ["15 m", "x"], "answer": 0, "quote": "15 m away"}
        reply = json.dumps({"questions": [{**q, "question": "Seen?"}, {**q, "question": "New?"},
                                          {**q, "question": "Unproven?", "quote": "30 m away"}]})
        with mock.patch.object(play, "model_call", return_value=reply), \
                mock.patch.object(play, "verify", side_effect=lambda steps, text: steps):
            made = play.exam(BLOCKS, [0], "en-IN", "text", ["Seen?"])
        self.assertEqual([m["task"]["question"] for m in made], ["New?"])

    def test_every_marked_piece_is_in_exactly_one_concept(self):
        found = {"concepts": [{"name": "A", "blocks": [2, 99]}, {"name": "B", "blocks": [2, 7], "needs": ["A", "Z"]}]}
        made = plan.arrange(found, [2, 3, 7, 8])
        self.assertEqual([c["blocks"] for c in made], [[2, 3], [7, 8]])
        self.assertEqual(made[1]["needs"], ["A"])

    def test_one_reteach_per_part_then_move_on(self):
        store = Store()
        always = {"action": "reteach", "block": 0, "style": "steps", "pace": "slow"}
        made = {"title": "t", "steps": [], "quiz": []}
        with mock.patch.object(play, "get_store", return_value=store), \
                mock.patch.object(play, "load", return_value=PLAN), \
                mock.patch.object(play, "write", return_value=made), \
                mock.patch.object(play, "log_event"), \
                mock.patch.object(coach, "model_call", return_value=json.dumps(always)):
            first = play.turn("l", "c", 0, "en-IN", "0", play.Result(yellow=[0], seconds=5), uid="u")
            second = play.turn("l", "c", 0, "en-IN", "0", play.Result(yellow=[0], seconds=5, reteach=0), uid="u")
        self.assertEqual(first["part"]["reteach"], 0)
        self.assertEqual((second["coach"]["action"], second["part"]), ("next", None))
        self.assertEqual(store.docs["c/learner/k-en-IN-0"]["tried"], [{"block": 0, "style": "steps", "helped": False}])
        self.assertFalse(second["confident"])


class TutorCoach(unittest.TestCase):
    def test_the_tutors_coach_remembers_what_helped_and_tries_another_way(self):
        store, points = Store(), [{"point": "p", "block": 0}, {"point": "q", "block": 0}]
        reply = json.dumps({"action": "reteach", "block": 0, "style": "steps", "pace": "slow"})
        with mock.patch.object(tutor, "get_store", return_value=store), mock.patch.object(play, "get_store", return_value=store), \
                mock.patch.object(tutor, "log_event"), mock.patch.object(coach, "model_call", return_value=reply):
            turn = lambda missing: tutor.coach_turn(PLAN, 0, "u", {}, points, missing, "en-IN")
            first, second, last = turn([0, 1]), turn([0, 1]), turn([])
        self.assertEqual((first["style"], second["style"], last["style"]), ("steps", "example", None))
        self.assertEqual([(t["style"], t["helped"]) for t in store.docs["c/learner/k-en-IN-0"]["tried"]],
                         [("steps", False), ("example", True)])
        self.assertTrue(store.docs["c/learner/k-en-IN-0"]["confident"])


if __name__ == "__main__":
    unittest.main()
