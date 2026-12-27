import tempfile
import unittest
from unittest import mock

from fastapi import HTTPException

from server import users
from server.auth import GUESTS, unproven
from server.store import FileStore
from pathlib import Path


class Guests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.addCleanup(GUESTS.clear)
        patch = mock.patch.object(users, "get_store", return_value=FileStore(Path(folder.name)))
        patch.start()
        self.addCleanup(patch.stop)

    def test_only_google_or_a_verified_email_gets_full_limits(self):
        firebase = lambda provider, ids: {"firebase": {"sign_in_provider": provider, "identities": ids}}
        self.assertTrue(unproven(firebase("anonymous", {})))
        self.assertTrue(unproven({**firebase("password", {"email": ["a@b.c"]}), "email_verified": False}))
        self.assertFalse(unproven({**firebase("password", {"email": ["a@b.c"]}), "email_verified": True}))
        self.assertFalse(unproven(firebase("google.com", {"google.com": ["1"]})))

    def test_a_guest_gets_less(self):
        GUESTS.add("g1")
        users.spend("g1", "chapters")
        with self.assertRaises(HTTPException):
            users.spend("g1", "chapters")
        users.spend("someone", "chapters")
        users.spend("someone", "chapters")

    def test_all_guests_share_a_daily_cap(self):
        with mock.patch.dict(users.ALL_GUESTS, {"explanations": 2}):
            for n in range(3):
                GUESTS.add(f"g{n}")
            users.spend("g0", "explanations")
            users.spend("g1", "explanations")
            with self.assertRaises(HTTPException):
                users.spend("g2", "explanations")


if __name__ == "__main__":
    unittest.main()
