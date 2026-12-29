import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from fastapi import HTTPException

from server import judge, users
from server.auth import GUESTS
from server.store import get_store


class Judge(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        pack = root / "pack"
        (pack / "files").mkdir(parents=True)
        (pack / "files" / "c1").write_bytes(b"pdf")
        (pack / "docs.json").write_text(json.dumps({
            "files": ["c1"], "activity": [3600],
            "docs": {"learnings/l1": {"uid": "template", "title": "A book"}}}))
        for patch in (mock.patch.object(judge, "PACK", pack),
                      mock.patch.dict(os.environ, {"DATA_DIR": str(root / "data")}),
                      mock.patch.dict(os.environ, {"FIREBASE_PROJECT_ID": ""})):
            patch.start()
            self.addCleanup(patch.stop)
        get_store.cache_clear()
        self.addCleanup(get_store.cache_clear)
        self.addCleanup(GUESTS.clear)

    def test_a_guest_gets_their_own_copy_and_judge_limits(self):
        GUESTS.add("g")
        judge.become_judge("g")
        self.assertEqual(get_store().get("users/g/learnings/l1"), {"uid": "g", "title": "A book"})
        self.assertEqual((judge.data_dir() / "files" / "g" / "c1").read_bytes(), b"pdf")
        self.assertEqual(users.plan_of("g"), "judge")
        self.assertEqual(len(users.account("g")["activity"]), 1)

    def test_a_real_account_is_left_alone(self):
        with self.assertRaises(HTTPException) as refused:
            judge.become_judge("someone")
        self.assertEqual(refused.exception.status_code, 409)
        self.assertEqual(get_store().list("users/someone/learnings"), [])

    def test_all_judges_share_a_daily_cap(self):
        GUESTS.add("g")
        judge.become_judge("g")
        with mock.patch.dict(users.ALL_JUDGES, {"games": 1}):
            users.spend("g", "games")
            with self.assertRaises(HTTPException) as refused:
                users.spend("g", "games")
        self.assertEqual(refused.exception.status_code, 429)
