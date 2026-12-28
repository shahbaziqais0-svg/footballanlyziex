"""
Goals Statistical Engine (Poisson & Dixon-Coles baseline)
"""

import numpy as np
from scipy.stats import poisson
from dataclasses import dataclass
from typing import Optional, Tuple

@dataclass
class GoalPrediction:
    market: str
    expected_goals: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class GoalsEngine:
    def estimate(self, home_xg: float, away_xg: float, home_load: int, away_load: int, abstain: bool, reason: Optional[str]) -> GoalPrediction:
        if abstain:
            return GoalPrediction("Goals Over 2.5", 0.0, 0.0, True, reason)

        h_lambda = max(0.2, home_xg * (1.0 - home_load * 0.03))
        a_lambda = max(0.2, away_xg * (1.0 - away_load * 0.03))
        total_lambda = h_lambda + a_lambda

        prob_under_2 = poisson.cdf(2, total_lambda)
        prob_over = float(1.0 - prob_under_2)

        return GoalPrediction(
            market="Goals Over 2.5",
            expected_goals=round(total_lambda, 3),
            calibrated_probability=round(prob_over, 4),
            abstain=False,
            abstain_reason=None
        )
