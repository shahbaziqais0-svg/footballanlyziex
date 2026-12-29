"""
Production Database Repository & Schema Initializer
"""

import os
import sqlite3
import shutil
from typing import Optional, Dict, Any, List, Tuple
from core.config import Config
from core.logger import setup_logger

logger = setup_logger("DatabaseRepository")

class DatabaseRepository:
    def __init__(self):
        self.db_url = Config.DATABASE_URL
        self.is_sqlite = self.db_url.startswith("sqlite") or not self.db_url.startswith("postgresql")
        self.db_path = self.db_url.replace("sqlite:///", "") if self.is_sqlite else "football_analytics.db"
        self._init_schema()

    def get_connection(self):
        if self.is_sqlite:
            conn = sqlite3.connect(self.db_path)
            conn.row_factory = sqlite3.Row
            return conn
        else:
            try:
                import psycopg2
                return psycopg2.connect(self.db_url)
            except ImportError:
                raise RuntimeError("psycopg2 is required for PostgreSQL connections.")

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

    def _init_schema(self):
        try:
            conn = self.get_connection()
            cur = conn.cursor()
            
            if self.is_sqlite:
                cur.executescript('''
                    CREATE TABLE IF NOT EXISTS competitions (
                        competition_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT NOT NULL,
                        country TEXT NOT NULL,
                        tier INTEGER DEFAULT 1,
                        created_at TEXT DEFAULT CURRENT_TIMESTAMP
                    );
                    CREATE TABLE IF NOT EXISTS seasons (
                        season_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        competition_id INTEGER,
                        year_start INTEGER NOT NULL,
                        year_end INTEGER NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS teams (
                        team_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT NOT NULL,
                        short_code TEXT,
                        country TEXT
                    );
                    CREATE TABLE IF NOT EXISTS players (
                        player_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        team_id INTEGER,
                        name TEXT NOT NULL,
                        position TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS matches (
                        match_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        season_id INTEGER,
                        home_team_id INTEGER,
                        away_team_id INTEGER,
                        match_timestamp TEXT NOT NULL,
                        status TEXT DEFAULT 'SCHEDULED',
                        home_score INTEGER DEFAULT 0,
                        away_score INTEGER DEFAULT 0
                    );
                    CREATE TABLE IF NOT EXISTS match_events (
                        event_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        match_id INTEGER,
                        event_timestamp TEXT NOT NULL,
                        received_timestamp TEXT NOT NULL,
                        revision INTEGER DEFAULT 1,
                        source TEXT NOT NULL,
                        event_type TEXT NOT NULL,
                        minute INTEGER NOT NULL,
                        details TEXT
                    );
                    CREATE TABLE IF NOT EXISTS match_snapshots (
                        snapshot_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        match_id INTEGER,
                        snapshot_timestamp TEXT NOT NULL,
                        received_timestamp TEXT NOT NULL,
                        revision INTEGER DEFAULT 1,
                        minute INTEGER NOT NULL,
                        home_xg REAL DEFAULT 0.0,
                        away_xg REAL DEFAULT 0.0,
                        home_corners INTEGER DEFAULT 0,
                        away_corners INTEGER DEFAULT 0,
                        home_yellows INTEGER DEFAULT 0,
                        away_yellows INTEGER DEFAULT 0,
                        missing_flag INTEGER DEFAULT 0
                    );
                    CREATE TABLE IF NOT EXISTS model_predictions (
                        prediction_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        match_id INTEGER,
                        market_type TEXT NOT NULL,
                        calibrated_probability REAL NOT NULL,
                        expected_value REAL,
                        abstain_flag INTEGER DEFAULT 0,
                        abstain_reason TEXT,
                        prediction_timestamp TEXT DEFAULT CURRENT_TIMESTAMP
                    );
                    CREATE TABLE IF NOT EXISTS prediction_results (
                        result_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        prediction_id INTEGER UNIQUE,
                        actual_outcome INTEGER NOT NULL,
                        brier_score REAL,
                        log_loss REAL,
                        settled_at TEXT DEFAULT CURRENT_TIMESTAMP
                    );
                ''')
            conn.commit()
            cur.close()
            conn.close()
            logger.info("Database schema initialized successfully.")
        except Exception as e:
            logger.error(f"Schema initialization error: {e}")

    def save_prediction(self, match_id: int, market: str, prob: float, ev: float, abstain: bool, reason: Optional[str]) -> int:
        conn = self.get_connection()
        cur = conn.cursor()
        if self.is_sqlite:
            cur.execute('''
                INSERT INTO model_predictions (match_id, market_type, calibrated_probability, expected_value, abstain_flag, abstain_reason, prediction_timestamp)
                VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            ''', (match_id, market, prob, ev, 1 if abstain else 0, reason))
            pred_id = cur.lastrowid
        else:
            cur.execute('''
                INSERT INTO model_predictions (match_id, market_type, calibrated_probability, expected_value, abstain_flag, abstain_reason, prediction_timestamp)
                VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP) RETURNING prediction_id
            ''', (match_id, market, prob, ev, abstain, reason))
            pred_id = cur.fetchone()[0]
        conn.commit()
        cur.close()
        conn.close()
        return pred_id

    def create_backup(self, backup_path: str) -> bool:
        try:
            os.makedirs(os.path.dirname(os.path.abspath(backup_path)), exist_ok=True)
            if self.is_sqlite and os.path.exists(self.db_path):
                shutil.copy2(self.db_path, backup_path)
                return True
            return False
        except Exception as e:
            logger.error(f"Backup failed: {e}")
            return False

    def restore_backup(self, backup_path: str) -> bool:
        try:
            if self.is_sqlite and os.path.exists(backup_path):
                shutil.copy2(backup_path, self.db_path)
                return True
            return False
        except Exception as e:
            logger.error(f"Restore failed: {e}")
            return False
