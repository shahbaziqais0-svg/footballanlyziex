"""
API-Football & StatsBomb Provider Adapters
"""

import requests
import time
from typing import Dict, Any, List, Optional
from core.logger import setup_logger

logger = setup_logger("APIProvider")

class FootballDataProvider:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key
        self.base_url = "https://v3.football.api-sports.io"

    def test_connection(self) -> bool:
        if not self.api_key:
            return False
        try:
            headers = {"x-apisports-key": self.api_key}
            resp = requests.get(f"{self.base_url}/status", headers=headers, timeout=10)
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"API-Football connection test failed: {e}")
            return False

    def fetch_live_fixtures(self) -> List[Dict[str, Any]]:
        if not self.api_key:
            return []
        try:
            headers = {"x-apisports-key": self.api_key}
            resp = requests.get(f"{self.base_url}/fixtures", params={"live": "all"}, headers=headers, timeout=10)
            if resp.status_code == 200:
                return resp.json().get("response", [])
        except Exception as e:
            logger.error(f"Error fetching live fixtures: {e}")
        return []
