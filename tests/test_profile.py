import unittest

from pydantic import ValidationError

from server import users


class ProfileTest(unittest.TestCase):
    def test_email_must_look_like_one_or_be_empty(self):
        self.assertEqual(users.Profile(email="a@b.in").email, "a@b.in")
        self.assertEqual(users.Profile(email="").email, "")
        for bad in ("a", "a@b", "a b@c.in"):
            with self.assertRaises(ValidationError):
                users.Profile(email=bad)


if __name__ == "__main__":
    unittest.main()
