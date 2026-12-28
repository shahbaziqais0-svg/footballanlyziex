"""
Real Data Provider & Ingestion Layer
- StatsBomb Open Data & API-Football Connectors
- Rate Limit, Retry, Timeout & Caching
- Data Quality Validation & Abstain Guards
"""

import os
import requests
import time
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("DataProvider")

class RealDataProvider:
    def __init__(self, api_football_key: Optional[str] = None):
        self.api_football_key = api_football_key or os.getenv("API_FOOTBALL_KEY", "")
        self.cache: Dict[str, Tuple[float, Any]] = {}
        self.cache_ttl = 300 # 5 minutes

    def _get_cached(self, key: str) -> Optional[Any]:
        if key in self.cache:
            ts, data = self.cache[key]
            if time.time() - ts < self.cache_ttl:
                return data
        return None

    def _set_cache(self, key: str, data: Any):
        self.cache[key] = (time.time(), data)

    def fetch_statsbomb_match_events(self, match_id: int) -> List[Dict[str, Any]]:
        cache_key = f"statsbomb_{match_id}"
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached

        url = f"https://raw.githubusercontent.com/statsbomb/open-data/master/data/events/{match_id}.json"
        
        for attempt in range(3):
            try:
                response = requests.get(url, timeout=10)
                if response.status_code == 200:
                    data = response.json()
                    self._set_cache(cache_key, data)
                    return data
                elif response.status_code == 404:
                    logger.warning(f"StatsBomb match {match_id} not found.")
                    return []
            except Exception as e:
                logger.error(f"Attempt {attempt+1} failed fetching StatsBomb match {match_id}: {e}")
                time.sleep(2 ** attempt)

        return []

    def validate_data_quality(self, events: List[Dict[str, Any]], data_delay_seconds: int) -> Tuple[bool, Optional[str]]:
        """
        Anti-Trap Data Quality & Abstain Guard
        """
        if not events:
            return True, "No event data received from source (Abstain triggered)."
        
        if data_delay_seconds > 30:
            return True, f"Data stream delay exceeds threshold ({data_delay_seconds}s > 30s)."

        # Check for missing critical fields
        missing_count = sum(1 for ev in events if not ev.get("type") or not ev.get("minute"))
        if missing_count / max(1, len(events)) > 0.15:
            return True, "High ratio of missing fields in data stream (>15%)."

        return False, None
