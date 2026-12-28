"""
Data Quality & Validation Guard
"""

from typing import List, Dict, Any, Tuple, Optional

class DataValidator:
    @staticmethod
    def validate_match_stream(events: List[Dict[str, Any]], delay_seconds: int) -> Tuple[bool, Optional[str]]:
        if not events:
            return True, "INSUFFICIENT DATA — NO RELIABLE PREDICTION (Empty event stream)"
        
        if delay_seconds > 45:
            return True, f"STALE DATA ABSTAIN — Data delay is {delay_seconds}s (> 45s threshold)"

        missing_count = sum(1 for ev in events if not ev.get("type") or not ev.get("minute"))
        if missing_count / max(1, len(events)) > 0.20:
            return True, "DATA QUALITY WARNING — High missing fields ratio (>20%)"

        return False, None
