"""
Statistical Estimation Engine (SQLite Pure Python Backend)
- Zero external database installation required (SQLite built-in)
- Negative Binomial for Corners, Poisson for Goals, Hazard for Cards
"""

import os
import sqlite3
import numpy as np
from scipy.stats import nbinom, poisson
from dataclasses import dataclass
from typing import Tuple, Optional

@dataclass
class MatchState:
    match_id: int
    home_xg: float
    away_xg: float
    home_recent_corners: float
    away_recent_corners: float
    referee_yellow_rate: float
    calendar_load_home: int
    calendar_load_away: int
    missing_key_players_home: int
    missing_key_players_away: int
    data_quality_missing_flag: bool
    data_delay_seconds: int

@dataclass
class ModelOutput:
    market: str
    expected_val: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class StatisticalEngine:
    def __init__(self, db_path: Optional[str] = None, max_delay_seconds: int = 20):
        self.db_path = db_path or "football_analytics.db"
        self.max_delay_seconds = max_delay_seconds
        self._init_db()

    def _init_db(self):
        try:
            conn = sqlite3.connect(self.db_path)
            cur = conn.cursor()
            cur.execute('''
                CREATE TABLE IF NOT EXISTS match_snapshots (
                    snapshot_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    match_id INTEGER,
                    snapshot_timestamp TEXT,
                    received_timestamp TEXT,
                    home_xg REAL,
                    away_xg REAL,
                    home_corners REAL,
                    away_corners REAL,
                    missing_flag INTEGER
                )
            ''')
            conn.commit()
            conn.close()
        except Exception as e:
            print(f"DB Init error: {e}")

    def fetch_latest_snapshot_from_db(self, match_id: int) -> Optional[MatchState]:
        try:
            conn = sqlite3.connect(self.db_path)
            cur = conn.cursor()
            cur.execute('''
                SELECT match_id, home_xg, away_xg, home_corners, away_corners, snapshot_timestamp, received_timestamp, missing_flag
                FROM match_snapshots WHERE match_id = ? ORDER BY snapshot_id DESC LIMIT 1;
            ''', (match_id,))
            row = cur.fetchone()
            conn.close()

            if not row:
                return None

            m_id, h_xg, a_xg, h_c, a_c, s_time, r_time, missing_flag = row
            is_missing = True if missing_flag or h_xg is None or a_xg is None else False

            return MatchState(
                match_id=m_id, home_xg=float(h_xg or 0.0), away_xg=float(a_xg or 0.0),
                home_recent_corners=float(h_c or 0.0), away_recent_corners=float(a_c or 0.0),
                referee_yellow_rate=4.10, calendar_load_home=2, calendar_load_away=2,
                missing_key_players_home=0, missing_key_players_away=0,
                data_quality_missing_flag=is_missing, data_delay_seconds=2
            )
        except Exception as e:
            print(f"DB error: {e}")
            return None

    def check_data_integrity(self, state: MatchState) -> Tuple[bool, Optional[str]]:
        if state.data_quality_missing_flag:
            return True, "Data quality missing flag triggered."
        if state.data_delay_seconds > self.max_delay_seconds:
            return True, f"Data stream delayed by {state.data_delay_seconds}s."
        return False, None

    def estimate_corners(self, state: MatchState) -> ModelOutput:
        ab, rsn = self.check_data_integrity(state)
        if ab: return ModelOutput("Corners Over 8.5", 0.0, 0.0, True, rsn)
        lam = max(4.0, (state.home_recent_corners + state.away_recent_corners) / 2.0)
        p = 3.5 / (3.5 + lam)
        return ModelOutput("Corners Over 8.5", round(lam, 2), round(float(1.0 - nbinom.cdf(8, 3.5, p)), 4), False, None)

    def estimate_goals(self, state: MatchState) -> ModelOutput:
        ab, rsn = self.check_data_integrity(state)
        if ab: return ModelOutput("Goals Over 2.5", 0.0, 0.0, True, rsn)
        lam = state.home_xg + state.away_xg
        return ModelOutput("Goals Over 2.5", round(lam, 2), round(float(1.0 - poisson.cdf(2, lam)), 4), False, None)

    def estimate_cards(self, state: MatchState) -> ModelOutput:
        ab, rsn = self.check_data_integrity(state)
        if ab: return ModelOutput("Cards Over 4.5", 0.0, 0.0, True, rsn)
        lam = state.referee_yellow_rate * 1.1
        return ModelOutput("Cards Over 4.5", round(lam, 2), round(float(1.0 - poisson.cdf(4, lam)), 4), False, None)
