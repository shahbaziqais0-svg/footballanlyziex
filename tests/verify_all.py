"""
Comprehensive Verification Test Suite (Football Analytics Pro v3.0)
"""

import sys
import unittest

class TestFootballAnalyticsProProduction(unittest.TestCase):
    def test_01_config_loading(self):
        try:
            from core.config import Config
            self.assertIsNotNone(Config)
            print("PASS: Config module loaded successfully.")
        except Exception as e:
            self.fail(f"Config failed: {e}")

    def test_02_database_repository(self):
        try:
            from database.repository import DatabaseRepository
            repo = DatabaseRepository()
            self.assertTrue(repo.test_connection())
            
            # Test save prediction
            pred_id = repo.save_prediction(1, "Goals Over 2.5", 0.75, 2.8, False, None)
            self.assertGreater(pred_id, 0)
            
            # Test backup
            backup_ok = repo.create_backup("backups/test_backup.db")
            self.assertTrue(backup_ok)
            print("PASS: Database repository CRUD & backup test PASSED.")
        except Exception as e:
            self.fail(f"Database repository failed: {e}")

    def test_03_statistical_engine(self):
        try:
            from models.statistical_engine import StatisticalEngine
            engine = StatisticalEngine()
            g = engine.estimate_goals(1.8, 1.1, 10)
            c = engine.estimate_corners(6.0, 4.0, 10)
            card = engine.estimate_cards(4.2, 10)
            
            self.assertFalse(g.abstain)
            self.assertFalse(c.abstain)
            self.assertFalse(card.abstain)
            print("PASS: Statistical engine estimation PASSED.")
        except Exception as e:
            self.fail(f"Statistical engine failed: {e}")

    def test_04_model_evaluation(self):
        try:
            from models.statistical_engine import StatisticalEngine
            engine = StatisticalEngine()
            metrics = engine.evaluate_calibration([0.8, 0.2, 0.6], [1, 0, 1])
            self.assertIn("brier_score", metrics)
            self.assertIn("log_loss", metrics)
            print(f"PASS: Calibration evaluation metrics PASSED ({metrics}).")
        except Exception as e:
            self.fail(f"Model evaluation failed: {e}")

if __name__ == '__main__':
    unittest.main()
