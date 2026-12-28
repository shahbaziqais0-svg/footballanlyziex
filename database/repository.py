"""
Database Repository & Connection Manager
"""

import os
import sqlite3
from typing import Optional, Dict, Any, List
from core.config import Config
from core.logger import setup_logger

logger = setup_logger("Repository")

class DatabaseRepository:
    def __init__(self):
        self.db_url = Config.DATABASE_URL
        self.is_sqlite = self.db_url.startswith("sqlite") or not self.db_url.startswith("postgresql")

    def get_connection(self):
        if self.is_sqlite:
            db_path = self.db_url.replace("sqlite:///", "")
            conn = sqlite3.connect(db_path)
            conn.row_factory = sqlite3.Row
            return conn
        else:
            try:
                import psycopg2
                return psycopg2.connect(self.db_url)
            except ImportError:
                raise RuntimeError("psycopg2 package is not installed.")

    def test_connection(self) -> bool:
        try:
            conn = self.get_connection()
            cur = conn.cursor()
            cur.execute("SELECT 1")
            cur.close()
            conn.close()
            return True
        except Exception as e:
            logger.error(f"Database connection test failed: {e}")
            return False

    def save_prediction(self, match_id: int, market: str, prob: float, ev: float, abstain: bool, reason: Optional[str]):
        try:
            conn = self.get_connection()
            cur = conn.cursor()
            if self.is_sqlite:
                cur.execute('''
                    CREATE TABLE IF NOT EXISTS model_predictions (
                        prediction_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        match_id INTEGER,
                        market_type TEXT,
                        calibrated_probability REAL,
                        expected_value REAL,
                        abstain_flag INTEGER,
                        abstain_reason TEXT,
                        prediction_timestamp TEXT
                    )
                ''')
                cur.execute('''
                    INSERT INTO model_predictions (match_id, market_type, calibrated_probability, expected_value, abstain_flag, abstain_reason, prediction_timestamp)
                    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
                ''', (match_id, market, prob, ev, 1 if abstain else 0, reason))
            else:
                cur.execute('''
                    INSERT INTO model_predictions (match_id, market_type, calibrated_probability, expected_value, abstain_flag, abstain_reason, prediction_timestamp)
                    VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
                ''', (match_id, market, prob, ev, abstain, reason))
            conn.commit()
            cur.close()
            conn.close()
        except Exception as e:
            logger.error(f"Error saving prediction: {e}")
