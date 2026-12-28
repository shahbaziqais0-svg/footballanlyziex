"""
Corners Statistical Engine (Negative Binomial overdispersion model)
"""

import numpy as np
from scipy.stats import nbinom
from dataclasses import dataclass
from typing import Optional

@dataclass
class CornerPrediction:
    market: str
    expected_corners: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class CornersEngine:
    def estimate(self, home_corners: float, away_corners: float, abstain: bool, reason: Optional[str]) -> CornerPrediction:
        if abstain:
            return CornerPrediction("Corners Over 8.5", 0.0, 0.0, True, reason)

        avg_c = max(4.0, (home_corners + away_corners) / 2.0)
        r = 3.5
        p = r / (r + avg_c)
        prob_over = float(1.0 - nbinom.cdf(8, r, p))

        return CornerPrediction(
            market="Corners Over 8.5",
            expected_corners=round(avg_c, 2),
            calibrated_probability=round(prob_over, 4),
            abstain=False,
            abstain_reason=None
        )
