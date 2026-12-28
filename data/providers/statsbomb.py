"""
StatsBomb Open Data Provider
"""

import requests
import time
from typing import List, Dict, Any, Optional
from core.logger import setup_logger

logger = setup_logger("StatsBombProvider")

class StatsBombProvider:
    def __init__(self):
        self.base_url = "https://raw.githubusercontent.com/statsbomb/open-data/master/data"

    def fetch_match_events(self, match_id: int) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/events/{match_id}.json"
        for attempt in range(3):
            try:
                resp = requests.get(url, timeout=15)
                if resp.status_code == 200:
                    return resp.json()
                elif resp.status_code == 404:
                    logger.warning(f"StatsBomb match {match_id} not found.")
                    return []
            except Exception as e:
                logger.error(f"Attempt {attempt+1} error fetching match {match_id}: {e}")
                time.sleep(2 ** attempt)
        return []
