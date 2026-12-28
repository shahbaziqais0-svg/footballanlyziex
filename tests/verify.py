"""
Automated Test & Verification Suite
"""

import sys
import unittest

class TestFootballAnalyticsPro(unittest.TestCase):
    def test_01_config_loading(self):
        try:
            from core.config import Config
            self.assertIsNotNone(Config)
            print("PASS: Config module loaded successfully.")
        except Exception as e:
            self.fail(f"Config loading failed: {e}")

    def test_02_database_connection(self):
        try:
            from database.repository import DatabaseRepository
            repo = DatabaseRepository()
            res = repo.test_connection()
            self.assertTrue(res)
            print("PASS: Database repository connection test PASSED.")
        except Exception as e:
            self.fail(f"Database connection failed: {e}")

if __name__ == '__main__':
    unittest.main()
