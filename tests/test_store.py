import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from server.store import FileStore


class Together(unittest.TestCase):
    def test_counts_survive_requests_that_arrive_together(self):
        with tempfile.TemporaryDirectory() as folder:
            store = FileStore(Path(folder))
            with ThreadPoolExecutor(16) as pool:
                list(pool.map(lambda _: (store.bump("usage/me", "readings"), store.get("usage/me")), range(300)))
            self.assertEqual(store.get("usage/me"), {"readings": 300})
            self.assertEqual([name for name, _ in store.list("usage")], ["me"])  # no leftover temp files


if __name__ == "__main__":
    unittest.main()
